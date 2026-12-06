"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import type { LayerId } from "@/types/project";
import {
  getExplodeOffset,
  ViewMode,
  XRAY_TRANSLUCENT_LAYERS,
} from "@/lib/modelUtils";

export interface ModelPartSelectionEvent {
  meshName: string;
  partId: string;
  layerId: LayerId;
  label: string;
  dimensionsText: string;
}

interface ProceduralModelProps {
  visibleLayers: Record<string, boolean>;
  viewMode: ViewMode;
  selectedPartId: string | null;
  selectedMeshName: string | null;
  hoveredMeshName: string | null;
  onSelectPart: (part: ModelPartSelectionEvent) => void;
  onHoverMesh: (meshName: string | null) => void;
}

/**
 * Animated layer container that smoothly transitions to exploded offsets.
 */
function AnimatedLayerGroup({
  layerId,
  visible,
  viewMode,
  children,
}: {
  layerId: LayerId;
  visible: boolean;
  viewMode: ViewMode;
  children: React.ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const targetOffset = useMemo(
    () => (viewMode === "exploded" ? getExplodeOffset(layerId) : [0, 0, 0]),
    [layerId, viewMode]
  );

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const speed = Math.min(1, delta * 7.5);
    groupRef.current.position.x = THREE.MathUtils.lerp(
      groupRef.current.position.x,
      targetOffset[0],
      speed
    );
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetOffset[1],
      speed
    );
    groupRef.current.position.z = THREE.MathUtils.lerp(
      groupRef.current.position.z,
      targetOffset[2],
      speed
    );
  });

  return (
    <group ref={groupRef} name={`${layerId}_group`} visible={visible}>
      {children}
    </group>
  );
}

interface PartBoxProps {
  name: string;
  partId: string;
  layerId: LayerId;
  label: string;
  dimensionsText: string;
  position: [number, number, number];
  size: [number, number, number];
  rotation?: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  viewMode: ViewMode;
  selectedPartId: string | null;
  selectedMeshName: string | null;
  hoveredMeshName: string | null;
  onSelectPart: (part: ModelPartSelectionEvent) => void;
  onHoverMesh: (meshName: string | null) => void;
}

function PartBox({
  name,
  partId,
  layerId,
  label,
  dimensionsText,
  position,
  size,
  rotation = [0, 0, 0],
  color,
  roughness = 0.78,
  metalness = 0.05,
  emissive,
  emissiveIntensity = 0,
  opacity = 1,
  viewMode,
  selectedPartId,
  selectedMeshName,
  hoveredMeshName,
  onSelectPart,
  onHoverMesh,
}: PartBoxProps) {
  const isSelected =
    selectedMeshName === name ||
    (selectedPartId !== null &&
      selectedPartId.toUpperCase() === partId.toUpperCase());
  const isHovered = hoveredMeshName === name;

  const isXrayGhost =
    viewMode === "xray" && XRAY_TRANSLUCENT_LAYERS.has(layerId);

  const effectiveOpacity = isXrayGhost
    ? isSelected
      ? 0.65
      : 0.16
    : opacity;
  const transparent = effectiveOpacity < 0.99;

  const finalColor = isSelected
    ? "#f97316"
    : isHovered
      ? "#fb923c"
      : color;

  const finalEmissive = isSelected
    ? "#ea580c"
    : isHovered
      ? "#f97316"
      : emissive || "#000000";

  const finalEmissiveIntensity = isSelected
    ? 0.42
    : isHovered
      ? 0.22
      : emissiveIntensity;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelectPart({
      meshName: name,
      partId,
      layerId,
      label,
      dimensionsText,
    });
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHoverMesh(name);
    document.body.style.cursor = "pointer";
  };

  const handlePointerOut = () => {
    onHoverMesh(null);
    document.body.style.cursor = "auto";
  };

  return (
    <mesh
      name={name}
      position={position}
      rotation={rotation}
      castShadow={!isXrayGhost}
      receiveShadow={!isXrayGhost}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={finalColor}
        roughness={roughness}
        metalness={metalness}
        emissive={finalEmissive}
        emissiveIntensity={finalEmissiveIntensity}
        transparent={transparent}
        opacity={effectiveOpacity}
        depthWrite={!isXrayGhost}
      />
    </mesh>
  );
}

interface PartCylinderProps {
  name: string;
  partId: string;
  layerId: LayerId;
  label: string;
  dimensionsText: string;
  position: [number, number, number];
  args: [number, number, number, number?];
  rotation?: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
  viewMode: ViewMode;
  selectedPartId: string | null;
  selectedMeshName: string | null;
  hoveredMeshName: string | null;
  onSelectPart: (part: ModelPartSelectionEvent) => void;
  onHoverMesh: (meshName: string | null) => void;
}

function PartCylinder({
  name,
  partId,
  layerId,
  label,
  dimensionsText,
  position,
  args,
  rotation = [0, 0, 0],
  color,
  roughness = 0.45,
  metalness = 0.65,
  viewMode,
  selectedPartId,
  selectedMeshName,
  hoveredMeshName,
  onSelectPart,
  onHoverMesh,
}: PartCylinderProps) {
  const isSelected =
    selectedMeshName === name ||
    (selectedPartId !== null &&
      selectedPartId.toUpperCase() === partId.toUpperCase());
  const isHovered = hoveredMeshName === name;
  const isXrayGhost =
    viewMode === "xray" && XRAY_TRANSLUCENT_LAYERS.has(layerId);

  return (
    <mesh
      name={name}
      position={position}
      rotation={rotation}
      castShadow={!isXrayGhost}
      receiveShadow={!isXrayGhost}
      onClick={(e) => {
        e.stopPropagation();
        onSelectPart({
          meshName: name,
          partId,
          layerId,
          label,
          dimensionsText,
        });
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverMesh(name);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        onHoverMesh(null);
        document.body.style.cursor = "auto";
      }}
    >
      <cylinderGeometry args={args} />
      <meshStandardMaterial
        color={isSelected ? "#f97316" : isHovered ? "#fb923c" : color}
        roughness={roughness}
        metalness={metalness}
        emissive={isSelected ? "#ea580c" : isHovered ? "#f97316" : "#000000"}
        emissiveIntensity={isSelected ? 0.42 : isHovered ? 0.22 : 0}
        transparent={isXrayGhost}
        opacity={isXrayGhost ? 0.16 : 1}
        depthWrite={!isXrayGhost}
      />
    </mesh>
  );
}

/**
 * Dimensionally accurate procedural 8' x 8' Mojave Micro-Shelter (1 unit = 1 foot).
 * Every mesh follows strict `<layer>_<PART-ID>_<detail>` naming for BOM synchronization.
 */
