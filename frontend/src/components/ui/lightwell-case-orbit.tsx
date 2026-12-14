"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";

/* ------------------------------------------------------------------ types */

type Kind =
  | "disc"
  | "bust"
  | "waves"
  | "stripes"
  | "burst"
  | "dots"
  | "skyline"
  | "pills";

export type OrbitCase = {
  id?: string;
  client: string;
  head: string;
  line: string;
  desc: string;
  stat1: [string, string];
  stat2: [string, string];
  role: string;
  channels: string;
  year: string;
  frame: string;
  from: string;
  to: string;
  ink: string;
  hot: string;
  kind: Kind;
  side: boolean;
  /** Optional photo (URL or data URI). Without one the card draws its own poster art. */
  image?: string;
  /** object-position for the photo, e.g. "50% 30%". */
  focus?: string;
};

export type KnowledgeSourceRecord = {
  id: string;
  title: string;
  jurisdiction: string;
  source_text: string;
  created_at?: string;
  qdrant_point_id?: string | null;
};

/* Warm judicial & parchment-inspired editorial palettes for SpecterAI */
const LEGAL_PALETTES: Array<
  Pick<OrbitCase, "frame" | "from" | "to" | "ink" | "hot" | "kind" | "side">
> = [
  {
    frame: "#3c2a1e",
    from: "#7a563d",
    to: "#24170f",
    ink: "#faf7f2",
    hot: "#e7cfa7",
    kind: "skyline",
    side: true,
  },
  {
    frame: "#8c5b0c",
    from: "#d8b467",
    to: "#5c3b07",
    ink: "#fff8eb",
    hot: "#2f1e03",
    kind: "stripes",
    side: true,
  },
  {
    frame: "#5c2b29",
    from: "#b85c52",
    to: "#3b1716",
    ink: "#fdf4f2",
    hot: "#f4c7be",
    kind: "disc",
    side: false,
  },
  {
    frame: "#26463a",
    from: "#4d856f",
    to: "#162b23",
    ink: "#f2faf6",
    hot: "#bee3d2",
    kind: "waves",
    side: false,
  },
  {
    frame: "#2b3a4a",
    from: "#5d7791",
    to: "#18222d",
    ink: "#f3f7fb",
    hot: "#c4d8ec",
    kind: "dots",
    side: false,
  },
  {
    frame: "#6e4e2e",
    from: "#d4ba96",
    to: "#452f19",
    ink: "#fffaf2",
    hot: "#2a1b0c",
    kind: "pills",
    side: true,
  },
];

const FALLBACK_LEGAL_IMAGES = [
  "/images/knowledge/contract-act.jpg",
  "/images/knowledge/companies-act.jpg",
  "/images/knowledge/arbitration.jpg",
  "/images/knowledge/dpdp-privacy.jpg",
  "/images/knowledge/negotiable-instruments.jpg",
  "/hammer2.png",
  "/lady_justice.png",
  "/attorney.png",
];

function pickKnowledgeImage(title: string, index: number): string {
  const t = title.toLowerCase();
  if (t.includes("companies") || t.includes("director")) {
    return "/images/knowledge/companies-act.jpg";
  }
  if (t.includes("contract") || t.includes("covenant")) {
    return "/images/knowledge/contract-act.jpg";
  }
  if (
    t.includes("nyaya") ||
    t.includes("ipc") ||
    t.includes("bns") ||
    t.includes("penal") ||
    t.includes("criminal") ||
    t.includes("offense")
  ) {
    return "/hammer2.png";
  }
  if (
    t.includes("dpdp") ||
    t.includes("data protection") ||
    t.includes("privacy")
  ) {
    return "/images/knowledge/dpdp-privacy.jpg";
  }
  if (
    t.includes("arbitration") ||
    t.includes("conciliation") ||
    t.includes("dispute")
  ) {
    return "/images/knowledge/arbitration.jpg";
  }
  if (
    t.includes("negotiable") ||
    t.includes("cheque") ||
    t.includes("138")
  ) {
    return "/images/knowledge/negotiable-instruments.jpg";
  }
  return FALLBACK_LEGAL_IMAGES[index % FALLBACK_LEGAL_IMAGES.length];
}

function compactStatuteTitle(raw: string): string {
  const noParen = raw.replace(/\s*\([^)]*\)/g, "").trim();
  const shortened = noParen
    .replace(/Negotiable Instruments Act/i, "NI Act")
    .replace(/Arbitration\s*&\s*Conciliation Act/i, "Arbitration Act")
    .replace(/Digital Personal Data Protection Act/i, "DPDP Act")
    .replace(/Bharatiya Nyaya Sanhita/i, "BNS")
    .replace(/Indian Contract Act/i, "Contract Act")
    .replace(/Companies Act/i, "Companies Act")
    .trim();
  if (shortened.length <= 22) return shortened;
  const words = shortened.split(/\s+/);
  let acc = "";
  for (const w of words) {
    if ((acc + " " + w).trim().length > 21) break;
    acc = (acc + " " + w).trim();
  }
  return acc || shortened.slice(0, 21);
}

function compactTopicHead(raw: string): string {
  const cleaned = raw.trim();
  if (/cheque bounce/i.test(cleaned)) return "Section 138 Bounce";
  if (/director liability|corporate governance/i.test(cleaned))
    return "Director Liability";
  if (/commercial covenants|breach/i.test(cleaned)) return "Breach & Damages";
  if (/economic offenses/i.test(cleaned)) return "Economic Offenses";
  if (/startup compliance/i.test(cleaned)) return "Data Privacy";
  if (/dispute resolution/i.test(cleaned)) return "Dispute Resolution";

  if (cleaned.length <= 19) return cleaned;
  const firstSegment = cleaned.split(/\s*[&,]\s*/)[0].trim();
  if (firstSegment.length >= 4 && firstSegment.length <= 19) {
    return firstSegment;
  }
  const words = cleaned.split(/\s+/);
  let acc = "";
  for (const w of words) {
    if ((acc + " " + w).trim().length > 18) break;
    acc = (acc + " " + w).trim();
  }
  return acc || cleaned.slice(0, 18);
}

export type SourceToOrbitOptions = {
  locale?: string;
  wordsSuffix?: string;
  charsSuffix?: string;
  vectorIndex?: string;
  fullTextIndex?: string;
  noSummaryText?: string;
  indiaDefault?: string;
  workspaceFallback?: string;
};

