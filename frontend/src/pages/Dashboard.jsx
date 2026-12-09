import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { dashboardApi } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function Dashboard() {
  const { user } = useAuth();
  const { dict } = useLanguage();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardApi.getStats(),
      dashboardApi.listEvents(null, 20),
    ])
      .then(([s, e]) => {
        setStats(s);
        setEvents(e || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const titleText = user?.workspace_id
    ? dict.dashboard.workspacePrefix
    : dict.dashboard.fallbackTitle;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">{titleText}</h1>
        <div className="page-actions">
          <button
            className="btn btn-sm"
            style={{ background: "#111", color: "#fff", border: "none" }}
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
          {/* Stats grid */}
          <div className="grid-2" style={{ marginBottom: 20 }}>
            {/* Documents */}
            <div className="card">
              <div className="dash-card-header">
                <div>
                  <span className="dash-big-number">{stats?.total_documents ?? 0}</span>
                </div>
              </div>
              <div className="dash-card-subtitle">{dict.dashboard.totalDocs}</div>
              <svg viewBox="0 0 400 120" className="dash-chart">
                {[...Array(40)].map((_, i) => {
                  const h = 10 + Math.sin(i / 5) * 8 + (i / 40) * 30;
                  return <rect key={i} x={i * 10} y={100 - h} width="4" height={h} fill="rgba(0,0,0,0.12)" rx="1" />;
                })}
              </svg>
            </div>

            {/* Queries */}
            <div className="card">
              <div className="dash-card-header">
                <div>
                  <span className="dash-big-number">{stats?.total_queries ?? 0}</span>
                </div>
              </div>
              <div className="dash-card-subtitle">{dict.dashboard.totalQueries}</div>
              <svg viewBox="0 0 400 120" className="dash-chart">
                {[...Array(40)].map((_, i) => {
                  const h = 15 + Math.cos(i / 6) * 10 + (i / 40) * 35;
                  return <rect key={i} x={i * 10} y={100 - h} width="4" height={h} fill="rgba(0,0,0,0.12)" rx="1" />;
                })}
              </svg>
            </div>
          </div>

          <div className="grid-2">
            {/* Workflow runs */}
            <div className="card">
              <div className="dash-card-header">
                <span className="dash-card-title">{dict.dashboard.activitySummary}</span>
              </div>
              <div className="dash-bars" style={{ marginTop: 12 }}>
                {[
                  { label: dict.dashboard.workflowRuns, value: stats?.total_workflow_runs ?? 0 },
                  { label: dict.dashboard.playbookRuns, value: stats?.total_playbook_runs ?? 0 },
                  { label: dict.dashboard.activeUsers, value: stats?.active_users ?? 0 },
                ].map((b) => {
                  const max = Math.max(
                    stats?.total_workflow_runs ?? 1,
                    stats?.total_playbook_runs ?? 1,
                    stats?.active_users ?? 1,
                    1
                  );
                  return (
                    <div key={b.label} className="dash-bar-row">
                      <span className="dash-bar-label">{b.label}</span>
                      <div className="dash-bar-track">
                        <div
                          className="dash-bar-fill"
                          style={{ width: Math.max((b.value / max) * 100, 2) + "%", background: "var(--accent)" }}
                        />
                      </div>
                      <span style={{ fontSize: 12, color: "var(--text-muted)", minWidth: 24, textAlign: "right" }}>{b.value}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent events */}
            <div className="card">
              <div className="dash-card-header">
                <span className="dash-card-title">{dict.dashboard.recentActivity}</span>
              </div>
              <div className="dash-card-subtitle">{dict.dashboard.latestEvents}</div>
              <div className="dash-users" style={{ marginTop: 8 }}>
                {events.length === 0 ? (
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{dict.dashboard.noEvents}</span>
                ) : (
                  events.slice(0, 8).map((ev) => (
                    <div key={ev.id} className="dash-user-row">
                      <span className="dash-user-name" style={{ fontSize: 12 }}>{ev.event_type.replace(/_/g, " ")}</span>
                      <span className="dash-user-days" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        {new Date(ev.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
