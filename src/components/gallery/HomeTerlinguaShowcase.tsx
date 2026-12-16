"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { hasStaging } from "@/lib/layouts";
import { ConceptInteriors } from "../viewer/ConceptInteriors";
import { frontDirection } from "@/lib/modelUtils";
import type { ProjectCardSummary } from "@/types/project";
import { applyFinish } from "../viewer/finishes";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Sun } from "lucide-react";
import {
  getTerlinguaLighting,
  TerlinguaLandscape,
} from "@/components/viewer/TerlinguaLandscape";
import type { ModelBoundsInfo } from "@/components/viewer/GlbProjectModel";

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
          applyFinish(m);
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

  useEffect(
    () => () =>
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh)
          [obj.material].flat().forEach((mat) => mat.dispose());
      }),
    [root],
  );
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
  const { camera, size } = useThree();
  const animating = useRef(true);
  const goalPos = useRef(new THREE.Vector3(12, 5, 13));
  const goalTarget = useRef(new THREE.Vector3(0, 1.8, 0));

  useEffect(() => {
    const r = Math.max(3.2, bounds.radius);
    const h = Math.max(2.0, bounds.height);
    const d = r * 2.12 * Math.max(1, size.height / size.width);
    goalPos.current.set(
      d * 0.78,
      h * 0.44 + d * 0.26,
      d * frontDirection(slug) * 0.84,
    );
    goalTarget.current.set(0, h * 0.44, 0);
    animating.current = true;
  }, [bounds, slug, size]);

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

export function HomeTerlinguaShowcase({
  project,
}: {
  project: ProjectCardSummary;
}) {
  const [sunHour, setSunHour] = useState(16.8);
  const [autoRotate, setAutoRotate] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [bounds, setBounds] = useState<ModelBoundsInfo>({
    width: 6,
    height: 4,
    depth: 12,
    radius: 7.5,
    meshCount: 14,
  });

  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const lighting = useMemo(() => getTerlinguaLighting(sunHour), [sunHour]);

  return (
    <section
      aria-label="Interactive Terlingua 3D Desert Showcase"
      className="overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] dark:border-zinc-800 dark:bg-[#161614]"
    >
      {/* Sun Time Presets */}
      <div className="flex items-center justify-center gap-1.5 py-2">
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

      {/* Interactive 3D Viewport */}
      <div className="relative h-[360px] w-full touch-none sm:h-[430px]">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [14, 6, 15], fov: 40, near: 0.05, far: 800 }}
        >
          <color attach="background" args={[lighting.fogColor]} />
          <ambientLight intensity={lighting.ambientIntensity} />
          <hemisphereLight
            args={[
              lighting.hemiSky,
              lighting.hemiGround,
              lighting.hemiIntensity,
            ]}
          />
          <directionalLight
            position={lighting.sunPos}
            intensity={lighting.sunIntensity}
            color={lighting.sunColor}
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-near={0.5}
            shadow-camera-far={130}
            shadow-camera-left={-18}
            shadow-camera-right={18}
            shadow-camera-top={18}
            shadow-camera-bottom={-18}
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

          <TerlinguaLandscape
            bounds={bounds}
            sunHour={sunHour}
            showScaleFigure
          />

          <ContactShadows
            position={[0, 0.005, 0]}
            opacity={lighting.isNight ? 0.35 : 0.42}
            scale={Math.max(20, bounds.radius * 3.5)}
            blur={2.2}
            far={Math.max(12, bounds.height * 2)}
          />

          <Suspense fallback={null}>
            {hasStaging(project.slug) && (
              <ConceptInteriors slug={project.slug} />
            )}
            <GroundedGlbMesh
              url={`/projects/${project.slug}/model.glb`}
              nightMode={lighting.isNight}
              onBounds={setBounds}
            />
          </Suspense>

          <OrbitControls
            ref={controlsRef}
            makeDefault
            enableDamping
            dampingFactor={0.08}
            minDistance={bounds.radius * 0.3}
            maxDistance={bounds.radius * 6}
            autoRotate={autoRotate}
            autoRotateSpeed={0.55}
            onStart={() => setAutoRotate(false)}
            maxPolarAngle={Math.PI / 2 - 0.04}
            target={[0, bounds.height * 0.44, 0]}
          />
          <ShowcaseCameraRig
            bounds={bounds}
            controlsRef={controlsRef}
            slug={project.slug}
          />
        </Canvas>
      </div>
    </section>
  );
}