export function sourceToOrbitCase(
  src: KnowledgeSourceRecord,
  index: number,
  options: SourceToOrbitOptions = {},
): OrbitCase {
  const palette = LEGAL_PALETTES[index % LEGAL_PALETTES.length];
  const parts = src.title.split(/\s*[—–-]\s*/);
  const rawLaw = (parts[0] || src.title).trim();
  const rawTopic = (parts[1] || rawLaw).trim();

  const shortLaw = compactStatuteTitle(rawLaw);
  const topicHead = compactTopicHead(rawTopic);

  const text = (src.source_text || "").trim();
  const words = text ? text.split(/\s+/).length : 0;
  const chars = text.length;
  const addedLabel = src.created_at
    ? new Date(src.created_at).toLocaleDateString(options.locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : options.workspaceFallback || "Workspace";

  return {
    id: src.id,
    client: shortLaw,
    head: topicHead,
    line: src.title,
    desc: text || options.noSummaryText || "No summary text provided for this knowledge source.",
    stat1: [words.toLocaleString(options.locale), options.wordsSuffix || "indexed words"],
    stat2: [chars.toLocaleString(options.locale), options.charsSuffix || "characters"],
    role: src.jurisdiction || options.indiaDefault || "India",
    channels: src.qdrant_point_id
      ? options.vectorIndex || "Vector (Qdrant) + Full-Text"
      : options.fullTextIndex || "Full-Text Corpus",
    year: addedLabel,
    image: pickKnowledgeImage(src.title, index),
    focus: "50% 45%",
    ...palette,
  };
}

export const LIGHTWELL_CASES: OrbitCase[] = [];

/* ------------------------------------------------------------------ art */

function Art({ c, uid }: { c: OrbitCase; uid: string }) {
  const g = "kc-g" + uid;
  const h = c.hot;
  let body: ReactElement;
  switch (c.kind) {
    case "disc":
      body = (
        <g>
          <circle cx="58" cy="34" r="25" fill={"url(#" + g + "d)"} />
          {[31, 37, 43].map((r) => (
            <circle
              key={r}
              cx="58"
              cy="34"
              r={r - 20}
              fill="none"
              stroke={h}
              strokeOpacity={0.35}
              strokeWidth="0.7"
            />
          ))}
          <ellipse
            cx="50"
            cy="25"
            rx="7"
            ry="3.2"
            fill="#fff"
            fillOpacity={0.4}
            transform="rotate(-30 50 25)"
          />
          <path
            d="M12 58 Q40 46 70 56 T100 50 L100 66 L12 66Z"
            fill={h}
            fillOpacity={0.35}
          />
        </g>
      );
      break;
    case "bust":
      body = (
        <g>
          <circle cx="62" cy="32" r="22" fill={h} fillOpacity={0.22} />
          <path
            d="M34 66 C34 50 46 46 62 46 C78 46 90 50 90 66Z"
            fill="#1c140e"
          />
          <ellipse cx="62" cy="30" rx="10.5" ry="12.5" fill="#1c140e" />
          <path
            d="M51 26 C52 18 60 14 68 16 C74 18 74 24 72 28"
            fill="none"
            stroke={h}
            strokeOpacity={0.55}
            strokeWidth="1.2"
          />
        </g>
      );
      break;
    case "waves":
      body = (
        <g>
          {[0, 1, 2, 3, 4].map((k) => (
            <path
              key={k}
              d={
                "M0 " +
                (28 + k * 9) +
                " Q20 " +
                (18 + k * 9) +
                " 40 " +
                (28 + k * 9) +
                " T80 " +
                (28 + k * 9) +
                " T120 " +
                (28 + k * 9) +
                " V70 H0Z"
              }
              fill={k % 2 ? "#1b342a" : "#7ab49b"}
              fillOpacity={0.48 + k * 0.09}
            />
          ))}
          <circle cx="76" cy="20" r="8" fill="#fff" fillOpacity={0.25} />
          <circle cx="76" cy="20" r="3" fill="#fff" fillOpacity={0.7} />
        </g>
      );
      break;
    case "stripes":
      body = (
        <g>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <rect
              key={k}
              x={36 + k * 11}
              y="-10"
              width="5.5"
              height="90"
              fill={k % 2 ? "#e5b869" : "#fff4d9"}
              fillOpacity={0.65}
              transform="rotate(24 60 33)"
            />
          ))}
          <circle cx="68" cy="30" r="11" fill="#2f1e03" />
          <path d="M60 40 L68 22 L76 40Z" fill="#fff2cf" />
        </g>
      );
      break;
    case "burst": {
      const pts = Array.from({ length: 24 }, (_, k) => {
        const a = (k / 24) * Math.PI * 2;
        const r = k % 2 ? 13 : 28;
        return (
          (60 + Math.cos(a) * r).toFixed(1) +
          "," +
          (34 + Math.sin(a) * r).toFixed(1)
        );
      }).join(" ");
      body = (
        <g>
          <polygon points={pts} fill={h} fillOpacity={0.75} />
          <circle cx="60" cy="34" r="9" fill="#faf7f2" />
        </g>
      );
      break;
    }
    case "dots":
      body = (
        <g>
          {Array.from({ length: 45 }, (_, k) => {
            const cx = 12 + (k % 9) * 10.5;
            const cy = 10 + Math.floor(k / 9) * 11;
            const r =
              0.8 + 3.4 * Math.max(0, 1 - Math.hypot(cx - 66, cy - 30) / 38);
            return (
              <circle
                key={k}
                cx={cx}
                cy={cy}
                r={r}
                fill={h}
                fillOpacity={0.85}
              />
            );
          })}
        </g>
      );
      break;
    case "skyline":
      body = (
        <g>
          <circle cx="70" cy="24" r="14" fill="#faf7f2" fillOpacity={0.75} />
          {[
            [30, 30],
            [40, 20],
            [50, 36],
            [60, 16],
            [72, 28],
            [84, 38],
          ].map(([x, t], k) => (
            <rect
              key={k}
              x={x}
              y={t + 8}
              width="9"
              height={66 - t - 8}
              fill="#1c120b"
              fillOpacity={0.85 - k * 0.04}
            />
          ))}
          {/* Pillar / temple pediment motif */}
          <path d="M18 16 L26 6 L34 16 Z" fill="#1c120b" fillOpacity={0.85} />
        </g>
      );
      break;
    default:
      body = (
        <g>
          {[0, 1, 2, 3].map((k) => (
            <rect
              key={k}
              x={24 + k * 5}
              y={8 + k * 14}
              width={58 - k * 5}
              height="10"
              rx="5"
              fill={k % 2 ? "#2a1b0c" : "#faf7f2"}
              fillOpacity={0.82}
            />
          ))}
        </g>
      );
  }
  return (
    <svg
      viewBox="0 0 100 66"
      preserveAspectRatio="xMidYMid slice"
      className="kc-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.from} />
          <stop offset="1" stopColor={c.to} />
        </linearGradient>
        <radialGradient id={g + "d"} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor={c.ink} />
          <stop offset="0.5" stopColor={c.from} />
          <stop offset="1" stopColor={c.to} />
        </radialGradient>
      </defs>
      <rect width="100" height="66" fill={"url(#" + g + ")"} />
      {body}
    </svg>
  );
}

