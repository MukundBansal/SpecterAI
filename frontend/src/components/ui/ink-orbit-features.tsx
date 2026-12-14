"use client";

// Adapted from ink-orbit-features for SpecterAI's Command Center:
// 1. Live legal workflow diagram (Vault, Corpus, Assistant, Playbooks, Calendar -> SPECTERAI -> Memos & Reports)
// 2. Live integration sync hub (Vault, MongoDB, Groq AI, Firebase)
// 3. Multi-chart scrubbable analytics cards driven by real workspace telemetry.
//
// Zero external dependencies — React is the only import.

import React from "react";

export type InkFeatureCopy = { title: string; description: string };

export type InkSyncItem = {
  label: string;
  status: string;
  active?: boolean;
};

export type InkChartSeries = {
  id: string;
  title: string;
  description: string;
  values: number[];
  forecastFrom?: number;
  unit?: string;
  metricValue?: number | string;
  metricLabel?: string;
  labels?: string[];
  span?: "full" | "half";
};

export type InkFeatures = {
  tag: string;
  /** `*word*` sets a word in the muted tone; `\n` breaks the line. */
  title: string;
  collaboration: InkFeatureCopy;
  reports: InkFeatureCopy;
  integrations: InkFeatureCopy & { tools: string[]; items?: InkSyncItem[] };
  insights: InkFeatureCopy & {
    values: number[];
    forecastFrom: number;
    unit?: string;
    metricValue?: number | string;
    metricLabel?: string;
    labels?: string[];
  };
};

export type InkOrbitFeaturesProps = {
  /** `auto` follows prefers-color-scheme; SpecterAI defaults to `"light"`. */
  theme?: "light" | "dark" | "auto";
  /** Shown on the hub chip in the flow diagram (first word, uppercased). */
  brand?: string;
  tag?: string;
  title?: string;
  reportCount?: number;
  flowNodes?: readonly string[];
  syncHubLabel?: string;
  verifiedLabel?: string;
  memoPrefix?: string;
  windowPrefix?: string;
  collaboration?: Partial<InkFeatureCopy>;
  reports?: Partial<InkFeatureCopy>;
  integrations?: Partial<InkFeatures["integrations"]>;
  insights?: Partial<InkFeatures["insights"]>;
  /** Additional scrubbable InsightsCard charts rendered inside the Command Center bento grid. */
  extraCharts?: InkChartSeries[];
  className?: string;
  style?: React.CSSProperties;
};

/* ------------------------------------------------------------------ logic */

function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}

function chartPaths(values: number[], w: number, h: number, pad: number) {
  const safeValues = values.length > 0 ? values : [0, 0];
  const n = safeValues.length;
  const lo = Math.min(...safeValues);
  const hi = Math.max(...safeValues);
  const span = hi - lo || 1;
  const pts = safeValues.map(
    (v, i) =>
      [
        pad + (n < 2 ? 0 : (i / (n - 1)) * (w - pad * 2)),
        h - pad - ((v - lo) / span) * (h - pad * 2),
      ] as [number, number],
  );
  let line = "";
  pts.forEach(([x, y], i) => {
    if (i === 0) {
      line = "M" + x.toFixed(1) + "," + y.toFixed(1);
      return;
    }
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    line +=
      " C" +
      cx.toFixed(1) +
      "," +
      py.toFixed(1) +
      " " +
      cx.toFixed(1) +
      "," +
      y.toFixed(1) +
      " " +
      x.toFixed(1) +
      "," +
      y.toFixed(1);
  });
  const area = n
    ? line +
      " L" +
      pts[n - 1][0].toFixed(1) +
      "," +
      (h - pad) +
      " L" +
      pts[0][0].toFixed(1) +
      "," +
      (h - pad) +
      " Z"
    : "";
  return { line, area, points: pts };
}

function nearestIndex(xs: number[], x: number): number {
  let best = 0;
  for (let i = 1; i < xs.length; i++) {
    if (Math.abs(xs[i] - x) < Math.abs(xs[best] - x)) best = i;
  }
  return best;
}

// "Smart *Legal*\nOperations" -> lines of { text, muted } runs.
function parseTitle(s: string): { text: string; muted: boolean }[][] {
  return s.split(/\n|\\n/).map((line) => {
    const out: { text: string; muted: boolean }[] = [];
    line.split("*").forEach((text, i) => {
      if (text) out.push({ text, muted: i % 2 === 1 });
    });
    return out;
  });
}

/* --------------------------------------------------------------- defaults */

