import { useState, useEffect } from "react";
import { knowledgeApi } from "../api/client";

export default function Knowledge() {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [queryText, setQueryText] = useState("");
  const [queryResults, setQueryResults] = useState(null);
  const [querying, setQuerying] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newText, setNewText] = useState("");
  const [newJurisdiction, setNewJurisdiction] = useState("India");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    knowledgeApi.listSources()
      .then(setSources)
      .catch(() => setSources([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const runQuery = async () => {
    if (!queryText.trim() || querying) return;
    setQuerying(true);
    setError(null);
    setQueryResults(null);
    try {
      const res = await knowledgeApi.query(queryText.trim());
      setQueryResults(res);
    } catch (err) {
      setError(err.message || "Query failed");
    } finally {
      setQuerying(false);
    }
  };

  const addSource = async () => {
    if (!newTitle.trim() || !newText.trim()) return;
    setAdding(true);
    setError(null);
    try {
      const src = await knowledgeApi.createSource(newTitle, newText, newJurisdiction);
      setSources((prev) => [src, ...prev]);
      setNewTitle(""); setNewText(""); setNewJurisdiction("India");
      setShowAdd(false);
    } catch (err) {
      setError(err.message || "Failed to add source");
    } finally {
      setAdding(false);
    }
  };

  const deleteSource = async (id) => {
    if (!window.confirm("Delete this knowledge source?")) return;
    try {
      await knowledgeApi.deleteSource(id);
      setSources((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete");
    }
  };

  const filtered = sources.filter((s) =>
    s.title.toLowerCase().includes(search.toLowerCase()) ||
    s.jurisdiction.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Knowledge</h1>
        <div className="page-actions">
          <button className="btn btn-sm btn-primary" onClick={() => setShowAdd(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Add Source
          </button>
        </div>
      </div>

      {/* Add source modal */}
      {showAdd && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div className="card" style={{ width: 480, padding: 24 }}>
            <h3 style={{ margin: "0 0 16px", fontFamily: "var(--font-display)", fontSize: 16 }}>Add Knowledge Source</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <input className="input" placeholder="Title (e.g. Companies Act 2013, Section 166)" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
              <input className="input" placeholder="Jurisdiction" value={newJurisdiction} onChange={(e) => setNewJurisdiction(e.target.value)} />
              <textarea className="input" placeholder="Paste the legal text here..." value={newText} onChange={(e) => setNewText(e.target.value)} rows={6} style={{ resize: "vertical", fontFamily: "var(--font-body)", fontSize: 13 }} />
            </div>
            {error && <p style={{ color: "#c0392b", fontSize: 12, marginTop: 8 }}>{error}</p>}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
              <button className="btn btn-sm" onClick={() => { setShowAdd(false); setError(null); }}>Cancel</button>
              <button className="btn btn-sm btn-primary" onClick={addSource} disabled={adding || !newTitle.trim() || !newText.trim()}>
                {adding ? "Adding…" : "Add Source"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search + query bar */}
      <div className="knowledge-search-bar">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
        <input
          className="knowledge-search-input"
          placeholder="Ask a legal question or search sources..."
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runQuery()}
        />
        <button className="btn btn-sm btn-primary" onClick={runQuery} disabled={querying || !queryText.trim()}>
          {querying ? "Searching…" : "Search"}
        </button>
      </div>

      {/* Query results */}
      {queryResults && (
        <div className="card" style={{ marginBottom: 24, padding: 16 }}>
          <h3 style={{ fontFamily: "var(--font-body)", fontSize: 14, fontWeight: 600, marginBottom: 12 }}>
            Results for: "{queryResults.query}"
          </h3>
          {queryResults.results.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: 13 }}>No matching sources found. Add more knowledge sources to improve results.</p>
          ) : (
            queryResults.results.map((r, i) => (
              <div key={i} style={{ marginBottom: 12, paddingBottom: 12, borderBottom: i < queryResults.results.length - 1 ? "1px solid var(--border)" : "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <strong style={{ fontSize: 13 }}>{r.title}</strong>
                  <span className="badge badge-green" style={{ fontSize: 10 }}>Score: {(r.score * 100).toFixed(0)}%</span>
                </div>
                <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>{r.snippet}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Sources list */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 0 16px" }}>
        <h2 style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 600, margin: 0 }}>
          Sources ({sources.length})
        </h2>
        <div className="vault-search-wrap">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          <input className="vault-search-input" placeholder="Filter" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <div style={{ color: "var(--text-muted)", fontSize: 14, padding: "24px 0" }}>Loading sources…</div>
      ) : filtered.length === 0 ? (
        <div style={{ color: "var(--text-muted)", fontSize: 14, padding: "24px 0", textAlign: "center" }}>
          {sources.length === 0
            ? "No knowledge sources yet. Add your first legal text to enable AI-powered search."
            : "No sources match your filter."}
        </div>
      ) : (
        <div className="grid-4" style={{ marginBottom: 32 }}>
          {filtered.map((s) => (
            <div key={s.id} className="card knowledge-source-card">
              <div className="knowledge-source-dot" style={{ background: "#3c2a1e" }} />
              <h3 className="knowledge-source-name">{s.title}</h3>
              <p className="knowledge-source-desc" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {s.source_text.slice(0, 120)}…
              </p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                <span className="knowledge-source-count">{s.jurisdiction}</span>
                <button className="btn btn-sm" style={{ color: "#c0392b", fontSize: 11 }} onClick={() => deleteSource(s.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
