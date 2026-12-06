"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Box,
  Camera,
  Check,
  Clock,
  CloudSun,
  DollarSign,
  Download,
  FileCode2,
  Github,
  Plug,
  Ruler,
  ShieldCheck,
  TableProperties,
} from "lucide-react";
import type {
  BomItem,
  ConnectionDetail,
  FieldVarianceCsvRow,
  LoadedProject,
  RegionsData,
  SelectedPartInfo,
  UtilityPod,
} from "@/types/project";
import { SITE_CONFIG } from "@/config/site";
import { formatCurrency } from "@/lib/modelUtils";
import { StatusBadge } from "@/components/StatusBadge";
import { ProofStatusBadge } from "@/components/ProofStatusBadge";
import { useTheme } from "@/components/ThemeProvider";
import { BomTable } from "./BomTable";
import { BuildGuideView } from "./BuildGuideView";
import { BuildLogView } from "./BuildLogView";
import { MemberProofInspector } from "@/components/platform/MemberProofInspector";
import {
  PricingTier,
  RegionalPriceSwapper,
} from "@/components/platform/RegionalPriceSwapper";
import { ZipCodeValidator } from "@/components/platform/ZipCodeValidator";
import { SoloBuilderBadges } from "@/components/platform/SoloBuilderBadges";
import { VarianceLedgerCard } from "@/components/platform/VarianceLedgerCard";
import { StayInPrototypeBanner } from "@/components/platform/StayInPrototypeBanner";
import { EngineeringDisclaimer } from "@/components/platform/EngineeringDisclaimer";
import {
  ConnectionDetailsPanel,
  LaserKitCard,
} from "@/components/platform/ConnectionDetailsPanel";

const ProjectViewer3D = dynamic(
  () =>
    import("@/components/viewer/ProjectViewer3D").then(
      (mod) => mod.ProjectViewer3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[540px] w-full items-center justify-center rounded-xl border border-zinc-200 bg-[#eef0ec] font-mono text-xs text-zinc-500 dark:border-zinc-800 dark:bg-[#0d1117]">
        Initializing Anti-Slop WebGL 3D architectural workspace…
      </div>
    ),
  }
);

type WorkspaceTab = "bom" | "proof" | "guide" | "log";

