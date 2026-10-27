import { useState, useEffect } from "react";
import { workflowsApi } from "../api/client";

// Built-in workflow templates (UI only — clicking "Use Template" creates a real workflow)
const TEMPLATES = [
  {
    title: "Contract Review",
    desc: "Analyze contracts clause-by-clause against your playbook. Flags risks, missing terms, and non-standard language.",
    category: "contracts",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    title: "Due Diligence Checklist",
    desc: "Systematically review all data room documents against a configurable due diligence matrix.",
    category: "due_diligence",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
  {
    title: "Compliance Audit",
    desc: "Scan organizational documents against SEBI, RBI, and MCA regulatory requirements.",
    category: "compliance",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
  {
    title: "Legal Research",
    desc: "Multi-step research across Indian statute corpus with cited sources and cross-references.",
    category: "research",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
  {
    title: "Draft Generation",
    desc: "Generate first drafts of legal documents from templates and matter context.",
    category: "drafting",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </svg>
    ),
  },
  {
    title: "Clause Comparison",
    desc: "Compare contract clauses across multiple documents side by side, highlighting variations.",
    category: "contracts",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
];

export default function Workflows() {
  const [workflows, setWorkflows] = useState([]);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("templates"); // "templates" | "mine"
  const [creating, setCreating] = useState(null); // template title being created
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    Promise.all([workflowsApi.list(), workflowsApi.listRuns()])
      .then(([w, r]) => {
        setWorkflows(w || []);
        setRuns(r || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const useTemplate = async (t) => {
    setCreating(t.title);
    setError(null);
    try {
      await workflowsApi.create(t.title, t.category, t.desc);
      await load();
      setTab("mine");
    } catch (err) {
      setError(err.message || "Failed to create workflow");
    } finally {
      setCreating(null);
    }
  };

  const deleteWorkflow = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this workflow?")) return;
    try {
      await workflowsApi.delete(id);
      setWorkflows((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete workflow");
    }
  };

  const startRun = async (workflowId, e) => {
    e.stopPropagation();
    try {
      await workflowsApi.startRun(workflowId);
      await load();
    } catch (err) {
      setError(err.message || "Failed to start run");
    }
  };

  const runCountFor = (workflowId) =>
    runs.filter((r) => r.workflow_id === workflowId).length;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Workflows</h1>
        <div className="page-actions">
          <button
            className={`btn btn-sm ${tab === "templates" ? "btn-primary" : ""}`}
            onClick={() => setTab("templates")}
          >
            Templates
          </button>
          <button
            className={`btn btn-sm ${tab === "mine" ? "btn-primary" : ""}`}
            onClick={() => setTab("mine")}
          >
            My Workflows ({workflows.length})
          </button>
        </div>
      </div>

      {error && (
        <div style={{ color: "#c0392b", fontSize: 13, marginBottom: 12, padding: "8px 12px", background: "rgba(192,57,43,0.08)", borderRadius: 6 }}>
          {error}
        </div>
      )}

      {tab === "templates" && (
        <div className="grid-3">
          {TEMPLATES.map((w) => (
            <div key={w.title} className="card workflow-card">
              <div className="workflow-icon">{w.icon}</div>
              <h3 className="workflow-title">{w.title}</h3>
              <p className="workflow-desc">{w.desc}</p>
              <div className="workflow-footer">
                <span className="workflow-runs">Template</span>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => useTemplate(w)}
                  disabled={creating === w.title}
                >
                  {creating === w.title ? "Adding…" : "Use Template"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "mine" && (
        loading ? (
          <div style={{ color: "var(--text-muted)", fontSize: 14, padding: "24px 0" }}>Loading workflows…</div>
        ) : workflows.length === 0 ? (
          <div style={{ color: "var(--text-muted)", fontSize: 14, padding: "24px 0", textAlign: "center" }}>
            No workflows yet. Use a template to get started.
          </div>
        ) : (
          <div className="grid-3">
            {workflows.map((w) => (
              <div key={w.id} className="card workflow-card">
                <div className="workflow-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="21" x2="9" y2="9" />
                  </svg>
                </div>
                <h3 className="workflow-title">{w.name}</h3>
                <p className="workflow-desc">{w.description || w.category || "Custom workflow"}</p>
                <div className="workflow-footer">
                  <span className="workflow-runs">{runCountFor(w.id)} runs</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button className="btn btn-sm" style={{ color: "#c0392b" }} onClick={(e) => deleteWorkflow(w.id, e)}>Delete</button>
                    <button className="btn btn-sm btn-primary" onClick={(e) => startRun(w.id, e)}>Run</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
