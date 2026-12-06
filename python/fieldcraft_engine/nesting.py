"""Kerf-aware 1D lumber cut-list & cost optimizer + 2D sheet-goods guillotine nester."""
import math
from .loader import load_dataset


def _pack_1d_single_length(pieces: list, stock_len_in: float, kerf_in: float) -> list:
    """Best-Fit Decreasing 1D bin packing for a fixed stock length."""
    bins = []  # list of {"stock_in": float, "cuts": [...], "remaining": float}
    for length, label in sorted(pieces, key=lambda x: -x[0]):
        if length > stock_len_in + 1e-6:
            return None  # Cannot fit in this stock length
        best_idx = -1
        best_rem = 1e9
        for i, b in enumerate(bins):
            needed = length + (kerf_in if b["cuts"] else 0.0)
            if b["remaining"] + 1e-6 >= needed:
                rem_after = b["remaining"] - needed
                if rem_after < best_rem:
                    best_rem = rem_after
                    best_idx = i
        if best_idx >= 0:
            b = bins[best_idx]
            needed = length + (kerf_in if b["cuts"] else 0.0)
            b["cuts"].append({"label": label, "length_in": round(length, 3)})
            b["remaining"] = round(max(0.0, b["remaining"] - needed), 3)
        else:
            bins.append({
                "stock_in": stock_len_in,
                "cuts": [{"label": label, "length_in": round(length, 3)}],
                "remaining": round(max(0.0, stock_len_in - length), 3),
            })
    return bins


def optimize_1d_cuts(
    cuts: list,
    stock_options: list,
    kerf_in: float = 0.125,
    nominal_size: str = "2x8",
    species: str = "SYP",
) -> dict:
    """
    Optimize 1D lumber cuts across available stock lengths and prices (e.g. McCoy's Alpine SYP deals).
    cuts: [{"label": str, "length_in": float, "qty": int}]
    stock_options: [{"length_ft": float, "price_usd": float, "sku": str (optional)}]
    """
    pieces = []
    for c in cuts:
        for _ in range(int(c["qty"])):
            pieces.append((float(c["length_in"]), c.get("label", "Piece")))

    if not pieces:
        return {"error": "No cut pieces provided"}

    max_piece_in = max(p[0] for p in pieces)
    valid_stocks = sorted(
        [s for s in stock_options if s["length_ft"] * 12.0 >= max_piece_in],
        key=lambda s: s["price_usd"] / (s["length_ft"] * 12.0),
    )
    if not valid_stocks:
        return {"error": f"Longest cut ({max_piece_in:.1f} in) exceeds all available stock lengths"}

    # Evaluate each single-stock strategy AND a mixed best-cost-per-inch strategy
    candidates = []
    for s in valid_stocks:
        bins = _pack_1d_single_length(pieces, s["length_ft"] * 12.0, kerf_in)
        if bins is not None:
            for b in bins:
                b["length_ft"] = s["length_ft"]
                b["price_usd"] = s["price_usd"]
                b["sku"] = s.get("sku", "")
            cost = len(bins) * s["price_usd"]
            candidates.append((cost, f"All {s['length_ft']} ft", bins))

    # Mixed strategy: pack longest pieces first into cheapest $/in stock, then shrink each board to cheapest fitting stock
    base_stock = valid_stocks[0]
    mixed_bins = _pack_1d_single_length(pieces, base_stock["length_ft"] * 12.0, kerf_in)
    if mixed_bins is not None:
        all_stocks_sorted = sorted(stock_options, key=lambda x: x["price_usd"])
        total_mixed_cost = 0.0
        for b in mixed_bins:
            used_in = sum(c["length_in"] for c in b["cuts"]) + kerf_in * max(0, len(b["cuts"]) - 1)
            cheapest = next(s for s in all_stocks_sorted if s["length_ft"] * 12.0 >= used_in - 1e-6)
            b["stock_in"] = cheapest["length_ft"] * 12.0
            b["length_ft"] = cheapest["length_ft"]
            b["price_usd"] = cheapest["price_usd"]
            b["sku"] = cheapest.get("sku", "")
            b["remaining"] = round(max(0.0, b["stock_in"] - used_in), 3)
            total_mixed_cost += cheapest["price_usd"]
        candidates.append((total_mixed_cost, "Optimized Mixed Lengths", mixed_bins))

    best_cost, strategy_name, best_bins = min(candidates, key=lambda x: (round(x[0], 2), sum(b["stock_in"] for b in x[2])))

    total_stock_in = sum(b["stock_in"] for b in best_bins)
    total_cut_in = sum(p[0] for p in pieces)
    waste_pct = ((total_stock_in - total_cut_in) / total_stock_in) * 100.0 if total_stock_in > 0 else 0.0

    # Shopping list summary
    shopping = {}
    for b in best_bins:
        k = (b["length_ft"], b["price_usd"], b.get("sku", ""))
        shopping[k] = shopping.get(k, 0) + 1
    shopping_list = [
        {"length_ft": k[0], "qty": v, "unit_price_usd": k[1], "subtotal_usd": round(k[1] * v, 2), "sku": k[2]}
        for k, v in sorted(shopping.items())
    ]

    # Weight & board-feet from NDS Table 1B
    nds = load_dataset("nds_2024/lumber_design_values.json")
    sec = nds["section_properties_table_1B"].get(nominal_size, nds["section_properties_table_1B"]["2x8"])
    sg = 0.55 if species == "SYP" else nds["table_4A_species"].get(species, {}).get("specific_gravity_G", 0.50)
    # Dry wood density at ~15% MC: 62.4 * G * 1.15 lb/ft^3
    lb_per_ft = (sec["area_in2"] / 144.0) * (62.4 * sg * 1.15)
    total_ft = total_stock_in / 12.0

    return {
        "strategy": strategy_name,
        "nominal_size": nominal_size,
        "species": species,
        "kerf_in": kerf_in,
        "total_pieces": len(pieces),
        "boards_required": len(best_bins),
        "shopping_list": shopping_list,
        "total_cost_usd": round(best_cost, 2),
        "total_linear_ft": round(total_ft, 2),
        "total_board_ft": round(total_ft * sec["bf_per_ft"], 2),
        "estimated_weight_lb": round(total_ft * lb_per_ft, 1),
        "waste_pct": round(waste_pct, 2),
        "board_layouts": best_bins,
    }


