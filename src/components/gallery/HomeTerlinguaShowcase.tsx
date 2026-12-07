"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { ArrowRight, Mountain, Sun } from "lucide-react";
import { getTerlinguaLighting, TerlinguaLandscape } from "@/components/viewer/TerlinguaLandscape";
import type { ModelBoundsInfo } from "@/components/viewer/GlbProjectModel";

interface ShowcaseItem {
  slug: string;
  label: string;
  title: string;
  glbUrl: string;
  footprintSqFt: number;
  shellUsd: number;
  proofLabel: string;
}

const SHOWCASE_MODELS: ShowcaseItem[] = [
  {
    slug: "terlingua-12x16-basecamp",
    label: "Terlingua 12×16",
    title: "Terlingua 12×16 Basecamp",
    glbUrl: "/projects/terlingua-12x16-basecamp/model.glb?v=529036",
    footprintSqFt: 192,
    shellUsd: 4597,
    proofLabel: "9/9 PASS",
  },
  {
    slug: "rimshot-cantilever-observatory",
    label: "Rim-Shot Observatory",
    title: "Rim-Shot 14×44 Cantilever Observatory",
    glbUrl: "/projects/rimshot-cantilever-observatory/model.glb",
    footprintSqFt: 616,
    shellUsd: 33477,
    proofLabel: "10/10 PASS",
  },
  {
    slug: "cielo-vista-16x32-cabin",
    label: "Cielo Vista 16×32",
    title: "Cielo Vista 16×32 Cabin",
    glbUrl: "/projects/cielo-vista-16x32-cabin/model.glb",
    footprintSqFt: 512,
    shellUsd: 8184,
    proofLabel: "7/7 PASS",
  },
  {
    slug: "fibonacci-spiral-dome",
    label: "Fibonacci Spiral Dome",
    title: "Fibonacci 24′ Spiral Dome",
    glbUrl: "/projects/fibonacci-spiral-dome/model.glb",
    footprintSqFt: 441,
    shellUsd: 13389,
    proofLabel: "15/15 PASS",
  },
  {
    slug: "desert-micro-shelter",
    label: "Mojave 8×8",
    title: "Mojave 8×8 Micro-Shelter",
    glbUrl: "/projects/desert-micro-shelter/model.glb",
    footprintSqFt: 64,
    shellUsd: 2595,
    proofLabel: "Built · 7/7 PASS",
  },
];

function GroundedGlbMesh({
  url,
  nightMode,
  onBounds,
}: {
  url: string;
  nightMode: boolean;
  onBounds: (b: ModelBoundsInfo) => void;
}) {
  const { scene } = useGLTF(url);

  const { root, bounds } = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    if (Number.isFinite(center.x) && Number.isFinite(box.min.y)) {
      cloned.position.set(-center.x, -box.min.y, -center.z);
    }

    let meshCount = 0;
    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      meshCount += 1;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mat = Array.isArray(obj.material)
        ? obj.material.map((m) => m.clone())
        : obj.material.clone();
      obj.material = mat;
      const mats = Array.isArray(mat) ? mat : [mat];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial) {
          const mn = (m.name || "").toLowerCase();
          const hasBuiltInEmissive =
            m.emissive.r + m.emissive.g + m.emissive.b > 0.05;
          const isGlass =
            mn.includes("glaz") ||
            mn.includes("glass") ||
            mn.includes("polycarb") ||
            (m.transparent && m.opacity < 0.7);
          if (hasBuiltInEmissive) {
            m.emissiveIntensity = nightMode ? 2.2 : 0.85;
          } else if (isGlass) {
            m.emissive.set(nightMode ? "#f59e0b" : "#000000");
            m.emissiveIntensity = nightMode ? 0.28 : 0;
          }
        }
      }
    });

    const radius = Math.max(2.0, Math.hypot(size.x, size.y, size.z) * 0.55);
    return {
      root: cloned,
      bounds: {
        width: Math.max(1, size.x),
        height: Math.max(1, size.y),
        depth: Math.max(1, size.z),
        radius,
        meshCount,
      },
    };
  }, [scene, nightMode]);

  useEffect(() => {
    onBounds(bounds);
  }, [bounds, onBounds]);

  return <primitive object={root} />;
}

function ShowcaseCameraRig({
  bounds,
  controlsRef,
  slug,
}: {
  bounds: ModelBoundsInfo;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  slug: string;
}) {
  const { camera } = useThree();
  const animating = useRef(true);
  const goalPos = useRef(new THREE.Vector3(12, 5, 13));
  const goalTarget = useRef(new THREE.Vector3(0, 1.8, 0));

  useEffect(() => {
    const r = Math.max(3.2, bounds.radius);
    const h = Math.max(2.0, bounds.height);
    const d = r * 2.1;
    goalPos.current.set(d * 0.78, Math.max(h * 0.62, d * 0.31), d * 0.84);
    goalTarget.current.set(0, h * 0.44, 0);
    animating.current = true;
  }, [bounds, slug]);

  useFrame((_, delta) => {
    if (!animating.current || !controlsRef.current) return;
    const speed = Math.min(1, delta * 5.0);
    camera.position.lerp(goalPos.current, speed);
    controlsRef.current.target.lerp(goalTarget.current, speed);
    controlsRef.current.update();
    if (camera.position.distanceTo(goalPos.current) < 0.05) {
      animating.current = false;
    }
  });

  return null;
}

