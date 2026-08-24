import { useState } from "react";

const SOURCES = [
  { name: "Indian Statutes", desc: "Companies Act, SEBI Act, RBI circulars, IT Act, and more", docs: "12,400+", color: "#3c2a1e" },
  { name: "Contract Templates", desc: "NDA, SHA, SPA, employment agreements, vendor contracts", docs: "340+", color: "#2980b9" },
  { name: "Case Law Database", desc: "Supreme Court and High Court judgments indexed by topic", docs: "8,200+", color: "#27ae60" },
  { name: "Regulatory Filings", desc: "MCA filings, SEBI orders, RBI notifications", docs: "5,600+", color: "#d4a96a" },
];

const RECENT_QUERIES = [
  { query: "What are the board composition requirements under Companies Act §149?", status: "Completed", sources: 12 },
  { query: "SEBI LODR compliance requirements for listed entities", status: "Completed", sources: 8 },
  { query: "RBI guidelines on digital lending partnerships", status: "In Progress", sources: 5 },
  { query: "Tax implications of ESOP exercises under Indian IT Act", status: "Completed", sources: 15 },
  { query: "Data localization requirements under DPDP Act 2023", status: "Completed", sources: 9 },
];

export default function Knowledge() {
  const [search, setSearch] = useState("");

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Knowledge</h1>
      </div>

      {/* Search bar */}
      <div className="knowledge-search-bar">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
        <input
          className="knowledge-search-input"
          placeholder="Search across all knowledge sources..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Source cards */}
      <h2 style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 600, margin: "28px 0 16px" }}>Sources</h2>
      <div className="grid-4" style={{ marginBottom: 32 }}>
        {SOURCES.map((s) => (
          <div key={s.name} className="card knowledge-source-card">
            <div className="knowledge-source-dot" style={{ background: s.color }} />
            <h3 className="knowledge-source-name">{s.name}</h3>
            <p className="knowledge-source-desc">{s.desc}</p>
            <span className="knowledge-source-count">{s.docs} documents</span>
          </div>
        ))}
      </div>

      {/* Recent queries */}
      <h2 style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 600, margin: "0 0 16px" }}>Recent Queries</h2>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Query</th>
              <th>Status</th>
              <th>Sources</th>
            </tr>
          </thead>
          <tbody>
            {RECENT_QUERIES.map((q, i) => (
              <tr key={i}>
                <td style={{ maxWidth: 500 }}>{q.query}</td>
                <td>
                  <span className={`badge ${q.status === "Completed" ? "badge-green" : "badge-blue"}`}>
                    {q.status}
                  </span>
                </td>
                <td>{q.sources} sources</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
