import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { apiGet, dashboardApi } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { InkOrbitFeatures } from "@/components/ui/ink-orbit-features";

function buildDailySeries(events, predicate) {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const label =
      offset === 0
        ? "Today"
        : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    days.push({ key, label, count: 0 });
  }

  const byDay = new Map(days.map((d) => [d.key, d]));
  for (const ev of events) {
    if (!predicate(ev)) continue;
    const dt = new Date(ev.created_at);
    if (Number.isNaN(dt.getTime())) continue;
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    const bucket = byDay.get(key);
    if (bucket) bucket.count += 1;
  }

  return {
    values: days.map((d) => d.count),
    labels: days.map((d) => d.label),
  };
}

export default function Dashboard() {
  const { user } = useAuth();
  const { dict } = useLanguage();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardApi.getStats(),
      dashboardApi.listEvents(null, 100),
      apiGet("/health").catch(() => null),
    ])
      .then(([s, e, h]) => {
        setStats(s);
        setEvents(e || []);
        setHealth(h);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const querySeries = useMemo(
    () => buildDailySeries(events, (ev) => ev.event_type === "query_run"),
    [events],
  );
  const docSeries = useMemo(
    () =>
      buildDailySeries(
        events,
        (ev) => ev.event_type === "document_processed",
      ),
    [events],
  );
  const automationSeries = useMemo(
    () =>
      buildDailySeries(
        events,
        (ev) =>
          ev.event_type === "workflow_run" ||
          ev.event_type === "playbook_run",
      ),
    [events],
  );

  const titleText = user?.workspace_id
    ? dict.dashboard.workspacePrefix
    : dict.dashboard.fallbackTitle;

  const totalDocs = stats?.total_documents ?? 0;
  const totalQueries = stats?.total_queries ?? 0;
  const totalWorkflowRuns = stats?.total_workflow_runs ?? 0;
  const totalPlaybookRuns = stats?.total_playbook_runs ?? 0;
  const activeUsers = stats?.active_users ?? 0;
  const totalAutomations = totalWorkflowRuns + totalPlaybookRuns;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">{titleText}</h1>
        <div className="page-actions">
          <button
            className="btn btn-sm"
            style={{ background: "var(--accent)", color: "#faf7f2", border: "none" }}
            onClick={() => navigate("/assistant")}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            {dict.dashboard.askSpecter}
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ color: "var(--text-muted)", fontSize: 14, padding: 24 }}>{dict.dashboard.loading}</div>
      ) : (
        <>
          <div style={{ marginBottom: 20 }}>
            <InkOrbitFeatures
              theme="light"
              brand="SpecterAI"
              tag=""
              title=""
              reportCount={totalQueries + totalAutomations}
              collaboration={{
                title: "Unified Matter Pipeline",
                description:
                  "Vault contracts, Indian statutes, Assistant Q&A, Contract Playbooks, and Compliance deadlines flow through SpecterAI in real time.",
              }}
              reports={{
                title: "Auto-Generated Legal Memos",
                description:
                  "Every statutory search, workflow step, and clause risk audit compiles into structured legal memos and downloadable PDFs.",
              }}
              integrations={{
                title: "Synced Workspace Stack",
                description:
                  "Live connection status across your matter Vault, MongoDB Atlas, Groq AI inference, and Firebase Auth.",
                items: [
                  {
                    label: "Vault",
                    status: `${totalDocs} docs indexed`,
                    active: true,
                  },
                  {
                    label: "MongoDB",
                    status:
                      health?.database === "mongodb"
                        ? "Atlas synced"
                        : "Connected",
                    active: health ? health.database === "mongodb" : true,
                  },
                  {
                    label: "Groq AI",
                    status: health?.llm
                      ? "Llama inference live"
                      : health
                        ? "Fallback mode"
                        : "Checking",
                    active: health ? Boolean(health.llm) : true,
                  },
                  {
                    label: "Firebase",
                    status: health?.firebase
                      ? "OAuth & sessions live"
                      : "Local JWT auth",
                    active: health ? Boolean(health.firebase) : true,
                  },
                ],
              }}
              insights={{
                title: "AI Legal Queries",
                description:
                  "Scrub the 7-day window to inspect queries processed against Indian statutes and matter vaults.",
                metricLabel: dict.dashboard.totalQueries,
                metricValue: totalQueries,
                values: querySeries.values,
                labels: querySeries.labels,
                forecastFrom: 5,
                unit: "queries",
              }}
              extraCharts={[
                {
                  id: "docs",
                  title: "Vault Documents",
                  description:
                    "Daily document ingestions indexed across workspace projects and matter vaults.",
                  metricLabel: dict.dashboard.totalDocs,
                  metricValue: totalDocs,
                  values: docSeries.values,
                  labels: docSeries.labels,
                  forecastFrom: 5,
                  unit: "docs",
                },
                {
                  id: "runs",
                  title: "Workflow & Playbook Runs",
                  description:
                    "Completed multi-step workflows and automated contract compliance playbook reviews.",
                  metricLabel: `${dict.dashboard.workflowRuns} + ${dict.dashboard.playbookRuns}`,
                  metricValue: totalAutomations,
                  values: automationSeries.values,
                  labels: automationSeries.labels,
                  forecastFrom: 5,
                  unit: "runs",
                },
              ]}
            />
          </div>

          <div className="ib-root">
            <div className="ib-bento">
              {/* Activity summary */}
              <div className="ib-frame ib-frame-hover">
                <span className="ib-c ib-c-tl" aria-hidden="true" />
                <span className="ib-c ib-c-tr" aria-hidden="true" />
                <span className="ib-c ib-c-bl" aria-hidden="true" />
                <span className="ib-c ib-c-br" aria-hidden="true" />
                <div className="ib-card" style={{ padding: "18px 20px", height: "100%" }}>
                  <div className="dash-card-header">
                    <span className="dash-card-title" style={{ color: "var(--ib-ink)" }}>
                      {dict.dashboard.activitySummary}
                    </span>
                  </div>
                  <div className="dash-bars" style={{ marginTop: 12 }}>
                    {[
                      { label: dict.dashboard.totalDocs, value: totalDocs },
                      { label: dict.dashboard.totalQueries, value: totalQueries },
                      { label: dict.dashboard.workflowRuns, value: totalWorkflowRuns },
                      { label: dict.dashboard.playbookRuns, value: totalPlaybookRuns },
                      { label: dict.dashboard.activeUsers, value: activeUsers },
                    ].map((b) => {
                      const max = Math.max(
                        totalDocs,
                        totalQueries,
                        totalWorkflowRuns,
                        totalPlaybookRuns,
                        activeUsers,
                        1,
                      );
                      return (
                        <div key={b.label} className="dash-bar-row">
                          <span className="dash-bar-label" style={{ color: "var(--ib-muted)" }}>
                            {b.label}
                          </span>
                          <div
                            className="dash-bar-track"
                            style={{ background: "var(--ib-card)", border: "1px solid var(--ib-line)" }}
                          >
                            <div
                              className="dash-bar-fill"
                              style={{
                                width: Math.max((b.value / max) * 100, 2) + "%",
                                background: "var(--ib-accent)",
                              }}
                            />
                          </div>
                          <span style={{ fontSize: 12, color: "var(--ib-soft)", fontWeight: 600, minWidth: 24, textAlign: "right" }}>
                            {b.value}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Recent events */}
              <div className="ib-frame ib-frame-hover">
                <span className="ib-c ib-c-tl" aria-hidden="true" />
                <span className="ib-c ib-c-tr" aria-hidden="true" />
                <span className="ib-c ib-c-bl" aria-hidden="true" />
                <span className="ib-c ib-c-br" aria-hidden="true" />
                <div className="ib-card" style={{ padding: "18px 20px", height: "100%" }}>
                  <div className="dash-card-header">
                    <span className="dash-card-title" style={{ color: "var(--ib-ink)" }}>
                      {dict.dashboard.recentActivity}
                    </span>
                  </div>
                  <div className="dash-card-subtitle" style={{ color: "var(--ib-muted)" }}>
                    {dict.dashboard.latestEvents}
                  </div>
                  <div className="dash-users" style={{ marginTop: 8 }}>
                    {events.length === 0 ? (
                      <span style={{ fontSize: 12, color: "var(--ib-muted)" }}>{dict.dashboard.noEvents}</span>
                    ) : (
                      events.slice(0, 8).map((ev) => (
                        <div
                          key={ev.id}
                          className="dash-user-row"
                          style={{ borderColor: "var(--ib-line)" }}
                        >
                          <span className="dash-user-name" style={{ fontSize: 12, color: "var(--ib-ink)" }}>
                            {ev.event_type.replace(/_/g, " ")}
                          </span>
                          <span className="dash-user-days" style={{ fontSize: 11, color: "var(--ib-muted)" }}>
                            {new Date(ev.created_at).toLocaleString(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
