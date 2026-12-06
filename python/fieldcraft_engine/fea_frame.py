"""3D Direct-Stiffness Matrix Space-Truss Finite Element Solver (NumPy) for Fieldcraft.
Solves exact 3D nodal displacements (in), member axial forces (lb), support reactions (lb),
and equilibrium verification for non-standard geometries (20-ft rafter tipis, hyperboloids, ramadas).
"""
import math
import numpy as np


def solve_3d_truss(nodes_in: list, members: list, supports: dict, loads_lb: dict) -> dict:
    """
    nodes_in: [(x, y, z), ...] in inches (Y = vertical up)
    members: [{"id": str, "i": int, "j": int, "E_psi": float, "A_in2": float, "cap_comp_lb": float, "cap_tens_lb": float}]
    supports: {node_idx: (fix_x, fix_y, fix_z)} booleans
    loads_lb: {node_idx: (fx, fy, fz)} in pounds
    """
    n_nodes = len(nodes_in)
    ndof = 3 * n_nodes
    K = np.zeros((ndof, ndof), dtype=float)
    F = np.zeros(ndof, dtype=float)

    for ni, (fx, fy, fz) in loads_lb.items():
        F[3 * ni : 3 * ni + 3] += [fx, fy, fz]

    member_geom = []
    for m in members:
        i, j = m["i"], m["j"]
        pi = np.array(nodes_in[i], dtype=float)
        pj = np.array(nodes_in[j], dtype=float)
        vec = pj - pi
        L = float(np.linalg.norm(vec))
        c = vec / L  # direction cosines (cx, cy, cz)
        k_val = (m["E_psi"] * m["A_in2"]) / L
        cc = np.outer(c, c)
        ke = k_val * np.block([[cc, -cc], [-cc, cc]])
        dofs = [3 * i, 3 * i + 1, 3 * i + 2, 3 * j, 3 * j + 1, 3 * j + 2]
        for a in range(6):
            for b in range(6):
                K[dofs[a], dofs[b]] += ke[a, b]
        member_geom.append((m, L, c))

    fixed_dofs = []
    for ni, (fx, fy, fz) in supports.items():
        if fx: fixed_dofs.append(3 * ni)
        if fy: fixed_dofs.append(3 * ni + 1)
        if fz: fixed_dofs.append(3 * ni + 2)
    fixed_set = set(fixed_dofs)
    free_dofs = [d for d in range(ndof) if d not in fixed_set]

    u = np.zeros(ndof, dtype=float)
    K_ff = K[np.ix_(free_dofs, free_dofs)]
    F_f = F[free_dofs]
    u_f = np.linalg.solve(K_ff, F_f)
    u[free_dofs] = u_f

    # Reactions R = K*u - F
    R_all = K @ u - F
    reactions = {}
    for ni in supports:
        rvec = R_all[3 * ni : 3 * ni + 3]
        reactions[str(ni)] = {"rx_lb": round(float(rvec[0]), 2), "ry_lb": round(float(rvec[1]), 2), "rz_lb": round(float(rvec[2]), 2)}

    # Member axial forces (+ = tension, - = compression) & DCR
    member_results = []
    for m, L, c in member_geom:
        i, j = m["i"], m["j"]
        ui = u[3 * i : 3 * i + 3]
        uj = u[3 * j : 3 * j + 3]
        delta_L = float(np.dot(c, uj - ui))
        axial_lb = (m["E_psi"] * m["A_in2"] / L) * delta_L
        cap = m["cap_tens_lb"] if axial_lb >= 0 else m["cap_comp_lb"]
        dcr = abs(axial_lb) / max(1.0, cap)
        member_results.append({
            "id": m["id"], "i": i, "j": j, "length_in": round(L, 2),
            "axial_lb": round(axial_lb, 1), "state": "TENSION" if axial_lb >= 0 else "COMPRESSION",
            "dcr": round(dcr, 3),
        })

    # Global equilibrium residual check
    applied_sum = np.array([sum(v[k] for v in loads_lb.values()) for k in range(3)])
    react_sum = np.array([sum(R_all[3 * ni + k] for ni in supports) for k in range(3)])
    eq_err = float(np.linalg.norm(applied_sum + react_sum))

    max_disp_in = float(np.max(np.linalg.norm(u.reshape(-1, 3), axis=1)))
    max_uplift_lb = max([0.0] + [-r["ry_lb"] for r in reactions.values()])  # Negative vertical reaction = downward hold-down resisting uplift!
    max_comp_react_lb = max([0.0] + [r["ry_lb"] for r in reactions.values()])
    max_dcr = max(m["dcr"] for m in member_results)

    return {
        "nodes_in": [[round(float(x), 2) for x in pt] for pt in nodes_in],
        "displacements_in": [[round(float(x), 4) for x in row] for row in u.reshape(-1, 3)],
        "max_displacement_in": round(max_disp_in, 4),
        "max_anchor_uplift_lb": round(max_uplift_lb, 1),
        "max_pier_compression_lb": round(max_comp_react_lb, 1),
        "max_member_dcr": round(max_dcr, 3),
        "equilibrium_residual_lb": round(eq_err, 6),
        "status": "PASS" if (max_dcr <= 1.0 and eq_err < 1e-2) else "FAIL",
        "reactions": reactions,
        "members": member_results,
    }


