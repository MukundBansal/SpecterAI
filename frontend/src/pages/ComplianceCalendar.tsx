import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import {
  Bell,
  CalendarCheck,
  CheckCircle2,
  Circle,
  MessageSquare,
  RotateCcw,
} from "lucide-react";
import {
  TearOffCalendar,
  NOTE_COLORS,
  type CalendarNote,
  type CalendarNotes,
  type NoteColor,
} from "@/components/ui/tear-off-calendar";

type Category = "GST" | "ROC" | "DPDPA" | "Custom";
type FilterCategory = "All" | Category;

interface ComplianceDeadline {
  key: string;
  day: number;
  category: Category;
  title: string;
  statute: string;
  detail: string;
  color: NoteColor;
}

const STORAGE_OVERRIDES_KEY = "specterai_compliance_overrides_v1";
const STORAGE_DONE_KEY = "specterai_compliance_done_v1";

const pad2 = (n: number) => String(n).padStart(2, "0");
const dateKeyOf = (year: number, month: number, day: number) =>
  `${year}-${pad2(month + 1)}-${pad2(day)}`;

function buildMonthDeadlines(year: number, month: number): ComplianceDeadline[] {
  const m1 = month + 1; // 1..12
  const items: ComplianceDeadline[] = [
    {
      key: dateKeyOf(year, month, 5),
      day: 5,
      category: "DPDPA",
      title: "DPDPA: Consent & Notice Audit",
      statute: "DPDPA, 2023 · Sec 5–6",
      detail:
        "Audit itemized privacy notices, multilingual consent artefacts, and withdrawal logs across onboarding flows.",
      color: "mint",
    },
    {
      key: dateKeyOf(year, month, 11),
      day: 11,
      category: "GST",
      title: "GST: GSTR-1 Monthly Return",
      statute: "CGST Act · Sec 37",
      detail:
        "File outward supplies statement in Form GSTR-1 for monthly filers (turnover > ₹5 Cr or opted-in).",
      color: "yellow",
    },
    {
      key: dateKeyOf(year, month, 13),
      day: 13,
      category: "GST",
      title: "GST: GSTR-1 IFF / GSTR-6",
      statute: "CGST Rules · Rule 59 / 65",
      detail:
        "QRMP Invoice Furnishing Facility (B2B invoices) and Input Service Distributor return in Form GSTR-6.",
      color: "yellow",
    },
    {
      key: dateKeyOf(year, month, 15),
      day: 15,
      category: "DPDPA",
      title: "DPDPA: Grievance & Erasure SLA",
      statute: "DPDPA, 2023 · Sec 12–13",
      detail:
        "Review Data Principal access, correction, and erasure tickets to ensure timely grievance redressal.",
      color: "mint",
    },
    {
      key: dateKeyOf(year, month, 20),
      day: 20,
      category: "GST",
      title: "GST: GSTR-3B & Tax Payment",
      statute: "CGST Act · Sec 39",
      detail:
        "Submit monthly summary return in Form GSTR-3B and discharge net GST liability via cash/ITC ledger.",
      color: "yellow",
    },
    {
      key: dateKeyOf(year, month, 25),
      day: 25,
      category: "DPDPA",
      title: "DPDPA: Vendor DPA & Breach Check",
      statute: "DPDPA, 2023 · Sec 8",
      detail:
        "Verify Data Processor contracts, security safeguards, and CERT-In 6-hour incident response readiness.",
      color: "mint",
    },
  ];

  // Quarterly GST CMP-08 (Jan, Apr, Jul, Oct)
  if ([1, 4, 7, 10].includes(m1)) {
    items.push({
      key: dateKeyOf(year, month, 18),
      day: 18,
      category: "GST",
      title: "GST: CMP-08 Quarterly Return",
      statute: "CGST Rules · Rule 62",
      detail:
        "Quarterly statement-cum-challan for Composition Scheme taxpayers for the preceding quarter.",
      color: "yellow",
    });
  }

  // Quarterly DPDPA DPIA & DPO Review (Mar, Jun, Sep, Dec)
  if ([3, 6, 9, 12].includes(m1)) {
    items.push({
      key: dateKeyOf(year, month, 26),
      day: 26,
      category: "DPDPA",
      title: "DPDPA: Quarterly DPIA & DPO Review",
      statute: "DPDPA, 2023 · Sec 10",
      detail:
        "Conduct quarterly Data Protection Impact Assessment, children/verifiable consent checks, and DPO sign-off.",
      color: "mint",
    });
  }

  // ROC / MCA statutory deadlines by calendar month
  if (m1 === 4) {
    items.push({
      key: dateKeyOf(year, month, 30),
      day: 30,
      category: "ROC",
      title: "ROC: MSME-1 Half-Yearly Return",
      statute: "Companies Act · Sec 405",
      detail:
        "Report outstanding payments exceeding 45 days to Micro & Small Enterprise vendors (Oct–Mar period).",
      color: "sky",
    });
  } else if (m1 === 5) {
    items.push({
      key: dateKeyOf(year, month, 30),
      day: 30,
      category: "ROC",
      title: "ROC: LLP Form 11 Annual Return",
      statute: "LLP Act, 2008 · Sec 35",
      detail:
        "Annual Return of Limited Liability Partnership within 60 days of financial year closure.",
      color: "sky",
    });
  } else if (m1 === 6) {
    items.push({
      key: dateKeyOf(year, month, 30),
      day: 30,
      category: "ROC",
      title: "ROC: Form DPT-3 Return of Deposits",
      statute: "Companies Rules · Rule 16",
      detail:
        "Annual filing of deposits and exempted loans/advances outstanding as of March 31.",
      color: "sky",
    });
  } else if (m1 === 9) {
    items.push({
      key: dateKeyOf(year, month, 30),
      day: 30,
      category: "ROC",
      title: "ROC: DIR-3 KYC & AGM Deadline",
      statute: "Companies Act · Sec 96 / Rule 12A",
      detail:
        "Complete Director DIN KYC (DIR-3 KYC / Web) and hold Annual General Meeting within 6 months of FY end.",
      color: "sky",
    });
  } else if (m1 === 10) {
    items.push(
      {
        key: dateKeyOf(year, month, 14),
        day: 14,
        category: "ROC",
        title: "ROC: Form ADT-1 Auditor Filing",
        statute: "Companies Act · Sec 139",
        detail:
          "File notice of auditor appointment/re-appointment within 15 days of AGM.",
        color: "sky",
      },
      {
        key: dateKeyOf(year, month, 29),
        day: 29,
        category: "ROC",
        title: "ROC: Form AOC-4 Financial Stmts",
        statute: "Companies Act · Sec 137",
        detail:
          "File audited balance sheet, P&L, and Board's Report with ROC within 30 days of AGM.",
        color: "sky",
      },
      {
        key: dateKeyOf(year, month, 30),
        day: 30,
        category: "ROC",
        title: "ROC: LLP Form 8 Solvency Stmt",
        statute: "LLP Act, 2008 · Sec 34",
        detail:
          "File Statement of Account & Solvency for LLPs within 30 days from end of 6 months of FY.",
        color: "sky",
      },
      {
        key: dateKeyOf(year, month, 31),
        day: 31,
        category: "ROC",
        title: "ROC: MSME-1 Half-Yearly Return",
        statute: "Companies Act · Sec 405",
        detail:
          "Report outstanding payments exceeding 45 days to Micro & Small Enterprise vendors (Apr–Sep period).",
        color: "sky",
      },
    );
  } else if (m1 === 11) {
    items.push({
      key: dateKeyOf(year, month, 29),
      day: 29,
      category: "ROC",
      title: "ROC: Form MGT-7 / 7A Annual Return",
      statute: "Companies Act · Sec 92",
      detail:
        "File company Annual Return with MCA within 60 days from the date of AGM.",
      color: "sky",
    });
  } else if (m1 === 12) {
    items.push(
      {
        key: dateKeyOf(year, month, 28),
        day: 28,
        category: "ROC",
        title: "ROC: Statutory Registers & Minutes",
        statute: "Companies Act · Sec 88 & 118",
        detail:
          "Quarterly Board Meeting governance check, statutory registers update, and event filings (DIR-12 / PAS-3 / CHG-1).",
        color: "sky",
      },
      {
        key: dateKeyOf(year, month, 31),
        day: 31,
        category: "GST",
        title: "GST: GSTR-9 / 9C Annual Return",
        statute: "CGST Act · Sec 44",
        detail:
          "File Annual GST Return (GSTR-9) and self-certified Reconciliation Statement (GSTR-9C) for the prior FY.",
        color: "yellow",
      },
    );
  } else {
    items.push({
      key: dateKeyOf(year, month, 28),
      day: 28,
      category: "ROC",
      title: "ROC: Board & Event Filing Check",
      statute: "Companies Act · Sec 173 / 117",
      detail:
        "Verify 120-day Board Meeting gap, MGT-14 resolutions, PAS-3 allotments, and CHG-1 charge filings.",
      color: "sky",
    });
  }

  return items.sort((a, b) => a.day - b.day);
}