export function DesertMicroShelterModel({
  visibleLayers,
  viewMode,
  selectedPartId,
  selectedMeshName,
  hoveredMeshName,
  onSelectPart,
  onHoverMesh,
}: ProceduralModelProps) {
  const common = {
    viewMode,
    selectedPartId,
    selectedMeshName,
    hoveredMeshName,
    onSelectPart,
    onHoverMesh,
  };

  // Architectural constants (feet)
  const floorTopY = 1.66; // 0.67 pier + 0.18 base + 0.29 skid + 0.46 joist + 0.0625 subfloor
  const frontWallH = 7.45; // top of double plate at y = 9.11
  const rearWallH = 6.15; // top of double plate at y = 7.81
  const wallDepth = 0.292; // 3.5" nominal 2x4
  const studWidth = 0.125; // 1.5" nominal 2x4
  const slopeAngle = Math.atan2(frontWallH - rearWallH, 8.0); // ~9.2 deg shed slope
  const roofSlopeMidY = floorTopY + (frontWallH + rearWallH) / 2 + 0.25;

  // Height of wall at any Z (-4..+4)
  const wallHeightAtZ = (z: number) => {
    const t = (z + 4) / 8; // 0 at rear (-4), 1 at front (+4)
    return rearWallH + t * (frontWallH - rearWallH);
  };

  // Pier positions (4 corners)
  const pierCoords: [string, number, number][] = [
    ["fl", -3.45, 3.45],
    ["fr", 3.45, 3.45],
    ["bl", -3.45, -3.45],
    ["br", 3.45, -3.45],
  ];

  // Joist X positions (16" OC across 8 ft)
  const joistXs = [-3.93, -2.67, -1.33, 0, 1.33, 2.67, 3.93];

  // Front wall studs (door RO from x = -1.4 to +1.4, height = 6.67 ft)
  const frontStudXs = [-3.93, -2.67, -1.48, 1.48, 2.67, 3.93];

  // Rear wall studs (full 16" OC)
  const rearStudXs = [-3.93, -2.67, -1.33, 0, 1.33, 2.67, 3.93];

  // Side wall stud Z positions
  const leftStudZs = [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6];
  // Right wall has 36"x24" awning window RO from z = -1.5 to +1.5, y = floorTopY + 3.2 to floorTopY + 5.2
  const rightFullStudZs = [-3.6, -2.4, -1.56, 1.56, 2.4, 3.6];

  // Corrugated roof panels (5 panels spanning 9.0 ft width)
  const roofPanelXs = [-3.6, -1.8, 0, 1.8, 3.6];

  // Vertical cedar boards & battens helper
  const boardPositionsFull = [-3.6, -2.8, -2.0, -1.2, -0.4, 0.4, 1.2, 2.0, 2.8, 3.6];
  const battenPositionsFull = [-3.98, -3.2, -2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4, 3.2, 3.98];

  return (
    <group name="desert_micro_shelter_root">
      {/* ================================================================= */}
      {/* LAYER 1: FOUNDATION                                               */}
      {/* ================================================================= */}
      <AnimatedLayerGroup
        layerId="foundation"
        visible={visibleLayers.foundation !== false}
        viewMode={viewMode}
      >
        {pierCoords.map(([tag, px, pz]) => (
          <React.Fragment key={tag}>
            {/* Precast Concrete Pier */}
            <PartBox
              {...common}
              name={`foundation_FND-01_pier_${tag}`}
              partId="FND-01"
              layerId="foundation"
              label={`Concrete Deck Pier (${tag.toUpperCase()})`}
              dimensionsText='11" × 11" × 8"'
              position={[px, 0.34, pz]}
              size={[0.92, 0.68, 0.92]}
              color="#8c8881"
              roughness={0.92}
            />
            {/* Galvanized ABU44Z Post Base */}
            <PartBox
              {...common}
              name={`foundation_FND-02_postbase_${tag}`}
              partId="FND-02"
              layerId="foundation"
              label={`ABU44Z Post Base (${tag.toUpperCase()})`}
              dimensionsText='4×4 Galvanized Steel'
              position={[px, 0.78, pz]}
              size={[0.38, 0.22, 0.38]}
              color="#94a3b8"
              metalness={0.75}
              roughness={0.35}
            />
          </React.Fragment>
        ))}

        {/* Two PT 4x4 Skid Beams along Z */}
        {[-3.45, 3.45].map((sx, i) => (
          <PartBox
            {...common}
            key={`skid-${i}`}
            name={`foundation_FND-03_skid_${i === 0 ? "left" : "right"}`}
            partId="FND-03"
            layerId="foundation"
            label={`PT 4×4 Skid Beam (${i === 0 ? "West" : "East"})`}
            dimensionsText='3.5" × 3.5" × 96"'
            position={[sx, 0.99, 0]}
            size={[0.292, 0.292, 8.0]}
            color="#6f624c"
            roughness={0.86}
          />
        ))}

        {/* PT 2x6 Rim Joists (Front & Rear) */}
        {[3.9375, -3.9375].map((rz, i) => (
          <PartBox
            {...common}
            key={`rim-${i}`}
            name={`foundation_FND-05_rim_joist_${i === 0 ? "front" : "rear"}`}
            partId="FND-05"
            layerId="foundation"
            label={`PT 2×6 Rim Joist (${i === 0 ? "Front" : "Rear"})`}
            dimensionsText='1.5" × 5.5" × 96"'
            position={[0, 1.37, rz]}
            size={[8.0, 0.458, 0.125]}
            color="#7a6b52"
            roughness={0.85}
          />
        ))}

        {/* 7 PT 2x6 Floor Joists @ 16" OC */}
        {joistXs.map((jx, i) => (
          <PartBox
            {...common}
            key={`joist-${i}`}
            name={`foundation_FND-04_joist_0${i + 1}`}
            partId="FND-04"
            layerId="foundation"
            label={`PT 2×6 Floor Joist #${i + 1}`}
            dimensionsText='1.5" × 5.5" × 93"'
            position={[jx, 1.37, 0]}
            size={[0.125, 0.458, 7.75]}
            color="#85755a"
            roughness={0.84}
          />
        ))}
      </AnimatedLayerGroup>

      {/* ================================================================= */}
      {/* LAYER 2: FRAMING                                                  */}
      {/* ================================================================= */}
      <AnimatedLayerGroup
        layerId="framing"
        visible={visibleLayers.framing !== false}
        viewMode={viewMode}
      >
        {/* Bottom Plates (Front left/right of door, Rear, Left, Right) */}
        <PartBox
          {...common}
          name="framing_FRM-01_plate_bottom_front_l"
          partId="FRM-01"
          layerId="framing"
          label="Front Bottom Plate (Left)"
          dimensionsText='2×4 × 31"'
          position={[-2.7, floorTopY + 0.0625, 3.854]}
          size={[2.6, 0.125, wallDepth]}
          color="#d4a36a"
        />
        <PartBox
          {...common}
          name="framing_FRM-01_plate_bottom_front_r"
          partId="FRM-01"
          layerId="framing"
          label="Front Bottom Plate (Right)"
          dimensionsText='2×4 × 31"'
          position={[2.7, floorTopY + 0.0625, 3.854]}
          size={[2.6, 0.125, wallDepth]}
          color="#d4a36a"
        />
        <PartBox
          {...common}
          name="framing_FRM-01_plate_bottom_rear"
          partId="FRM-01"
          layerId="framing"
          label="Rear Bottom Plate"
          dimensionsText='2×4 × 96"'
          position={[0, floorTopY + 0.0625, -3.854]}
          size={[8.0, 0.125, wallDepth]}
          color="#d4a36a"
        />
        <PartBox
          {...common}
          name="framing_FRM-01_plate_bottom_left"
          partId="FRM-01"
          layerId="framing"
          label="West Bottom Plate"
          dimensionsText='2×4 × 89"'
          position={[-3.854, floorTopY + 0.0625, 0]}
          size={[wallDepth, 0.125, 7.42]}
          color="#d4a36a"
        />
        <PartBox
          {...common}
          name="framing_FRM-01_plate_bottom_right"
          partId="FRM-01"
          layerId="framing"
          label="East Bottom Plate"
          dimensionsText='2×4 × 89"'
          position={[3.854, floorTopY + 0.0625, 0]}
          size={[wallDepth, 0.125, 7.42]}
          color="#d4a36a"
        />

        {/* Double Top Plates */}
        <PartBox
          {...common}
          name="framing_FRM-01_plate_top_front"
          partId="FRM-01"
          layerId="framing"
          label="Front Double Top Plate"
          dimensionsText='(2) 2×4 × 96"'
          position={[0, floorTopY + frontWallH - 0.125, 3.854]}
          size={[8.0, 0.25, wallDepth]}
          color="#cc985e"
        />
        <PartBox
          {...common}
          name="framing_FRM-01_plate_top_rear"
          partId="FRM-01"
          layerId="framing"
          label="Rear Double Top Plate"
          dimensionsText='(2) 2×4 × 96"'
          position={[0, floorTopY + rearWallH - 0.125, -3.854]}
          size={[8.0, 0.25, wallDepth]}
          color="#cc985e"
        />
        {/* Raked Side Top Plates */}
        {[-3.854, 3.854].map((sx, i) => (
          <PartBox
            {...common}
            key={`side-top-plate-${i}`}
            name={`framing_FRM-01_plate_top_${i === 0 ? "left" : "right"}`}
            partId="FRM-01"
            layerId="framing"
            label={`${i === 0 ? "West" : "East"} Raked Double Top Plate`}
            dimensionsText='(2) 2×4 × 91" (sloped)'
            position={[
              sx,
              floorTopY + (frontWallH + rearWallH) / 2 - 0.125,
              0,
            ]}
            rotation={[-slopeAngle, 0, 0]}
            size={[wallDepth, 0.25, 7.55]}
            color="#cc985e"
          />
        ))}

        {/* Front Wall Studs */}
        {frontStudXs.map((fx, i) => {
          const h = frontWallH - 0.375;
          return (
            <PartBox
              {...common}
              key={`fstud-${i}`}
              name={`framing_FRM-02_stud_front_0${i + 1}`}
              partId="FRM-02"
              layerId="framing"
              label={`Front Wall Stud #${i + 1}`}
              dimensionsText='2×4 × 85"'
              position={[fx, floorTopY + 0.125 + h / 2, 3.854]}
              size={[studWidth, h, wallDepth]}
              color="#dead73"
            />
          );
        })}

        {/* Front Door Jack Studs + Doubled 2x6 Header */}
        {[-1.35, 1.35].map((jx, i) => (
          <PartBox
            {...common}
            key={`djack-${i}`}
            name={`framing_FRM-02_jack_door_${i === 0 ? "l" : "r"}`}
            partId="FRM-02"
            layerId="framing"
            label={`Door Trimmer / Jack Stud (${i === 0 ? "L" : "R"})`}
            dimensionsText='2×4 × 80"'
            position={[jx, floorTopY + 3.33, 3.854]}
            size={[studWidth, 6.66, wallDepth]}
            color="#d8a66b"
          />
        ))}
        <PartBox
          {...common}
          name="framing_FRM-03_header_door"
          partId="FRM-03"
          layerId="framing"
          label="Front Door Doubled 2×6 Header"
          dimensionsText='(2) 2×6 × 36"'
          position={[0, floorTopY + 6.9, 3.854]}
          size={[2.86, 0.458, wallDepth]}
          color="#c88d4b"
        />

        {/* Rear Wall Studs */}
        {rearStudXs.map((rx, i) => {
          const h = rearWallH - 0.375;
          return (
            <PartBox
              {...common}
              key={`rstud-${i}`}
              name={`framing_FRM-02_stud_rear_0${i + 1}`}
              partId="FRM-02"
              layerId="framing"
              label={`Rear Wall Stud #${i + 1}`}
              dimensionsText='2×4 × 70"'
              position={[rx, floorTopY + 0.125 + h / 2, -3.854]}
              size={[studWidth, h, wallDepth]}
              color="#dead73"
            />
          );
        })}

        {/* Left (West) Raked Wall Studs */}
        {leftStudZs.map((lz, i) => {
          const h = wallHeightAtZ(lz) - 0.38;
          return (
            <PartBox
              {...common}
              key={`lstud-${i}`}
              name={`framing_FRM-02_stud_left_0${i + 1}`}
              partId="FRM-02"
              layerId="framing"
              label={`West Raked Stud #${i + 1}`}
              dimensionsText={`2×4 × ${Math.round(h * 12)}" (bevel cut)`}
              position={[-3.854, floorTopY + 0.125 + h / 2, lz]}
              size={[wallDepth, h, studWidth]}
              color="#dead73"
            />
          );
        })}

        {/* Right (East) Raked Wall Studs + Window RO */}
        {rightFullStudZs.map((rz, i) => {
          const h = wallHeightAtZ(rz) - 0.38;
          return (
            <PartBox
              {...common}
              key={`restud-${i}`}
              name={`framing_FRM-02_stud_right_0${i + 1}`}
              partId="FRM-02"
              layerId="framing"
              label={`East Raked Stud #${i + 1}`}
              dimensionsText={`2×4 × ${Math.round(h * 12)}"`}
              position={[3.854, floorTopY + 0.125 + h / 2, rz]}
              size={[wallDepth, h, studWidth]}
              color="#dead73"
            />
          );
        })}
        {/* Window Header, Sill & Cripples */}
        <PartBox
          {...common}
          name="framing_FRM-03_header_window"
          partId="FRM-03"
          layerId="framing"
          label="Awning Window Doubled 2×6 Header"
          dimensionsText='(2) 2×6 × 40"'
          position={[3.854, floorTopY + 5.45, 0]}
          size={[wallDepth, 0.458, 3.25]}
          color="#c88d4b"
        />
        <PartBox
          {...common}
          name="framing_FRM-02_sill_window"
          partId="FRM-02"
          layerId="framing"
          label="Awning Window Rough Sill"
          dimensionsText='2×4 × 36"'
          position={[3.854, floorTopY + 3.15, 0]}
          size={[wallDepth, 0.125, 3.05]}
          color="#d8a66b"
        />
        {[-0.75, 0.75].map((cz, i) => (
          <PartBox
            {...common}
            key={`wcrip-${i}`}
            name={`framing_FRM-02_cripple_window_0${i + 1}`}
            partId="FRM-02"
            layerId="framing"
            label={`Window Lower Cripple Stud #${i + 1}`}
            dimensionsText='2×4 × 36"'
            position={[3.854, floorTopY + 1.62, cz]}
            size={[wallDepth, 2.95, studWidth]}
            color="#dead73"
          />
        ))}

        {/* 7 Sloped 2x6 Shed Roof Rafters @ 16" OC */}
        {joistXs.map((rx, i) => (
          <PartBox
            {...common}
            key={`rafter-${i}`}
            name={`framing_FRM-04_rafter_0${i + 1}`}
            partId="FRM-04"
            layerId="framing"
            label={`Sloped 2×6 Shed Rafter #${i + 1}`}
            dimensionsText='2×6 × 118" (10.6° birdsmouth)'
            position={[rx, roofSlopeMidY, 0.1]}
            rotation={[-slopeAngle, 0, 0]}
            size={[0.125, 0.458, 9.9]}
            color="#c99357"
          />
        ))}

        {/* Front & Rear 2x6 Sub-Fascia */}
        <PartBox
          {...common}
          name="framing_FRM-05_fascia_front"
          partId="FRM-05"
          layerId="framing"
          label="Front 2×6 Sub-Fascia"
          dimensionsText='2×6 × 108"'
          position={[0, roofSlopeMidY + Math.sin(slopeAngle) * 4.95, 5.02]}
          size={[8.8, 0.48, 0.125]}
          color="#be884c"
        />
        <PartBox
          {...common}
          name="framing_FRM-05_fascia_rear"
          partId="FRM-05"
          layerId="framing"
          label="Rear 2×6 Sub-Fascia"
          dimensionsText='2×6 × 108"'
          position={[0, roofSlopeMidY - Math.sin(slopeAngle) * 4.95, -4.82]}
          size={[8.8, 0.48, 0.125]}
          color="#be884c"
        />
      </AnimatedLayerGroup>

      {/* ================================================================= */}
      {/* LAYER 3: SHEATHING                                                */}
      {/* ================================================================= */}
      <AnimatedLayerGroup
        layerId="sheathing"
        visible={visibleLayers.sheathing !== false}
        viewMode={viewMode}
      >
        {/* Two 4x8 3/4" OSB Subfloor Panels */}
        {[-2.0, 2.0].map((sz, i) => (
          <PartBox
            {...common}
            key={`subfloor-${i}`}
            name={`sheathing_SHT-01_subfloor_0${i + 1}`}
            partId="SHT-01"
            layerId="sheathing"
            label={`3/4" T&G OSB Subfloor Sheet #${i + 1}`}
            dimensionsText='48" × 96" × 3/4"'
            position={[0, 1.63, sz]}
            size={[8.0, 0.0625, 3.98]}
            color="#b8985c"
            roughness={0.88}
          />
        ))}

        {/* Rear Wall CDX Sheathing */}
        <PartBox
          {...common}
          name="sheathing_SHT-02_wall_rear"
          partId="SHT-02"
          layerId="sheathing"
          label="Rear 1/2&quot; CDX Shear Wall"
          dimensionsText='96" × 74" × 1/2"'
          position={[0, floorTopY + rearWallH / 2, -4.03]}
          size={[8.06, rearWallH + 0.1, 0.045]}
          color="#cba76c"
        />

        {/* Front Wall CDX Sheathing (3 panels around door RO) */}
        <PartBox
          {...common}
          name="sheathing_SHT-02_wall_front_left"
          partId="SHT-02"
          layerId="sheathing"
          label="Front CDX Shear Panel (Left)"
          dimensionsText='32" × 90" × 1/2"'
          position={[-2.7, floorTopY + frontWallH / 2, 4.03]}
          size={[2.66, frontWallH + 0.1, 0.045]}
          color="#cba76c"
        />
        <PartBox
          {...common}
          name="sheathing_SHT-02_wall_front_right"
          partId="SHT-02"
          layerId="sheathing"
          label="Front CDX Shear Panel (Right)"
          dimensionsText='32" × 90" × 1/2"'
          position={[2.7, floorTopY + frontWallH / 2, 4.03]}
          size={[2.66, frontWallH + 0.1, 0.045]}
          color="#cba76c"
        />
        <PartBox
          {...common}
          name="sheathing_SHT-02_wall_front_transom"
          partId="SHT-02"
          layerId="sheathing"
          label="Front CDX Transom Panel"
          dimensionsText='33" × 10" × 1/2"'
          position={[0, floorTopY + 7.05, 4.03]}
          size={[2.76, 0.85, 0.045]}
          color="#cba76c"
        />

        {/* West Wall CDX Sheathing */}
        <PartBox
          {...common}
          name="sheathing_SHT-02_wall_left"
          partId="SHT-02"
          layerId="sheathing"
          label="West 1/2&quot; CDX Shear Wall"
          dimensionsText='96" × 82" avg × 1/2"'
          position={[-4.03, floorTopY + (frontWallH + rearWallH) / 4, 0]}
          size={[0.045, rearWallH + 0.6, 8.04]}
          color="#cba76c"
        />

        {/* East Wall CDX Sheathing (4 segments around awning window RO) */}
        <PartBox
          {...common}
          name="sheathing_SHT-02_wall_right_rear"
          partId="SHT-02"
          layerId="sheathing"
          label="East CDX Shear Panel (Rear)"
          dimensionsText='30" × 78" × 1/2"'
          position={[4.03, floorTopY + rearWallH / 2 + 0.15, -2.77]}
          size={[0.045, rearWallH + 0.25, 2.5]}
          color="#cba76c"
        />
        <PartBox
          {...common}
          name="sheathing_SHT-02_wall_right_front"
          partId="SHT-02"
          layerId="sheathing"
          label="East CDX Shear Panel (Front)"
          dimensionsText='30" × 88" × 1/2"'
          position={[4.03, floorTopY + frontWallH / 2 - 0.15, 2.77]}
          size={[0.045, frontWallH - 0.25, 2.5]}
          color="#cba76c"
        />
        <PartBox
          {...common}
          name="sheathing_SHT-02_wall_right_below"
          partId="SHT-02"
          layerId="sheathing"
          label="East CDX Below-Window Panel"
          dimensionsText='36" × 38" × 1/2"'
          position={[4.03, floorTopY + 1.58, 0]}
          size={[0.045, 3.16, 3.08]}
          color="#cba76c"
        />
        <PartBox
          {...common}
          name="sheathing_SHT-02_wall_right_above"
          partId="SHT-02"
          layerId="sheathing"
          label="East CDX Above-Window Panel"
          dimensionsText='36" × 18" × 1/2"'
          position={[4.03, floorTopY + 6.02, 0]}
          size={[0.045, 1.55, 3.08]}
          color="#cba76c"
        />

        {/* Roof Deck CDX Sheathing */}
        <PartBox
          {...common}
          name="sheathing_SHT-03_roof_deck"
          partId="SHT-03"
          layerId="sheathing"
          label='1/2" CDX Structural Roof Deck'
          dimensionsText='108" × 120" × 1/2"'
          position={[0, roofSlopeMidY + 0.26, 0.1]}
          rotation={[-slopeAngle, 0, 0]}
          size={[9.0, 0.05, 10.05]}
          color="#d2b073"
        />
      </AnimatedLayerGroup>

      {/* ================================================================= */}
      {/* LAYER 4: SIDING / ENVELOPE                                        */}
      {/* ================================================================= */}
      <AnimatedLayerGroup
        layerId="siding"
        visible={visibleLayers.siding !== false}
        viewMode={viewMode}
      >
        {/* Rear Wall Vertical Cedar Boards & Battens */}
        {boardPositionsFull.map((bx, i) => (
          <PartBox
            {...common}
            key={`sid-rear-b-${i}`}
            name={`siding_SID-01_board_rear_0${i + 1}`}
            partId="SID-01"
            layerId="siding"
            label={`Rear Cedar 1×8 Siding Board #${i + 1}`}
            dimensionsText='1×8 × 80" Western Red Cedar'
            position={[bx, floorTopY + rearWallH / 2 - 0.1, -4.09]}
            size={[0.74, rearWallH + 0.35, 0.065]}
            color={i % 2 === 0 ? "#9c5634" : "#8f4e2f"}
            roughness={0.86}
          />
        ))}
        {battenPositionsFull.map((bx, i) => (
          <PartBox
            {...common}
            key={`sid-rear-bat-${i}`}
            name={`siding_SID-02_batten_rear_0${i + 1}`}
            partId="SID-02"
            layerId="siding"
            label={`Rear Cedar 1×3 Batten #${i + 1}`}
            dimensionsText='1×3 × 80" Western Red Cedar'
            position={[bx, floorTopY + rearWallH / 2 - 0.1, -4.14]}
            size={[0.16, rearWallH + 0.35, 0.055]}
            color="#7d4124"
            roughness={0.88}
          />
        ))}

        {/* Front Wall Cedar Boards (Left & Right of door + transom) */}
        {[-3.6, -2.8, -2.0, 2.0, 2.8, 3.6].map((bx, i) => (
          <PartBox
            {...common}
            key={`sid-front-b-${i}`}
            name={`siding_SID-01_board_front_0${i + 1}`}
            partId="SID-01"
            layerId="siding"
            label={`Front Cedar 1×8 Siding Board #${i + 1}`}
            dimensionsText='1×8 × 94" Western Red Cedar'
            position={[bx, floorTopY + frontWallH / 2 - 0.05, 4.09]}
            size={[0.74, frontWallH + 0.3, 0.065]}
            color={i % 2 === 0 ? "#9c5634" : "#8f4e2f"}
          />
        ))}
        <PartBox
          {...common}
          name="siding_SID-01_board_front_transom"
          partId="SID-01"
          layerId="siding"
          label="Front Above-Door Cedar Cladding"
          dimensionsText='36" × 12" Western Red Cedar'
          position={[0, floorTopY + 7.05, 4.09]}
          size={[2.95, 0.9, 0.065]}
          color="#965231"
        />
        {[-3.98, -3.2, -2.4, -1.52, 1.52, 2.4, 3.2, 3.98].map((bx, i) => (
          <PartBox
            {...common}
            key={`sid-front-bat-${i}`}
            name={`siding_SID-02_batten_front_0${i + 1}`}
            partId="SID-02"
            layerId="siding"
            label={`Front Cedar 1×3 Batten #${i + 1}`}
            dimensionsText='1×3 × 94" Western Red Cedar'
            position={[bx, floorTopY + frontWallH / 2 - 0.05, 4.14]}
            size={[0.16, frontWallH + 0.3, 0.055]}
            color="#7d4124"
          />
        ))}

        {/* West Wall Vertical Cedar Boards & Battens (stepped to roof slope) */}
        {boardPositionsFull.map((bz, i) => {
          const h = wallHeightAtZ(bz) + 0.2;
          return (
            <PartBox
              {...common}
              key={`sid-west-b-${i}`}
              name={`siding_SID-01_board_west_0${i + 1}`}
              partId="SID-01"
              layerId="siding"
              label={`West Cedar 1×8 Siding Board #${i + 1}`}
              dimensionsText={`1×8 × ${Math.round(h * 12)}" Cedar`}
              position={[-4.09, floorTopY + h / 2 - 0.15, bz]}
              size={[0.065, h, 0.74]}
              color={i % 2 === 0 ? "#9c5634" : "#8f4e2f"}
            />
          );
        })}
        {battenPositionsFull.map((bz, i) => {
          const h = wallHeightAtZ(bz) + 0.2;
          return (
            <PartBox
              {...common}
              key={`sid-west-bat-${i}`}
              name={`siding_SID-02_batten_west_0${i + 1}`}
              partId="SID-02"
              layerId="siding"
              label={`West Cedar 1×3 Batten #${i + 1}`}
              dimensionsText={`1×3 × ${Math.round(h * 12)}" Cedar`}
              position={[-4.14, floorTopY + h / 2 - 0.15, bz]}
              size={[0.055, h, 0.16]}
              color="#7d4124"
            />
          );
        })}

        {/* East Wall Cedar Boards (around 36"x24" awning window) */}
        {[-3.6, -2.8, -2.0, 2.0, 2.8, 3.6].map((bz, i) => {
          const h = wallHeightAtZ(bz) + 0.2;
          return (
            <PartBox
              {...common}
              key={`sid-east-b-${i}`}
              name={`siding_SID-01_board_east_0${i + 1}`}
              partId="SID-01"
              layerId="siding"
              label={`East Cedar 1×8 Siding Board #${i + 1}`}
              dimensionsText={`1×8 × ${Math.round(h * 12)}" Cedar`}
              position={[4.09, floorTopY + h / 2 - 0.15, bz]}
              size={[0.065, h, 0.74]}
              color={i % 2 === 0 ? "#9c5634" : "#8f4e2f"}
            />
          );
        })}
        {/* East cladding below & above window */}
        <PartBox
          {...common}
          name="siding_SID-01_board_east_below_win"
          partId="SID-01"
          layerId="siding"
          label="East Below-Window Cedar Cladding"
          dimensionsText='36" × 38" Cedar'
          position={[4.09, floorTopY + 1.5, 0]}
          size={[0.065, 3.3, 3.1]}
          color="#965231"
        />
        <PartBox
          {...common}
          name="siding_SID-01_board_east_above_win"
          partId="SID-01"
          layerId="siding"
          label="East Above-Window Cedar Cladding"
          dimensionsText='36" × 20" Cedar'
          position={[4.09, floorTopY + 6.08, 0]}
          size={[0.065, 1.68, 3.1]}
          color="#965231"
        />
        {[-3.98, -3.2, -2.4, -1.56, 1.56, 2.4, 3.2, 3.98].map((bz, i) => {
          const h = wallHeightAtZ(bz) + 0.2;
          return (
            <PartBox
              {...common}
              key={`sid-east-bat-${i}`}
              name={`siding_SID-02_batten_east_0${i + 1}`}
              partId="SID-02"
              layerId="siding"
              label={`East Cedar 1×3 Batten #${i + 1}`}
              dimensionsText={`1×3 × ${Math.round(h * 12)}" Cedar`}
              position={[4.14, floorTopY + h / 2 - 0.15, bz]}
              size={[0.055, h, 0.16]}
              color="#7d4124"
            />
          );
        })}

        {/* Custom Cedar Plank Entry Door */}
        <PartBox
          {...common}
          name="siding_SID-03_entry_door"
          partId="SID-03"
          layerId="siding"
          label="Z-Braced Cedar Plank Entry Door"
          dimensionsText='32" × 80" × 1-3/4"'
          position={[0, floorTopY + 3.32, 3.96]}
          size={[2.68, 6.62, 0.15]}
          color="#7c3e20"
          roughness={0.8}
        />
        {/* Door Strap Hinges & Pull Handle */}
        <PartBox
          {...common}
          name="siding_SID-03_door_hinge_top"
          partId="SID-03"
          layerId="siding"
          label="Heavy Galvanized Door Strap Hinge"
          dimensionsText='14" Black Oxide Strap'
          position={[-0.95, floorTopY + 5.6, 4.06]}
          size={[0.85, 0.14, 0.04]}
          color="#1e293b"
          metalness={0.8}
          roughness={0.35}
        />
        <PartBox
          {...common}
          name="siding_SID-03_door_hinge_bottom"
          partId="SID-03"
          layerId="siding"
          label="Heavy Galvanized Door Strap Hinge"
          dimensionsText='14" Black Oxide Strap'
          position={[-0.95, floorTopY + 1.1, 4.06]}
          size={[0.85, 0.14, 0.04]}
          color="#1e293b"
          metalness={0.8}
          roughness={0.35}
        />
        <PartBox
          {...common}
          name="siding_SID-03_door_handle"
          partId="SID-03"
          layerId="siding"
          label="Exterior Lever Handle"
          dimensionsText='Matte Black Steel'
          position={[1.05, floorTopY + 3.15, 4.1]}
          size={[0.12, 0.45, 0.14]}
          color="#0f172a"
          metalness={0.85}
          roughness={0.25}
        />

        {/* East Wall Aluminum Awning Window */}
        <PartBox
          {...common}
          name="siding_SID-04_window_frame_top"
          partId="SID-04"
          layerId="siding"
          label="Anodized Aluminum Window Frame"
          dimensionsText='36" × 24" Dual-Pane Awning'
          position={[4.05, floorTopY + 5.18, 0]}
          size={[0.24, 0.14, 3.04]}
          color="#1e293b"
          metalness={0.7}
          roughness={0.35}
        />
        <PartBox
          {...common}
          name="siding_SID-04_window_frame_bottom"
          partId="SID-04"
          layerId="siding"
          label="Anodized Aluminum Window Sill"
          dimensionsText='36" × 24" Dual-Pane Awning'
          position={[4.05, floorTopY + 3.22, 0]}
          size={[0.24, 0.14, 3.04]}
          color="#1e293b"
          metalness={0.7}
          roughness={0.35}
        />
        {[-1.46, 1.46].map((wz, i) => (
          <PartBox
            {...common}
            key={`wframe-${i}`}
            name={`siding_SID-04_window_jamb_${i === 0 ? "rear" : "front"}`}
            partId="SID-04"
            layerId="siding"
            label="Aluminum Window Jamb"
            dimensionsText='24" Anodized Extrusion'
            position={[4.05, floorTopY + 4.2, wz]}
            size={[0.24, 2.02, 0.14]}
            color="#1e293b"
            metalness={0.7}
            roughness={0.35}
          />
        ))}
        {/* Awning Window Glazing (tilted slightly open) */}
        <PartBox
          {...common}
          name="siding_SID-04_window_glazing"
          partId="SID-04"
          layerId="siding"
          label="Dual-Pane Low-E Tempered Glass"
          dimensionsText='34" × 22" Tempered Glazing'
          position={[4.16, floorTopY + 4.18, 0]}
          rotation={[0, 0, 0.18]}
          size={[0.06, 1.86, 2.8]}
          color="#7dd3fc"
          metalness={0.2}
          roughness={0.08}
          opacity={0.42}
        />
      </AnimatedLayerGroup>

      {/* ================================================================= */}
      {/* LAYER 5: ROOFING                                                  */}
      {/* ================================================================= */}
      <AnimatedLayerGroup
        layerId="roofing"
        visible={visibleLayers.roofing !== false}
        viewMode={viewMode}
      >
        {/* High-Temp Peel & Stick Underlayment */}
        <PartBox
          {...common}
          name="roofing_ROF-01_underlayment"
          partId="ROF-01"
          layerId="roofing"
          label="High-Temp Self-Adhered Underlayment"
          dimensionsText='108" × 120" Modified Bitumen'
          position={[0, roofSlopeMidY + 0.305, 0.1]}
          rotation={[-slopeAngle, 0, 0]}
          size={[9.02, 0.025, 10.08]}
          color="#1e293b"
          roughness={0.95}
        />

        {/* Galvanized Drip Edge Flashing */}
        <PartBox
          {...common}
          name="roofing_ROF-02_drip_edge_front"
          partId="ROF-02"
          layerId="roofing"
          label="Front Galvanized Drip Edge"
          dimensionsText='10 ft L-Profile 26-ga'
          position={[0, roofSlopeMidY + 0.25 + Math.sin(slopeAngle) * 5.05, 5.13]}
          size={[9.12, 0.18, 0.05]}
          color="#64748b"
          metalness={0.7}
          roughness={0.35}
        />
        <PartBox
          {...common}
          name="roofing_ROF-02_drip_edge_rear"
          partId="ROF-02"
          layerId="roofing"
          label="Rear Eave Galvanized Drip Edge"
          dimensionsText='10 ft L-Profile 26-ga'
          position={[0, roofSlopeMidY + 0.25 - Math.sin(slopeAngle) * 5.05, -4.93]}
          size={[9.12, 0.18, 0.05]}
          color="#64748b"
          metalness={0.7}
          roughness={0.35}
        />

        {/* 5 Corrugated Matte Charcoal Galvalume Roof Panels + Raised Ribs */}
        {roofPanelXs.map((px, i) => (
          <group key={`roof-panel-${i}`}>
            <PartBox
              {...common}
              name={`roofing_ROF-03_metal_panel_0${i + 1}`}
              partId="ROF-03"
              layerId="roofing"
              label={`Corrugated Galvalume Panel #${i + 1}`}
              dimensionsText='26" × 120" 26-ga Matte Charcoal'
              position={[px, roofSlopeMidY + 0.35, 0.1]}
              rotation={[-slopeAngle, 0, 0]}
              size={[1.78, 0.04, 10.25]}
              color={i % 2 === 0 ? "#2d3748" : "#263040"}
              metalness={0.55}
              roughness={0.42}
            />
            {[-0.6, 0, 0.6].map((ribOffset, rIdx) => (
              <PartBox
                {...common}
                key={`rib-${i}-${rIdx}`}
                name={`roofing_ROF-03_rib_0${i + 1}_${rIdx + 1}`}
                partId="ROF-03"
                layerId="roofing"
                label={`Corrugated Galvalume Panel #${i + 1} (Rib)`}
                dimensionsText='26" × 120" Standing Rib'
                position={[px + ribOffset, roofSlopeMidY + 0.39, 0.1]}
                rotation={[-slopeAngle, 0, 0]}
                size={[0.09, 0.055, 10.25]}
                color="#374151"
                metalness={0.62}
                roughness={0.38}
              />
            ))}
          </group>
        ))}
      </AnimatedLayerGroup>

      {/* ================================================================= */}
      {/* LAYER 6: ELECTRICAL                                               */}
      {/* ================================================================= */}
      <AnimatedLayerGroup
        layerId="electrical"
        visible={visibleLayers.electrical !== false}
        viewMode={viewMode}
      >
        {/* Roof-Mounted 100W Monocrystalline Solar Panel */}
        <group
          position={[-1.4, roofSlopeMidY + 0.56, 0.2]}
          rotation={[-slopeAngle, 0, 0]}
        >
          {/* Aluminum Frame */}
          <PartBox
            {...common}
            name="electrical_ELC-01_solar_frame"
            partId="ELC-01"
            layerId="electrical"
            label="100W Solar Panel Aluminum Frame"
            dimensionsText='40" × 26" × 1.4"'
            position={[0, 0, 0]}
            size={[2.25, 0.1, 3.35]}
            color="#cbd5e1"
            metalness={0.8}
            roughness={0.3}
          />
          {/* Photovoltaic Glass Cells */}
          <PartBox
            {...common}
            name="electrical_ELC-01_solar_cells"
            partId="ELC-01"
            layerId="electrical"
            label="100W Monocrystalline Solar Array"
            dimensionsText='100W 12V Monocrystalline'
            position={[0, 0.04, 0]}
            size={[2.08, 0.05, 3.18]}
            color="#0f294a"
            metalness={0.45}
            roughness={0.15}
          />
        </group>

        {/* 1/2" Galvanized EMT Conduit Run (Roof -> Exterior West Wall -> Interior Entry) */}
        <PartCylinder
          {...common}
          name="electrical_ELC-02_emt_roof_run"
          partId="ELC-02"
          layerId="electrical"
          label='1/2" EMT Conduit (Roof Lateral)'
          dimensionsText='1/2" Galvanized EMT × 32"'
          position={[-2.9, roofSlopeMidY + 0.48, -0.3]}
          rotation={[0, 0, Math.PI / 2]}
          args={[0.045, 0.045, 2.7, 12]}
          color="#cbd5e1"
        />
        <PartCylinder
          {...common}
          name="electrical_ELC-02_emt_wall_drop"
          partId="ELC-02"
          layerId="electrical"
          label='1/2" EMT Conduit (Exterior Drop)'
          dimensionsText='1/2" Galvanized EMT × 54"'
          position={[-4.24, 6.75, -0.3]}
          args={[0.045, 0.045, 4.4, 12]}
          color="#cbd5e1"
        />
        <PartCylinder
          {...common}
          name="electrical_ELC-02_emt_entry_stub"
          partId="ELC-02"
          layerId="electrical"
          label='1/2" EMT Wall Entry Conduit'
          dimensionsText='1/2" Galvanized EMT Sleeve'
          position={[-3.95, 5.2, -0.3]}
          rotation={[0, 0, Math.PI / 2]}
          args={[0.045, 0.045, 0.72, 12]}
          color="#cbd5e1"
        />
        {/* Interior Vertical EMT Raceway */}
        <PartCylinder
          {...common}
          name="electrical_ELC-02_emt_interior_drop"
          partId="ELC-02"
          layerId="electrical"
          label='1/2" Interior Power Wall Raceway'
          dimensionsText='1/2" Galvanized EMT × 36"'
          position={[-3.58, 3.85, -0.3]}
          args={[0.04, 0.04, 2.75, 12]}
          color="#e2e8f0"
        />

        {/* 20A MPPT Solar Charge Controller (Interior West Wall) */}
        <PartBox
          {...common}
          name="electrical_ELC-03_mppt_controller"
          partId="ELC-03"
          layerId="electrical"
          label="20A MPPT Solar Charge Controller"
          dimensionsText='6" × 4" × 2" (w/ 15A PV Breaker)'
          position={[-3.52, 5.05, -0.3]}
          size={[0.18, 0.52, 0.42]}
          color="#0284c7"
          roughness={0.4}
          metalness={0.35}
        />

        {/* 12V 100Ah LiFePO4 Battery & Vent Box (Interior West Floor) */}
        <PartBox
          {...common}
          name="electrical_ELC-04_battery_box"
          partId="ELC-04"
          layerId="electrical"
          label="12V 100Ah LiFePO4 Battery Box"
          dimensionsText='13" × 7" × 9" ABS Strapped Box'
          position={[-3.22, floorTopY + 0.42, -0.3]}
          size={[0.68, 0.78, 1.15]}
          color="#1e293b"
          roughness={0.55}
          metalness={0.15}
        />
        <PartBox
          {...common}
          name="electrical_ELC-04_battery_lid"
          partId="ELC-04"
          layerId="electrical"
          label="LiFePO4 Battery Enclosure Lid"
          dimensionsText='13" × 7" Vented ABS Lid'
          position={[-3.22, floorTopY + 0.84, -0.3]}
          size={[0.72, 0.08, 1.19]}
          color="#eab308"
          roughness={0.45}
        />

        {/* 12V Warm-White LED Task Light Bar (Ceiling Center) */}
        <PartBox
          {...common}
          name="electrical_ELC-05_led_fixture"
          partId="ELC-05"
          layerId="electrical"
          label="12V Warm-White LED Task Light Bar"
          dimensionsText='24" Aluminum Channel (6W)'
          position={[0, roofSlopeMidY - 0.34, 0.2]}
          rotation={[-slopeAngle, 0, 0]}
          size={[2.1, 0.07, 0.14]}
          color="#fef08a"
          emissive="#fde047"
          emissiveIntensity={0.85}
          roughness={0.25}
        />
      </AnimatedLayerGroup>

      {/* ================================================================= */}
      {/* LAYER 7: PLUMBING (FREEZE-PROOF DRY WATER)                        */}
      {/* ================================================================= */}
      <AnimatedLayerGroup
        layerId="plumbing"
        visible={visibleLayers.plumbing !== false}
        viewMode={viewMode}
      >
        {/* 15-Gallon Potable Gravity Water Bay (Rear-Right Counter Cradle) */}
        <PartBox
          {...common}
          name="plumbing_PLM-01_water_bay"
          partId="PLM-01"
          layerId="plumbing"
          label="15-Gal Potable Gravity Water Bay"
          dimensionsText='15" × 11" × 20" BPA-Free HDPE'
          position={[2.55, floorTopY + 3.52, -2.92]}
          size={[1.05, 1.45, 0.9]}
          color="#0ea5e9"
          roughness={0.3}
          opacity={0.88}
        />

        {/* Stainless Steel Dry-Cabin Wash Basin */}
        <PartBox
          {...common}
          name="plumbing_PLM-02_sink_basin"
          partId="PLM-02"
          layerId="plumbing"
          label="304 Stainless Dry-Cabin Wash Basin"
          dimensionsText='15" × 13" × 6" Drop-In Basin'
          position={[1.35, floorTopY + 2.58, -2.92]}
          size={[1.22, 0.45, 1.05]}
          color="#cbd5e1"
          metalness={0.85}
          roughness={0.22}
        />

        {/* 1-1/2" ABS Greywater Trap & Exterior Stub-Out */}
        <PartCylinder
          {...common}
          name="plumbing_PLM-03_greywater_drop"
          partId="PLM-03"
          layerId="plumbing"
          label='1-1/2" ABS Greywater Tailpiece'
          dimensionsText='1-1/2" Sch 40 ABS'
          position={[1.35, floorTopY + 1.82, -2.92]}
          args={[0.075, 0.075, 1.1, 12]}
          color="#1e293b"
          metalness={0.1}
          roughness={0.6}
        />
        <PartCylinder
          {...common}
          name="plumbing_PLM-03_greywater_stubout"
          partId="PLM-03"
          layerId="plumbing"
          label='1-1/2" ABS Exterior Greywater Stub-Out'
          dimensionsText='1-1/2" Sch 40 ABS × 20"'
          position={[1.35, floorTopY + 1.32, -3.72]}
          rotation={[Math.PI / 2, 0, 0]}
          args={[0.075, 0.075, 1.65, 12]}
          color="#1e293b"
          metalness={0.1}
          roughness={0.6}
        />
      </AnimatedLayerGroup>

      {/* ================================================================= */}
      {/* LAYER 8: INTERIOR                                                 */}
      {/* ================================================================= */}
      <AnimatedLayerGroup
        layerId="interior"
        visible={visibleLayers.interior !== false}
        viewMode={viewMode}
      >
        {/* 1/2" Baltic Birch Interior Wall Liner Panels */}
        <PartBox
          {...common}
          name="interior_INT-01_birch_rear"
          partId="INT-01"
          layerId="interior"
          label='1/2" Baltic Birch Rear Wall Liner'
          dimensionsText='89" × 72" × 1/2" Baltic Birch'
          position={[0, floorTopY + rearWallH / 2 - 0.05, -3.67]}
          size={[7.32, rearWallH - 0.25, 0.045]}
          color="#e8d4b4"
          roughness={0.68}
        />
        <PartBox
          {...common}
          name="interior_INT-01_birch_west"
          partId="INT-01"
          layerId="interior"
          label='1/2" Baltic Birch West Wall Liner'
          dimensionsText='89" × 80" avg × 1/2" Birch'
          position={[-3.67, floorTopY + rearWallH / 2 + 0.12, 0]}
          size={[0.045, rearWallH + 0.15, 7.32]}
          color="#ebd8ba"
          roughness={0.68}
        />

        {/* Fold-Down Baltic Birch Sleeping Bunk (along West/Rear-Left wall) */}
        <PartBox
          {...common}
          name="interior_INT-02_sleeping_bunk_deck"
          partId="INT-02"
          layerId="interior"
          label="Fold-Down Baltic Birch Sleeping Bunk"
          dimensionsText='76" × 30" Hinged Birch Deck'
          position={[-2.42, floorTopY + 1.62, 0.55]}
          size={[2.42, 0.12, 6.25]}
          color="#dfc193"
          roughness={0.62}
        />
        {/* Bunk Pad / Camp Mattress */}
        <PartBox
          {...common}
          name="interior_INT-02_bunk_pad"
          partId="INT-02"
          layerId="interior"
          label="Sleeping Bunk High-Density Foam Pad"
          dimensionsText='74" × 28" × 3.5"'
          position={[-2.42, floorTopY + 1.82, 0.55]}
          size={[2.28, 0.28, 6.08]}
          color="#64748b"
          roughness={0.92}
        />
        {/* Fold-Out Bunk Legs */}
        {[-1.9, 2.9].map((lz, i) => (
          <PartBox
            {...common}
            key={`bunk-leg-${i}`}
            name={`interior_INT-02_bunk_leg_0${i + 1}`}
            partId="INT-02"
            layerId="interior"
            label={`Bunk Fold-Out Support Leg #${i + 1}`}
            dimensionsText='2×3 × 18" Birch Cleat'
            position={[-1.32, floorTopY + 0.8, lz]}
            size={[0.14, 1.58, 0.18]}
            color="#c7a372"
          />
        ))}

        {/* Wall-Mounted Prep & Drafting Shelf (Rear-Right wall) */}
        <PartBox
          {...common}
          name="interior_INT-03_prep_shelf"
          partId="INT-03"
          layerId="interior"
          label="Baltic Birch Prep & Drafting Counter"
          dimensionsText='48" × 18" × 1" Laminated Birch'
          position={[1.65, floorTopY + 2.75, -2.92]}
          size={[4.0, 0.1, 1.48]}
          color="#d8b786"
          roughness={0.58}
        />
        {[0.1, 3.2].map((bx, i) => (
          <PartBox
            {...common}
            key={`shelf-bracket-${i}`}
            name={`interior_INT-03_shelf_bracket_0${i + 1}`}
            partId="INT-03"
            layerId="interior"
            label={`Heavy Steel Counter Bracket #${i + 1}`}
            dimensionsText='16" × 12" Powder-Coated Steel'
            position={[bx, floorTopY + 2.28, -3.1]}
            size={[0.1, 0.85, 1.08]}
            color="#334155"
            metalness={0.7}
            roughness={0.4}
          />
        ))}
      </AnimatedLayerGroup>
    </group>
  );
}
