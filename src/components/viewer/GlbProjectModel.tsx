"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { applyFinish } from "./finishes";
import * as THREE from "three";
import { ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { BomItem, LayerId, ProjectLayer } from "@/types/project";
import {
  extractPartIdFromMeshName,
  getExplodeOffset,
  modelLayer,
  ViewMode,
  XRAY_TRANSLUCENT_LAYERS,
} from "@/lib/modelUtils";
import type { ModelPartSelectionEvent } from "./models/DesertMicroShelterModel";

export interface ModelBoundsInfo {
  width: number;
  height: number;
  depth: number;
  radius: number;
  meshCount: number;
}

interface GlbProjectModelProps {
  url: string;
  layers: ProjectLayer[];
  bom: BomItem[];
  visibleLayers: Record<string, boolean>;
  viewMode: ViewMode;
  explodeFactor: number;
  wireframe: boolean;
  dollhouse: boolean;
  nightMode: boolean;
  selectedPartId: string | null;
  selectedMeshName: string | null;
  hoveredMeshName: string | null;
  onSelectPart: (part: ModelPartSelectionEvent) => void;
  onHoverMesh: (meshName: string | null) => void;
  onBoundsComputed?: (bounds: ModelBoundsInfo) => void;
}

interface MeshMeta {
  mesh: THREE.Mesh;
  layerId: LayerId;
  partId: string | null;
  isRoofAssembly: boolean;
  isInteriorGlow: boolean;
  isGlassMaterial: boolean;
  hasBaseEmissive: boolean;
  basePosition: THREE.Vector3;
  baseMaterial: THREE.Material | THREE.Material[];
}

/**
 * Anti-Slop + Layered GLB Model Renderer.
 * Automatically centers XZ & seats Y=0, computes bounding radius for camera presets,
 * and supports Wireframe, Dollhouse Cutaway, Night Interior Glow, X-Ray, continuous Explode,
 * layer toggles, and click-to-inspect BOM/Proof sync across all 15 buildings & 3 utility pods.
 */
export function GlbProjectModel({
  url,
  layers,
  bom,
  visibleLayers,
  viewMode,
  explodeFactor,
  wireframe,
  dollhouse,
  nightMode,
  selectedPartId,
  selectedMeshName,
  hoveredMeshName,
  onSelectPart,
  onHoverMesh,
  onBoundsComputed,
}: GlbProjectModelProps) {
  const { scene } = useGLTF(url);
  const invalidate = useThree(state => state.invalidate);

  // Clone scene once per URL and normalize its grounding offset so XZ is centered and min.y = 0
  const { rootGroup, meshEntries, bounds } = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    // Seat model cleanly centered at X=0, Z=0 with base at Y=0
    if (Number.isFinite(center.x) && Number.isFinite(box.min.y)) {
      cloned.position.set(-center.x, -box.min.y, -center.z);
    }
    cloned.updateMatrixWorld(true);

    const entries: MeshMeta[] = [];

    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;

      const meshBox = new THREE.Box3().setFromObject(obj);

      const matName = Array.isArray(obj.material)
        ? obj.material.map((m) => m.name).join(" ")
        : obj.material.name;
      const layerId = modelLayer(url.split("/")[2], obj.name, matName, obj.userData.layer);
      const matLower = matName.toLowerCase();
      const isRoofAssembly = layerId === "roofing" || layerId === "solar" ||
        /roof|rafter|oculus|upper_cap/i.test(obj.name) && !/floor_and_roof/i.test(obj.name) ||
        matLower.includes("ceiling") || meshBox.min.y > size.y * 0.77;

      const explicitId =
        (typeof obj.userData?.bom_line_id === "string" && obj.userData.bom_line_id) ||
        (typeof obj.userData?.part_id === "string" && obj.userData.part_id) ||
        null;

      const partId = explicitId || extractPartIdFromMeshName(obj.name, bom);

      const clonedMat = Array.isArray(obj.material)
        ? obj.material.map((m) => m.clone())
        : obj.material.clone();
      for (const mat of [clonedMat].flat()) {
        if (mat instanceof THREE.MeshStandardMaterial) applyFinish(mat);
      }
      obj.material = clonedMat;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData.__layerId = layerId;
      obj.userData.__partId = partId;

      const isInteriorGlow = matLower.includes("interior_warm_glow");
      const firstMat = Array.isArray(clonedMat) ? clonedMat[0] : clonedMat;
      const isGlassMaterial =
        matLower.includes("glass") ||
        matLower.includes("glaz") ||
        matLower.includes("polycarb") ||
        (firstMat instanceof THREE.MeshStandardMaterial &&
          firstMat.transparent &&
          firstMat.opacity < 0.7);
      const matsCheck = Array.isArray(clonedMat) ? clonedMat : [clonedMat];
      const hasBaseEmissive = matsCheck.some(
        (m) =>
          m instanceof THREE.MeshStandardMaterial &&
          m.emissive.r + m.emissive.g + m.emissive.b > 0.05
      );

      entries.push({
        mesh: obj,
        layerId,
        partId,
        isRoofAssembly,
        isInteriorGlow,
        isGlassMaterial,
        hasBaseEmissive,
        basePosition: obj.position.clone(),
        baseMaterial: Array.isArray(clonedMat)
          ? clonedMat.map((m) => m.clone())
          : clonedMat.clone(),
      });
    });

    const radius = Math.max(2.0, Math.hypot(size.x, size.y, size.z) * 0.55);
    const computedBounds: ModelBoundsInfo = {
      width: Math.max(1, size.x),
      height: Math.max(1, size.y),
      depth: Math.max(1, size.z),
      radius,
      meshCount: entries.length,
    };

    return { rootGroup: cloned, meshEntries: entries, bounds: computedBounds };
  }, [scene, url, bom]);

  useEffect(() => () => {
    for (const {mesh, baseMaterial} of meshEntries) {
      for (const m of [mesh.material, baseMaterial].flat()) m.dispose();
    }
  }, [meshEntries]);

  const entriesRef = useRef<MeshMeta[]>(meshEntries);
  entriesRef.current = meshEntries;

  useEffect(() => {
    onBoundsComputed?.(bounds);
  }, [bounds, onBoundsComputed]);

  // Update visibility, Dollhouse cutaway, Wireframe, Night Glow, X-Ray, and selection highlights
  useEffect(() => {
    invalidate();
    const cut = dollhouse
      ? [new THREE.Plane(new THREE.Vector3(0, -1, 0), bounds.height * 0.71)]
      : null;
    for (const entry of entriesRef.current) {
      const { mesh, layerId, partId, isRoofAssembly, isInteriorGlow } = entry;
      const layerVisible = visibleLayers[layerId] !== false;
      mesh.visible = layerVisible && !(dollhouse && isRoofAssembly);

      const isSelected =
        selectedMeshName === mesh.name ||
        (selectedPartId !== null &&
          partId !== null &&
          selectedPartId.toUpperCase() === partId.toUpperCase());
      const isHovered = hoveredMeshName === mesh.name;
      const isXrayGhost =
        viewMode === "xray" && XRAY_TRANSLUCENT_LAYERS.has(layerId);

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const baseMats = Array.isArray(entry.baseMaterial)
        ? entry.baseMaterial
        : [entry.baseMaterial];

      mats.forEach((mat, idx) => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          const base = baseMats[idx];
          if (base instanceof THREE.MeshStandardMaterial) {
            mat.color.copy(base.color);
            mat.emissive.copy(base.emissive);
            mat.emissiveIntensity = base.emissiveIntensity;
            mat.opacity = base.opacity;
            mat.transparent = base.transparent;
            mat.depthWrite = base.depthWrite;
          }

          mat.wireframe = wireframe;
          mat.clippingPlanes = cut;
          mat.clipShadows = dollhouse;

          if (isInteriorGlow) {
            mat.emissive.set("#ffb347");
            mat.emissiveIntensity = nightMode ? 2.4 : 0.25;
            mat.transparent = true;
            mat.opacity = nightMode ? 0.85 : 0.25;
          } else if (entry.hasBaseEmissive) {
            mat.emissiveIntensity = nightMode ? 2.2 : 0.85;
          } else if (nightMode && entry.isGlassMaterial) {
            mat.emissive.set("#f59e0b");
            mat.emissiveIntensity = 0.24;
          }

          if (isSelected) {
            mat.color.set("#f97316");
            mat.emissive.set("#ea580c");
            mat.emissiveIntensity = 0.45;
          } else if (isHovered) {
            mat.color.set("#fb923c");
            mat.emissive.set("#f97316");
            mat.emissiveIntensity = 0.22;
          }

          if (isXrayGhost) {
            mat.transparent = true;
            mat.opacity = isSelected ? 0.65 : 0.16;
            mat.depthWrite = false;
          } else if (!isInteriorGlow && !(base instanceof THREE.MeshStandardMaterial && base.transparent)) {
            mat.depthWrite = true;
          }

          mat.needsUpdate = true;
        }
      });
    }
  }, [
    invalidate,
    bounds,
    visibleLayers,
    viewMode,
    wireframe,
    dollhouse,
    nightMode,
    selectedPartId,
    selectedMeshName,
    hoveredMeshName,
  ]);

  const layerOrderMap = useMemo(() => new Map(layers.map(l => [l.id, l.order])), [layers]);

  // Smooth exploded animation driven by explodeFactor (0..1.5)
  useFrame(({invalidate}, delta) => {
    let moving = false;
    const speed = Math.min(1, delta * 7.5);
    const activeExplode = explodeFactor;
    const scaleUnit = Math.max(0.8, bounds.height * 0.28);

    for (const entry of entriesRef.current) {
      const [ox, oy, oz] =
        activeExplode > 0.005
          ? getExplodeOffset(
              entry.layerId,
              layerOrderMap.get(entry.layerId),
              scaleUnit * activeExplode
            )
          : [0, 0, 0];

      if (Math.abs(entry.mesh.position.y - entry.basePosition.y - oy) > .0001) moving = true;
      entry.mesh.position.x = THREE.MathUtils.lerp(
        entry.mesh.position.x,
        entry.basePosition.x + ox,
        speed
      );
      entry.mesh.position.y = THREE.MathUtils.lerp(
        entry.mesh.position.y,
        entry.basePosition.y + oy,
        speed
      );
      entry.mesh.position.z = THREE.MathUtils.lerp(
        entry.mesh.position.z,
        entry.basePosition.z + oz,
        speed
      );
    }
    if (moving) invalidate();
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const obj = e.object;
    if (!(obj instanceof THREE.Mesh)) return;

    const layerId = (obj.userData.__layerId as LayerId) || "framing";
    const partId = (obj.userData.__partId as string) || "";
    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3();
    box.getSize(size);

    onSelectPart({
      meshName: obj.name || "structural_member",
      partId,
      layerId,
      label: (obj.name || "Building Component").replace(/_/g, " "),
      dimensionsText: `${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)} m`,
    });
  };

  return (
    <primitive
      object={rootGroup}
      onClick={handleClick}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (e.object instanceof THREE.Mesh) {
          onHoverMesh(e.object.name || null);
          document.body.style.cursor = "pointer";
        }
      }}
      onPointerOut={() => {
        onHoverMesh(null);
        document.body.style.cursor = "auto";
      }}
    />
  );
}
