"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hasStaging } from "@/lib/layouts";
import { ConceptInteriors } from "./ConceptInteriors";
import { frontDirection } from "@/lib/modelUtils";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Grid, Lightformer, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  Box,
  Camera,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Grid3x3,
  Home,
  Layers,
  Maximize2,
  Minimize2,
  Mountain,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Scan,
  ShieldCheck,
  Sparkles,
  Sun,
  TableProperties,
  User,
  X,
} from "lucide-react";
import type {
  BomItem,
  ProjectLayer,
  ProjectMetadata,
  ProofReport,
  SelectedPartInfo,
  UtilityPod,
} from "@/types/project";
import { ProofStatusBadge } from "@/components/ProofStatusBadge";
import { SnappedPodsGroup } from "./SnappedPodsGroup";
import { getTerlinguaLighting, TerlinguaLandscape } from "./TerlinguaLandscape";
import {
  CAMERA_PRESET_LABELS,
  CameraPreset,
  findMatchingBomItem,
  formatCurrencyExact,
  ViewMode,
} from "@/lib/modelUtils";
import {
  DesertMicroShelterModel,
  ModelPartSelectionEvent,
} from "./models/DesertMicroShelterModel";
import { GlbProjectModel, ModelBoundsInfo } from "./GlbProjectModel";

interface ProjectViewer3DProps {
  meta: ProjectMetadata;
  bom: BomItem[];
  proof?: ProofReport | null;
  snappedPods?: UtilityPod[];
  hasGlb: boolean;
  glbUrl: string | null;
  glbBytes?: number;
  visibleLayers: Record<string, boolean>;
  onToggleLayer: (layerId: string) => void;
  onSetVisibleLayers: (next: Record<string, boolean>) => void;
  buildStep: number;
  onBuildStepChange: (step: number) => void;
  selectedPart: SelectedPartInfo | null;
  onSelectPart: (part: SelectedPartInfo | null) => void;
  onJumpToBom?: (partId: string) => void;
  isDark?: boolean;
}

/**
 * Dynamic auto-framing CameraRig adapting seamlessly to any model scale (meters or feet, 8ft to 44ft).
 */
function CameraRig({
  slug, dollhouse,
  preset,
  presetTrigger,
  viewMode,
  explodeFactor,
  bounds,
  controlsRef,
}: {
  slug: string;
  dollhouse: boolean;
  preset: CameraPreset;
  presetTrigger: number;
  viewMode: ViewMode;
  explodeFactor: number;
  bounds: ModelBoundsInfo;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera, size } = useThree();
  const isAnimating = useRef(true);
  const goalPos = useRef(new THREE.Vector3(12, 8, 12));
  const goalTarget = useRef(new THREE.Vector3(0, 2.5, 0));

  useEffect(() => {
    const r = Math.max(3.2, bounds.radius);
    const h = Math.max(2.0, bounds.height);
    const d = r * 2.35 * Math.max(1, size.height / size.width);
    const front = frontDirection(slug);
    const isExploded = viewMode === "exploded" || explodeFactor > 0.25;
    const explodeLift = isExploded && preset !== "interior" ? h * 0.28 : 0;
    const explodePull = isExploded && preset !== "interior" ? 1.24 : 1.0;

    let pos: [number, number, number];
    let target: [number, number, number] = [0, h * 0.44 + explodeLift * 0.7, 0];

    switch (preset) {
      case "front":
        pos = [0, h * 0.55 + explodeLift, front * d * 1.15 * explodePull];
        break;
      case "side":
        pos = [d * 1.15 * explodePull, h * 0.55 + explodeLift, 0.05];
        break;
      case "top":
        pos = [0.02, d * 1.45 * explodePull, 0.02];
        target = [0, h * 0.3, 0];
        break;
      case "interior":
        pos = [bounds.width * 0.12, h * 0.45, bounds.depth * 0.28];
        target = [-bounds.width * 0.1, h * 0.42, -bounds.depth * 0.25];
        break;
      case "isometric":
      default:
        pos = [
          d * (dollhouse ? .42 : .78) * explodePull,
          (dollhouse ? d * 1.13 : h * .44 + d * .31) * explodePull + explodeLift,
          front * d * (dollhouse ? .56 : .84) * explodePull,
        ];
        break;
    }

    goalPos.current.set(pos[0], pos[1], pos[2]);
    goalTarget.current.set(target[0], target[1], target[2]);
    isAnimating.current = true;
  }, [preset, presetTrigger, viewMode, explodeFactor, bounds, size, slug, dollhouse]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const stopAnimation = () => {
      isAnimating.current = false;
    };
    controls.addEventListener("start", stopAnimation);
    return () => {
      controls.removeEventListener("start", stopAnimation);
    };
  }, [controlsRef]);

  useFrame(({invalidate}, delta) => {
    if (!isAnimating.current || !controlsRef.current) return;
    invalidate();
    const speed = Math.min(1, delta * 5.8);
    camera.position.lerp(goalPos.current, speed);
    controlsRef.current.target.lerp(goalTarget.current, speed);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(goalPos.current) < 0.03 &&
      controlsRef.current.target.distanceTo(goalTarget.current) < 0.03
    ) {
      isAnimating.current = false;
    }
  });

  return null;
}