const D_FEATURES: InkFeatures = {
  tag: "Command Center",
  title: "Legal *Workflow*\nIntelligence",
  collaboration: {
    title: "Unified Matter Pipeline",
    description:
      "Vault contracts, Indian statutes, Assistant Q&A, Playbooks, and Compliance deadlines flow through SpecterAI in real time.",
  },
  reports: {
    title: "Structured Legal Memos",
    description:
      "Every clause review, statutory search, and risk audit compiles into citation-backed executive memos and PDFs.",
  },
  integrations: {
    title: "Connected Systems",
    description:
      "Live synchronization across Matter Vaults, MongoDB Atlas, Groq AI inference, and Firebase authentication.",
    tools: ["Vault", "MongoDB", "Groq AI", "Firebase"],
    items: [
      { label: "Vault", status: "Matter storage ready", active: true },
      { label: "MongoDB", status: "Atlas synced", active: true },
      { label: "Groq AI", status: "Llama inference online", active: true },
      { label: "Firebase", status: "Auth verified", active: true },
    ],
  },
  insights: {
    title: "Workspace Telemetry",
    description:
      "Scrub across recent activity windows to inspect real query, document, and automation throughput.",
    values: [0, 0, 0, 0, 0, 0, 0],
    forecastFrom: 5,
    unit: "events",
  },
};

/* -------------------------------------------------------------- component */

export function InkOrbitFeatures({
  theme = "light",
  brand = "SpecterAI",
  tag = D_FEATURES.tag,
  title = D_FEATURES.title,
  reportCount,
  flowNodes,
  syncHubLabel = "SYNC HUB",
  verifiedLabel = "VERIFIED",
  memoPrefix = "MEMO #",
  windowPrefix = "Window",
  collaboration,
  reports,
  integrations,
  insights,
  extraCharts = [],
  className = "",
  style,
}: InkOrbitFeaturesProps) {
  const uid = "ib" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const F: InkFeatures = {
    tag,
    title,
    collaboration: { ...D_FEATURES.collaboration, ...collaboration },
    reports: { ...D_FEATURES.reports, ...reports },
    integrations: { ...D_FEATURES.integrations, ...integrations },
    insights: { ...D_FEATURES.insights, ...insights },
  };

  const [dark, setDark] = React.useState(theme === "dark");
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      setDark(theme === "dark");
      return;
    }
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setDark(theme === "auto" ? scheme.matches : theme === "dark");
      setReduced(motion.matches);
    };
    sync();
    scheme.addEventListener?.("change", sync);
    motion.addEventListener?.("change", sync);
    return () => {
      scheme.removeEventListener?.("change", sync);
      motion.removeEventListener?.("change", sync);
    };
  }, [theme]);

  const [featRef, featIn] = useInView(0.08);

  return (
    <div
      className={"ib-root " + className}
      data-theme={dark ? "dark" : "light"}
      style={style}
    >
      <style>{IB_CSS}</style>
      <div className="ib-shell">
        <section className="ib-sec" aria-labelledby={uid + "feat"}>
          <div className="ib-reveal" ref={featRef as never} data-in={featIn}>
            {(F.tag || F.title) && (
              <div className="ib-head" id={uid + "feat"}>
                {F.tag && <span className="ib-tag">{F.tag}</span>}
                {F.title && <Title text={F.title} />}
              </div>
            )}
            <div className="ib-bento">
              <FlowCard
                brand={brand}
                features={F}
                reportCount={reportCount}
                flowNodes={flowNodes}
                verifiedLabel={verifiedLabel}
                memoPrefix={memoPrefix}
                uid={uid}
                reduced={reduced}
                inView={featIn}
              />
              <IntegrationsCard
                copy={F.integrations}
                syncHubLabel={syncHubLabel}
                uid={uid}
                reduced={reduced}
              />
              <InsightsCard copy={F.insights} windowPrefix={windowPrefix} uid={uid + "m"} />
              {extraCharts.map((chart) => (
                <InsightsCard
                  key={chart.id}
                  copy={chart}
                  windowPrefix={windowPrefix}
                  uid={uid + chart.id}
                />
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default InkOrbitFeatures;

/* ---------------------------------------------------------------- pieces */

function useInView(threshold = 0.2) {
  const ref = React.useRef<HTMLElement | null>(null);
  const [inView, setInView] = React.useState(true);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver !== "function") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView, threshold]);
  return [ref, inView] as const;
}

function Brackets() {
  return (
    <>
      <span className="ib-c ib-c-tl" aria-hidden="true" />
      <span className="ib-c ib-c-tr" aria-hidden="true" />
      <span className="ib-c ib-c-bl" aria-hidden="true" />
      <span className="ib-c ib-c-br" aria-hidden="true" />
    </>
  );
}

function Title({
  text,
  className = "ib-h2",
  as = "h2",
}: {
  text: string;
  className?: string;
  as?: "h2" | "h3";
}) {
  const Tag = as;
  return (
    <Tag className={className}>
      {parseTitle(text).map((line, i) => (
        <span key={i}>
          {line.map((run, j) => (
            <React.Fragment key={j}>
              {run.muted ? (
                <span className="ib-muted" style={{ display: "inline" }}>
                  {run.text}
                </span>
              ) : (
                run.text
              )}
            </React.Fragment>
          ))}
        </span>
      ))}
    </Tag>
  );
}

function Mark({ size = 18 }: { size?: number }) {
  // SpecterAI legal scales emblem
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v18" />
      <path d="M5 7h14" />
      <path d="M5 7l-2.5 6a3 3 0 0 0 5 0L5 7z" />
      <path d="M19 7l-2.5 6a3 3 0 0 0 5 0L19 7z" />
      <path d="M8.5 21h7" />
    </svg>
  );
}