def analyze_tipi_20ft_fea(v_ult_mph: float = 115.0, n_rafters: int = 16) -> dict:
    """Build and solve 3D FEA model of Jarne's 20-ft rafter (23-ft Ø) 55° timber tipi with 48\" compression ring & mid-ring X-bracing."""
    rafter_len_in = 240.0
    pitch_rad = math.radians(55.0)
    ring_r_in = 24.0  # 48" diameter top compression ring
    base_r_in = ring_r_in + rafter_len_in * math.cos(pitch_rad)
    ring_y_in = rafter_len_in * math.sin(pitch_rad)

    # Nodes: 0..15 = base piers, 16..31 = mid-height ring (50%), 32..47 = top 48" ring, 48 = apex cap center
    nodes = []
    for k in range(n_rafters):
        a = 2 * math.pi * k / n_rafters
        nodes.append((base_r_in * math.cos(a), 0.0, base_r_in * math.sin(a)))
    for k in range(n_rafters):
        a = 2 * math.pi * k / n_rafters
        r_mid = 0.5 * (base_r_in + ring_r_in)
        nodes.append((r_mid * math.cos(a), 0.5 * ring_y_in, r_mid * math.sin(a)))
    for k in range(n_rafters):
        a = 2 * math.pi * k / n_rafters
        nodes.append((ring_r_in * math.cos(a), ring_y_in, ring_r_in * math.sin(a)))
    nodes.append((0.0, ring_y_in + 12.0, 0.0))  # 48 = closed apex cap

    # SYP #2 2x10 properties (NDS Table 1B & 4B): A=13.88 in2, E=1.4e6 psi
    E_syp = 1_400_000.0
    A_2x10 = 13.88
    A_ring = 10.88  # 2x8 horizontal ring
    A_brace = 5.25  # 2x4 diagonal bracing / cable equivalent

    members = []
    for k in range(n_rafters):
        nxt = (k + 1) % n_rafters
        # Lower & upper rafter segments
        members.append({"id": f"rafter_low_{k+1:02d}", "i": k, "j": n_rafters + k, "E_psi": E_syp, "A_in2": A_2x10, "cap_comp_lb": 9500.0, "cap_tens_lb": 6500.0})
        members.append({"id": f"rafter_up_{k+1:02d}", "i": n_rafters + k, "j": 2 * n_rafters + k, "E_psi": E_syp, "A_in2": A_2x10, "cap_comp_lb": 9500.0, "cap_tens_lb": 6500.0})
        # Mid-ring & Top 48" compression ring chords
        members.append({"id": f"mid_ring_{k+1:02d}", "i": n_rafters + k, "j": n_rafters + nxt, "E_psi": E_syp, "A_in2": A_ring, "cap_comp_lb": 7500.0, "cap_tens_lb": 5500.0})
        members.append({"id": f"top_ring_{k+1:02d}", "i": 2 * n_rafters + k, "j": 2 * n_rafters + nxt, "E_psi": E_syp, "A_in2": A_2x10, "cap_comp_lb": 12000.0, "cap_tens_lb": 6500.0})
        # Lower bay diagonal bracing (prevents torsional/lateral rack)
        members.append({"id": f"diag_low_{k+1:02d}", "i": k, "j": n_rafters + nxt, "E_psi": E_syp, "A_in2": A_brace, "cap_comp_lb": 3500.0, "cap_tens_lb": 3500.0})
        # Upper bay diagonal + apex cap spokes
        members.append({"id": f"diag_up_{k+1:02d}", "i": n_rafters + k, "j": 2 * n_rafters + nxt, "E_psi": E_syp, "A_in2": A_brace, "cap_comp_lb": 3500.0, "cap_tens_lb": 3500.0})
        members.append({"id": f"cap_spoke_{k+1:02d}", "i": 2 * n_rafters + k, "j": 3 * n_rafters, "E_psi": E_syp, "A_in2": A_brace, "cap_comp_lb": 4000.0, "cap_tens_lb": 4000.0})

    supports = {k: (True, True, True) for k in range(n_rafters)}

    # ASCE 7-22 ASD wind pressure at 2,894 ft (Terlingua), Exposure C (Kz=0.88, Ke=0.90, Kd=0.85)
    qh = 0.00256 * 0.88 * 0.90 * (v_ult_mph ** 2)
    p_asd = qh * 0.85 * 0.6  # ~13.6 psf base ASD velocity pressure at 115 mph
    loads = {}
    for k in range(n_rafters):
        a = 2 * math.pi * k / n_rafters
        # Gravity dead load (~10 psf roof -> ~220 lb/mid-node, ~110 lb/top-node)
        # Wind blowing +X: windward (cos a < 0) gets inward +X pressure & suction; leeward gets +X suction & uplift
        cp_lat = 0.75 if math.cos(a) < 0 else 0.55
        cp_up = 0.65 if math.cos(a) < 0 else 0.90
        trib_mid_sf = 26.0
        trib_top_sf = 14.0
        loads[n_rafters + k] = (p_asd * cp_lat * trib_mid_sf, -220.0 + p_asd * cp_up * trib_mid_sf, 0.0)
        loads[2 * n_rafters + k] = (p_asd * cp_lat * trib_top_sf, -110.0 + p_asd * cp_up * trib_top_sf, 0.0)
    loads[3 * n_rafters] = (0.0, -80.0, 0.0)

    res = solve_3d_truss(nodes, members, supports, loads)
    res["meta"] = {"structure": "20-ft Rafter (23-ft Ø) 16-Rafter Timber Tipi", "wind_v_ult_mph": v_ult_mph, "qh_psf": round(qh, 2)}
    return res
