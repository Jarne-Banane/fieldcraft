"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Bookmark,
  Box,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LayoutGrid,
  List,
  MapPin,
  Search,
  SlidersHorizontal,
  SquareDashed,
  Tags,
  X,
} from "lucide-react";
import type { FieldVarianceCsvRow, ProjectCardSummary } from "@/types/project";
import { hasStaging } from "@/lib/layouts";
import { ModelFallback } from "../viewer/ModelFallback";
import { conceptImage, designs } from "@/lib/designs";
import { formatCurrency } from "@/lib/modelUtils";

const Showcase = dynamic(
  () => import("./HomeTerlinguaShowcase").then((m) => m.HomeTerlinguaShowcase),
  {
    ssr: false,
    loading: () => <p className="p-10">Loading model…</p>,
  },
);

export interface PodCardSummary {
  pod_id: string;
  name: string;
  category: string;
  previewUrl: string;
  totalUsd: number;
  soloHours: number;
  portCount: number;
  footprintLabel: string;
}

const order = Object.keys(designs);
const title = (p: ProjectCardSummary) => designs[p.slug]?.[0] ?? p.title;
const defaults = {
  type: "",
  status: "",
  budget: "",
  solo: false,
  small: false,
  sky: false,
  field: false,
  saved: false,
};
const storageKey = "fieldcraft-saved-designs";

function Metrics({ project }: { project: ProjectCardSummary }) {
  return (
    <div className="design-metrics">
      <span>
        <SquareDashed />
        {project.footprintSqFt} sq ft
      </span>
      <span>
        <Tags />
        {formatCurrency(project.shellCostUsd)} shell
      </span>
      <span>
        <Clock3 />
        {Math.round(project.buildTimeHours)} hrs
      </span>
    </div>
  );
}