function categoryFromColor(color?: NoteColor): Category {
  if (color === "yellow") return "GST";
  if (color === "sky") return "ROC";
  if (color === "mint") return "DPDPA";
  return "Custom";
}

const BADGE_STYLES: Record<Category, { bg: string; text: string; border: string; dot: string }> = {
  GST: {
    bg: "#fef9c3",
    text: "#713f12",
    border: "rgba(161, 98, 7, 0.22)",
    dot: "#ffd83d",
  },
  ROC: {
    bg: "#e0f2fe",
    text: "#0c4a6e",
    border: "rgba(3, 105, 161, 0.22)",
    dot: "#9bcdff",
  },
  DPDPA: {
    bg: "#dcfce7",
    text: "#14532d",
    border: "rgba(21, 128, 61, 0.22)",
    dot: "#8ee5b0",
  },
  Custom: {
    bg: "#fce7f3",
    text: "#831843",
    border: "rgba(190, 24, 93, 0.22)",
    dot: "#ff9dc3",
  },
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function ComplianceCalendar() {
  const navigate = useNavigate();
  const { lang, dict } = useLanguage();
  const cc = dict.complianceCalendar;
  const dateLocale = lang === "hi" ? "hi-IN" : "en-IN";
  const [today] = useState(() => new Date());
  const [activeMonth, setActiveMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [filter, setFilter] = useState<FilterCategory>("All");

  // User edits/deletions stored separately so default statutory dates work across any torn month
  const [overrides, setOverrides] = useState<Record<string, CalendarNote | null>>(() =>
    readStorage<Record<string, CalendarNote | null>>(STORAGE_OVERRIDES_KEY, {}),
  );
  const [completed, setCompleted] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(STORAGE_DONE_KEY, {}),
  );

  // Build baseline defaults for current year + next year (and activeMonth's year)
  const defaultDeadlines = useMemo(() => {
    const years = Array.from(
      new Set([today.getFullYear(), today.getFullYear() + 1, activeMonth.getFullYear()]),
    );
    const statutoryMap = cc.statutoryByTitle as Record<
      string,
      { title: string; statute: string; detail: string }
    >;
    const map = new Map<string, ComplianceDeadline>();
    for (const yr of years) {
      for (let m = 0; m < 12; m++) {
        for (const item of buildMonthDeadlines(yr, m)) {
          const localized = statutoryMap[item.title];
          map.set(
            item.key,
            localized ? { ...item, ...localized } : item,
          );
        }
      }
    }
    return map;
  }, [today, activeMonth, cc]);

  // Effective notes = defaults + overrides
  const allNotes: CalendarNotes = useMemo(() => {
    const result: CalendarNotes = {};
    for (const [k, item] of defaultDeadlines.entries()) {
      result[k] = { text: item.title, color: item.color };
    }
    for (const [k, val] of Object.entries(overrides)) {
      if (val === null) delete result[k];
      else result[k] = val;
    }
    return result;
  }, [defaultDeadlines, overrides]);

  // Filtered notes passed to TearOffCalendar
  const filteredNotes: CalendarNotes = useMemo(() => {
    if (filter === "All") return allNotes;
    const out: CalendarNotes = {};
    for (const [k, note] of Object.entries(allNotes)) {
      const base = defaultDeadlines.get(k);
      const cat = base && overrides[k] === undefined ? base.category : categoryFromColor(note.color);
      if (cat === filter) out[k] = note;
    }
    return out;
  }, [allNotes, filter, defaultDeadlines, overrides]);

  const handleNotesChange = (nextVisible: CalendarNotes) => {
    setOverrides((prev) => {
      const updated = { ...prev };
      // Check keys in current filtered view for changes or deletions
      for (const k of Object.keys(filteredNotes)) {
        if (!nextVisible[k]) {
          updated[k] = null;
        } else if (
          nextVisible[k].text !== filteredNotes[k].text ||
          nextVisible[k].color !== filteredNotes[k].color
        ) {
          updated[k] = nextVisible[k];
        }
      }
      // Check newly added keys
      for (const [k, note] of Object.entries(nextVisible)) {
        if (!filteredNotes[k]) {
          updated[k] = note;
        }
      }
      localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const toggleDone = (key: string) => {
    setCompleted((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem(STORAGE_DONE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleReset = () => {
    localStorage.removeItem(STORAGE_OVERRIDES_KEY);
    localStorage.removeItem(STORAGE_DONE_KEY);
    setOverrides({});
    setCompleted({});
  };

  // Deadlines & custom reminders for the currently displayed month
  const activeMonthPrefix = `${activeMonth.getFullYear()}-${pad2(activeMonth.getMonth() + 1)}-`;
  const monthReminders = useMemo(() => {
    const list: Array<{
      key: string;
      day: number;
      category: Category;
      title: string;
      statute: string;
      detail: string;
      color: NoteColor;
    }> = [];

    for (const [k, note] of Object.entries(allNotes)) {
      if (!k.startsWith(activeMonthPrefix)) continue;
      const base = defaultDeadlines.get(k);
      const isUneditedBase = base && overrides[k] === undefined;
      const category = isUneditedBase ? base.category : categoryFromColor(note.color);
      if (filter !== "All" && category !== filter) continue;

      list.push({
        key: k,
        day: Number(k.slice(8, 10)),
        category,
        title: note.text || cc.customNoteTitle,
        statute: isUneditedBase ? base.statute : cc.customNoteStatute,
        detail: isUneditedBase
          ? base.detail
          : cc.customNoteDetail,
        color: note.color ?? "yellow",
      });
    }
    return list.sort((a, b) => a.day - b.day);
  }, [allNotes, activeMonthPrefix, defaultDeadlines, overrides, filter, cc]);

  const monthLabel = activeMonth.toLocaleString(dateLocale, {
    month: "long",
    year: "numeric",
  });

  const todayMs = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

  const daysUntilLabel = (key: string) => {
    const [y, m, d] = key.split("-").map(Number);
    const targetMs = new Date(y, m - 1, d).getTime();
    const diff = Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
    if (diff === 0) return cc.dueToday;
    if (diff === 1) return cc.dueTomorrow;
    if (diff > 1) return `${cc.dueInPrefix}${diff}${cc.dueInSuffix}`;
    return `${Math.abs(diff)}${cc.dueAgoSuffix}`;
  };

  const pendingCount = monthReminders.filter((r) => !completed[r.key]).length;

  return (
    <div className="page" style={{ background: "#f5f1eb", minHeight: "100vh" }}>
      {/* Header */}
      <div className="page-header" style={{ flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 className="page-title">{cc.title}</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-dim)" }}>
            {cc.subtitle}
          </p>
        </div>

        <div className="page-actions" style={{ flexWrap: "wrap" }}>
          {(["All", "GST", "ROC", "DPDPA", "Custom"] as FilterCategory[]).map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className="btn btn-sm"
                style={{
                  background: active ? "#3c2a1e" : "#faf7f2",
                  color: active ? "#faf7f2" : "#1c1917",
                  borderColor: active ? "#3c2a1e" : "rgba(60, 42, 30, 0.16)",
                  borderRadius: 999,
                  padding: "6px 14px",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {cat !== "All" && (
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 2,
                      background: BADGE_STYLES[cat].dot,
                      display: "inline-block",
                    }}
                  />
                )}
                {cat === "All" ? cc.allFilter : cc.categoryNames[cat]}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleReset}
            className="btn btn-sm"
            title={cc.reset}
            style={{
              background: "transparent",
              borderColor: "rgba(60, 42, 30, 0.18)",
              color: "#66615b",
              borderRadius: 999,
            }}
          >
            <RotateCcw size={13} />
            {cc.reset}
          </button>
        </div>
      </div>

      {/* Color Legend */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 18,
          marginBottom: 22,
          padding: "10px 16px",
          borderRadius: 12,
          background: "#faf7f2",
          border: "1px solid rgba(60, 42, 30, 0.12)",
          fontSize: 12,
          color: "#66615b",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600, color: "#1c1917" }}>
          <Bell size={14} /> {cc.stickyKeyLabel}
        </span>
        {(["GST", "ROC", "DPDPA", "Custom"] as Category[]).map((cat) => (
          <span key={cat} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: 3,
                background: `linear-gradient(165deg, ${NOTE_COLORS[cat === "GST" ? "yellow" : cat === "ROC" ? "sky" : cat === "DPDPA" ? "mint" : "pink"][0]}, ${BADGE_STYLES[cat].dot})`,
                border: "1px solid rgba(0,0,0,0.1)",
              }}
            />
            {cc.colorLegend[cat]}
          </span>
        ))}
      </div>

      {/* Main layout: Tear-off Calendar + Monthly Deadlines Panel */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.45fr) minmax(300px, 0.9fr)",
          gap: 24,
          alignItems: "start",
        }}
        className="max-[1100px]:!grid-cols-1"
      >
        {/* Interactive Tear-off Calendar */}
        <div>
          <TearOffCalendar
            today={today}
            defaultMonth={activeMonth}
            notes={filteredNotes}
            onNotesChange={handleNotesChange}
            onMonthChange={(m) => setActiveMonth(m)}
            accent="#3c2a1e"
            locale={dateLocale}
            labels={cc.calendarUi}
            weekStartsOn={1}
          />
        </div>

        {/* Monthly Deadlines & Reminders Drawer */}
        <aside
          className="card"
          style={{
            background: "#faf7f2",
            border: "1px solid rgba(60, 42, 30, 0.12)",
            borderRadius: 20,
            padding: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              paddingBottom: 14,
              borderBottom: "1px solid rgba(60, 42, 30, 0.1)",
              marginBottom: 14,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <CalendarCheck size={17} color="#3c2a1e" />
                <h2
                  style={{
                    margin: 0,
                    fontFamily: "var(--font-heading)",
                    fontSize: 18,
                    fontWeight: 600,
                    color: "#1c1917",
                  }}
                >
                  {monthLabel}
                </h2>
              </div>
              <p style={{ margin: "3px 0 0", fontSize: 12, color: "#66615b" }}>
                {pendingCount} {cc.pendingLabel} · {monthReminders.length} {cc.totalRemindersLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/assistant")}
              className="btn btn-sm"
              style={{
                background: "#3c2a1e",
                color: "#faf7f2",
                border: "none",
                borderRadius: 999,
              }}
            >
              <MessageSquare size={13} />
              {cc.askAi}
            </button>
          </div>

          {monthReminders.length === 0 ? (
            <div style={{ padding: "28px 12px", textAlign: "center", color: "#66615b", fontSize: 13 }}>
              {cc.noRemindersBefore}{" "}
              {filter === "All" ? "" : `(${cc.categoryNames[filter]}) `}
              {monthLabel} {cc.noRemindersAfter} {cc.clickDateHint}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 500, overflowY: "auto" }}>
              {monthReminders.map((item) => {
                const isDone = !!completed[item.key];
                const badge = BADGE_STYLES[item.category];
                return (
                  <div
                    key={item.key}
                    style={{
                      borderRadius: 12,
                      padding: "12px 14px",
                      background: isDone ? "rgba(245, 241, 235, 0.55)" : "#ffffff",
                      border: "1px solid rgba(60, 42, 30, 0.1)",
                      opacity: isDone ? 0.72 : 1,
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                      <button
                        type="button"
                        onClick={() => toggleDone(item.key)}
                        aria-label={isDone ? cc.markPending : cc.markDone}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          marginTop: 2,
                          cursor: "pointer",
                          color: isDone ? "#27ae60" : "#9a948c",
                          flexShrink: 0,
                        }}
                      >
                        {isDone ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                      </button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 8,
                            flexWrap: "wrap",
                            marginBottom: 4,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: 999,
                              background: badge.bg,
                              color: badge.text,
                              border: `1px solid ${badge.border}`,
                              letterSpacing: "0.04em",
                            }}
                          >
                            {cc.categoryNames[item.category]}
                          </span>
                          <span style={{ fontSize: 11, fontWeight: 600, color: "#66615b" }}>
                            {pad2(item.day)} {activeMonth.toLocaleString(dateLocale, { month: "short" })} · {daysUntilLabel(item.key)}
                          </span>
                        </div>

                        <div
                          style={{
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: "#1c1917",
                            textDecoration: isDone ? "line-through" : "none",
                            marginBottom: 3,
                          }}
                        >
                          {item.title}
                        </div>

                        <div style={{ fontSize: 11, fontWeight: 500, color: "#8c7a6b", marginBottom: 4 }}>
                          {item.statute}
                        </div>

                        <p style={{ margin: 0, fontSize: 12, color: "#66615b", lineHeight: 1.45 }}>
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