function WorkflowNodeGlyph({ index }: { index: number }) {
  const k = index % 5;
  return (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {k === 0 && (
        <>
          {/* Vault folder */}
          <path d="M-6 -4h4.5l1.5 2H6v6.5a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1z" />
        </>
      )}
      {k === 1 && (
        <>
          {/* Statutes book */}
          <path d="M-5 -5.5h4.5a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 0-1.5-1H-5z" />
          <path d="M5 -5.5H.5A1.5 1.5 0 0 0-1 -4v8.5a1.5 1.5 0 0 1 1.5-1H5z" />
        </>
      )}
      {k === 2 && (
        <>
          {/* Assistant chat */}
          <path d="M-5.5 -4.5h11a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H-1l-3.5 2.5V3.5h-1a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z" />
        </>
      )}
      {k === 3 && (
        <>
          {/* Playbooks shield */}
          <path d="M0 -6l5 2v4c0 3.2-2.1 5.4-5 6.5-2.9-1.1-5-3.3-5-6.5v-4z" />
          <path d="M-2 0l1.5 1.5L2.5 -1.5" />
        </>
      )}
      {k === 4 && (
        <>
          {/* Compliance Calendar */}
          <rect x="-5.5" y="-4.5" width="11" height="9.5" rx="1.2" />
          <path d="M-5.5 -1.2h11M-2.5 -6v2.5M2.5 -6v2.5" />
        </>
      )}
    </g>
  );
}

function SystemGlyph({ label, index }: { label: string; index: number }) {
  const norm = label.toLowerCase();
  if (norm.includes("vault")) {
    return (
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M-6.5 -4.5h4.5l1.6 2H6.5v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z" />
        <path d="M-2.5 1.5h5" />
      </g>
    );
  }
  if (norm.includes("mongo")) {
    return (
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <ellipse cx="0" cy="-4" rx="5.5" ry="2.2" />
        <path d="M-5.5 -4v8c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2v-8" />
        <path d="M-5.5 0c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2" />
      </g>
    );
  }
  if (norm.includes("groq")) {
    return (
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="-4" y="-4" width="8" height="8" rx="1.5" />
        <path d="M-2 -6.5v2.5M2 -6.5v2.5M-2 4v2.5M2 4v2.5M-6.5 -2H-4M-6.5 2H-4M4 -2h2.5M4 2h2.5" />
      </g>
    );
  }
  if (norm.includes("fire")) {
    return (
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M0 -6.5L5 -4v4c0 3.2-2.2 5.6-5 6.8-2.8-1.2-5-3.6-5-6.8v-4z" />
        <circle cx="0" cy="0" r="1.4" />
      </g>
    );
  }
  return <WorkflowNodeGlyph index={index} />;
}

