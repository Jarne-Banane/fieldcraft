"use client";
/**
 * Drop-in Next.js + React Three Fiber 3D Viewer (import dynamically with `ssr: false`).
 */
import React, { Suspense, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF, Environment, Grid } from "@react-three/drei";

const LAYER_ORDER = ["foundation", "framing", "steel", "sheathing", "siding", "roofing", "glazing", "solar", "interior"];

interface ViewerProps {
  glbUrl: string;
  visibleLayers: Record<string, boolean>;
  explodeFactor: number;
  onSelectPiece: (meta: { name: string; layer: string; bom_line_id?: string }) => void;
}

function LayeredModel({ glbUrl, visibleLayers, explodeFactor, onSelectPiece }: ViewerProps) {
  const { scene } = useGLTF(glbUrl);
  useEffect(() => {
    scene.traverse((obj: any) => {
      if (obj.isMesh && obj.userData?.layer) {
        if (obj.userData.baseY === undefined) obj.userData.baseY = obj.position.y;
        const layerIdx = Math.max(0, LAYER_ORDER.indexOf(obj.userData.layer));
        obj.visible = visibleLayers[obj.userData.layer] ?? true;
        obj.position.y = obj.userData.baseY + layerIdx * explodeFactor * 0.65;
      }
    });
  }, [scene, visibleLayers, explodeFactor]);

  return (
    <primitive
      object={scene}
      onClick={(e: any) => {
        e.stopPropagation();
        const obj = e.object;
        onSelectPiece({ name: obj.name, layer: obj.userData?.layer ?? "framing", bom_line_id: obj.userData?.bom_line_id });
      }}
    />
  );
}

export default function FieldcraftViewer(props: ViewerProps) {
  return (
    <div className="w-full h-[520px] rounded-xl border border-stone-200 bg-[#FAF8F5] overflow-hidden">
      <Canvas camera={{ position: [9, 7, 10], fov: 42 }}>
        <ambientLight intensity={0.65} />
        <directionalLight position={[12, 18, 10]} intensity={1.1} />
        <Suspense fallback={null}>
          <LayeredModel {...props} />
          <Environment preset="sunset" />
        </Suspense>
        <Grid args={[24, 24]} cellColor="#d6d3d1" sectionColor="#a8a29e" />
        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
}
