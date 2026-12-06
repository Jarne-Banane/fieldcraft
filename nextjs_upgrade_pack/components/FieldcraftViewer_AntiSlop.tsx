"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls, useGLTF } from "@react-three/drei";

export interface QACheckItem {
  pass: boolean;
  detail: string;
}

export interface QAReport {
  model_file: string;
  file_size_kb: number;
  overall_pass: boolean;
  checks: Record<string, QACheckItem>;
}

interface FieldcraftModelProps {
  url: string;
  wireframe: boolean;
  dollhouse: boolean;
  nightMode: boolean;
}

function FieldcraftModel({ url, wireframe, dollhouse, nightMode }: FieldcraftModelProps) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    cloned.traverse((obj) => {
      if (obj.name === "roof_assembly") {
        obj.visible = !dollhouse;
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (!std) return;
          std.wireframe = wireframe;
          if (std.name === "interior_warm_glow") {
            std.emissiveIntensity = nightMode ? 2.4 : 0.25;
            std.opacity = nightMode ? 0.82 : 0.22;
          }
          std.needsUpdate = true;
        });
      }
    });
  }, [cloned, wireframe, dollhouse, nightMode]);

  return <primitive object={cloned} />;
}

export interface FieldcraftViewerProps {
  glbUrl: string;
  qaReport?: QAReport;
  className?: string;
}

/**
 * Drop-in React Three Fiber viewer for Open Building Atlas / Fieldcraft.
 * Supports Wireframe, Dollhouse Cutaway (hides `roof_assembly`), Day/Night lighting,
 * and live QA-Pass HUD driven by `qa_gate.py`'s `qa_report.json`.
 */
export function FieldcraftViewer({ glbUrl, qaReport, className = "h-[640px] w-full" }: FieldcraftViewerProps) {
  const [wireframe, setWireframe] = useState(false);
  const [dollhouse, setDollhouse] = useState(false);
  const [nightMode, setNightMode] = useState(false);

  return (
    <div className={`relative overflow-hidden rounded-xl border border-stone-800 bg-stone-950 ${className}`}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [8.5, 6.2, 10.5], fov: 38, near: 0.1, far: 200 }}
      >
        <color attach="background" args={[nightMode ? "#0b1120" : "#e7ecef"]} />
        <ambientLight intensity={nightMode ? 0.22 : 0.55} />
        <directionalLight
          position={nightMode ? [-6, 10, -4] : [10, 14, 9]}
          intensity={nightMode ? 0.45 : 1.75}
          color={nightMode ? "#93c5fd" : "#fff5e4"}
          castShadow
          shadow-mapSize={[2048, 2048]}
        />
        {nightMode && <pointLight position={[1.83, 2.2, 2.6]} intensity={2.6} distance={9} color="#ffb347" />}

        <Suspense fallback={null}>
          <FieldcraftModel url={glbUrl} wireframe={wireframe} dollhouse={dollhouse} nightMode={nightMode} />
          <ContactShadows position={[1.83, 0.002, 3.0]} opacity={nightMode ? 0.35 : 0.48} scale={16} blur={2.2} far={6} />
          <Environment preset={nightMode ? "night" : "sunset"} />
        </Suspense>

        <OrbitControls target={[1.83, 1.8, 3.0]} maxPolarAngle={Math.PI / 2 - 0.03} enableDamping />
      </Canvas>

      {/* Interactive Toolbar */}
      <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setWireframe((v) => !v)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold backdrop-blur transition ${
            wireframe ? "bg-amber-500 text-stone-950" : "bg-stone-900/80 text-stone-100 hover:bg-stone-800"
          }`}
        >
          Wireframe
        </button>
        <button
          type="button"
          onClick={() => setDollhouse((v) => !v)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold backdrop-blur transition ${
            dollhouse ? "bg-amber-500 text-stone-950" : "bg-stone-900/80 text-stone-100 hover:bg-stone-800"
          }`}
        >
          Dollhouse
        </button>
        <button
          type="button"
          onClick={() => setNightMode((v) => !v)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold backdrop-blur transition ${
            nightMode ? "bg-indigo-500 text-white" : "bg-stone-900/80 text-stone-100 hover:bg-stone-800"
          }`}
        >
          {nightMode ? "Night Mode" : "Day Mode"}
        </button>
      </div>

      {/* QA-Pass HUD */}
      {qaReport && (
        <div className="absolute right-4 top-4 w-72 rounded-xl border border-stone-700/70 bg-stone-950/85 p-3.5 text-xs text-stone-200 backdrop-blur">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono font-bold tracking-wider text-stone-100">ANTI-SLOP QA HUD</span>
            <span
              className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold ${
                qaReport.overall_pass ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"
              }`}
            >
              {qaReport.overall_pass ? "PASS" : "FAIL"}
            </span>
          </div>
          <ul className="space-y-1.5">
            {Object.entries(qaReport.checks).map(([key, item]) => (
              <li key={key} className="flex items-start justify-between gap-2 border-t border-stone-800/80 pt-1.5">
                <span className="font-mono text-[11px] text-stone-400">{key.replace(/_/g, " ")}</span>
                <span className={`text-right font-mono text-[11px] ${item.pass ? "text-emerald-400" : "text-red-400"}`}>
                  {item.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
