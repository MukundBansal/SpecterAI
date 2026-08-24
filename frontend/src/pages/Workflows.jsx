const WORKFLOWS = [
  {
    title: "Contract Review",
    desc: "Analyze contracts clause-by-clause against your playbook. Flags risks, missing terms, and non-standard language.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
    runs: 142,
  },
  {
    title: "Due Diligence Checklist",
    desc: "Systematically review all data room documents against a configurable due diligence matrix.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
    runs: 87,
  },
  {
    title: "Compliance Audit",
    desc: "Scan organizational documents against SEBI, RBI, and MCA regulatory requirements.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    runs: 63,
  },
  {
    title: "Legal Research",
    desc: "Multi-step research across Indian statute corpus with cited sources and cross-references.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
    runs: 215,
  },
  {
    title: "Draft Generation",
    desc: "Generate first drafts of legal documents from templates and matter context.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </svg>
    ),
    runs: 98,
  },
  {
    title: "Clause Comparison",
    desc: "Compare contract clauses across multiple documents side by side, highlighting variations.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
    runs: 54,
  },
];

export default function Workflows() {
  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Workflows</h1>
        <div className="page-actions">
          <button className="btn btn-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
            Search
          </button>
          <button className="btn btn-sm btn-primary">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            New Workflow
          </button>
        </div>
      </div>

      <div className="grid-3">
        {WORKFLOWS.map((w) => (
          <div key={w.title} className="card workflow-card">
            <div className="workflow-icon">{w.icon}</div>
            <h3 className="workflow-title">{w.title}</h3>
            <p className="workflow-desc">{w.desc}</p>
            <div className="workflow-footer">
              <span className="workflow-runs">{w.runs} runs</span>
              <button className="btn btn-sm btn-primary">Run</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