export function ProjectWorkspace({
  project,
  regionsData,
  details = [],
  compatiblePods = [],
  cieloVistaCsvRows = [],
}: {
  project: LoadedProject;
  regionsData: RegionsData;
  details?: ConnectionDetail[];
  compatiblePods?: UtilityPod[];
  cieloVistaCsvRows?: FieldVarianceCsvRow[];
}) {
  const {
    meta,
    bom,
    bomCsvRaw,
    buildGuideMd,
    proof,
    varianceLedger,
    feaResults,
    hasGlb,
    glbUrl,
    glbBytes,
    shopDrawingUrl,
    dxfUrl,
    cutListUrl,
    computedBomTotalUsd,
    maxDcr,
  } = project;
  const { isDark } = useTheme();
  const viewerTopRef = useRef<HTMLDivElement>(null);

  const sortedLayers = useMemo(
    () => [...meta.layers].sort((a, b) => a.order - b.order),
    [meta.layers]
  );

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("bom");
  const [pricingTier, setPricingTier] = useState<PricingTier>("mccoys_special_order");
  const [buildStep, setBuildStep] = useState<number>(sortedLayers.length);
  const [visibleLayers, setVisibleLayers] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const l of sortedLayers) initial[l.id] = true;
    return initial;
  });
  const [selectedPart, setSelectedPart] = useState<SelectedPartInfo | null>(null);
  const [enabledPodIds, setEnabledPodIds] = useState<Record<string, boolean>>({});

  const snappedPods = useMemo(
    () => compatiblePods.filter((p) => enabledPodIds[p.pod_id]),
    [compatiblePods, enabledPodIds]
  );

  const podsAddedCost = useMemo(
    () => snappedPods.reduce((s, p) => s + p.bom_summary.total_usd, 0),
    [snappedPods]
  );
  const podsAddedHours = useMemo(
    () => snappedPods.reduce((s, p) => s + (p.solo_builder_hours.total_hours || 0), 0),
    [snappedPods]
  );

  const togglePod = useCallback((podId: string) => {
    setEnabledPodIds((prev) => ({ ...prev, [podId]: !prev[podId] }));
  }, []);

  const handleBuildStepChange = useCallback(
    (step: number) => {
      setBuildStep(step);
      const next: Record<string, boolean> = {};
      for (const l of sortedLayers) {
        next[l.id] = l.order <= step;
      }
      setVisibleLayers(next);
    },
    [sortedLayers]
  );

  const handleToggleLayer = useCallback((layerId: string) => {
    setVisibleLayers((prev) => ({
      ...prev,
      [layerId]: prev[layerId] === false,
    }));
  }, []);

  const handleSelectBomRow = useCallback((item: BomItem) => {
    setVisibleLayers((prev) => ({
      ...prev,
      [item.layer]: true,
    }));
    setSelectedPart({
      meshName: `${item.layer}_${item.part_id}`,
      partId: item.part_id,
      layerId: item.layer,
      label: item.item_name,
      dimensionsText: `${item.nominal_size}${
        item.cut_length_in ? ` × ${item.cut_length_in}"` : ""
      }`,
      bomItem: item,
    });
    viewerTopRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  const handleJumpToBom = useCallback((partId: string) => {
    setActiveTab("bom");
    setTimeout(() => {
      const el = document.getElementById(`bom-row-${partId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }, []);

  const handleSyncPhaseIn3D = useCallback(
    (layerOrder: number) => {
      handleBuildStepChange(layerOrder);
      viewerTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [handleBuildStepChange]
  );

  const shellCost =
    meta.estimatedCostUsd > 0 ? meta.estimatedCostUsd : computedBomTotalUsd;
  const combinedCost = shellCost + podsAddedCost;
  const combinedHours = Number((meta.buildTimeHours + podsAddedHours).toFixed(1));

  const showCieloVistaLedger =
    meta.slug === "cielo-vista-16x32-cabin" || meta.slug === "terlingua-12x16-basecamp";

  const githubProjectUrl = `${SITE_CONFIG.githubRepoUrl}/tree/main/public/projects/${meta.slug}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Breadcrumb & Header */}
      <div className="no-print space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to 15-Building Atlas</span>
          </Link>

          {/* Direct Machine-Readable & GitHub Downloads */}
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <a
              href={githubProjectUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-zinc-900 bg-zinc-950 px-2.5 py-1 text-white hover:bg-amber-600 hover:border-amber-600 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-amber-400"
            >
              <Github className="h-3 w-3" />
              Edit on GitHub
            </a>
            {glbUrl && (
              <a
                href={glbUrl}
                download
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
              >
                <Download className="h-3 w-3" />
                model.glb
              </a>
            )}
            {dxfUrl && (
              <a
                href={dxfUrl}
                download
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
              >
                <FileCode2 className="h-3 w-3" />
                floor_plan.dxf
              </a>
            )}
            {shopDrawingUrl && (
              <a
                href={shopDrawingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
              >
                <Download className="h-3 w-3" />
                shop_drawing.svg
              </a>
            )}
            {cutListUrl && (
              <a
                href={cutListUrl}
                download
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
              >
                <Download className="h-3 w-3" />
                cut_list.csv
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={meta.status} />
              <span className="rounded-md bg-zinc-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                {meta.version}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-amber-700 dark:text-amber-400">
                {meta.type}
              </span>
              {proof && (
                <ProofStatusBadge
                  status={proof.overall_status}
                  passed={proof.summary.passed}
                  warned={proof.summary.warned}
                  failed={proof.summary.failed}
                  total={proof.checks.length}
                />
              )}
              {maxDcr !== null && (
                <span
                  title={meta.governingCheckLabel || meta.governingCheckId || "Governing DCR"}
                  className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                >
                  Max DCR {maxDcr.toFixed(3)}
                  {meta.governingCheckId ? ` · ${meta.governingCheckId}` : ""}
                </span>
              )}
            </div>

            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
              {meta.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {meta.summary || meta.tagline}
            </p>
          </div>

          {/* Key Architectural Metrics */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:shrink-0">
            <div className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                <Ruler className="h-3 w-3" />
                <span>Footprint</span>
              </div>
              <div className="mt-0.5 font-mono text-base font-bold text-zinc-950 dark:text-zinc-50">
                {meta.footprintSqFt} sf
              </div>
              <div className="truncate font-mono text-[10px] text-zinc-500">
                {meta.dimensions.widthFt}&apos;&times;{meta.dimensions.depthFt}&apos;&times;
                {meta.dimensions.heightFt}&apos;
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                <DollarSign className="h-3 w-3" />
                <span>{snappedPods.length > 0 ? "Shell + Pods" : "Shell BOM"}</span>
              </div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#C4552D] dark:text-amber-400">
                {formatCurrency(combinedCost)}
              </div>
              <div className="font-mono text-[10px] text-zinc-500">
                {meta.turnkeyCostUsd && snappedPods.length === 0
                  ? `Turnkey ${formatCurrency(meta.turnkeyCostUsd)}`
                  : `$${meta.costPerSqFtUsd.toFixed(2)}/sf shell`}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                <Clock className="h-3 w-3" />
                <span>Est. Build</span>
              </div>
              <div className="mt-0.5 font-mono text-base font-bold text-zinc-950 dark:text-zinc-50">
                {combinedHours} hrs
              </div>
              <div className="font-mono text-[10px] text-zinc-500">
                {bom.length} BOM lines
              </div>
            </div>
          </div>
        </div>

        {/* Solo-Builder Realism & Compliance Badges */}
        <SoloBuilderBadges
          realism={meta.realism}
          ircPermitExempt={meta.ircPermitExempt}
          darkSkyCompliant={meta.darkSkyCompliant}
          windMph={meta.siteBaseline.wind_v_ult_mph}
        />

        {/* Climate & Load Envelope Strip */}
        <div className="flex items-start gap-2 rounded-xl border border-zinc-200/90 bg-white/80 px-3.5 py-2.5 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/80 dark:text-zinc-400">
          <CloudSun className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="font-semibold text-zinc-900 dark:text-zinc-200">
              Site &amp; Code Envelope:
            </span>{" "}
            {meta.climateNotes}
          </div>
        </div>
      </div>

      {/* Full-Width Anti-Slop Interactive 3D Workspace */}
      <div ref={viewerTopRef} className="no-print mt-6">
        <ProjectViewer3D
          meta={meta}
          bom={bom}
          proof={proof}
          snappedPods={snappedPods}
          hasGlb={hasGlb}
          glbUrl={glbUrl}
          glbBytes={glbBytes}
          visibleLayers={visibleLayers}
          onToggleLayer={handleToggleLayer}
          onSetVisibleLayers={setVisibleLayers}
          buildStep={buildStep}
          onBuildStepChange={handleBuildStepChange}
          selectedPart={selectedPart}
          onSelectPart={setSelectedPart}
          onJumpToBom={handleJumpToBom}
          isDark={isDark}
        />
      </div>

      {/* Live 3D Snap-On Utility Pods Configurator */}
      {compatiblePods.length > 0 && (
        <section
          aria-label="Snap-On Utility Pods Configurator"
          className="no-print mt-5 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                <Plug className="h-3.5 w-3.5" />
                Live 3D Snap-On Off-Grid Utility Pods
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Toggle modular utility pods below to snap their <code>.glb</code> assemblies live
                beside this shelter in the 3D viewer and compute combined turnkey BOM cost.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {snappedPods.length > 0 && (
                <div className="text-right font-mono text-xs">
                  <div className="text-[10px] uppercase text-zinc-500">Combined Turnkey</div>
                  <div className="font-bold text-[#C4552D] dark:text-amber-400">
                    {formatCurrency(combinedCost)} (+{formatCurrency(podsAddedCost)})
                  </div>
                </div>
              )}
              <Link
                href="/pods/"
                className="rounded-lg border border-zinc-200 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                Full Pod Specs &rarr;
              </Link>
            </div>
          </div>

          <div className="mt-3 grid gap-2.5 md:grid-cols-3">
            {compatiblePods.map((pod) => {
              const active = Boolean(enabledPodIds[pod.pod_id]);
              return (
                <button
                  key={pod.pod_id}
                  type="button"
                  onClick={() => togglePod(pod.pod_id)}
                  className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-all ${
                    active
                      ? "border-amber-600 bg-amber-50/80 ring-1 ring-amber-600/30 dark:border-amber-500 dark:bg-amber-950/30"
                      : "border-zinc-200 bg-zinc-50/70 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900/50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Box className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span className="truncate text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                        {pod.name}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                      +{formatCurrency(pod.bom_summary.total_usd)} · +{pod.solo_builder_hours.total_hours}h ·{" "}
                      {pod.utility_ports.length} ports
                    </div>
                  </div>
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      active
                        ? "border-amber-600 bg-amber-600 text-white"
                        : "border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-950"
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Regional Price Swapper + US ZIP-Code Load Screener */}
      <div className="no-print mt-5 grid gap-4 lg:grid-cols-2">
        <RegionalPriceSwapper
          tier={pricingTier}
          onChange={setPricingTier}
          baseCostUsd={combinedCost}
          footprintSqFt={meta.footprintSqFt}
        />
        <ZipCodeValidator
          regionsData={regionsData}
          designWindMph={meta.siteBaseline.wind_v_ult_mph}
          designSnowPsf={meta.siteBaseline.ground_snow_psf}
        />
      </div>

      {/* Directly Surface Cielo Vista Field Variance Ledger when applicable */}
      {showCieloVistaLedger && cieloVistaCsvRows.length > 0 && (
        <section className="no-print mt-6 space-y-3 rounded-2xl border border-amber-300/70 bg-amber-50/30 p-5 dark:border-amber-800/60 dark:bg-amber-950/15">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#C4552D] dark:text-amber-400">
              <Activity className="h-4 w-4" />
              <span>Live Terlingua Sim-to-Real Variance Telemetry (Cielo Vista Field Runs)</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("log")}
              className="font-mono text-xs font-semibold text-amber-800 underline dark:text-amber-300"
            >
              View Full Variance Log &amp; Submit Entry &rarr;
            </button>
          </div>
          <VarianceLedgerCard
            ledger={varianceLedger}
            cieloVistaRows={cieloVistaCsvRows}
            projectSlug={meta.slug}
          />
        </section>
      )}

      {/* Workspace Tabs */}
      <div className="mt-8">
        <div
          role="tablist"
          aria-label="Project documentation sections"
          className="no-print flex flex-wrap gap-1.5 border-b border-zinc-200 pb-3 dark:border-zinc-800"
        >
          {(
            [
              {
                id: "bom",
                label: "BOM & Cut List",
                badge: `${bom.length} items · ${formatCurrency(shellCost)}`,
                icon: TableProperties,
              },
              {
                id: "proof",
                label: "Structural Proof & Drawings",
                badge: proof
                  ? `${proof.summary.passed}/${proof.checks.length} ${proof.overall_status}`
                  : "Code Checks",
                icon: ShieldCheck,
              },
              {
                id: "guide",
                label: "Build Guide & Details",
                badge: "GC Steps & SVGs",
                icon: BookOpen,
              },
              {
                id: "log",
                label: "AI-vs-Reality & Build Log",
                badge: showCieloVistaLedger
                  ? `${cieloVistaCsvRows.filter((r) => r.ai_predicted_spec).length} Field Runs`
                  : `${meta.buildLog.length} Field Notes`,
                icon: Camera,
              },
            ] as const
          ).map(({ id, label, badge, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-zinc-950 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950"
                    : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                <span
                  className={`hidden rounded-md px-1.5 py-0.5 font-mono text-[10px] sm:inline ${
                    active
                      ? "bg-white/15 text-zinc-100 dark:bg-black/10 dark:text-zinc-800"
                      : "bg-zinc-100 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400"
                  }`}
                >
                  {badge}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 space-y-6">
          {activeTab === "bom" && (
            <BomTable
              meta={meta}
              bom={bom}
              bomCsvRaw={bomCsvRaw}
              selectedPartId={selectedPart?.partId || null}
              onSelectBomRow={handleSelectBomRow}
            />
          )}

          {activeTab === "proof" && (
            <div className="space-y-6">
              <MemberProofInspector proof={proof} selectedPart={selectedPart} />

              {feaResults && (
                <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                    3D Direct-Stiffness Finite Element Analysis (fea_results.json)
                  </h3>
                  <pre className="mt-3 max-h-64 overflow-auto rounded-lg bg-zinc-950 p-4 font-mono text-[11px] text-emerald-300">
                    {JSON.stringify(feaResults, null, 2)}
                  </pre>
                </div>
              )}

              {shopDrawingUrl && (
                <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                  <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/70">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                      Parametric Architectural Shop Drawing (SVG)
                    </h3>
                    <a
                      href={shopDrawingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
                    >
                      Open Full Blueprint &rarr;
                    </a>
                  </div>
                  <div className="bg-white p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={shopDrawingUrl}
                      alt={`${meta.title} architectural shop drawing`}
                      className="mx-auto max-h-[560px] w-full object-contain"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "guide" && (
            <div className="space-y-8">
              <BuildGuideView slug={meta.slug} markdown={buildGuideMd} />

              {details.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                    Standardized SVG Connection Details
                  </h3>
                  <ConnectionDetailsPanel
                    details={details}
                    referencedIds={meta.detailsReferenced}
                  />
                </div>
              )}

              {meta.slug.includes("tipi") && <LaserKitCard />}
            </div>
          )}

          {activeTab === "log" && (
            <div className="space-y-8">
              <VarianceLedgerCard
                ledger={varianceLedger}
                cieloVistaRows={showCieloVistaLedger ? cieloVistaCsvRows : []}
                projectSlug={meta.slug}
              />

              {meta.buildLog.length > 0 && (
                <BuildLogView
                  entries={meta.buildLog}
                  layers={sortedLayers}
                  onSyncPhaseIn3D={handleSyncPhaseIn3D}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Living Showroom Prototype Stay Banner + Engineering Disclaimer */}
      <div className="mt-10 space-y-6">
        <StayInPrototypeBanner projectName={meta.title} />
        <EngineeringDisclaimer />
      </div>
    </div>
  );
}