def optimize_2d_sheets(
    panels: list,
    sheet_w_in: float = 48.0,
    sheet_h_in: float = 96.0,
    kerf_in: float = 0.125,
) -> dict:
    """Shelf-based 2D sheet-goods nesting optimizer (with 90-deg rotation) for OSB, plywood, drywall, polycarbonate."""
    items = []
    for p in panels:
        for _ in range(int(p["qty"])):
            items.append((float(p["w_in"]), float(p["h_in"]), p.get("label", "Panel")))

    # Sort descending by max dimension
    items.sort(key=lambda x: (-max(x[0], x[1]), -(x[0] * x[1])))
    sheets = []

    for w, h, label in items:
        placed = False
        orientations = [(w, h, False)]
        if abs(w - h) > 1e-6:
            orientations.append((h, w, True))

        for sh in sheets:
            for pw, ph, rot in orientations:
                if pw > sheet_w_in + 1e-6 or ph > sheet_h_in + 1e-6:
                    continue
                for shelf in sh["shelves"]:
                    if ph <= shelf["h"] + 1e-6 and shelf["x"] + pw <= sheet_w_in + 1e-6:
                        sh["placements"].append({
                            "label": label, "x": round(shelf["x"], 2), "y": round(shelf["y"], 2),
                            "w": round(pw, 2), "h": round(ph, 2), "rotated": rot
                        })
                        shelf["x"] += pw + kerf_in
                        placed = True
                        break
                if placed:
                    break
                # Try new shelf on existing sheet
                if sh["next_y"] + ph <= sheet_h_in + 1e-6:
                    sh["shelves"].append({"y": sh["next_y"], "h": ph, "x": pw + kerf_in})
                    sh["placements"].append({
                        "label": label, "x": 0.0, "y": round(sh["next_y"], 2),
                        "w": round(pw, 2), "h": round(ph, 2), "rotated": rot
                    })
                    sh["next_y"] += ph + kerf_in
                    placed = True
                    break
            if placed:
                break

        if not placed:
            # Open new sheet using orientation with smaller height (to save vertical room)
            valid = [o for o in orientations if o[0] <= sheet_w_in + 1e-6 and o[1] <= sheet_h_in + 1e-6]
            if not valid:
                return {"error": f"Panel {label} ({w}x{h} in) exceeds sheet size ({sheet_w_in}x{sheet_h_in} in)"}
            pw, ph, rot = min(valid, key=lambda o: o[1])
            sheets.append({
                "sheet_index": len(sheets) + 1,
                "shelves": [{"y": 0.0, "h": ph, "x": pw + kerf_in}],
                "next_y": ph + kerf_in,
                "placements": [{"label": label, "x": 0.0, "y": 0.0, "w": round(pw, 2), "h": round(ph, 2), "rotated": rot}],
            })

    total_sheet_area = len(sheets) * sheet_w_in * sheet_h_in
    used_area = sum(i[0] * i[1] for i in items)
    waste_pct = ((total_sheet_area - used_area) / total_sheet_area) * 100.0 if total_sheet_area > 0 else 0.0
    return {
        "sheet_size_in": [sheet_w_in, sheet_h_in],
        "sheets_required": len(sheets),
        "total_panels": len(items),
        "waste_pct": round(waste_pct, 2),
        "layouts": [{"sheet_index": s["sheet_index"], "placements": s["placements"]} for s in sheets],
    }
