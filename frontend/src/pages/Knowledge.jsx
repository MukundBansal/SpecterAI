import { useState, useEffect, useMemo, useRef } from "react";
import { knowledgeApi } from "../api/client";
import { useLanguage } from "../context/LanguageContext";
import { useSpeechToText } from "../hooks/useSpeechToText";
import SpeechMicButton from "../components/SpeechMicButton";
import {
  LightwellCaseOrbit,
  sourceToOrbitCase,
} from "@/components/ui/lightwell-case-orbit";

export default function Knowledge() {
  const { lang, dict } = useLanguage();
  const dateLocale = lang === "hi" ? "hi-IN" : undefined;
  const [sources, setSources] = useState([]);
  const [corpusStats, setCorpusStats] = useState(null);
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
  const resultsRef = useRef(null);

  const {
    isListening,
    isTranscribing,
    interimText,
    speechError,
    clearSpeechError,
    toggleListening,
    stopListening,
  } = useSpeechToText((spoken) => {
    setQueryText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
  });

  const load = () => {
    setLoading(true);
    Promise.allSettled([
      knowledgeApi.listSources(),
      knowledgeApi.getCorpusStats(),
    ]).then(([sourcesRes, corpusRes]) => {
      if (sourcesRes.status === "fulfilled") setSources(sourcesRes.value);
      if (corpusRes.status === "fulfilled") setCorpusStats(corpusRes.value);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const runQuery = async (overrideText = null) => {
    if (isListening) stopListening();
    clearSpeechError();
    const textToRun = (overrideText !== null ? overrideText : queryText).trim();
    if (!textToRun || querying) return;
    setQuerying(true);
    setError(null);
    setQueryResults(null);
    try {
      const res = await knowledgeApi.query(textToRun);
      setQueryResults(res);
    } catch (err) {
      setError(err.message || "Query failed");
    } finally {
      setQuerying(false);
    }
  };

  const handleSampleClick = (sample) => {
    setQueryText(sample);
    runQuery(sample);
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
    if (!window.confirm(dict.knowledge.confirmDeleteSource)) return;
    try {
      await knowledgeApi.deleteSource(id);
      setSources((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete");
    }
  };

  const filtered = sources.filter(
    (s) =>
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.jurisdiction.toLowerCase().includes(search.toLowerCase()) ||
      (s.source_text || "").toLowerCase().includes(search.toLowerCase()),
  );

  const orbitCases = useMemo(
    () =>
      filtered.map((s, idx) =>
        sourceToOrbitCase(s, idx, {
          locale: dateLocale,
          wordsSuffix: dict.knowledge.wordsSuffix,
          charsSuffix: dict.knowledge.charsSuffix,
          vectorIndex: dict.knowledge.vectorIndex,
          fullTextIndex: dict.knowledge.fullTextIndex,
          noSummaryText: dict.knowledge.noSummaryText,
          indiaDefault: dict.knowledge.indiaDefault,
        }),
      ),
    [filtered, dateLocale, dict.knowledge],
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.knowledge.title}</h1>
          <p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: 13 }}>
            {dict.knowledge.subtitle}
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-sm btn-primary" onClick={() => setShowAdd(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            {dict.knowledge.addSource}
          </button>
        </div>
      </div>

      {/* Indian Law Dataset Banner */}
      <div className="corpus-hero">
        <div className="corpus-header-row">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <h2 className="corpus-title">{dict.knowledge.corpusTitle}</h2>
              <span className="corpus-stat-badge">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                {corpusStats?.total_records ? corpusStats.total_records.toLocaleString() : "47,789"} {dict.knowledge.recordsActive}
              </span>
            </div>
            <p className="corpus-subtitle">
              {dict.knowledge.corpusDesc}
            </p>
          </div>
        </div>

        {/* Categories row */}
        {corpusStats?.categories && corpusStats.categories.length > 0 && (
          <div className="corpus-categories-wrap">
            <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", marginRight: 4 }}>{dict.knowledge.categoriesLabel}</span>
            {corpusStats.categories.slice(0, 10).map((cat, i) => (
              <span
                key={i}
                className="corpus-category-chip"
                onClick={() => handleSampleClick(cat.name)}
                title={`Click to search ${cat.name}`}
              >
                {cat.name} ({cat.count.toLocaleString()})
              </span>
            ))}
          </div>
        )}

        {/* Quick sample queries */}
        <div className="corpus-sample-row">
          <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)" }}>{dict.knowledge.quickQueriesLabel}</span>
          {(dict.knowledge.sampleQueries || []).map((q, i) => (
            <button
              key={i}
              type="button"
              className="corpus-sample-chip"
              onClick={() => handleSampleClick(q)}
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Add source modal */}
      {showAdd && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div className="card" style={{ width: 480, padding: 24 }}>
            <h3 style={{ margin: "0 0 16px", fontFamily: "var(--font-display)", fontSize: 16 }}>{dict.knowledge.addModalTitle}</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <input className="input" placeholder={dict.knowledge.titlePh} value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
              <input className="input" placeholder={dict.knowledge.jurisdictionPh} value={newJurisdiction} onChange={(e) => setNewJurisdiction(e.target.value)} />
              <textarea className="input" placeholder={dict.knowledge.textPh} value={newText} onChange={(e) => setNewText(e.target.value)} rows={6} style={{ resize: "vertical", fontFamily: "var(--font-body)", fontSize: 13 }} />
            </div>
            {error && <p style={{ color: "#c0392b", fontSize: 12, marginTop: 8 }}>{error}</p>}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
              <button className="btn btn-sm" onClick={() => { setShowAdd(false); setError(null); }}>{dict.vault.cancel}</button>
              <button className="btn btn-sm btn-primary" onClick={addSource} disabled={adding || !newTitle.trim() || !newText.trim()}>
                {adding ? dict.knowledge.adding : dict.knowledge.addSource}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search + query bar */}
      <div className="knowledge-search-bar" style={{ marginBottom: isListening || isTranscribing || speechError ? 8 : 20 }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
        <input
          className="knowledge-search-input"
          placeholder={dict.knowledge.searchPh}
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runQuery()}
        />
        <SpeechMicButton
          size="sm"
          isListening={isListening}
          isTranscribing={isTranscribing}
          onClick={toggleListening}
          disabled={querying}
        />
        <button className="btn btn-sm btn-primary" onClick={() => runQuery()} disabled={querying || !queryText.trim()}>
          {querying ? dict.knowledge.searching : dict.knowledge.searchBtn}
        </button>
      </div>

      {(isListening || isTranscribing || speechError) && (
        <div
          style={{
            marginBottom: 16,
            padding: "6px 12px",
            borderRadius: 8,
            fontSize: 12,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: speechError ? "rgba(192, 57, 43, 0.08)" : "rgba(60, 42, 30, 0.06)",
            color: speechError ? "#c0392b" : "var(--accent)",
          }}
        >
          <span>
            {speechError
              ? speechError
              : isTranscribing
              ? dict.speech.transcribing
              : interimText || dict.speech.listening}
          </span>
          {speechError && (
            <button
              type="button"
              onClick={clearSpeechError}
              style={{ border: "none", background: "none", color: "inherit", cursor: "pointer", fontSize: 12 }}
            >
              ✕
            </button>
          )}
        </div>
      )}

      {/* Query results */}
      {queryResults && (
        <div ref={resultsRef} className="card" style={{ marginBottom: 28, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h3 style={{ fontFamily: "var(--font-body)", fontSize: 14, fontWeight: 600, margin: 0 }}>
              {dict.knowledge.resultsFor} "{queryResults.query}"
            </h3>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {queryResults.results.length} {dict.knowledge.sourcesMatched}
            </span>
          </div>

          {queryResults.results.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: 13, margin: 0 }}>
              {dict.knowledge.noDirectMatches}
            </p>
          ) : (
            queryResults.results.map((r, i) => {
              const isCorpus = r.source_id && r.source_id.startsWith("corpus:");
              const parts = r.snippet ? r.snippet.split("\nA: ") : [r.snippet];
              const questionPart = parts[0]?.replace(/^Q:\s*/, "");
              const answerPart = parts[1];

              return (
                <div key={i} className="corpus-result-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8, gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong style={{ fontSize: 13, color: "var(--text)" }}>{r.title}</strong>
                      {isCorpus && (
                        <span className="badge" style={{ background: "rgba(184, 134, 11, 0.12)", color: "#8c5b0c", fontSize: 10, fontWeight: 600 }}>
                          {dict.knowledge.indianCorpusBadge}
                        </span>
                      )}
                    </div>
                    <span className="badge badge-green" style={{ fontSize: 10, flexShrink: 0 }}>
                      {dict.knowledge.matchLabel} {(r.score * 100).toFixed(0)}%
                    </span>
                  </div>

                  {answerPart ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <p style={{ fontSize: 12, color: "var(--text-dim)", margin: 0, fontStyle: "italic" }}>
                        <strong style={{ fontStyle: "normal", color: "var(--text-muted)" }}>Q: </strong>
                        {questionPart}
                      </p>
                      <p style={{ fontSize: 12, color: "var(--text)", margin: 0, lineHeight: 1.5 }}>
                        <strong style={{ color: "var(--text-muted)" }}>{dict.knowledge.analysisLabel} </strong>
                        {answerPart}
                      </p>
                    </div>
                  ) : (
                    <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0, lineHeight: 1.5 }}>
                      {r.snippet}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Sources list */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 0 16px" }}>
        <div>
          <h2 style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 600, margin: 0 }}>
            {dict.knowledge.customSourcesTitle} ({sources.length})
          </h2>
          <p style={{ fontSize: 12, color: "var(--text-muted)", margin: "2px 0 0" }}>
            {dict.knowledge.customSourcesDesc}
          </p>
        </div>
        <div className="vault-search-wrap">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          <input className="vault-search-input" placeholder={dict.knowledge.filterPh} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <div style={{ color: "var(--text-muted)", fontSize: 14, padding: "24px 0" }}>{dict.knowledge.loadingSources}</div>
      ) : (
        <div style={{ marginBottom: 32 }}>
          <LightwellCaseOrbit
            height={580}
            defaultTheme="light"
            studio={`SpecterAI ${dict.knowledge.title}`}
            subtitle={`${filtered.length} ${dict.knowledge.filesLabel} · ${dict.knowledge.orbitSubtitle}`}
            cases={orbitCases}
            labels={dict.knowledge}
            onAddSource={() => setShowAdd(true)}
            onSearchCase={(c) => {
              setQueryText(c.line);
              runQuery(c.line);
              setTimeout(() => {
                resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }, 120);
            }}
            onDeleteCase={(c) => {
              if (c.id) deleteSource(c.id);
            }}
          />
        </div>
      )}
    </div>
  );
}