function FlowCard({
  brand,
  features,
  reportCount,
  flowNodes,
  verifiedLabel = "VERIFIED",
  memoPrefix = "MEMO #",
  uid,
  reduced,
  inView,
}: {
  brand: string;
  features: InkFeatures;
  reportCount?: number;
  flowNodes?: readonly string[];
  verifiedLabel?: string;
  memoPrefix?: string;
  uid: string;
  reduced: boolean;
  inView: boolean;
}) {
  const baseCount = typeof reportCount === "number" ? reportCount : 128;
  const [reports, setReports] = React.useState(baseCount);
  const [side, setSide] = React.useState<"" | "left" | "right">("");

  React.useEffect(() => {
    setReports(baseCount);
  }, [baseCount]);

  React.useEffect(() => {
    if (reduced || !inView) return;
    const t = setInterval(() => setReports((n) => n + 1), 3600);
    return () => clearInterval(t);
  }, [reduced, inView]);

  const workflowInputs = [
    { x: 54, y: 38, name: flowNodes?.[0] || "Vault · Matter Contracts", short: "VAULT" },
    { x: 108, y: 24, name: flowNodes?.[1] || "Corpus · Indian Statutes", short: "LAWS" },
    { x: 160, y: 40, name: flowNodes?.[2] || "Assistant · Legal Q&A", short: "ASK" },
    { x: 46, y: 98, name: flowNodes?.[3] || "Playbooks · Risk Review", short: "RISKS" },
    { x: 152, y: 116, name: flowNodes?.[4] || "Calendar · GST/ROC/DPDPA", short: "DATES" },
  ];

  const L1 = "M122,68 C196,68 210,100 262,100";
  const L2 = "M122,74 C186,74 206,120 262,120";
  const R1 = "M378,100 C412,100 418,86 450,86";
  const R2 = "M378,120 C412,120 418,134 450,134";
  const chip = brand.split(" ")[0].toUpperCase();
  const chipLong = chip.length * 6.7 > 58;
  const rays = uid + "rays";
  const glow = uid + "glow";

  return (
    <div className="ib-frame ib-frame-hover ib-wide">
      <Brackets />
      <div className="ib-card" style={{ padding: 0, overflow: "hidden" }}>
        <svg
          className="ib-diagram"
          viewBox="0 0 640 178"
          role="img"
          aria-label={
            "Legal inputs flow through " +
            brand +
            " into structured compliance memos and reports"
          }
        >
          <defs>
            <radialGradient
              id={glow}
              cx="320"
              cy="110"
              r="190"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0" stopColor="var(--ib-raise)" stopOpacity="1" />
              <stop offset="1" stopColor="var(--ib-raise)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={rays} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0"
                stopColor="var(--ib-line-strong)"
                stopOpacity=".55"
              />
              <stop
                offset="1"
                stopColor="var(--ib-line-strong)"
                stopOpacity="0"
              />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="640" height="178" fill={"url(#" + glow + ")"} />
          {[-62, -38, -14, 14, 38, 62].map((a, i) => (
            <path
              key={i}
              d={
                "M320,110 L" +
                (320 + Math.sin((a * Math.PI) / 180) * 260) +
                "," +
                (110 - Math.cos((a * Math.PI) / 180) * 260) +
                " L" +
                (320 + Math.sin(((a + 7) * Math.PI) / 180) * 260) +
                "," +
                (110 - Math.cos(((a + 7) * Math.PI) / 180) * 260) +
                "Z"
              }
              fill={"url(#" + rays + ")"}
              opacity=".45"
            />
          ))}

          {/* Left: SpecterAI Legal Inputs cluster */}
          <g
            onMouseEnter={() => setSide("left")}
            onMouseLeave={() => setSide("")}
          >
            <rect x="18" y="8" width="180" height="136" fill="transparent" />
            {workflowInputs.map((m, i) => (
              <line
                key={"l" + i}
                x1={m.x}
                y1={m.y}
                x2="108"
                y2="71"
                stroke="var(--ib-line-strong)"
                strokeDasharray="2 3"
              />
            ))}
            <g transform="translate(95,58)">
              <rect width="26" height="26" rx="5" className="ib-node" />
              <g transform="translate(5,5)" style={{ color: "var(--ib-accent)" }}>
                <Mark size={16} />
              </g>
            </g>
            {workflowInputs.map((m, i) => (
              <g
                key={i}
                className="ib-av"
                tabIndex={0}
                role="img"
                aria-label={m.name}
              >
                <g transform={"translate(" + m.x + "," + m.y + ")"}>
                  <circle
                    r="13"
                    fill="var(--ib-raise)"
                    stroke="var(--ib-line-strong)"
                    strokeWidth="1.2"
                  />
                  <g style={{ color: "var(--ib-accent)" }}>
                    <WorkflowNodeGlyph index={i} />
                  </g>
                  <circle
                    cx="9.5"
                    cy="9.5"
                    r="2.6"
                    fill="#15803d"
                    stroke="var(--ib-paper)"
                    className="ib-presence"
                  />
                </g>
                <g
                  className="ib-av-tip"
                  transform={"translate(" + m.x + "," + (m.y - 21) + ")"}
                >
                  <rect
                    x={-m.name.length * 2.4 - 7}
                    y="-9"
                    width={m.name.length * 4.8 + 14}
                    height="14"
                    rx="3"
                    fill="var(--ib-inv)"
                  />
                  <text
                    x="0"
                    y="1"
                    textAnchor="middle"
                    fontSize="7.5"
                    fill="var(--ib-inv-ink)"
                    fontFamily="var(--ib-sans)"
                  >
                    {m.name}
                  </text>
                </g>
              </g>
            ))}
          </g>

          {/* Flow connectors */}
          {[L1, L2].map((d, i) => (
            <path
              key={d}
              d={d}
              className={
                "ib-flow" +
                (side === "left" ? " ib-flow-on" : "") +
                (i ? " ib-dash" : "")
              }
            />
          ))}
          {[R1, R2].map((d, i) => (
            <path
              key={d}
              d={d}
              className={
                "ib-flow" +
                (side === "right" ? " ib-flow-on" : "") +
                (i ? " ib-dash" : "")
              }
            />
          ))}
          {!reduced &&
            [L1, L2, R1, R2].map((d, i) => (
              <circle key={"p" + i} r="2.3" className="ib-pkt">
                <animateMotion
                  dur={2.2 + (i % 2) * 0.6 + "s"}
                  begin={i * 0.35 + "s"}
                  repeatCount="indefinite"
                  path={d}
                />
              </circle>
            ))}

          {/* Center hub chip */}
          <g transform="translate(262,88)">
            <rect
              x="-4"
              y="-4"
              width="124"
              height="52"
              rx="8"
              fill="none"
              stroke="var(--ib-line)"
              className={reduced ? undefined : "ib-glow"}
            />
            <rect
              width="116"
              height="44"
              rx="6"
              className="ib-node"
              style={{ filter: "drop-shadow(0 6px 10px rgba(60,42,30,.12))" }}
            />
            <g transform="translate(13,14)" style={{ color: "var(--ib-accent)" }}>
              <Mark size={16} />
            </g>
            <text
              x="36"
              y="26"
              fontSize="8.5"
              letterSpacing="1.4"
              fontWeight="700"
              fill="var(--ib-soft)"
              fontFamily="var(--ib-sans)"
              textLength={chipLong ? 58 : undefined}
              lengthAdjust={chipLong ? "spacingAndGlyphs" : undefined}
            >
              {chip}
            </text>
            <path
              d="M100 18l4 4-4 4"
              fill="none"
              stroke="var(--ib-muted)"
              strokeWidth="1.3"
            />
          </g>

          {/* Right: Generated Legal Memos / Reports stack */}
          <g
            onMouseEnter={() => setSide("right")}
            onMouseLeave={() => setSide("")}
          >
            {[2, 1, 0].map((k) => (
              <g
                key={reports - k}
                transform={
                  "translate(" + (450 + k * 12) + "," + (40 - k * 10) + ")"
                }
                opacity={1 - k * 0.24}
              >
                <g className={"ib-sheet" + (k === 0 ? " ib-sheet-new" : "")}>
                  <rect
                    width="138"
                    height="102"
                    rx="4"
                    fill="var(--ib-raise)"
                    stroke="var(--ib-line-strong)"
                  />
                  {k === 0 && (
                    <>
                      <text
                        x="10"
                        y="16"
                        fontSize="7"
                        fill="var(--ib-muted)"
                        fontFamily="var(--ib-mono)"
                      >
                        {memoPrefix + reports}
                      </text>
                      <rect
                        x="10"
                        y="24"
                        width="72"
                        height="5"
                        rx="1"
                        fill="var(--ib-accent)"
                        opacity=".85"
                      />
                      <rect
                        x="10"
                        y="33"
                        width="96"
                        height="3"
                        rx="1"
                        fill="var(--ib-line-strong)"
                      />
                      <rect
                        x="10"
                        y="39"
                        width="82"
                        height="3"
                        rx="1"
                        fill="var(--ib-line-strong)"
                      />
                      <rect
                        x="10"
                        y="49"
                        width="116"
                        height="26"
                        rx="2"
                        fill="var(--ib-card)"
                        stroke="var(--ib-line)"
                      />
                      <path
                        d="M18 67 L38 58 L58 63 L82 54 L106 59 L118 55"
                        fill="none"
                        stroke="var(--ib-accent)"
                        strokeWidth="1.4"
                      />
                      <rect
                        x="10"
                        y="81"
                        width="54"
                        height="3"
                        rx="1"
                        fill="var(--ib-line-strong)"
                      />
                      <text
                        x="126"
                        y="94"
                        textAnchor="end"
                        fontSize="7"
                        fill="var(--ib-accent)"
                        fontWeight="600"
                        fontFamily="var(--ib-mono)"
                      >
                        {verifiedLabel}
                      </text>
                    </>
                  )}
                </g>
              </g>
            ))}
          </g>
        </svg>

        <div className="ib-flow-foot">
          <div className="ib-foot">
            <h3 className="ib-h3">{features.collaboration.title}</h3>
            <p className="ib-p">{features.collaboration.description}</p>
          </div>
          <div className="ib-foot">
            <h3 className="ib-h3">{features.reports.title}</h3>
            <p className="ib-p">{features.reports.description}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function IntegrationsCard({
  copy,
  syncHubLabel = "SYNC HUB",
  uid,
  reduced,
}: {
  copy: InkFeatures["integrations"];
  syncHubLabel?: string;
  uid: string;
  reduced: boolean;
}) {
  const items: InkSyncItem[] =
    copy.items && copy.items.length > 0
      ? copy.items
      : (copy.tools || []).map((t) => ({
          label: t,
          status: "Connected",
          active: true,
        }));

  const count = Math.max(items.length, 1);
  const [active, setActive] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (reduced || paused || count <= 1) return;
    const t = setInterval(() => setActive((i) => (i + 1) % count), 2200);
    return () => clearInterval(t);
  }, [reduced, paused, count]);

  const currentItem = items[active] || { label: "System", status: "Ready", active: true };
  const xs = count === 4 ? [56, 126, 194, 264] : items.map((_, i) => 48 + ((224 / Math.max(count - 1, 1)) * i));

  return (
    <div className="ib-frame ib-frame-hover">
      <Brackets />
      <div className="ib-card" style={{ padding: 0, overflow: "hidden" }}>
        <svg
          className="ib-diagram"
          viewBox="0 0 320 176"
          role="img"
          aria-label="Live integrations synced with SpecterAI"
        >
          <defs>
            <linearGradient id={uid + "ig"} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--ib-card)" stopOpacity=".7" />
              <stop offset="1" stopColor="var(--ib-paper)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="320" height="176" fill={"url(#" + uid + "ig)"} />

          {/* Top chip */}
          <g transform="translate(106,18)">
            <rect width="108" height="28" rx="6" className="ib-node" />
            <g transform="translate(10,6)" style={{ color: "var(--ib-accent)" }}>
              <Mark size={16} />
            </g>
            <text
              x="32"
              y="18"
              fontSize="8.5"
              fontWeight="700"
              letterSpacing="1.2"
              fill="var(--ib-soft)"
              fontFamily="var(--ib-sans)"
            >
              {syncHubLabel}
            </text>
          </g>

          {/* Vertical trunks to system nodes */}
          {xs.map((x, i) => {
            const on = i === active;
            const pathD = `M160,46 C160,72 ${x},68 ${x},92`;
            return (
              <g key={i}>
                <path
                  d={pathD}
                  className={"ib-flow" + (on ? " ib-flow-on" : "")}
                />
                {!reduced && on && (
                  <circle r="2.3" className="ib-pkt">
                    <animateMotion dur="1.4s" repeatCount="indefinite" path={pathD} />
                  </circle>
                )}
              </g>
            );
          })}

          {/* System nodes */}
          {items.map((item, i) => {
            const x = xs[i] ?? 160;
            const on = i === active;
            const isHealthy = item.active !== false;
            return (
              <g
                key={item.label + i}
                transform={`translate(${x},112)`}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => {
                  setPaused(true);
                  setActive(i);
                }}
                onMouseLeave={() => setPaused(false)}
                onClick={() => setActive(i)}
                tabIndex={0}
                role="button"
                aria-label={`${item.label}: ${item.status}`}
              >
                <rect
                  x="-22"
                  y="-20"
                  width="44"
                  height="40"
                  rx="7"
                  fill={on ? "var(--ib-raise)" : "var(--ib-card)"}
                  stroke={on ? "var(--ib-accent)" : "var(--ib-line-strong)"}
                  strokeWidth={on ? "1.5" : "1"}
                />
                <g style={{ color: on ? "var(--ib-accent)" : "var(--ib-soft)" }}>
                  <SystemGlyph label={item.label} index={i} />
                </g>
                <circle
                  cx="15"
                  cy="-13"
                  r="2.8"
                  fill={isHealthy ? "#15803d" : "#b45309"}
                />
                <text
                  x="0"
                  y="32"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight={on ? "700" : "500"}
                  fill={on ? "var(--ib-ink)" : "var(--ib-muted)"}
                  fontFamily="var(--ib-sans)"
                >
                  {item.label}
                </text>
              </g>
            );
          })}

          {/* Active status pill */}
          <g transform="translate(160,162)">
            <text
              textAnchor="middle"
              fontSize="8"
              fill="var(--ib-muted)"
              fontFamily="var(--ib-mono)"
            >
              {`${currentItem.label.toUpperCase()} · ${currentItem.status}`}
            </text>
          </g>
        </svg>

        <div className="ib-foot">
          <h3 className="ib-h3">{copy.title}</h3>
          <p className="ib-p">{copy.description}</p>
        </div>
      </div>
    </div>
  );
}

