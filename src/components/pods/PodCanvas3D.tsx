"use client";

import React, { Suspense, useMemo, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Grid, OrbitControls, useGLTF } from "@react-three/drei";

function NormalizedPodModel({
  url,
  wireframe,
}: {
  url: string;
  wireframe: boolean;
}) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => {
    const copy = scene.clone(true);
    copy.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(copy);
    const center = new THREE.Vector3();
    box.getCenter(center);
    if (Number.isFinite(center.x) && Number.isFinite(box.min.y)) {
      copy.position.set(-center.x, -box.min.y, -center.z);
    }
    copy.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.wireframe = wireframe;
          }
        });
      }
    });
    return copy;
  }, [scene, wireframe]);

  return <primitive object={cloned} />;
}

export function PodCanvas3D({
  glbUrl,
  isDark,
  podName,
}: {
  glbUrl: string;
  isDark: boolean;
  podName: string;
}) {
  const [wireframe, setWireframe] = useState(false);

  return (
    <div className="relative h-[380px] min-h-[380px] w-full overflow-hidden rounded-xl border border-zinc-200 bg-[#eef0ec] dark:border-zinc-800 dark:bg-[#0d1117]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [5.5, 4.2, 6.2], fov: 38, near: 0.05, far: 120 }}
      >
        <color attach="background" args={[isDark ? "#0d1117" : "#eef0ec"]} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[8, 12, 8]} intensity={1.6} castShadow />
        <directionalLight position={[-6, 6, -6]} intensity={0.45} color="#dbeafe" />
        <Grid
          position={[0, 0.002, 0]}
          args={[20, 20]}
          cellSize={0.5}
          sectionSize={2}
          cellColor={isDark ? "#27303f" : "#d6d3cb"}
          sectionColor={isDark ? "#3b475c" : "#b8b3a8"}
          fadeDistance={20}
          infiniteGrid
        />
        <ContactShadows position={[0, 0.005, 0]} opacity={0.4} scale={14} blur={2} far={6} />
        <Suspense fallback={null}>
          <NormalizedPodModel url={glbUrl} wireframe={wireframe} />
        </Suspense>
        <OrbitControls makeDefault enableDamping target={[0, 1.3, 0]} maxPolarAngle={Math.PI / 2 - 0.02} />
      </Canvas>

      <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-zinc-300/80 bg-white/85 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-800 backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/85 dark:text-zinc-200">
        {podName} · glTF 2.0
      </div>

      <button
        type="button"
        onClick={() => setWireframe((v) => !v)}
        className={`absolute bottom-3 right-3 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold backdrop-blur transition ${
          wireframe
            ? "border-amber-500 bg-amber-500 text-zinc-950"
            : "border-zinc-300 bg-white/85 text-zinc-800 hover:bg-white dark:border-zinc-700 dark:bg-zinc-900/85 dark:text-zinc-100"
        }`}
      >
        {wireframe ? "Wireframe ON" : "Wireframe"}
      </button>
    </div>
  );
}