export function ProjectGallery({
  projects,
  pods = [],
  variancePreview = [],
}: {
  projects: ProjectCardSummary[];
  pods?: PodCardSummary[];
  variancePreview?: FieldVarianceCsvRow[];
}) {
  const [index, setIndex] = useState(0);
  const [model, setModel] = useState<ProjectCardSummary | null>(null);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(defaults);
  const [sort, setSort] = useState("featured");
  const [list, setList] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [cad, setCad] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    try {
      const items = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(items))
        setSaved(items.filter((s) => projects.some((p) => p.slug === s)));
    } catch {
      /* Storage may be disabled. */
    }
  }, [projects]);

  function save(slug: string) {
    const updated = saved.includes(slug)
      ? saved.filter((s) => s !== slug)
      : [...saved, slug];
    setSaved(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      /* Session only */
    }
  }

  function preview(p: ProjectCardSummary) {
    setModel(p);
    viewer.current?.showModal();
  }

  const catalog = [...projects].sort(
    (a, b) =>
      (order.indexOf(a.slug) + 1 || Infinity) -
      (order.indexOf(b.slug) + 1 || Infinity),
  );
  const featured = catalog[index];
  if (!featured)
    return <p className="page-width py-12">No designs available.</p>;
  const filterCount = Object.values(filters).filter(Boolean).length;
  const results = catalog.filter((p) => {
    const haystack = [
      p.title,
      title(p),
      p.slug,
      p.tagline,
      p.type,
      p.buildingClassLabel,
      p.footprintSqFt,
    ]
      .join(" ")
      .toLowerCase();
    return (
      (!filters.type || filters.type === p.type) &&
      (!filters.status || filters.status === p.status) &&
      (!filters.budget || p.shellCostUsd <= Number(filters.budget)) &&
      (!filters.solo || p.soloFeasible) &&
      (!filters.small || p.ircPermitExempt) &&
      (!filters.sky || p.darkSkyCompliant) &&
      (!filters.saved || saved.includes(p.slug)) &&
      (!filters.field ||
        ["Built & Proven", "Prototyping"].includes(p.status)) &&
      query
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every((word) => haystack.includes(word))
    );
  });
  if (sort === "price") results.sort((a, b) => a.shellCostUsd - b.shellCostUsd);
  if (sort === "size")
    results.sort((a, b) => b.footprintSqFt - a.footprintSqFt);
  if (sort === "time")
    results.sort((a, b) => a.buildTimeHours - b.buildTimeHours);
  function clearFilters() {
    setFilters(defaults);
    setQuery("");
    setSort("featured");
  }
  const isCielo = featured.slug === "cielo-vista-16x32-cabin";

  return (
    <>
      <section
        className="feature"
        aria-label="Featured designs"
        data-panorama={isCielo}
      >
        <img
          key={featured.slug}
          className="feature-image"
          fetchPriority="high"
          alt=""
          src={
            isCielo
              ? "/concepts/cielo-vista-panorama.webp"
              : conceptImage(featured.slug)
          }
        />
        <div className="page-width">
          <div className="feature-copy" aria-live="polite">
            <p className="eyebrow">Featured design</p>
            <h1 className={title(featured).length >= 14 ? "long-name" : ""}>
              {title(featured)}
            </h1>
            <Metrics project={featured} />
            <div className="feature-actions">
              <Link href={`/projects/${featured.slug}/`}>View project</Link>
              <button onClick={() => preview(featured)}>
                <Box size={19} /> Explore in 3D
              </button>
            </div>
          </div>
          <div className="feature-footer">
            <span>
              <MapPin size={16} /> Terlingua, Texas <i /> Concept render
            </span>
            <div className="carousel">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <span
                  style={{ width: ((index + 1) / catalog.length) * 100 + "%" }}
                />
              </div>
              <span>{catalog.length}</span>
              <button
                aria-label="Previous design"
                onClick={() =>
                  setIndex((index + catalog.length - 1) % catalog.length)
                }
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Next design"
                onClick={() => setIndex((index + 1) % catalog.length)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section
        className="page-width catalog"
        id="catalog"
        aria-label="Design catalog"
      >
        <div className="catalog-bar">
          <h2>
            Design catalog <sup aria-live="polite">{results.length}</sup>
          </h2>
          <div className="catalog-tools">
            <label>
              <Search size={18} />
              <input
                type="search"
                aria-label="Search designs"
                placeholder="Search designs"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <button
              className="filters"
              onClick={() => drawer.current?.showModal()}
            >
              <SlidersHorizontal size={17} /> Filters
              {filterCount ? ` (${filterCount})` : ""}
            </button>
            <button
              className="saved"
              aria-label="Saved designs"
              title="Saved designs"
              aria-pressed={filters.saved}
              onClick={() => setFilters({ ...filters, saved: !filters.saved })}
            >
              <Bookmark size={18} />
              {saved.length || null}
            </button>
            <div className="layout-toggle">
              <button
                aria-label="Grid view"
                aria-pressed={!list}
                onClick={() => setList(false)}
              >
                <LayoutGrid size={17} />
              </button>
              <button
                aria-label="List view"
                aria-pressed={list}
                onClick={() => setList(true)}
              >
                <List size={19} />
              </button>
            </div>
          </div>
        </div>
        {(filterCount > 0 || query || sort !== "featured" || cad) && (
          <div className="filter-summary">
            {filters.saved
              ? "Saved designs"
              : `${results.length} matching designs`}
            {cad && " · CAD previews"}
            <button
              onClick={() => {
                clearFilters();
                setCad(false);
              }}
            >
              Reset view
            </button>
          </div>
        )}

        <dialog
          ref={drawer}
          className="filter-panel"
          aria-label="Filter designs"
          onClick={(e) => e.target === drawer.current && drawer.current.close()}
        >
          <div>
            <div className="flex justify-between items-center">
              <h3>Filter designs</h3>
              <button
                aria-label="Close filters"
                onClick={() => drawer.current?.close()}
              >
                <X />
              </button>
            </div>
            <label>
              Sort by
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="featured">Featured</option>
                <option value="price">Lowest shell cost</option>
                <option value="size">Largest area</option>
                <option value="time">Shortest build time</option>
              </select>
            </label>
            {(["type", "status"] as const).map((k) => (
              <label key={k}>
                {k === "type" ? "Design type" : "Project status"}
                <select
                  value={filters[k]}
                  onChange={(e) =>
                    setFilters({ ...filters, [k]: e.target.value })
                  }
                >
                  <option value="">All</option>
                  {Array.from(new Set(catalog.map((p) => p[k]))).map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ))}
            <label>
              Shell limit ($)
              <input
                type="number"
                min="0"
                value={filters.budget}
                placeholder="Any budget"
                onChange={(e) =>
                  setFilters({ ...filters, budget: e.target.value })
                }
              />
            </label>
            {(
              [
                ["small", "Permit exemption candidates"],
                ["solo", "Solo build"],
                ["sky", "Dark-sky lighting"],
                ["field", "Built or prototyped"],
                ["saved", "Saved designs"],
              ] as const
            ).map(([k, name]) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={filters[k]}
                  onChange={() => setFilters({ ...filters, [k]: !filters[k] })}
                />
                {name}
              </label>
            ))}
            <label>
              <input
                type="checkbox"
                checked={cad}
                onChange={() => setCad(!cad)}
              />
              Show CAD previews
            </label>
            <div className="flex justify-between items-center">
              <button
                onClick={() => {
                  clearFilters();
                  setCad(false);
                }}
              >
                Reset
              </button>
              <button
                className="primary"
                onClick={() => drawer.current?.close()}
              >
                Show results ({results.length})
              </button>
            </div>
          </div>
        </dialog>

        {!results.length && (
          <div className="text-center py-14">
            <h3>
              {filters.saved && !saved.length
                ? "No saved designs yet"
                : "No designs match"}
            </h3>
            <p className="my-4">
              {filters.saved && !saved.length
                ? "Use the bookmark on a design to save it here."
                : "Try a different search or budget."}
            </p>
            <button onClick={clearFilters} className="primary">
              Show all designs
            </button>
          </div>
        )}
        <div className={list ? "design-list" : "design-grid"}>
          {results.map((p, i) => (
            <article className="design" key={p.slug}>
              <Link href={`/projects/${p.slug}/`} className="design-photo">
                <img
                  loading={i < 3 ? "eager" : "lazy"}
                  alt={title(p) + (cad ? " CAD preview" : " concept render")}
                  src={
                    cad
                      ? `/projects/${p.slug}/preview.png`
                      : conceptImage(p.slug)
                  }
                />
                <span>{p.type}</span>
              </Link>
              <button
                className="bookmark"
                aria-pressed={saved.includes(p.slug)}
                aria-label={`Save ${title(p)}`}
                onClick={() => save(p.slug)}
              >
                <Bookmark
                  size={18}
                  fill={saved.includes(p.slug) ? "currentColor" : "none"}
                />
              </button>
              <div className="design-info">
                <Link href={`/projects/${p.slug}/`}>
                  <h3>{title(p)}</h3>
                </Link>
                <Metrics project={p} />
                {list && <p>{designs[p.slug]?.[1] || p.tagline}</p>}
                <div className="design-links">
                  <span>
                    {p.status} · {p.proofPassed}/{p.proofTotal} checks passed
                  </span>
                  <button
                    onClick={() => preview(p)}
                    aria-label={`Preview ${title(p)} in 3D`}
                  >
                    <Box size={16} />
                    3D
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="caption">
          Concept renders illustrate possible finishes and furnishings. Check
          the model and materials list for what the shell estimate includes.
        </p>

        <dialog
          className="quick-look"
          ref={viewer}
          aria-label="3D preview"
          onClose={() => setModel(null)}
        >
          {model && (
            <>
              <div className="flex items-center justify-between px-5 py-4">
                <h3>{title(model)}</h3>
                <button
                  aria-label="Close 3D preview"
                  onClick={() => viewer.current?.close()}
                >
                  <X />
                </button>
              </div>
              <ModelFallback slug={model.slug}>
                <Showcase project={model} />
              </ModelFallback>
              {hasStaging(model.slug) && (
                <p className="px-4 pt-3 text-sm">
                  Concept furniture is shown for scale and excluded from the
                  shell cost.
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <span className="text-sm">
                  Drag to orbit · Scroll or pinch to zoom
                </span>
                <Link className="primary" href={`/projects/${model.slug}/`}>
                  View project
                </Link>
              </div>
            </>
          )}
        </dialog>

        <section className="field-notes">
          <img
            src="/projects/desert-micro-shelter/photos/desert-framing-build.jpg"
            loading="lazy"
            alt="Mojave shelter framing on site"
          />
          <div>
            <p className="eyebrow">Field notes</p>
            <h2>Building in Terlingua</h2>
            <p>
              Fieldcraft grew out of two West Texas builds. See how the Mojave
              went together, or follow the changes we made to Cielo Vista when
              the plans met the job site.
            </p>
            <Link href="/projects/desert-micro-shelter/#field-log">
              Mojave build photos
            </Link>
            <Link href="/projects/cielo-vista-16x32-cabin/#field-log">
              Cielo Vista field log ({variancePreview.length})
            </Link>
          </div>
        </section>
        <h2>Utility pods</h2>
        <div className="design-grid mt-5">
          {pods.map((p) => (
            <Link key={p.pod_id} href="/pods/">
              <img
                src={p.previewUrl}
                alt=""
                loading="lazy"
                className="rounded-lg w-full"
              />
              <h3 className="mt-4">{p.name}</h3>
              <p className="caption">
                {formatCurrency(p.totalUsd)} · {p.footprintLabel} ·{" "}
                {p.portCount} ports
              </p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