function InsightsCard({
  copy,
  windowPrefix = "Window",
  uid,
}: {
  copy: InkChartSeries | InkFeatures["insights"];
  windowPrefix?: string;
  uid: string;
}) {
  const values = copy.values && copy.values.length > 0 ? copy.values : [0, 0];
  const forecastFrom =
    typeof copy.forecastFrom === "number"
      ? clamp(copy.forecastFrom, 0, Math.max(values.length - 1, 0))
      : Math.max(values.length - 2, 0);
  const unit = copy.unit ? " " + copy.unit : "";
  const w = 320;
  const h = 148;
  const pad = 16;
  const { line, area, points } = React.useMemo(
    () => chartPaths(values, w, h, pad),
    [values],
  );
  const xs = React.useMemo(() => points.map(([x]) => x), [points]);
  const [idx, setIdx] = React.useState(Math.max(values.length - 1, 0));

  React.useEffect(() => {
    setIdx(Math.max(values.length - 1, 0));
  }, [values.length]);

  const activePoint = points[idx] || [pad, h - pad];
  const activeVal = values[idx] ?? 0;
  const activeLabel = copy.labels?.[idx] || `${windowPrefix} ${idx + 1}`;
  const splitX = points[forecastFrom]?.[0] ?? w - pad;
  const gradId = uid + "g";
  const clipHist = uid + "ch";
  const clipFc = uid + "cf";
  const isWide = "span" in copy && copy.span === "full";

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * w;
    setIdx(nearestIndex(xs, svgX));
  };

  return (
    <div className={"ib-frame ib-frame-hover" + (isWide ? " ib-wide" : "")}>
      <Brackets />
      <div className="ib-card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="ib-chart-top">
          <div>
            {copy.metricLabel && (
              <div className="ib-chart-kicker">{copy.metricLabel}</div>
            )}
            <div className="ib-chart-val">
              {copy.metricValue !== undefined ? copy.metricValue : activeVal}
            </div>
          </div>
          <div className="ib-chart-pill">
            <span>{activeLabel}</span>
            <strong>{activeVal + unit}</strong>
          </div>
        </div>

        <svg
          className="ib-diagram"
          viewBox={`0 0 ${w} ${h}`}
          style={{ cursor: "crosshair", touchAction: "none" }}
          onPointerMove={onMove}
          onPointerDown={onMove}
          role="img"
          aria-label={copy.title}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--ib-accent)" stopOpacity=".24" />
              <stop offset="1" stopColor="var(--ib-accent)" stopOpacity=".02" />
            </linearGradient>
            <clipPath id={clipHist}>
              <rect x="0" y="0" width={splitX} height={h} />
            </clipPath>
            <clipPath id={clipFc}>
              <rect x={splitX} y="0" width={w - splitX} height={h} />
            </clipPath>
          </defs>

          {/* Subtle horizontal guides */}
          {[0.25, 0.5, 0.75].map((f, i) => (
            <line
              key={i}
              x1={pad}
              x2={w - pad}
              y1={pad + (h - pad * 2) * f}
              y2={pad + (h - pad * 2) * f}
              stroke="var(--ib-line)"
              strokeDasharray="2 3"
            />
          ))}

          {/* Historical area + line */}
          <path d={area} fill={`url(#${gradId})`} clipPath={`url(#${clipHist})`} />
          <path
            d={line}
            fill="none"
            stroke="var(--ib-accent)"
            strokeWidth="2"
            clipPath={`url(#${clipHist})`}
          />

          {/* Recent / forecast tail */}
          <path
            d={area}
            fill={`url(#${gradId})`}
            opacity=".6"
            clipPath={`url(#${clipFc})`}
          />
          <path
            d={line}
            fill="none"
            stroke="var(--ib-accent)"
            strokeWidth="1.8"
            strokeDasharray="4 3"
            clipPath={`url(#${clipFc})`}
          />

          {/* Baseline dots */}
          {points.map(([px, py], i) => (
            <circle
              key={i}
              cx={px}
              cy={py}
              r={i === idx ? 4.2 : 2.1}
              fill={i === idx ? "var(--ib-accent)" : "var(--ib-raise)"}
              stroke="var(--ib-accent)"
              strokeWidth="1.4"
            />
          ))}

          {/* Active scrubber hairline */}
          <line
            x1={activePoint[0]}
            x2={activePoint[0]}
            y1={pad - 4}
            y2={h - pad + 4}
            stroke="var(--ib-accent)"
            strokeOpacity=".35"
            strokeDasharray="2 2"
          />
        </svg>

        <div className="ib-foot">
          <h3 className="ib-h3">{copy.title}</h3>
          <p className="ib-p">{copy.description}</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- css */