export function ProjectViewer3D({
  meta,
  bom,
  proof,
  snappedPods = [],
  hasGlb,
  glbUrl,
  glbBytes = 0,
  visibleLayers,
  onToggleLayer,
  onSetVisibleLayers,
  buildStep,
  onBuildStepChange,
  selectedPart,
  onSelectPart,
  onJumpToBom,
  isDark = false,
}: ProjectViewer3DProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("solid");
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [wireframe, setWireframe] = useState(false);
  const [staged, setStaged] = useState(true);
  const [dollhouse, setDollhouse] = useState(false);
  const [sunHour, setSunHour] = useState<number>(16.8); // Default West Texas Golden Hour
  const [showLandscape, setShowLandscape] = useState(true);
  const [showScaleFigure, setShowScaleFigure] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("isometric");
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [hoveredMeshName, setHoveredMeshName] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [bounds, setBounds] = useState<ModelBoundsInfo>({
    width: 8,
    height: 9.5,
    depth: 8,
    radius: 7.5,
    meshCount: meta.metrics?.glb_nodes || 0,
  });

  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const sortedLayers: ProjectLayer[] = useMemo(
    () => [...meta.modelLayers].sort((a, b) => a.order - b.order),
    [meta.modelLayers]
  );

  const bomCountsByLayer = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of bom) {
      const k = item.layer.toLowerCase();
      map[k] = (map[k] || 0) + 1;
    }
    return map;
  }, [bom]);

  const activeStepLayer = useMemo(() => {
    return (
      sortedLayers.find((l) => l.order === buildStep) ||
      sortedLayers[Math.min(buildStep - 1, sortedLayers.length - 1)] ||
      null
    );
  }, [sortedLayers, buildStep]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      onBuildStepChange(buildStep >= sortedLayers.length ? 1 : buildStep + 1);
    }, 1450);
    return () => clearInterval(timer);
  }, [isPlaying, buildStep, sortedLayers.length, onBuildStepChange]);

  const handleSetViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    if (mode === "exploded") {
      setDollhouse(false);
      setExplodeFactor((prev) => (prev < 0.5 ? 1.0 : prev));
    } else {
      setExplodeFactor(0);
    }
  };

  const handleSelectCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    if (preset === "interior") setDollhouse(false);
    setPresetTrigger((n) => n + 1);
    if (preset === "interior" && viewMode === "exploded") {
      setViewMode("solid");
      setExplodeFactor(0);
    }
  };

  const handlePartClick = useCallback(
    (evt: ModelPartSelectionEvent) => {
      const bomMatch = findMatchingBomItem(
        evt.meshName,
        evt.layerId,
        bom,
        evt.partId || null
      );
      onSelectPart({
        meshName: evt.meshName,
        partId: bomMatch?.part_id || evt.partId || null,
        layerId: evt.layerId,
        label: bomMatch?.item_name || evt.label,
        dimensionsText: evt.dimensionsText,
        bomItem: bomMatch,
      });
    },
    [bom, onSelectPart]
  );

  const handleShowAllLayers = () => {
    setIsPlaying(false);
    const all: Record<string, boolean> = {};
    for (const l of sortedLayers) all[l.id] = true;
    onSetVisibleLayers(all);
    onBuildStepChange(sortedLayers.length);
  };

  const handleHideAllLayers = () => {
    setIsPlaying(false);
    const none: Record<string, boolean> = {};
    for (const l of sortedLayers) none[l.id] = false;
    onSetVisibleLayers(none);
  };

  const lighting = useMemo(() => getTerlinguaLighting(sunHour), [sunHour]);
  const nightMode = lighting.isNight;

  useEffect(() => {
    const timer = setTimeout(() => {
      window.dispatchEvent(new Event("resize"));
    }, 40);
    if (!isFullscreen) return () => clearTimeout(timer);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [isFullscreen]);

  const handleResetView = () => {
    setViewMode("solid");
    setExplodeFactor(0);
    setWireframe(false);
    setDollhouse(false);
    setStaged(true);
    setSunHour(16.8);
    setShowLandscape(true);
    setShowScaleFigure(true);
    setAutoRotate(false);
    setCameraPreset("isometric");
    setPresetTrigger((n) => n + 1);
    onSelectPart(null);
    handleShowAllLayers();
  };

  const visibleCount = sortedLayers.filter(
    (l) => visibleLayers[l.id] !== false
  ).length;

  const selectedLayerMeta = selectedPart
    ? sortedLayers.find(
        (l) => l.id.toLowerCase() === selectedPart.layerId.toLowerCase()
      )
    : null;

  const canvasBg = showLandscape
    ? lighting.fogColor
    : nightMode
      ? "#0b1120"
      : isDark
        ? "#0d1117"
        : "#FAF8F4";

  const gridScale = Math.max(24, Math.ceil(bounds.radius * 4 + (snappedPods.length > 0 ? 16 : 0)));

  return (
    <section
      aria-label="Interactive 3D Architectural Viewer"
      className={`${
        isFullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-[#FAF8F4] dark:bg-[#0d1117]"
          : "relative overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] shadow-sm dark:border-zinc-800 dark:bg-[#0d1117]"
      }`}
    >
      {/* Top Toolbar: View Modes + Anti-Slop Toggles + Camera Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/90 bg-white/95 px-3 py-2.5 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95 sm:px-4">
        {/* View Modes + Anti-Slop Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="3D view modes"
            className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100/80 p-0.5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            {(
              [
                { id: "solid", label: "Solid", icon: Box },
                { id: "xray", label: "X-Ray", icon: Scan },
                { id: "exploded", label: "Exploded", icon: Sparkles },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSetViewMode(id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950"
                      : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Anti-Slop Interactive Toggles: Wireframe, Dollhouse Cutaway, Day/Night */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setWireframe((v) => !v)} aria-pressed={wireframe}
              title="Toggle structural wireframe"
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                wireframe
                  ? "border-amber-500 bg-amber-500 text-zinc-950"
                  : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              <Grid3x3 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Wireframe</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDollhouse(v => !v);
                handleSelectCamera("isometric");
                handleSetViewMode("solid");
              }}
              aria-pressed={dollhouse}
              title="Toggle Dollhouse roof cutaway"
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                dollhouse
                  ? "border-amber-500 bg-amber-500 text-zinc-950"
                  : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              <span>Cutaway</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLandscape((v) => !v)}
              title="Switch between Terlingua Desert Landscape and minimal CAD Grid"
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                showLandscape
                  ? "border-[#C2410C] bg-[#C2410C] text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              <Mountain className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{showLandscape ? "Terlingua" : "CAD Grid"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowScaleFigure((v) => !v)}
              title="Toggle 5'10 human scale figure"
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                showScaleFigure
                  ? "border-amber-500 bg-amber-500 text-zinc-950"
                  : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Scale</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              title="Toggle slow architectural turntable orbit"
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                autoRotate
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${autoRotate ? "animate-spin" : ""}`} />
              <span className="hidden md:inline">Orbit</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              title={isFullscreen ? "Exit Fullscreen (Esc)" : "Fullscreen 3D Workspace"}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Camera Presets + Explode Slider */}
        <div className="flex flex-wrap items-center gap-1">
          <Camera className="mr-0.5 hidden h-3.5 w-3.5 text-zinc-400 sm:inline" />
          {(Object.keys(CAMERA_PRESET_LABELS) as CameraPreset[]).map((key) => {
            const active = cameraPreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectCamera(key)}
                className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-amber-600/15 text-amber-800 ring-1 ring-amber-600/30 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-400/30"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                {CAMERA_PRESET_LABELS[key]}
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleResetView}
            title="Reset camera, lighting, and layers"
            className="ml-0.5 inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>

          {/* Mobile Layer Drawer Toggle */}
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="ml-1 inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 shadow-2xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 lg:hidden"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>
              Layers ({visibleCount}/{sortedLayers.length})
            </span>
          </button>
        </div>
      </div>

      {/* Sun Time-of-Day Simulator Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DDD2]/80 bg-[#F5F2EB]/90 px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/90 sm:px-4">
        <div className="flex flex-wrap items-center gap-1">
          <Sun className="mr-1 h-3.5 w-3.5 text-[#C2410C] dark:text-amber-400" />
          {[
            { label: "Dawn", hour: 6.4 },
            { label: "Noon", hour: 12.5 },
            { label: "Golden", hour: 16.8 },
            { label: "Dark Sky", hour: 21.5 },
          ].map((preset) => {
            const active = Math.abs(sunHour - preset.hour) < 0.8;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setSunHour(preset.hour)}
                className={`rounded px-2 py-0.5 font-mono text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#141413] text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
                    : "text-[#57534E] hover:bg-[#EAE5DA] hover:text-[#141413] dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <input
            type="range"
            aria-label="Terlingua time of day sun slider"
            min={5.5}
            max={22.0}
            step={0.1}
            value={sunHour}
            onChange={(e) => setSunHour(Number(e.target.value))}
            className="h-1.5 w-28 cursor-pointer accent-[#C2410C] sm:w-40"
          />
          <span className="min-w-[130px] text-right font-mono text-xs font-semibold text-[#141413] dark:text-zinc-200">
            {lighting.formattedTime} · {lighting.phaseLabel}
          </span>
        </div>
      </div>

      {hasStaging(meta.slug) && <label className="flex items-center gap-2 px-4 py-2 text-sm border-b border-stone-500/20">
        <input type="checkbox" checked={staged} onChange={() => setStaged(!staged)}/>
        Concept furniture (solid view, all layers). Excluded from costs and downloads.
      </label>}

      {/* Main Viewer Split: 3D Canvas + Layer Sidebar */}
      <div className={`relative flex flex-col lg:flex-row ${isFullscreen ? "flex-1 min-h-0 overflow-auto" : ""}`}>
        {/* 3D Viewport */}
        <div
          className={`relative min-w-0 w-full touch-none ${
            isFullscreen
              ? "h-full min-h-[440px] flex-1"
              : "h-[440px] min-h-[440px] shrink-0 sm:h-[540px] sm:min-h-[540px] lg:h-[600px] lg:min-h-[600px] lg:flex-1"
          }`}
        >
          <Canvas
            shadows
            frameloop={autoRotate ? "always" : "demand"}
            dpr={[1, 1.5]}
            gl={{ localClippingEnabled: true }}
            camera={{ position: [14, 10, 15], fov: 40, near: 0.05, far: 800 }}
            onPointerMissed={() => onSelectPart(null)}
          >
            <color attach="background" args={[canvasBg]} />

            {/* West Texas Sun-Time Daylight / Dark-Sky Night Rig */}
            <ambientLight intensity={showLandscape ? lighting.ambientIntensity : isDark ? 0.52 : 0.65} />
            <hemisphereLight
              args={[
                showLandscape ? lighting.hemiSky : nightMode ? "#475569" : "#fff7ed",
                showLandscape ? lighting.hemiGround : nightMode ? "#0f172a" : "#a8a29e",
                showLandscape ? lighting.hemiIntensity : nightMode ? 0.35 : 0.58,
              ]}
            />
            <directionalLight
              position={showLandscape ? lighting.sunPos : [18, 24, 14]}
              intensity={showLandscape ? lighting.sunIntensity : nightMode ? 0.58 : 1.75}
              color={showLandscape ? lighting.sunColor : nightMode ? "#93c5fd" : "#fff5e4"}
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
                intensity={lighting.interiorGlow * 3.2}
                distance={Math.max(12, bounds.radius * 2.5)}
                color="#ffb347"
              />
            )}

            {/* Zero-CDN Procedural Architectural & Desert Bounce Environment */}
            <Environment resolution={128}>
              <Lightformer
                form="rect"
                intensity={nightMode ? 0.4 : 1.8}
                position={[0, 12, 6]}
                scale={[22, 12, 1]}
                color={nightMode ? "#60a5fa" : "#fff6e5"}
              />
              <Lightformer
                form="rect"
                intensity={nightMode ? 0.15 : 0.95}
                position={[0, -6, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                scale={[24, 24, 1]}
                color={nightMode ? "#1e293b" : "#c99464"}
              />
              <Lightformer
                form="ring"
                intensity={nightMode ? 0.25 : 0.85}
                position={[-10, 6, -10]}
                scale={12}
                color="#bae6fd"
              />
            </Environment>

            {/* Terlingua / Chihuahuan Desert 3D Landscape or Architectural CAD Grid */}
            {showLandscape ? (
              <TerlinguaLandscape
                bounds={bounds}
                sunHour={sunHour}
                showScaleFigure={showScaleFigure}
              />
            ) : (
              <Grid
                position={[0, 0.002, 0]}
                args={[gridScale, gridScale]}
                cellSize={1}
                cellThickness={0.5}
                cellColor={nightMode || isDark ? "#27303f" : "#d6d3cb"}
                sectionSize={4}
                sectionThickness={1}
                sectionColor={nightMode || isDark ? "#3b475c" : "#b8b3a8"}
                fadeDistance={Math.max(36, bounds.radius * 5)}
                fadeStrength={1.5}
                infiniteGrid
              />
            )}
            <ContactShadows
              position={[0, 0.005, 0]}
              opacity={nightMode ? 0.35 : 0.4}
              scale={Math.max(20, bounds.radius * 3.5)}
              blur={2.2}
              far={Math.max(12, bounds.height * 2)}
            />

            {/* Standardized Model Renderer + Live Snapped Utility Pods */}
            <Suspense fallback={null}>
              {hasGlb && glbUrl ? (
                <GlbProjectModel
                  url={glbUrl}
                  layers={sortedLayers}
                  bom={bom}
                  visibleLayers={visibleLayers}
                  viewMode={viewMode}
                  explodeFactor={explodeFactor}
                  wireframe={wireframe}
                  dollhouse={dollhouse}
                  nightMode={nightMode}
                  selectedPartId={selectedPart?.partId || null}
                  selectedMeshName={selectedPart?.meshName || null}
                  hoveredMeshName={hoveredMeshName}
                  onSelectPart={handlePartClick}
                  onHoverMesh={setHoveredMeshName}
                  onBoundsComputed={setBounds}
                />
              ) : (
                <DesertMicroShelterModel
                  visibleLayers={visibleLayers}
                  viewMode={viewMode}
                  selectedPartId={selectedPart?.partId || null}
                  selectedMeshName={selectedPart?.meshName || null}
                  hoveredMeshName={hoveredMeshName}
                  onSelectPart={handlePartClick}
                  onHoverMesh={setHoveredMeshName}
                />
              )}

              {hasStaging(meta.slug) && staged && !wireframe && viewMode === "solid" &&
                visibleCount === sortedLayers.length && <ConceptInteriors slug={meta.slug}/>}
              {snappedPods.length > 0 && (
                <SnappedPodsGroup
                  pods={snappedPods}
                  shelterSlug={meta.slug}
                  shelterBounds={bounds}
                  shelterWidthFt={meta.dimensions.widthFt}
                />
              )}
            </Suspense>

            <OrbitControls
              ref={controlsRef}
              makeDefault
              enableDamping
              dampingFactor={0.08}
              autoRotate={autoRotate}
              autoRotateSpeed={0.65}
              onStart={() => setAutoRotate(false)}
              minDistance={Math.max(1.2, bounds.radius * 0.25)}
              maxDistance={Math.max(45, bounds.radius * 5.5)}
              maxPolarAngle={Math.PI / 2 - 0.04}
              target={[0, bounds.height * 0.44, 0]}
            />
            <CameraRig
              slug={meta.slug}
              dollhouse={dollhouse}
              preset={cameraPreset}
              presetTrigger={presetTrigger}
              viewMode={viewMode}
              explodeFactor={explodeFactor}
              bounds={bounds}
              controlsRef={controlsRef}
            />
          </Canvas>

          {/* Anti-Slop QA & Model Telemetry HUD (Top Left) */}
          <div className="pointer-events-none absolute left-3 top-3 hidden sm:flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md border border-zinc-300/80 bg-white/85 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-700 backdrop-blur dark:border-zinc-700/80 dark:bg-zinc-900/85 dark:text-zinc-200">
              <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              {hasGlb ? `glTF 2.0 (${Math.round(glbBytes / 1024)} KB · ${bounds.meshCount} meshes)` : "Parametric 3D"}
            </span>
            {proof && (
              <ProofStatusBadge
                status={proof.overall_status}
                passed={proof.summary.passed}
                warned={proof.summary.warned}
                failed={proof.summary.failed}
                total={proof.checks.length}
                compact
              />
            )}
            {snappedPods.length > 0 && (
              <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-800 backdrop-blur dark:text-amber-300">
                +{snappedPods.length} Snapped Pod{snappedPods.length === 1 ? "" : "s"}
              </span>
            )}
          </div>

          {/* Continuous Explode Fine-Control Slider (Top Right when active) */}
          {(viewMode === "exploded" || explodeFactor > 0) && (
            <div className="absolute right-3 top-3 z-10 flex items-center gap-2 rounded-lg border border-zinc-300/80 bg-white/90 px-2.5 py-1.5 backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/90">
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Explode
              </span>
              <input
                type="range"
                aria-label="Explode separation factor"
                min={0}
                max={1.5}
                step={0.05}
                value={explodeFactor}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setExplodeFactor(val);
                  if (val === 0 && viewMode === "exploded") setViewMode("solid");
                }}
                className="h-1.5 w-24 cursor-pointer accent-amber-600"
              />
              <span className="font-mono text-[10px] font-semibold text-zinc-800 dark:text-zinc-200">
                {Math.round(explodeFactor * 100)}%
              </span>
            </div>
          )}

          {/* Click-to-Inspect Floating Card (Bottom Left of Canvas) */}
          {selectedPart && (
            <div className="absolute bottom-3 left-3 right-3 z-20 max-w-md rounded-xl border border-zinc-300 bg-white/95 p-3.5 shadow-lg backdrop-blur dark:border-zinc-700 dark:bg-zinc-950/95 sm:right-auto">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedPart.partId && (
                      <span className="rounded bg-amber-600 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                        {selectedPart.partId}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: selectedLayerMeta?.color || "#71717a",
                        }}
                      />
                      {selectedLayerMeta?.label || selectedPart.layerId}
                    </span>
                  </div>
                  <h4 className="mt-1.5 truncate text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    {selectedPart.bomItem?.item_name || selectedPart.label}
                  </h4>
                  <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    mesh: {selectedPart.meshName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPart(null)}
                  aria-label="Close part inspector"
                  className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {selectedPart.bomItem ? (
                <div className="mt-2.5 space-y-2 border-t border-zinc-200 pt-2.5 text-xs dark:border-zinc-800">
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                        SKU / Size
                      </div>
                      <div className="truncate font-mono font-medium text-zinc-900 dark:text-zinc-100">
                        {selectedPart.bomItem.sku || selectedPart.bomItem.nominal_size || "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                        Qty × Unit
                      </div>
                      <div className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
                        {selectedPart.bomItem.qty} ×{" "}
                        {formatCurrencyExact(selectedPart.bomItem.unit_cost_usd)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                        Line Total
                      </div>
                      <div className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                        {formatCurrencyExact(selectedPart.bomItem.total_cost_usd)}
                      </div>
                    </div>
                  </div>

                  {selectedPart.bomItem.notes && (
                    <p className="rounded-md bg-zinc-100 px-2.5 py-1.5 text-[11px] leading-relaxed text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                      {selectedPart.bomItem.notes}
                    </p>
                  )}

                  {onJumpToBom && (
                    <button
                      type="button"
                      onClick={() => onJumpToBom(selectedPart.bomItem!.part_id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
                    >
                      <TableProperties className="h-3.5 w-3.5" />
                      <span>Show in materials list</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-2 border-t border-zinc-200 pt-2 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                  Bounds: <span className="font-mono">{selectedPart.dimensionsText}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Layer Toggle Sidebar */}
        <aside
          aria-label="Building System Layers"
          className={`${
            sidebarOpen ? "block" : "hidden"
          } w-full shrink-0 border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 lg:block lg:w-72 lg:border-l lg:border-t-0`}
        >
          <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-zinc-500" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                Building Systems
              </h3>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={handleShowAllLayers}
                className="font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                All
              </button>
              <span className="text-zinc-300 dark:text-zinc-700">/</span>
              <button
                type="button"
                onClick={handleHideAllLayers}
                className="font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                None
              </button>
            </div>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-900 lg:max-h-[548px] lg:overflow-y-auto">
            {sortedLayers.map((layer) => {
              const isVisible = visibleLayers[layer.id] !== false;
              const partCount = bomCountsByLayer[layer.id.toLowerCase()] || 0;
              const isSelectedLayer =
                selectedPart?.layerId.toLowerCase() === layer.id.toLowerCase();

              return (
                <div
                  key={layer.id}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors ${
                    isSelectedLayer
                      ? "bg-amber-50/80 dark:bg-amber-950/25"
                      : "hover:bg-zinc-50 dark:hover:bg-zinc-900/60"
                  }`}
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isVisible}
                      onChange={() => {
                        setIsPlaying(false);
                        onToggleLayer(layer.id);
                      }}
                      className="h-3.5 w-3.5 rounded border-zinc-300 accent-zinc-900 dark:border-zinc-700 dark:accent-amber-500"
                    />
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                      style={{ backgroundColor: layer.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] text-zinc-400">
                          {String(layer.order).padStart(2, "0")}
                        </span>
                        <span
                          className={`truncate text-xs font-medium ${
                            isVisible
                              ? "text-zinc-900 dark:text-zinc-100"
                              : "text-zinc-400 line-through dark:text-zinc-600"
                          }`}
                        >
                          {layer.label}
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-500">
                        {partCount} BOM {partCount === 1 ? "line" : "lines"}
                      </div>
                    </div>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      onToggleLayer(layer.id);
                    }}
                    aria-label={isVisible ? `Hide ${layer.label}` : `Show ${layer.label}`}
                    className={`rounded-md p-1.5 transition-colors ${
                      isVisible
                        ? "text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        : "text-zinc-400 hover:bg-zinc-200/70 dark:text-zinc-600 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Bottom Construction Sequence Scrubber */}
      <div className="overflow-hidden border-t border-zinc-200 bg-white px-4 py-3.5 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (!isPlaying && buildStep >= sortedLayers.length) {
                  onBuildStepChange(1);
                }
                setIsPlaying((p) => !p);
              }}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
              aria-label={isPlaying ? "Pause build sequence" : "Play build sequence"}
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
              )}
            </button>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={buildStep <= 1}
                onClick={() => {
                  setIsPlaying(false);
                  onBuildStepChange(Math.max(1, buildStep - 1));
                }}
                aria-label="Previous construction step"
                className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100 disabled:opacity-35 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={buildStep >= sortedLayers.length}
                onClick={() => {
                  setIsPlaying(false);
                  onBuildStepChange(Math.min(sortedLayers.length, buildStep + 1));
                }}
                aria-label="Next construction step"
                className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100 disabled:opacity-35 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Build Step {buildStep} / {sortedLayers.length}
                </span>
                {activeStepLayer && (
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {activeStepLayer.label}
                  </span>
                )}
              </div>
              {activeStepLayer?.description && (
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {activeStepLayer.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-1.5 md:w-64 lg:w-96">
            <input
              type="range"
              aria-label="Construction sequence scrubber"
              min={1}
              max={Math.max(1, sortedLayers.length)}
              step={1}
              value={buildStep}
              onChange={(e) => {
                setIsPlaying(false);
                onBuildStepChange(Number(e.target.value));
              }}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-zinc-200 accent-amber-600 dark:bg-zinc-800 dark:accent-amber-500"
            />
            <div className="flex justify-between px-0.5 font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
              {sortedLayers.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    onBuildStepChange(l.order);
                  }}
                  title={`Step ${l.order}: ${l.label}`}
                  className={`transition-colors ${
                    l.order <= buildStep
                      ? "font-semibold text-zinc-900 dark:text-zinc-100"
                      : "text-zinc-400 dark:text-zinc-600"
                  }`}
                >
                  {String(l.order).padStart(2, "0")}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