export function HomeTerlinguaShowcase() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [sunHour, setSunHour] = useState(16.8);
  const [autoRotate, setAutoRotate] = useState(true);
  const [bounds, setBounds] = useState<ModelBoundsInfo>({
    width: 6,
    height: 4,
    depth: 12,
    radius: 7.5,
    meshCount: 14,
  });

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const active = SHOWCASE_MODELS[selectedIdx];
  const lighting = useMemo(() => getTerlinguaLighting(sunHour), [sunHour]);

  return (
    <section
      aria-label="Interactive Terlingua 3D Desert Showcase"
      className="mt-8 overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] dark:border-zinc-800 dark:bg-[#161614]"
    >
      {/* Top Switcher Bar */}
      <div className="flex flex-col gap-3 border-b border-[#E2DDD2] bg-[#F5F2EB] px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/80 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="mr-1.5 inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#C2410C] dark:text-amber-400">
            <Mountain className="h-3.5 w-3.5" />
            Live 3D Site
          </span>
          {SHOWCASE_MODELS.map((m, idx) => (
            <button
              key={m.slug}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                setAutoRotate(true);
              }}
              className={`min-h-[36px] shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                idx === selectedIdx
                  ? "bg-[#141413] text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
                  : "border border-[#D6CFC2] bg-white text-[#44403C] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Sun Time Presets */}
        <div className="flex items-center gap-1.5">
          <Sun className="h-3.5 w-3.5 text-[#C2410C] dark:text-amber-400" />
          {[
            { label: "Golden Hour", hour: 16.8 },
            { label: "Noon", hour: 12.5 },
            { label: "Dark Sky", hour: 21.5 },
          ].map((preset) => {
            const on = Math.abs(sunHour - preset.hour) < 0.8;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setSunHour(preset.hour)}
                className={`min-h-[34px] rounded px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                  on
                    ? "bg-[#C2410C] text-white"
                    : "border border-[#D6CFC2] bg-white text-[#44403C] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive 3D Viewport */}
      <div className="relative h-[360px] w-full touch-none sm:h-[430px]">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [14, 6, 15], fov: 40, near: 0.05, far: 800 }}
        >
          <color attach="background" args={[lighting.fogColor]} />
          <ambientLight intensity={lighting.ambientIntensity} />
          <hemisphereLight
            args={[lighting.hemiSky, lighting.hemiGround, lighting.hemiIntensity]}
          />
          <directionalLight
            position={lighting.sunPos}
            intensity={lighting.sunIntensity}
            color={lighting.sunColor}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-near={0.5}
            shadow-camera-far={130}
            shadow-camera-left={-36}
            shadow-camera-right={36}
            shadow-camera-top={36}
            shadow-camera-bottom={-36}
            shadow-bias={-0.0003}
          />
          {lighting.interiorGlow > 0.15 && (
            <pointLight
              position={[0, Math.max(1.8, bounds.height * 0.45), 0]}
              intensity={lighting.interiorGlow * 3.0}
              distance={Math.max(12, bounds.radius * 2.5)}
              color="#ffb347"
            />
          )}

          <Environment resolution={128}>
            <Lightformer
              form="rect"
              intensity={lighting.isNight ? 0.4 : 1.8}
              position={[0, 12, 6]}
              scale={[22, 12, 1]}
              color={lighting.isNight ? "#60a5fa" : "#fff6e5"}
            />
            <Lightformer
              form="rect"
              intensity={lighting.isNight ? 0.15 : 0.95}
              position={[0, -6, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[24, 24, 1]}
              color={lighting.isNight ? "#1e293b" : "#c99464"}
            />
          </Environment>

          <TerlinguaLandscape bounds={bounds} sunHour={sunHour} showScaleFigure />

          <ContactShadows
            position={[0, 0.005, 0]}
            opacity={lighting.isNight ? 0.35 : 0.42}
            scale={Math.max(20, bounds.radius * 3.5)}
            blur={2.2}
            far={Math.max(12, bounds.height * 2)}
          />

          <Suspense fallback={null}>
            <GroundedGlbMesh
              url={active.glbUrl}
              nightMode={lighting.isNight}
              onBounds={setBounds}
            />
          </Suspense>

          <OrbitControls
            ref={controlsRef}
            makeDefault
            enableDamping
            dampingFactor={0.08}
            enableZoom={false}
            autoRotate={autoRotate}
            autoRotateSpeed={0.55}
            onStart={() => setAutoRotate(false)}
            maxPolarAngle={Math.PI / 2 - 0.04}
            target={[0, bounds.height * 0.44, 0]}
          />
          <ShowcaseCameraRig bounds={bounds} controlsRef={controlsRef} slug={active.slug} />
        </Canvas>

        {/* Bottom Caption Overlay */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2 sm:inset-x-5 sm:bottom-4">
          <div className="pointer-events-auto rounded-lg border border-[#E2DDD2] bg-[#FAF8F4]/92 px-3.5 py-2.5 backdrop-blur-md dark:border-zinc-700 dark:bg-[#141413]/88">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[#141413] dark:text-[#F5F2EB]">
                {active.title}
              </span>
              <span className="rounded bg-[#166534] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                {active.proofLabel}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-xs text-[#57534E] dark:text-zinc-300">
              {active.footprintSqFt} sf · ${active.shellUsd.toLocaleString("en-US")} all-new materials · Drag to orbit Terlingua terrain
            </div>
          </div>

          <Link
            href={`/projects/${active.slug}/`}
            className="pointer-events-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#141413] px-4 py-2 text-xs font-semibold text-[#FAF8F4] shadow-md transition-colors hover:bg-[#C2410C] dark:bg-[#F5F2EB] dark:text-[#141413] dark:hover:bg-amber-400"
          >
            <span>Inspect Blueprint &amp; BOM</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
