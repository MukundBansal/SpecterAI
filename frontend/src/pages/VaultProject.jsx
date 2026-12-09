import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { vaultApi } from "../api/client";
import { useLanguage } from "../context/LanguageContext";

export default function VaultProject() {
  const { dict } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    Promise.all([
      vaultApi.getProject(id),
      vaultApi.listDocuments(id),
    ])
      .then(([p, docs]) => {
        setProject(p);
        setDocuments(docs || []);
      })
      .catch((err) => setError(err.message || "Failed to load project"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const result = await vaultApi.uploadDocument(id, file);
      setDocuments((prev) => [result.document, ...prev]);
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (docId, e) => {
    e.stopPropagation();
    if (!window.confirm(dict.vault.confirmDeleteDoc)) return;
    try {
      await vaultApi.deleteDocument(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) {
      setError(err.message || "Failed to delete document");
    }
  };

  const filtered = documents.filter((d) =>
    d.filename.toLowerCase().includes(search.toLowerCase())
  );

  const formatSize = (bytes) => {
    if (!bytes) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (loading) return <div className="page"><div style={{ padding: 24, color: "var(--text-muted)", fontSize: 14 }}>{dict.vault.loadingProject}</div></div>;
  if (error) return <div className="page"><div style={{ padding: 24, color: "#c0392b", fontSize: 14 }}>{error}</div></div>;

  return (
    <div className="page">
      {/* Header */}
      <div className="vault-header">
        <div className="vault-header-left">
          <button className="vault-back-btn" onClick={() => navigate("/vault")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
          </button>
          <h1 className="page-title">{project?.name || dict.vault.title}</h1>
          <span className="vault-file-count">{documents.length} {documents.length !== 1 ? dict.vault.filePlural : dict.vault.fileSingular}</span>
        </div>
        <div className="page-actions">
          <label className="btn btn-sm btn-primary" style={{ cursor: "pointer" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            {uploading ? dict.vault.uploading : dict.vault.uploadFile}
            <input type="file" style={{ display: "none" }} onChange={handleUpload} accept=".pdf,.docx,.doc,.txt" disabled={uploading} />
          </label>
        </div>
      </div>

      {error && (
        <div style={{ color: "#c0392b", fontSize: 13, marginBottom: 12, padding: "8px 12px", background: "rgba(192,57,43,0.08)", borderRadius: 6 }}>
          {error}
        </div>
      )}

      {/* Files table */}
      <div className="vault-files-section">
        <div className="vault-files-header">
          <h2 style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 600, margin: 0 }}>{dict.vault.documentsTitle}</h2>
          <div className="vault-files-meta">
            <div className="vault-search-wrap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
              <input className="vault-search-input" placeholder={dict.vault.searchPh} value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <button className="btn btn-sm" onClick={load}>{dict.vault.refresh}</button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div style={{ color: "var(--text-muted)", fontSize: 14, padding: "32px 0", textAlign: "center" }}>
            {documents.length === 0
              ? dict.vault.emptyDocs
              : dict.vault.noMatchDocs}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{dict.vault.colName}</th>
                <th>{dict.vault.colCategory}</th>
                <th>{dict.vault.colUploaded}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                      {doc.filename}
                    </span>
                  </td>
                  <td>{doc.doc_type_tag ? <span className="badge" style={{ background: "rgba(60,42,30,0.08)" }}>{doc.doc_type_tag}</span> : "—"}</td>
                  <td>{new Date(doc.uploaded_at).toLocaleDateString()}</td>
                  <td>
                    <button className="btn btn-sm" style={{ color: "#c0392b" }} onClick={(e) => handleDelete(doc.id, e)}>{dict.vault.deleteBtn}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