function CountUp({ value, run }: { value: string; run: boolean }) {
  const m = /^([^\d]*)(\d+(?:\.\d+)?)(.*)$/.exec(value);
  const [t, setT] = useState(1);
  useEffect(() => {
    if (!m || !run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setT(1);
      return;
    }
    let raf = 0;
    const start = performance.now() + 200;
    setT(0);
    const tick = (now: number) => {
      const k = clamp((now - start) / 850, 0, 1);
      setT(1 - Math.pow(1 - k, 3));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, run]);
  if (!m) return <>{value}</>;
  const n = parseFloat(m[2]);
  const dec = (m[2].split(".")[1] || "").length;
  const shownN = (n * t).toFixed(dec);
  return (
    <span className="kc-num">
      <span aria-hidden="true">{m[1] + shownN + m[3]}</span>
      <span className="kc-sr">{value}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ css */

const CSS =
  ".kc-root{position:relative;width:100%;overflow:hidden;isolation:isolate;font-family:var(--font-body,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif);background:var(--kc-bg);color:var(--kc-fg);transition:background-color .6s ease,color .6s ease;outline:none;user-select:none;-webkit-user-select:none;touch-action:pan-y;--kc-gut:clamp(16px,2.8vw,40px)}" +
  ".kc-light{--kc-bg:#f5f1eb;--kc-fg:#1c1917;--kc-dim:rgba(60,42,30,.64);--kc-pill:rgba(250,247,242,.88);--kc-pillb:rgba(60,42,30,.15);--kc-btn:#3c2a1e;--kc-btnfg:#faf7f2;--kc-ray:rgba(168,125,70,.36);--kc-glow:rgba(255,248,232,.96)}" +
  ".kc-dark{--kc-bg:#16120f;--kc-fg:#faf7f2;--kc-dim:rgba(250,247,242,.62);--kc-pill:rgba(255,255,255,.09);--kc-pillb:rgba(255,255,255,.16);--kc-btn:#faf7f2;--kc-btnfg:#1c1917;--kc-ray:rgba(231,207,167,.38);--kc-glow:rgba(255,245,220,.88)}" +
  ".kc-stage{position:absolute;inset:0;perspective:1400px;z-index:1}" +
  ".kc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  ".kc-num{font-variant-numeric:tabular-nums}" +
  ".kc-light-wrap{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2;will-change:opacity}" +
  ".kc-bloom{position:absolute;width:var(--kc-lw);height:var(--kc-lw);left:calc(var(--kc-lw)/-2);top:calc(var(--kc-lw)/-2);border-radius:50%;background:radial-gradient(closest-side,var(--kc-glow) 0,rgba(245,225,186,.45) 14%,rgba(220,185,130,.14) 38%,rgba(255,255,255,0) 100%)}" +
  ".kc-rays{position:absolute;width:var(--kc-lw);height:var(--kc-lw);left:calc(var(--kc-lw)/-2);top:calc(var(--kc-lw)/-2);border-radius:50%;background:repeating-conic-gradient(from 0deg,var(--kc-ray) 0deg,rgba(255,255,255,0) 1.8deg,rgba(255,255,255,0) 15deg,var(--kc-ray) 15deg);-webkit-mask-image:radial-gradient(closest-side,#000 0,rgba(0,0,0,.45) 22%,transparent 65%);mask-image:radial-gradient(closest-side,#000 0,rgba(0,0,0,.45) 22%,transparent 65%);opacity:.38}" +
  ".kc-rays2{transform:rotate(7deg) scale(.72);opacity:.24;background:repeating-conic-gradient(from 0deg,var(--kc-ray) 0deg,rgba(255,255,255,0) 1.5deg,rgba(255,255,255,0) 23deg,var(--kc-ray) 23deg)}" +
  ".kc-core{position:absolute;width:calc(var(--kc-lw)*.15);height:calc(var(--kc-lw)*.15);min-width:44px;min-height:44px;max-width:68px;max-height:68px;left:0;top:0;transform:translate(-50%,-50%);border-radius:999px;background:var(--kc-pill);border:1px solid var(--kc-pillb);box-shadow:0 0 28px rgba(184,134,11,.28),0 6px 18px rgba(60,42,30,.14);display:grid;place-items:center;color:var(--kc-fg)}" +
  ".kc-card{position:absolute;left:50%;top:50%;width:var(--kc-cw);height:var(--kc-ch);margin:calc(var(--kc-ch)/-2) 0 0 calc(var(--kc-cw)/-2);font-size:calc(var(--kc-cw)/20);transform-origin:50% 50%;transform-style:preserve-3d;visibility:hidden}" +
  ".kc-slice{position:absolute;top:0;height:100%;overflow:hidden;opacity:var(--kc-o,0);backface-visibility:hidden;-webkit-backface-visibility:hidden}" +
  ".kc-face{position:absolute;top:0;height:100%;width:var(--kc-cw);border-radius:.75em;overflow:hidden;box-shadow:inset 0 0 0 .08em rgba(255,255,255,.22)}" +
  ".kc-veil{position:absolute;inset:0;background:var(--kc-bg);opacity:var(--kc-v,0);pointer-events:none;transition:background-color .6s ease}" +
  ".kc-shade{position:absolute;left:8%;right:8%;top:14%;bottom:-6%;border-radius:2em;background:rgba(40,28,18,.3);filter:blur(1.5em);opacity:0;pointer-events:none}" +
  ".kc-dark .kc-shade{background:rgba(0,0,0,.55)}" +
  ".kc-hit{position:absolute;inset:0;border:0;padding:0;margin:0;background:transparent;cursor:pointer;border-radius:.75em;color:inherit;font:inherit;text-align:left;transform:translateZ(2px)}" +
  ".kc-hit:focus-visible{outline:.22em solid var(--kc-fg);outline-offset:.2em}" +
  ".kc-art{position:absolute;overflow:hidden;border-radius:.42em;pointer-events:none;background:rgba(0,0,0,.18)}" +
  ".kc-svg,.kc-img{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block}.kc-img{object-fit:cover}" +
  ".kc-head{position:absolute;pointer-events:none;font-family:var(--font-display,Georgia,'Times New Roman',serif);font-weight:700;line-height:1.05;letter-spacing:-.01em}" +
  ".kc-head-side{left:2.6%;top:5.5%;bottom:5.5%;width:22.4%;writing-mode:vertical-rl;transform:rotate(180deg);font-size:1.1em;line-height:1.08;display:flex;align-items:center;justify-content:flex-start;text-align:left;white-space:normal;overflow:hidden}" +
  ".kc-head-over{left:4%;right:35%;top:3%;height:17%;font-size:1.08em;line-height:1.08;display:flex;align-items:center;white-space:normal;overflow:hidden}" +
  ".kc-badge{position:absolute;right:5.2%;top:7.2%;color:#fff;display:flex;align-items:center;justify-content:flex-end;gap:.32em;font-size:.54em;font-weight:700;letter-spacing:.01em;pointer-events:none;white-space:nowrap;max-width:34%;padding:.22em .55em;border-radius:99em;background:rgba(20,14,10,.55);backdrop-filter:blur(4px);text-shadow:none}" +
  ".kc-band .kc-badge{top:6%;right:4%;color:inherit;background:transparent;backdrop-filter:none;padding:0}" +
  ".kc-badge i{width:.7em;height:.7em;border-radius:50%;border:.2em solid currentColor;display:block;flex:none;box-sizing:border-box}" +
  ".kc-sheen{position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:linear-gradient(100deg,rgba(0,0,0,.18) 0,rgba(255,255,255,0) 18%,rgba(255,255,255,.14) 46%,rgba(255,255,255,0) 62%,rgba(0,0,0,.16) 100%);mix-blend-mode:soft-light}" +
  ".kc-chip{position:absolute;left:0;top:0;display:flex;align-items:center;gap:.48em;padding:.42em .86em .42em .68em;border-radius:99em;background:#faf7f2;color:#1c1917;font-size:.9em;font-weight:600;pointer-events:none;opacity:0;transform:translate(-50%,-160%);transition:opacity .18s ease;box-shadow:0 .4em 1.2em rgba(40,28,18,.28);white-space:nowrap}" +
  ".kc-chip i{width:.68em;height:.68em;border-radius:50%;display:block}" +
  ".kc-chip b{font-weight:500;opacity:.6}" +
  ".kc-hit:hover .kc-chip{opacity:1}" +
  ".kc-open-on .kc-hit:hover .kc-chip{opacity:0}" +
  ".kc-top{position:absolute;left:var(--kc-gut);right:var(--kc-gut);top:calc(var(--kc-s)*20px);height:calc(var(--kc-s)*44px);display:flex;align-items:flex-start;justify-content:space-between;z-index:30;pointer-events:none}" +
  ".kc-brand{display:flex;flex-direction:column;gap:calc(var(--kc-s)*2px);pointer-events:auto;color:inherit}" +
  ".kc-brand b{font-family:var(--font-display,Georgia,serif);font-weight:700;font-size:calc(var(--kc-s)*22px);line-height:1.05;letter-spacing:-.01em}" +
  ".kc-brand span{font-size:calc(var(--kc-s)*11px);color:var(--kc-dim);line-height:1.2}" +
  ".kc-nav{display:flex;gap:calc(var(--kc-s)*8px);align-items:center;transition:opacity .35s ease,transform .35s ease;pointer-events:auto}" +
  ".kc-open-on .kc-nav{opacity:0;transform:translateY(-8px);pointer-events:none}" +
  ".kc-pill{height:calc(var(--kc-s)*32px);padding:0 calc(var(--kc-s)*14px);border-radius:99em;border:0;background:var(--kc-pill);color:inherit;font:inherit;font-size:calc(var(--kc-s)*12px);font-weight:600;display:inline-flex;align-items:center;gap:.35em;cursor:pointer;text-decoration:none;box-shadow:inset 0 0 0 1px var(--kc-pillb);transition:background-color .25s ease,transform .25s ease}" +
  ".kc-pill:hover{transform:translateY(-1px)}" +
  ".kc-pill sup{font-size:.66em;opacity:.65;margin-top:-.45em}" +
  ".kc-round{width:calc(var(--kc-s)*32px);height:calc(var(--kc-s)*32px);padding:0;justify-content:center}" +
  ".kc-round svg{width:calc(var(--kc-s)*15px);height:calc(var(--kc-s)*15px);display:block}" +
  ".kc-close{position:absolute;right:var(--kc-gut);top:calc(var(--kc-s)*20px);z-index:40;opacity:0;pointer-events:none;transform:scale(.82);transition:opacity .35s ease .08s,transform .35s ease .08s}" +
  ".kc-open-on .kc-close{opacity:1;pointer-events:auto;transform:none}" +
  ".kc-foot{position:absolute;left:var(--kc-gut);right:var(--kc-gut);bottom:calc(var(--kc-s)*24px);z-index:20;display:flex;align-items:flex-end;justify-content:space-between;gap:16px;pointer-events:none;transition:opacity .45s ease .1s,filter .45s ease .1s}" +
  ".kc-open-on .kc-foot{opacity:0;filter:blur(8px);transition:opacity .2s ease,filter .2s ease}" +
  ".kc-meta{display:flex;flex-direction:column;gap:calc(var(--kc-s)*5px);transition:opacity .2s ease,filter .2s ease,transform .2s ease;max-width:84%}" +
  ".kc-meta.kc-swap{opacity:0;filter:blur(8px);transform:translateY(6px);transition-duration:.16s}" +
  ".kc-meta.kc-in{transition:opacity .4s ease,filter .4s ease,transform .4s cubic-bezier(.2,.8,.2,1)}" +
  ".kc-count{font-size:calc(var(--kc-s)*11px);font-weight:700;letter-spacing:.04em;font-variant-numeric:tabular-nums}" +
  ".kc-count span{color:var(--kc-dim);font-weight:500}" +
  ".kc-title{display:flex;align-items:center;gap:calc(var(--kc-s)*10px);font-family:var(--font-display,Georgia,serif);font-weight:700;font-size:clamp(19px,calc(var(--kc-s)*32px),34px);line-height:1.08;letter-spacing:-.02em;margin:0}" +
  ".kc-title i{width:calc(var(--kc-s)*11px);height:calc(var(--kc-s)*11px);border-radius:50%;display:block;flex:none}" +
  ".kc-sub{font-size:calc(var(--kc-s)*12px);font-weight:600}" +
  ".kc-sub span{color:var(--kc-dim);font-weight:500}" +
  ".kc-hint{display:flex;align-items:center;gap:calc(var(--kc-s)*9px);font-size:calc(var(--kc-s)*10.5px);color:var(--kc-dim);margin-top:calc(var(--kc-s)*4px)}" +
  ".kc-hint:before{content:'';width:calc(var(--kc-s)*16px);height:1px;background:currentColor;display:block}" +
  ".kc-ticks{display:flex;align-items:flex-end;gap:calc(var(--kc-s)*7px);height:calc(var(--kc-s)*24px);pointer-events:auto}" +
  ".kc-tick{width:2px;height:calc(var(--kc-s)*8px);background:var(--kc-dim);opacity:.55;border-radius:1px;padding:0;border:0;position:relative;cursor:pointer;transform-origin:50% 100%}" +
  ".kc-tick:before{content:'';position:absolute;left:-5px;right:-5px;top:-10px;bottom:-4px}" +
  ".kc-detail{position:absolute;z-index:25;display:flex;flex-direction:column;justify-content:center;pointer-events:none}" +
  ".kc-detail>*{opacity:0;transform:translateY(12px);filter:blur(5px);transition:opacity .18s ease,transform .18s ease,filter .18s ease}" +
  ".kc-d-on{pointer-events:auto}" +
  ".kc-d-on>*{opacity:1;transform:none;filter:blur(0);transition:opacity .48s ease,transform .52s cubic-bezier(.2,.8,.2,1),filter .48s ease}" +
  ".kc-d-on>*:nth-child(1){transition-delay:.22s}.kc-d-on>*:nth-child(2){transition-delay:.27s}.kc-d-on>*:nth-child(3){transition-delay:.32s}.kc-d-on>*:nth-child(4){transition-delay:.37s}.kc-d-on>*:nth-child(5){transition-delay:.42s}.kc-d-on>*:nth-child(6){transition-delay:.47s}.kc-d-on>*:nth-child(7){transition-delay:.52s}" +
  ".kc-eyebrow{display:flex;align-items:center;gap:calc(var(--kc-s)*8px);font-size:calc(var(--kc-s)*11px);font-weight:700;color:var(--kc-dim)}" +
  ".kc-eyebrow i{width:calc(var(--kc-s)*7px);height:calc(var(--kc-s)*7px);border-radius:50%;display:block}" +
  ".kc-h2{font-family:var(--font-display,Georgia,serif);font-weight:700;font-size:clamp(20px,calc(var(--kc-s)*30px),32px);line-height:1.12;margin:calc(var(--kc-s)*6px) 0 0;letter-spacing:-.015em}" +
  ".kc-tag{font-size:calc(var(--kc-s)*13px);font-weight:600;color:var(--kc-dim);margin:calc(var(--kc-s)*4px) 0 0}" +
  ".kc-desc{font-size:13px;line-height:1.58;color:var(--kc-fg);margin:12px 0 0;max-width:44em;max-height:155px;overflow-y:auto;padding-right:6px;user-select:text;-webkit-user-select:text}" +
  ".kc-stats{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0 0;padding-bottom:10px;border-bottom:1px solid var(--kc-pillb)}" +
  ".kc-stats b{display:block;font-family:var(--font-display,Georgia,serif);font-weight:700;font-size:22px;line-height:1.1}" +
  ".kc-stats>div>span{display:block;font-size:11px;color:var(--kc-dim);margin-top:2px}" +
  ".kc-rows{margin:0;padding:0;list-style:none}" +
  ".kc-rows li{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--kc-pillb);font-size:12px;font-weight:600}" +
  ".kc-rows li span{color:var(--kc-dim);font-weight:500}" +
  ".kc-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:14px}" +
  ".kc-cta{background:var(--kc-btn);color:var(--kc-btnfg);box-shadow:none;height:34px;padding:0 15px}" +
  ".kc-danger{background:transparent;color:#c0392b;box-shadow:inset 0 0 0 1px rgba(192,57,43,.32);height:34px;padding:0 13px}" +
  ".kc-arrows{display:flex;gap:8px;align-items:center}" +
  "@media (prefers-reduced-motion:reduce){.kc-root,.kc-detail>*,.kc-meta,.kc-nav,.kc-close,.kc-foot,.kc-chip{transition:none!important}.kc-rays{animation:none!important}}";

/* ------------------------------------------------------------------ component */

export type OrbitUiLabels = {
  filesLabel: string;
  addSourceBtn: string;
  inspectLabel: string;
  sourceLabel: string;
  jurisdictionLabel: string;
  indexLabel: string;
  searchTopicBtn: string;
  deleteBtn: string;
  scrollHint: string;
  emptyTitle: string;
  emptyDesc: string;
  prevFileLabel: string;
  nextFileLabel: string;
  closeViewLabel: string;
  switchDark: string;
  switchLight: string;
};

const DEFAULT_ORBIT_LABELS: OrbitUiLabels = {
  filesLabel: "Files",
  addSourceBtn: "+ Add Source",
  inspectLabel: "Inspect",
  sourceLabel: "Source",
  jurisdictionLabel: "Jurisdiction",
  indexLabel: "Index",
  searchTopicBtn: "Search this topic",
  deleteBtn: "Delete",
  scrollHint: "Scroll or drag to browse · click a file to inspect",
  emptyTitle: "No Knowledge Base Sources Found",
  emptyDesc: "Upload statutes, internal playbooks, or firm policies to orbit them here.",
  prevFileLabel: "Previous file",
  nextFileLabel: "Next file",
  closeViewLabel: "Close knowledge file view",
  switchDark: "Switch to dark mode",
  switchLight: "Switch to light mode",
};

export type LightwellCaseOrbitProps = {
  /** Stage height. Give it a definite length: it never reads a parent's height. */
  height?: number | string;
  /** "light" or "dark". SpecterAI defaults to warm beige "light". */
  defaultTheme?: "dark" | "light";
  /** Title in the top-left header. */
  studio?: string;
  /** Subtitle in the top-left header. */
  subtitle?: string;
  /** Knowledge base cases / sources to orbit. */
  cases?: OrbitCase[];
  /** Optional localized UI labels */
  labels?: Partial<OrbitUiLabels>;
  /** Optional handler to open the Add Source modal. */
  onAddSource?: () => void;
  /** Optional handler when user clicks "Search in Corpus" inside an open source. */
  onSearchCase?: (c: OrbitCase) => void;
  /** Optional handler to delete the currently inspected source. */
  onDeleteCase?: (c: OrbitCase) => void;
  className?: string;
};

// #region maths
const wrap = (d: number, n: number) =>
  ((((d + n / 2) % n) + n) % n) - n / 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const spiralD = (i: number, pos: number, n: number) => {
  const d = (((i - pos) % n) + n) % n;
  return d > n - 1 ? d - n : d;
};
const snapTo = (t: number, dir: number) => {
  const f = t - Math.floor(t);
  if (dir > 0) return f > 0.12 ? Math.ceil(t) : Math.floor(t);
  return f < 0.88 ? Math.floor(t) : Math.ceil(t);
};
const A0 = (222 * Math.PI) / 180;
const A_NEAR = (140 * Math.PI) / 180;
const TILT = 0.31;
const span = (n: number) => Math.max(1.8, Math.min(8.4, n - 0.6));
const ringAt = (d: number, n: number) => {
  const T = span(n);
  const a = A0 - (d * Math.PI * 2) / T;
  const f = 1 / (1 - TILT * Math.cos(a - A_NEAR));
  const l = clamp(1 - d, 0, 1);
  const L = l * l * (3 - 2 * l);
  const inward = clamp((d - (T - 2.6)) / 2.6, 0, 1);
  const r = f * (1 - 0.55 * inward) * (1 + 0.55 * L);
  const s = f * (1 - 0.5 * inward) * (1 + 1.2 * L);
  const tail = clamp((T + 0.4 - d) / 1.6, 0, 1);
  const depth = 0.8 + 0.2 * clamp((f - 0.76) / 0.69, 0, 1);
  const o = (L + (1 - L) * 0.88 * depth) * tail * tail * (3 - 2 * tail);
  return { a, r, s, o, z: Math.round(40 + f * 8 + L * 20 - inward * 10) };
};
const S0 = ringAt(0, 6).s;
const spiral = (d: number, n: number) => {
  if (n <= 1) {
    const p = ringAt(0, 2);
    return { x: Math.cos(p.a) * p.r, y: Math.sin(p.a) * p.r, s: p.s / S0, o: 1, z: 70 };
  }
  if (d < 0) {
    const k = -d;
    const p = ringAt(0, n);
    const a = p.a + k * 0.32;
    const r = p.r * (1 + 0.55 * k);
    const fade = 1 - k / 0.85;
    return {
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      s: (p.s / S0) * (1 + 0.7 * k),
      o: fade <= 0 ? 0 : fade * fade * (3 - 2 * fade),
      z: 70,
    };
  }
  const p = ringAt(d, n);
  return {
    x: Math.cos(p.a) * p.r,
    y: Math.sin(p.a) * p.r,
    s: p.s / S0,
    o: p.o,
    z: p.z,
  };
};
// #endregion

const SIDE = 1.08;
const NS = 6;
const BEND_RING = 0.7;
const BEND_OPEN = 0.1;

const pad = (n: number) => (n < 10 ? "0" + n : "" + n);

export function LightwellCaseOrbit({
  height = 600,
  defaultTheme = "light",
  studio = "SpecterAI",
  subtitle = "Workspace Knowledge Orbit",
  cases = LIGHTWELL_CASES,
  labels: labelsProp,
  onAddSource,
  onSearchCase,
  onDeleteCase,
  className = "",
}: LightwellCaseOrbitProps) {
  const ui: OrbitUiLabels = { ...DEFAULT_ORBIT_LABELS, ...labelsProp };
  const N = cases.length;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lightRef = useRef<HTMLDivElement | null>(null);
  const tickRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const raysRef = useRef<HTMLDivElement | null>(null);
  const st = useRef({
    pos: 0,
    target: 0,
    open: -1,
    openAmt: [] as number[],
    w: 1200,
    h: 600,
    snap: 0,
    drag: 0,
    reduced: false,
    visible: true,
    active: 0,
    dim: 0,
    lastOp: [] as string[],
    lastOv: [] as number[],
    lastBend: [] as string[],
  });
  const detailRef = useRef<HTMLDivElement | null>(null);
  const sliceRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const shadeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hitRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [theme, setTheme] = useState(defaultTheme);
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(0);
  const [metaPhase, setMetaPhase] = useState("");
  const [open, setOpen] = useState(-1);
  const [dIdx, setDIdx] = useState(0);
  const [dOn, setDOn] = useState(false);

  // Keep indices clamped if sources change (e.g., filter or delete)
  useEffect(() => {
    if (N === 0) {
      st.current.open = -1;
      setOpen(-1);
      setActive(0);
      setShown(0);
      return;
    }
    if (open >= N) {
      st.current.open = -1;
      setOpen(-1);
    }
    if (active >= N) {
      st.current.pos = 0;
      st.current.target = 0;
      st.current.active = 0;
      setActive(0);
      setShown(0);
    }
  }, [N, open, active]);

  const goTo = (i: number) => {
    if (N === 0) return;
    const s = st.current;
    const base = Math.round(s.pos);
    s.target = base + wrap(i - base, N);
  };
  const openCase = (i: number) => {
    if (N === 0) return;
    const s = st.current;
    s.open = i;
    goTo(i);
    setOpen(i);
  };
  const closeCase = () => {
    st.current.open = -1;
    setOpen(-1);
  };
  const step = (dir: number) => {
    if (N === 0) return;
    const s = st.current;
    if (s.open >= 0) openCase((s.open + dir + N) % N);
    else s.target = Math.round(s.target) + dir;
  };

  useEffect(() => {
    if (active === shown) return;
    setMetaPhase("kc-swap");
    const a = setTimeout(() => {
      setShown(active);
      setMetaPhase("kc-in kc-swap");
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setMetaPhase("kc-in")),
      );
    }, st.current.reduced ? 0 : 170);
    return () => clearTimeout(a);
  }, [active, shown]);

  useEffect(() => {
    if (open < 0) {
      setDOn(false);
      return;
    }
    if (open === dIdx) {
      setDOn(true);
      return;
    }
    setDOn(false);
    const a = setTimeout(
      () => {
        setDIdx(open);
        setDOn(true);
      },
      st.current.reduced ? 0 : 200,
    );
    return () => clearTimeout(a);
  }, [open, dIdx]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || N === 0) return;
    const s = st.current;
    s.openAmt = cases.map((_, i) => (s.open === i ? 1 : 0));
    s.lastOp = cases.map(() => "");
    s.lastOv = cases.map(() => 0);
    s.lastBend = cases.map(() => "");
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    s.reduced = mq.matches;
    const onMq = () => {
      s.reduced = mq.matches;
    };
    mq.addEventListener("change", onMq);

    const lay = {
      cw: 540,
      ch: 345,
      gut: 32,
      narrow: false,
      sc: 0.5,
      reach: 240,
      cx: 0,
      cy: 0,
      top: 72,
    };
    const measure = (w: number, h: number) => {
      s.w = w;
      s.h = h;
      const narrow = w < 560 || (w < 720 && h > w);
      const gut = clamp(w * 0.032, 16, 40);
      const sv = clamp(Math.min(w / 1280, h / 660), narrow ? 0.65 : 0.62, 1.35);
      const top = Math.round((20 + 44) * sv + (narrow ? 10 : 12));
      const room = h - top - 28;
      let cw = narrow ? w - gut * 2 : Math.min(w * 0.46, room * 1.48);
      let ch = cw * 0.64;
      if (!narrow && ch > room) {
        ch = room;
        cw = ch / 0.64;
      }
      Object.assign(lay, { cw, ch, gut, narrow, top });
      const ex = narrow ? 0 : Math.max(0, sv / Math.min(w / 1280, h / 660) - 1);
      const activeW = narrow ? w * 0.52 : Math.min(w * 0.31, h * 0.54) / (1 + ex);
      lay.sc = activeW / cw;
      const d0 = narrow
        ? Math.min(w * 0.25, h * 0.2)
        : Math.min(w * 0.165, h * 0.27) / (1 + ex * 0.6);
      lay.reach = d0;
      lay.cx = w * (narrow ? 0.58 : 0.56 + 0.2 * ex);
      lay.cy = h * (narrow ? 0.47 : 0.51);
      root.style.setProperty("--kc-cw", cw.toFixed(1) + "px");
      root.style.setProperty("--kc-ch", ch.toFixed(1) + "px");
      root.style.setProperty("--kc-s", sv.toFixed(3));
      root.style.setProperty("--kc-gut", gut.toFixed(1) + "px");
      root.style.setProperty(
        "--kc-lw",
        (Math.min(w, h * 1.5) * (narrow ? 0.9 : 0.64)).toFixed(0) + "px",
      );
      const det = detailRef.current;
      if (det) {
        if (narrow) {
          det.style.left = gut + "px";
          det.style.right = gut + "px";
          det.style.top = top + ch + 14 + "px";
          det.style.bottom = "14px";
          det.style.justifyContent = "flex-start";
        } else {
          det.style.left = gut + cw + Math.max(28, gut * 1.2) + "px";
          det.style.right = gut + "px";
          det.style.top = top + "px";
          det.style.bottom = "24px";
          det.style.justifyContent = "center";
        }
      }
    };
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      if (r.width > 0 && r.height > 0) measure(r.width, r.height);
    });
    ro.observe(root);

    const onScroll = () => {
      if (root.scrollTop || root.scrollLeft) {
        root.scrollTop = 0;
        root.scrollLeft = 0;
      }
    };
    root.addEventListener("scroll", onScroll);

    const io = new IntersectionObserver((e) => {
      s.visible = e[0].isIntersecting;
    });
    io.observe(root);

    let raf = 0;
    let last = performance.now();
    const t0 = last;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!s.visible) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const intro = s.reduced
        ? 1
        : clamp((now - t0) / 1000 / (1.3 + N * 0.06), 0, 1);
      s.pos +=
        (s.target - s.pos) * (s.reduced ? 1 : 1 - Math.exp(-dt * 5.5));
      if (Math.abs(s.target - s.pos) < 0.0005) s.pos = s.target;
      const act = ((Math.round(s.pos) % N) + N) % N;
      if (act !== s.active) {
        s.active = act;
        setActive(act);
      }
      const dimGoal = s.open >= 0 ? 1 : 0;
      s.dim =
        dimGoal > s.dim
          ? Math.min(1, s.dim + (s.reduced ? 1 : dt / 0.25))
          : Math.max(0, s.dim - (s.reduced ? 1 : dt / 0.55));
      const dimG = s.dim * s.dim * (3 - 2 * s.dim);
      const openG = dimG;
      const { cw, ch, w, h } = {
        cw: lay.cw,
        ch: lay.ch,
        w: s.w,
        h: s.h,
      };
      let busy = false;
      for (let i = 0; i < N; i++) {
        if (i !== s.open && s.openAmt[i] > 0.3) busy = true;
      }
      for (let i = 0; i < N; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const goal = s.open === i ? 1 : 0;
        const stepO = s.reduced ? 1 : dt / 0.7;
        const switching = s.open >= 0 && s.open !== i;
        if (goal > s.openAmt[i]) {
          if (!busy || s.openAmt[i] > 0)
            s.openAmt[i] = Math.min(goal, s.openAmt[i] + stepO);
        } else {
          s.openAmt[i] = Math.max(
            goal,
            s.openAmt[i] - stepO * (switching ? 2.6 : 1.15),
          );
        }
        const o = ease(
          clamp(
            (s.openAmt[i] - (goal ? 0.18 : 0)) / (goal ? 0.82 : 0.9),
            0,
            1,
          ),
        );

        const local = s.reduced
          ? 1
          : easeOut(clamp(((now - t0) / 1000 - i * 0.06) / 0.95, 0, 1));
        const p = spiral(spiralD(i, s.pos, N), N);
        const sx = p.x * lay.reach * (lay.narrow ? 0.92 : SIDE);
        const sy = p.y * lay.reach;
        let x = lay.cx - w / 2 + sx * local;
        let y = lay.cy - h / 2 + sy * local;
        const len = Math.hypot(sx, sy) || 1;
        const nx = sx / len;
        const ny = sy / len;
        let rY = -nx * 32;
        let rX = ny * 20;
        let rZ = -nx * ny * 16 - 4;
        let scale = lay.sc * p.s * (0.25 + 0.75 * local);
        let opacity = p.o * local;
        let z = p.z;

        const ox = lay.narrow ? 0 : -w / 2 + lay.gut + cw / 2;
        const oy = lay.narrow ? -h / 2 + lay.top + ch / 2 : (lay.top - 24) / 2;
        x += (ox - x) * o;
        y += (oy - y) * o;
        rY *= 1 - o;
        rX *= 1 - o;
        rZ *= 1 - o;
        scale += (1 - scale) * o;
        if (s.open !== i || s.openAmt[i] === 0) {
          opacity *= 1 - (lay.narrow ? 0.97 : 0.88) * dimG;
        }
        if (o > 0.001 || (s.open === i && s.openAmt[i] > 0)) {
          const solid =
            s.open >= 0 && s.open !== i
              ? s.openAmt[i] * s.openAmt[i]
              : Math.min(1, s.openAmt[i] * 2.2);
          opacity = opacity + (1 - opacity) * solid;
          z = 70;
        }
        el.style.transform =
          "translate3d(" +
          x.toFixed(2) +
          "px," +
          y.toFixed(2) +
          "px,0) rotateY(" +
          rY.toFixed(2) +
          "deg) rotateX(" +
          rX.toFixed(2) +
          "deg) rotateZ(" +
          rZ.toFixed(2) +
          "deg) scale(" +
          scale.toFixed(4) +
          ")";
        el.style.zIndex = "" + z;
        el.style.visibility = opacity < 0.005 ? "hidden" : "visible";
        const ov = Math.min(12, Math.ceil(1.5 / Math.max(0.05, scale)));
        if (ov !== s.lastOv[i]) {
          s.lastOv[i] = ov;
          el.style.setProperty("--kc-ov", ov + "px");
        }
        const op = opacity.toFixed(3);
        if (op !== s.lastOp[i]) {
          s.lastOp[i] = op;
          const a = Math.min(1, opacity * 10);
          el.style.setProperty("--kc-o", a.toFixed(3));
          el.style.setProperty(
            "--kc-v",
            (a > 0 ? 1 - opacity / a : 0).toFixed(3),
          );
          const sh = shadeRefs.current[i];
          if (sh) sh.style.opacity = (opacity * opacity * 0.9).toFixed(3);
        }
        const hit = hitRefs.current[i];
        if (hit) {
          hit.style.pointerEvents =
            opacity < 0.25 || (s.open >= 0 && s.open !== i) ? "none" : "auto";
        }
        const bend = BEND_RING + (BEND_OPEN - BEND_RING) * o;
        const key = bend.toFixed(3) + "|" + cw.toFixed(1);
        if (key !== s.lastBend[i]) {
          s.lastBend[i] = key;
          const R = cw / bend;
          const sl = sliceRefs.current[i] || [];
          for (let k = 0; k < NS; k++) {
            const e = sl[k];
            if (!e) continue;
            const f = (k + 0.5) / NS - 0.5;
            const phi = f * bend;
            const dx = R * Math.sin(phi) - f * cw;
            const dz = R * Math.cos(phi) - R;
            e.style.transform =
              "translate3d(" +
              dx.toFixed(2) +
              "px,0," +
              dz.toFixed(2) +
              "px) rotateY(" +
              ((phi * 180) / Math.PI).toFixed(3) +
              "deg)";
          }
        }
      }
      const lt = lightRef.current;
      if (lt) {
        lt.style.transform =
          "translate(" + lay.cx.toFixed(1) + "px," + lay.cy.toFixed(1) + "px)";
        lt.style.opacity = ((1 - openG * 0.92) * clamp(intro * 3, 0, 1)).toFixed(
          3,
        );
      }
      if (raysRef.current) {
        raysRef.current.style.transform =
          "rotate(" + (s.pos * 11 + (now - t0) * 0.002).toFixed(2) + "deg)";
      }
      for (let i = 0; i < N; i++) {
        const t = tickRefs.current[i];
        if (!t) continue;
        const d = Math.abs(wrap(i - s.pos, N));
        const k = Math.max(0, 1 - d);
        t.style.transform = "scaleY(" + (1 + 1.4 * k).toFixed(3) + ")";
        t.style.opacity = (0.45 + 0.55 * k).toFixed(3);
      }
    };
    raf = requestAnimationFrame(frame);

    const onWheel = (e: WheelEvent) => {
      if (s.open >= 0 || N <= 1) return;
      e.preventDefault();
      const k = e.deltaMode === 1 ? 16 : 1;
      const dy = clamp(
        (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * k,
        -140,
        140,
      );
      if (dy === 0) return;
      s.target += dy * 0.0032;
      scheduleSnap(dy > 0 ? 1 : -1);
    };
    const scheduleSnap = (dir: number) => {
      window.clearTimeout(s.snap);
      s.snap = window.setTimeout(() => {
        s.target = snapTo(s.target, dir);
      }, 120);
    };
    root.addEventListener("wheel", onWheel, { passive: false });

    let dragX = 0;
    let dragging = false;
    let moved = 0;
    const onDown = (e: PointerEvent) => {
      if (s.open >= 0 || N <= 1) return;
      if ((e.target as HTMLElement).closest(".kc-top,.kc-ticks")) return;
      dragging = true;
      dragX = e.clientX;
      moved = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - dragX;
      dragX = e.clientX;
      moved += Math.abs(dx);
      if (moved > 6 && dx !== 0) {
        s.target -= dx * 0.006;
        scheduleSnap(dx < 0 ? 1 : -1);
      }
      s.drag = moved;
    };
    const onUp = () => {
      dragging = false;
      window.setTimeout(() => {
        s.drag = 0;
      }, 0);
    };
    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && s.open >= 0) {
        s.open = -1;
        setOpen(-1);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        step(-1);
      }
    };
    root.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mq.removeEventListener("change", onMq);
      window.clearTimeout(s.snap);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      root.removeEventListener("keydown", onKey);
      root.removeEventListener("scroll", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [N]);

  const cur = cases[shown] || cases[0];
  const det = cases[dIdx] || cases[0];

  const chipMove = (e: {
    nativeEvent: PointerEvent;
    currentTarget: HTMLElement;
  }) => {
    const chip = e.currentTarget.querySelector(".kc-chip") as HTMLElement | null;
    if (chip) {
      chip.style.left = e.nativeEvent.offsetX + "px";
      chip.style.top = e.nativeEvent.offsetY + "px";
    }
  };

  if (N === 0) {
    return (
      <div
        className={
          "kc-root " +
          (theme === "dark" ? "kc-dark" : "kc-light") +
          (className ? " " + className : "")
        }
        style={{
          height: typeof height === "number" ? Math.min(height, 340) : height,
          borderRadius: 16,
          border: "1px solid rgba(60, 42, 30, 0.12)",
          display: "grid",
          placeItems: "center",
          padding: 32,
          textAlign: "center",
        }}
      >
        <style>{CSS}</style>
        <div>
          <div style={{ fontSize: 30, marginBottom: 8 }}>⚖️</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>
            {ui.emptyTitle}
          </div>
          <div style={{ fontSize: 13, color: "var(--kc-dim)", marginBottom: 14 }}>
            {ui.emptyDesc}
          </div>
          {onAddSource && (
            <button type="button" className="kc-pill kc-cta" onClick={onAddSource}>
              {ui.addSourceBtn}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={
        "kc-root " +
        (theme === "dark" ? "kc-dark" : "kc-light") +
        (open >= 0 ? " kc-open-on" : "") +
        (className ? " " + className : "")
      }
      style={{
        height,
        borderRadius: 16,
        border: "1px solid rgba(60, 42, 30, 0.12)",
      }}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Knowledge Base Files"
    >
      <style>{CSS}</style>

      <div className="kc-stage">
        {/* Centerpiece: Glowing Lightwell + Scales of Justice Emblem */}
        <div className="kc-light-wrap" ref={lightRef} aria-hidden="true">
          <div className="kc-bloom" />
          <div ref={raysRef} style={{ position: "absolute", left: 0, top: 0 }}>
            <div className="kc-rays" />
            <div className="kc-rays kc-rays2" />
          </div>
          <div className="kc-core">
            <svg
              width="24"
              height="24"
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
          </div>
        </div>

        {cases.map((c, i) => (
          <div
            key={c.id || i}
            className="kc-card"
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
          >
            <div
              className="kc-shade"
              ref={(el) => {
                shadeRefs.current[i] = el;
              }}
              style={{ transform: "translateZ(-60px)" }}
            />
            {Array.from({ length: NS }, (_, k) => (
              <div
                key={k}
                className="kc-slice"
                aria-hidden="true"
                ref={(el) => {
                  (sliceRefs.current[i] = sliceRefs.current[i] || [])[k] = el;
                }}
                style={{
                  left:
                    "calc(var(--kc-cw) * " +
                    k +
                    " / " +
                    NS +
                    " - var(--kc-ov, 1px))",
                  width:
                    "calc(var(--kc-cw) / " +
                    NS +
                    " + var(--kc-ov, 1px) * 2)",
                }}
              >
                <div
                  className={"kc-face" + (c.side ? "" : " kc-band")}
                  style={{
                    left:
                      "calc(var(--kc-cw) * -" +
                      k +
                      " / " +
                      NS +
                      " + var(--kc-ov, 1px))",
                    background: c.frame,
                    color: c.ink,
                  }}
                >
                  <div
                    className="kc-art"
                    style={
                      c.side
                        ? {
                            left: "27%",
                            right: "3.2%",
                            top: "4.8%",
                            bottom: "4.8%",
                          }
                        : {
                            left: "3.2%",
                            right: "3.2%",
                            top: "21.5%",
                            bottom: "4.8%",
                          }
                    }
                  >
                    {c.image ? (
                      <img
                        className="kc-img"
                        src={c.image}
                        alt=""
                        draggable={false}
                        style={{
                          maxWidth: "none",
                          objectPosition: c.focus || "50% 50%",
                        }}
                      />
                    ) : (
                      <Art c={c} uid={i + "-" + k} />
                    )}
                  </div>
                  <div
                    className={
                      "kc-head " + (c.side ? "kc-head-side" : "kc-head-over")
                    }
                  >
                    {c.head}
                  </div>
                  <div className="kc-badge">
                    <i />
                    {c.client}
                  </div>
                  <span className="kc-sheen" />
                  <span className="kc-veil" />
                </div>
              </div>
            ))}
            <button
              type="button"
              className="kc-hit"
              ref={(el) => {
                hitRefs.current[i] = el;
              }}
              aria-label={c.line + ": inspect knowledge base file"}
              onPointerMove={chipMove}
              onClick={() => {
                if (st.current.drag < 6) openCase(i);
              }}
            >
              <span className="kc-chip">
                <i style={{ background: c.frame }} />
                {c.client}
                <b>{ui.inspectLabel}</b>
              </span>
            </button>
          </div>
        ))}
      </div>

      {/* Header bar */}
      <div className="kc-top">
        <div className="kc-brand">
          <b>{studio}</b>
          <span>{subtitle}</span>
        </div>
        <div className="kc-nav">
          <button
            type="button"
            className="kc-pill kc-round"
            aria-label={
              theme === "dark" ? ui.switchLight : ui.switchDark
            }
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
              </svg>
            )}
          </button>
          <button
            type="button"
            className="kc-pill"
            onClick={() => openCase(active)}
          >
            {ui.filesLabel}<sup>{N}</sup>
          </button>
          {onAddSource && (
            <button type="button" className="kc-pill" onClick={onAddSource}>
              {ui.addSourceBtn}
            </button>
          )}
        </div>
      </div>

      {/* Close open detail */}
      <button
        type="button"
        className="kc-pill kc-round kc-close"
        aria-label={ui.closeViewLabel}
        onClick={closeCase}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>

      {/* Bottom footer HUD */}
      {cur && (
        <div className="kc-foot">
          <div className={"kc-meta " + metaPhase}>
            <div className="kc-count">
              {pad(shown + 1)} <span>/ {pad(N)}</span>
            </div>
            <h2 className="kc-title">
              <i style={{ background: cur.frame }} />
              {cur.client}
            </h2>
            <div className="kc-sub">
              {cur.head}{" "}
              <span>
                · {cur.role} · {cur.year}
              </span>
            </div>
            <div className="kc-hint">
              {ui.scrollHint}
            </div>
          </div>
          <div className="kc-ticks" role="group" aria-label="Knowledge files">
            {cases.map((c, i) => (
              <button
                key={c.id || i}
                type="button"
                className="kc-tick"
                aria-label={"Go to " + c.line}
                ref={(el) => {
                  tickRefs.current[i] = el;
                }}
                style={
                  i === active
                    ? { background: c.frame, opacity: 1 }
                    : undefined
                }
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Detail panel shown when clicking a knowledge base file */}
      {det && (
        <div
          className={"kc-detail" + (dOn ? " kc-d-on" : "")}
          ref={detailRef}
          aria-live="polite"
          aria-hidden={open < 0}
        >
          <div className="kc-eyebrow">
            <i style={{ background: det.frame }} />
            {ui.sourceLabel} {pad(dIdx + 1)} / {pad(N)} · {det.year}
          </div>
          <h3 className="kc-h2">{det.client}</h3>
          <p className="kc-tag">{det.line}</p>
          <p className="kc-desc">{det.desc}</p>
          <div className="kc-stats">
            <div>
              <b>
                <CountUp value={det.stat1[0]} run={dOn} />
              </b>
              <span>{det.stat1[1]}</span>
            </div>
            <div>
              <b>
                <CountUp value={det.stat2[0]} run={dOn} />
              </b>
              <span>{det.stat2[1]}</span>
            </div>
          </div>
          <ul className="kc-rows">
            <li>
              <span>{ui.jurisdictionLabel}</span>
              {det.role}
            </li>
            <li>
              <span>{ui.indexLabel}</span>
              {det.channels}
            </li>
          </ul>
          <div className="kc-actions">
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {onSearchCase && (
                <button
                  type="button"
                  className="kc-pill kc-cta"
                  onClick={() => onSearchCase(det)}
                >
                  {ui.searchTopicBtn} <span aria-hidden="true">↗</span>
                </button>
              )}
              {onDeleteCase && det.id && (
                <button
                  type="button"
                  className="kc-pill kc-danger"
                  onClick={() => onDeleteCase(det)}
                >
                  {ui.deleteBtn}
                </button>
              )}
            </div>
            <div className="kc-arrows">
              <button
                type="button"
                className="kc-pill kc-round"
                aria-label={ui.prevFileLabel}
                onClick={() => step(-1)}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <button
                type="button"
                className="kc-pill kc-round"
                aria-label={ui.nextFileLabel}
                onClick={() => step(1)}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LightwellCaseOrbit;