const IB_CSS = `
.ib-root {
  --ib-page: #f5f1eb;
  --ib-paper: #faf7f2;
  --ib-card: #f2ece2;
  --ib-raise: #ffffff;
  --ib-ink: #1c1917;
  --ib-soft: #3c2a1e;
  --ib-muted: #66615b;
  --ib-faint: #9a948c;
  --ib-accent: #3c2a1e;
  --ib-line: rgba(60, 42, 30, 0.12);
  --ib-line-strong: rgba(60, 42, 30, 0.24);
  --ib-inv: #3c2a1e;
  --ib-inv-ink: #faf7f2;
  --ib-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --ib-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  color: var(--ib-ink);
  font-family: var(--ib-sans);
}

.ib-root[data-theme="dark"] {
  --ib-page: #181411;
  --ib-paper: #211c18;
  --ib-card: #2a231e;
  --ib-raise: #312923;
  --ib-ink: #f5f1eb;
  --ib-soft: #e7dfd4;
  --ib-muted: #b5aba0;
  --ib-faint: #847a70;
  --ib-accent: #d4b996;
  --ib-line: rgba(245, 241, 235, 0.12);
  --ib-line-strong: rgba(245, 241, 235, 0.24);
  --ib-inv: #f5f1eb;
  --ib-inv-ink: #1c1917;
}

.ib-shell {
  width: 100%;
}

.ib-sec {
  padding: 0;
}

.ib-head {
  margin-bottom: 16px;
}

.ib-tag {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ib-muted);
  margin-bottom: 6px;
}

.ib-h2 {
  margin: 0;
  font-size: clamp(22px, 2.5vw, 30px);
  line-height: 1.12;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--ib-ink);
}

.ib-h2 > span {
  display: block;
}

.ib-muted {
  color: var(--ib-muted);
}

.ib-bento {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.ib-wide {
  grid-column: 1 / -1;
}

@media (max-width: 820px) {
  .ib-bento {
    grid-template-columns: 1fr;
  }
}

.ib-frame {
  position: relative;
  border: 1px solid var(--ib-line);
  background: var(--ib-paper);
  border-radius: 12px;
  transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}

.ib-frame-hover:hover {
  border-color: var(--ib-line-strong);
  box-shadow: 0 10px 28px -18px rgba(60, 42, 30, 0.28);
}

.ib-c {
  position: absolute;
  width: 8px;
  height: 8px;
  pointer-events: none;
  border-color: var(--ib-accent);
  opacity: 0.45;
  z-index: 2;
}

.ib-c-tl { top: -1px; left: -1px; border-top: 1.5px solid; border-left: 1.5px solid; border-top-left-radius: 6px; }
.ib-c-tr { top: -1px; right: -1px; border-top: 1.5px solid; border-right: 1.5px solid; border-top-right-radius: 6px; }
.ib-c-bl { bottom: -1px; left: -1px; border-bottom: 1.5px solid; border-left: 1.5px solid; border-bottom-left-radius: 6px; }
.ib-c-br { bottom: -1px; right: -1px; border-bottom: 1.5px solid; border-right: 1.5px solid; border-bottom-right-radius: 6px; }

.ib-card {
  position: relative;
  border-radius: 12px;
  background: var(--ib-paper);
}

.ib-diagram {
  display: block;
  width: 100%;
  height: auto;
}

.ib-flow-foot {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-top: 1px solid var(--ib-line);
  background: var(--ib-paper);
}

@media (max-width: 640px) {
  .ib-flow-foot {
    grid-template-columns: 1fr;
  }
}

.ib-flow-foot .ib-foot + .ib-foot {
  border-left: 1px solid var(--ib-line);
}

@media (max-width: 640px) {
  .ib-flow-foot .ib-foot + .ib-foot {
    border-left: none;
    border-top: 1px solid var(--ib-line);
  }
}

.ib-foot {
  padding: 16px 18px;
  border-top: 1px solid var(--ib-line);
}

.ib-flow-foot .ib-foot {
  border-top: none;
}

.ib-h3 {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ib-ink);
  letter-spacing: -0.01em;
}

.ib-p {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--ib-muted);
}

.ib-chart-top {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px 2px;
}

.ib-chart-kicker {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ib-muted);
  margin-bottom: 2px;
}

.ib-chart-val {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1;
  color: var(--ib-ink);
  font-variant-numeric: tabular-nums;
}

.ib-chart-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--ib-card);
  border: 1px solid var(--ib-line);
  font-size: 11px;
  color: var(--ib-muted);
  font-variant-numeric: tabular-nums;
}

.ib-chart-pill strong {
  color: var(--ib-soft);
  font-weight: 600;
}

.ib-node {
  fill: var(--ib-raise);
  stroke: var(--ib-line-strong);
  stroke-width: 1;
}

.ib-flow {
  fill: none;
  stroke: var(--ib-line-strong);
  stroke-width: 1.25;
  transition: stroke 0.25s ease, stroke-width 0.25s ease;
}

.ib-flow-on {
  stroke: var(--ib-accent);
  stroke-width: 1.65;
}

.ib-dash {
  stroke-dasharray: 4 4;
}

.ib-pkt {
  fill: var(--ib-accent);
}

.ib-av {
  cursor: pointer;
  outline: none;
}

.ib-av-tip {
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s ease;
}

.ib-av:hover .ib-av-tip,
.ib-av:focus-visible .ib-av-tip {
  opacity: 1;
}

.ib-presence {
  animation: ib-pulse 2.2s ease-in-out infinite;
}

.ib-glow {
  animation: ib-glow 2.8s ease-in-out infinite;
}

.ib-sheet {
  transition: transform 0.35s ease;
}

.ib-sheet-new {
  animation: ib-drop 0.45s cubic-bezier(0.2, 0.9, 0.25, 1) both;
}

@keyframes ib-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}

@keyframes ib-glow {
  0%, 100% { opacity: 0.35; }
  50% { opacity: 0.95; }
}

@keyframes ib-drop {
  from { transform: translateY(-6px); opacity: 0.7; }
  to { transform: none; opacity: 1; }
}

.ib-reveal {
  opacity: 0;
  transform: translateY(8px);
  transition: opacity 0.4s ease, transform 0.4s ease;
}

.ib-reveal[data-in="true"] {
  opacity: 1;
  transform: none;
}
`;
