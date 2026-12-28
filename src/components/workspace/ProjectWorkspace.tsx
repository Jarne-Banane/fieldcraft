"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  BookOpen,
  Box,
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
import { formatCurrency, humanizeCheckId } from "@/lib/modelUtils";
import { StatusBadge } from "@/components/StatusBadge";
import { ProofStatusBadge } from "@/components/ProofStatusBadge";
import { useTheme } from "@/components/ThemeProvider";
import { BomTable } from "./BomTable";
import { BuildGuideView } from "./BuildGuideView";
import { BuildLogView } from "./BuildLogView";
import { MemberProofInspector } from "@/components/platform/MemberProofInspector";
import {
  PRICING_MULTIPLIERS,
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
      <div className="flex h-[540px] w-full items-center justify-center rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] font-mono text-xs text-[#57534E] dark:border-zinc-800 dark:bg-[#0d1117] dark:text-zinc-400">
        Loading 3D architectural model…
      </div>
    ),
  }
);

type WorkspaceTab = "model" | "numbers" | "log";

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

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("numbers");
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
    setActiveTab("model");
    setTimeout(() => {
      viewerTopRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  }, []);

  const handleJumpToBom = useCallback((partId: string) => {
    setActiveTab("numbers");
    setTimeout(() => {
      const el = document.getElementById(`bom-row-${partId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }, []);

  const handleSyncPhaseIn3D = useCallback(
    (layerOrder: number) => {
      handleBuildStepChange(layerOrder);
      setActiveTab("model");
      setTimeout(() => {
        viewerTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    },
    [handleBuildStepChange]
  );

  // Single Unified Live Pricing Calculation (Shell × Regional Multiplier + Snapped Pods)
  const tierCfg = PRICING_MULTIPLIERS[pricingTier];
  const priceMult = 0.55 * tierCfg.lumberMult + 0.45 * tierCfg.sheetMult;
  const baseShellCost =
    meta.estimatedCostUsd > 0 ? meta.estimatedCostUsd : computedBomTotalUsd;
  const adjustedShellCost = baseShellCost * priceMult;
  const liveTotalCost = adjustedShellCost + podsAddedCost;
  const liveShellPerSqFt = meta.footprintSqFt > 0 ? adjustedShellCost / meta.footprintSqFt : 0;
  const combinedHours = Number((meta.buildTimeHours + podsAddedHours).toFixed(1));

  const showCieloVistaLedger =
    meta.slug === "cielo-vista-16x32-cabin" || meta.slug === "terlingua-12x16-basecamp";

  const githubProjectUrl = `${SITE_CONFIG.githubRepoUrl}/tree/main/public/projects/${meta.slug}`;

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Compact Top Summary Header */}
      <div className="no-print space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/#library"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[#57534E] transition-colors hover:text-[#141413] dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to design library</span>
          </Link>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            <a
              href={githubProjectUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#141413] bg-[#141413] px-3 py-1.5 text-[#FAF8F4] hover:border-[#C2410C] hover:bg-[#C2410C] dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
            >
              <Github className="h-3.5 w-3.5" />
              <span>Source Files</span>
            </a>
            {glbUrl && (
              <a
                href={glbUrl}
                download={`${meta.slug}.glb`}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#D6CFC2] bg-[#FAF8F4] px-2.5 py-1.5 text-[#141413] hover:border-[#141413] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <Download className="h-3.5 w-3.5" />
                <span>.glb</span>
              </a>
            )}
            {dxfUrl && (
              <a
                href={dxfUrl}
                download
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#D6CFC2] bg-[#FAF8F4] px-2.5 py-1.5 text-[#141413] hover:border-[#141413] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <FileCode2 className="h-3.5 w-3.5" />
                <span>.dxf</span>
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-5 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 dark:border-zinc-800 dark:bg-[#161614] lg:flex-row lg:items-center lg:justify-between lg:p-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={meta.status} />
              <span className="font-mono text-xs font-medium uppercase tracking-wider text-[#C2410C] dark:text-amber-400">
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
                  className="rounded-md border border-[#D6CFC2] bg-white px-2 py-0.5 font-mono text-xs text-[#44403C] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  DCR {maxDcr.toFixed(2)}
                  {meta.governingCheckId ? ` · ${humanizeCheckId(meta.governingCheckId)}` : ""}
                </span>
              )}
            </div>

            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-[#141413] dark:text-[#F5F2EB] sm:text-3xl">
              {meta.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#57534E] dark:text-zinc-400">
              {meta.summary || meta.tagline}
            </p>
          </div>

          {/* Unified Single Live Price & Key Metrics */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:shrink-0">
            <div className="rounded-lg border border-[#E2DDD2] bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-1 font-mono text-xs uppercase text-[#78716C] dark:text-zinc-400">
                <Ruler className="h-3.5 w-3.5" />
                <span>Size</span>
              </div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#141413] dark:text-zinc-50">
                {meta.footprintSqFt} sf
              </div>
              <div className="truncate font-mono text-xs text-[#57534E] dark:text-zinc-400">
                {meta.dimensions.widthFt}&apos;&times;{meta.dimensions.depthFt}&apos;
              </div>
            </div>

            <div className="rounded-lg border border-[#E2DDD2] bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-1 font-mono text-xs uppercase text-[#78716C] dark:text-zinc-400">
                <DollarSign className="h-3.5 w-3.5" />
                <span>{snappedPods.length > 0 ? "Live Total" : "Shell BOM"}</span>
              </div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#C2410C] dark:text-amber-400">
                {formatCurrency(liveTotalCost)}
              </div>
              <div className="font-mono text-xs text-[#57534E] dark:text-zinc-400">
                {snappedPods.length > 0
                  ? `${formatCurrency(adjustedShellCost)} + ${snappedPods.length} pod${snappedPods.length > 1 ? "s" : ""}`
                  : `$${liveShellPerSqFt.toFixed(0)}/sf`}
              </div>
            </div>

            <div className="rounded-lg border border-[#E2DDD2] bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-1 font-mono text-xs uppercase text-[#78716C] dark:text-zinc-400">
                <Clock className="h-3.5 w-3.5" />
                <span>Build</span>
              </div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#141413] dark:text-zinc-50">
                {combinedHours}h
              </div>
              <div className="font-mono text-xs text-[#57534E] dark:text-zinc-400">
                {bom.length} items
              </div>
            </div>
          </div>
        </div>

        {/* Single Unified Breakdown Banner when Pods or Non-Default Pricing Tier are Active */}
        {(snappedPods.length > 0 || pricingTier !== "mccoys_special_order") && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300/80 bg-amber-50/70 px-4 py-2.5 font-mono text-xs text-[#141413] dark:border-amber-800/60 dark:bg-amber-950/25 dark:text-zinc-100">
            <span>
              <strong>Estimate Breakdown:</strong> Shell ({tierCfg.label}):{" "}
              <strong>{formatCurrency(adjustedShellCost)}</strong>
              {snappedPods.length > 0 && (
                <>
                  {" "}
                  + {snappedPods.length} Snapped Pod{snappedPods.length > 1 ? "s" : ""}:{" "}
                  <strong>{formatCurrency(podsAddedCost)}</strong>
                </>
              )}
            </span>
            <span className="font-bold text-[#C2410C] dark:text-amber-400">
              Combined Total: {formatCurrency(liveTotalCost)} ({combinedHours}h)
            </span>
          </div>
        )}

        <SoloBuilderBadges
          realism={meta.realism}
          ircPermitExempt={meta.ircPermitExempt}
          darkSkyCompliant={meta.darkSkyCompliant}
          windMph={meta.siteBaseline.wind_v_ult_mph}
        />
      </div>

      {/* Primary 3-Tab Storytelling Structure (Zero 7,000px Wall) */}
      <div className="mt-6">
        <div
          role="tablist"
          aria-label="Shelter workspace views"
          className="no-print flex gap-2 overflow-x-auto border-b border-[#E2DDD2] pb-3 dark:border-zinc-800"
        >
          {(
            [
              {
                id: "model",
                label: "Source assembly & utilities",
                badge: `${snappedPods.length > 0 ? `+${snappedPods.length} pods` : `${meta.layers.length} layers`}`,
                icon: Box,
              },
              {
                id: "numbers",
                label: "Numbers & Buy List",
                badge: `${formatCurrency(liveTotalCost)} · ${bom.length} items`,
                icon: ShieldCheck,
              },
              {
                id: "log",
                label: "Build Guide & Field Log",
                badge: showCieloVistaLedger
                  ? `${cieloVistaCsvRows.filter((r) => r.ai_predicted_spec).length} field runs`
                  : "Steps & Details",
                icon: BookOpen,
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
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#141413] text-[#FAF8F4] dark:bg-[#F5F2EB] dark:text-[#141413]"
                    : "border border-[#D6CFC2] bg-[#FAF8F4] text-[#44403C] hover:border-[#141413] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                <span
                  className={`hidden rounded px-1.5 py-0.5 font-mono text-xs sm:inline ${
                    active
                      ? "bg-white/15 text-[#FAF8F4] dark:bg-black/10 dark:text-[#141413]"
                      : "bg-[#EAE5DA] text-[#57534E] dark:bg-zinc-800 dark:text-zinc-400"
                  }`}
                >
                  {badge}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 space-y-6">
          {/* TAB 1: 3D MODEL, SNAP-ON PODS & ZIP/SITE SCREENING */}
          {activeTab === "model" && (
            <div className="space-y-6">
              <div ref={viewerTopRef} className="no-print">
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

              {compatiblePods.length > 0 && (
                <section
                  aria-label="Snap-On Utility Pods Configurator"
                  className="no-print rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-4 dark:border-zinc-800 dark:bg-[#161614]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-amber-400">
                        <Plug className="h-4 w-4" />
                        Snap-On Utility Pods (Updates 3D + Total Below)
                      </div>
                      <p className="mt-0.5 text-xs text-[#57534E] dark:text-zinc-400">
                        Toggle modular power, plumbing, or rainwater pods to snap them beside this shelter.
                      </p>
                    </div>
                    <Link
                      href="/pods/"
                      className="inline-flex min-h-[38px] items-center rounded-lg border border-[#D6CFC2] bg-white px-3 py-1.5 font-mono text-xs font-semibold text-[#141413] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                    >
                      Pod Specs &rarr;
                    </Link>
                  </div>

                  <div className="mt-3 grid gap-2.5 md:grid-cols-3">
                    {compatiblePods.map((pod) => {
                      const active = Boolean(enabledPodIds[pod.pod_id]);
                      return (
                        <button
                          key={pod.pod_id}
                          type="button"
                          onClick={() => togglePod(pod.pod_id)}
                          className={`flex min-h-[56px] items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition-all ${
                            active
                              ? "border-[#C2410C] bg-amber-50/80 ring-1 ring-[#C2410C]/30 dark:border-amber-500 dark:bg-amber-950/30"
                              : "border-[#E2DDD2] bg-white hover:border-[#B8B0A0] dark:border-zinc-800 dark:bg-zinc-900/50"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Box className="h-4 w-4 shrink-0 text-[#C2410C]" />
                              <span className="truncate text-xs font-semibold text-[#141413] dark:text-zinc-50">
                                {pod.name}
                              </span>
                            </div>
                            <div className="mt-1 font-mono text-xs text-[#57534E] dark:text-zinc-400">
                              +{formatCurrency(pod.bom_summary.total_usd)} · +{pod.solo_builder_hours.total_hours}h
                            </div>
                          </div>
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                              active
                                ? "border-[#C2410C] bg-[#C2410C] text-white"
                                : "border-[#C6BFAF] bg-white dark:border-zinc-700 dark:bg-zinc-950"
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

              <div className="no-print grid gap-4 lg:grid-cols-2">
                <RegionalPriceSwapper
                  tier={pricingTier}
                  onChange={setPricingTier}
                  baseCostUsd={baseShellCost + podsAddedCost / priceMult}
                  footprintSqFt={meta.footprintSqFt}
                />
                <ZipCodeValidator
                  regionsData={regionsData}
                  designWindMph={meta.siteBaseline.wind_v_ult_mph}
                  designSnowPsf={meta.siteBaseline.ground_snow_psf}
                />
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] px-4 py-3 text-xs text-[#57534E] dark:border-zinc-800 dark:bg-[#161614] dark:text-zinc-400">
                <CloudSun className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C] dark:text-amber-400" />
                <div>
                  <span className="font-semibold text-[#141413] dark:text-zinc-200">
                    Site &amp; Code Envelope:
                  </span>{" "}
                  {meta.climateNotes}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: NUMBERS, SOURCING BUY LIST & STRUCTURAL PROOFS */}
          {activeTab === "numbers" && (
            <div className="space-y-6">
              <div className="no-print grid gap-4 lg:grid-cols-2">
                <RegionalPriceSwapper
                  tier={pricingTier}
                  onChange={setPricingTier}
                  baseCostUsd={baseShellCost + podsAddedCost / priceMult}
                  footprintSqFt={meta.footprintSqFt}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-4 text-xs dark:border-zinc-800 dark:bg-[#161614]">
                  <div>
                    <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#57534E] dark:text-zinc-400">
                      Shop Drawings &amp; Cut Exports
                    </div>
                    <p className="mt-1 text-xs text-[#57534E] dark:text-zinc-400">
                      Download machine-readable CAD geometry, DXF plans, and nesting CSVs.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 font-mono text-xs">
                    {cutListUrl && (
                      <a
                        href={cutListUrl}
                        download
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#D6CFC2] bg-white px-3 py-1.5 text-[#141413] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                      >
                        <Download className="h-3.5 w-3.5" />
                        cut_list.csv
                      </a>
                    )}
                    {shopDrawingUrl && (
                      <a
                        href={shopDrawingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#D6CFC2] bg-white px-3 py-1.5 text-[#141413] hover:border-[#141413] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                      >
                        <Download className="h-3.5 w-3.5" />
                        shop_drawing.svg
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <BomTable
                meta={meta}
                bom={bom}
                bomCsvRaw={bomCsvRaw}
                selectedPartId={selectedPart?.partId || null}
                onSelectBomRow={handleSelectBomRow}
                priceMultiplier={priceMult}
              />

              <MemberProofInspector proof={proof} selectedPart={selectedPart} />

              {feaResults && (
                <div className="rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-5 dark:border-zinc-800 dark:bg-[#161614]">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#141413] dark:text-zinc-100">
                    3D Direct-Stiffness Finite Element Analysis (fea_results.json)
                  </h3>
                  <pre className="mt-3 max-h-64 overflow-auto rounded-lg bg-[#141413] p-4 font-mono text-xs text-emerald-300">
                    {JSON.stringify(feaResults, null, 2)}
                  </pre>
                </div>
              )}

              {shopDrawingUrl && (
                <div className="overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] dark:border-zinc-800 dark:bg-[#161614]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DDD2] bg-[#F2EFE8] px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/70">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413] dark:text-zinc-100">
                      Parametric Architectural Shop Drawing (SVG)
                    </h3>
                    <a
                      href={shopDrawingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-xs font-semibold text-[#C2410C] hover:underline dark:text-amber-400"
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

          {/* TAB 3: BUILD GUIDE, CONNECTION DETAILS & AI-VS-REALITY FIELD LOG */}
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

              <BuildGuideView slug={meta.slug} markdown={buildGuideMd} />

              {details.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#141413] dark:text-zinc-100">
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
