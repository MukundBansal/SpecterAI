import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { vaultApi } from "../api/client";
import { useLanguage } from "../context/LanguageContext";
import { FrostedFolderLookbook } from "@/components/ui/frosted-folder-lookbook";

export default function Vault() {
  const { dict } = useLanguage();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [allDocs, setAllDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState(null);

  const loadProjects = () => {
    setLoading(true);
    Promise.all([
      vaultApi.listProjects().catch(() => []),
      vaultApi.listAllDocuments().catch(() => []),
    ])
      .then(([projData, docData]) => {
        setProjects(projData || []);
        setAllDocs(docData || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const createProject = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const p = await vaultApi.createProject(newName.trim(), "private");
      setProjects((prev) => [p, ...prev]);
      setNewName("");
      setShowCreate(false);
    } catch (err) {
      setError(err.message || "Failed to create project");
    } finally {
      setCreating(false);
    }
  };

  const deleteProject = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm(dict.vault.confirmDeleteProject)) return;
    try {
      await vaultApi.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setAllDocs((prev) => prev.filter((d) => d.project_id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete project");
    }
  };

  const folderSheets = useMemo(() => {
    if (projects.length === 0) {
      return dict.vault.starterMatters.map((tpl) => ({
        ...tpl,
        onClick: () => {
          setNewName(tpl.title);
          setShowCreate(true);
        },
      }));
    }

    return projects.slice(0, 4).map((p, idx) => {
      const projectDocs = allDocs.filter((d) => d.project_id === p.id);
      const firstTag = projectDocs.find((d) => d.doc_type_tag)?.doc_type_tag;
      const count = p.file_count ?? projectDocs.length;
      return {
        code: `${dict.vault.matterPrefix} 0${idx + 1}`,
        title: p.name,
        detail: `${count} ${count === 1 ? dict.vault.fileSingular : dict.vault.filePlural} · ${p.type || "private"}`,
        badge: firstTag || p.type || dict.vault.title,
        previewLines:
          projectDocs.length > 0
            ? projectDocs.slice(0, 4).map((d) => d.filename)
            : [dict.vault.noFilesYet, dict.vault.clickToOpen],
        onClick: () => navigate(`/vault/${p.id}`),
      };
    });
  }, [projects, allDocs, navigate, dict]);

  const filtered = projects.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      {/* Header */}
      <div className="vault-header">
        <div className="vault-header-left">
          <h1 className="page-title">{dict.vault.title}</h1>
          <span className="vault-file-count">
            {projects.length} {projects.length !== 1 ? dict.vault.projectPlural : dict.vault.projectSingular}
          </span>
        </div>
        <div className="page-actions">
          <button className="btn btn-sm btn-primary" onClick={() => setShowCreate(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            {dict.vault.newProject}
          </button>
        </div>
      </div>

      {/* Interactive Frosted Vault Dossier */}
      <div className="rounded-2xl overflow-hidden shadow-[0_14px_40px_rgba(28,25,23,0.12)] border border-[rgba(60,42,30,0.12)] mb-7">
        <FrostedFolderLookbook
          title={dict.vault.title}
          subtitle={
            projects.length > 0
              ? `${projects.length} ${projects.length === 1 ? dict.vault.projectSingular : dict.vault.projectPlural}`
              : dict.vault.dossierSubtitleEmpty
          }
          line={`SpecterAI · ${allDocs.length} ${allDocs.length === 1 ? dict.vault.fileSingular : dict.vault.filePlural}`}
          footer={dict.vault.dossierFooter}
          wordmark="Specter"
          sheets={folderSheets}
          openLabel={dict.vault.openDossier}
          closeLabel={dict.vault.closeDossier}
          height="460px"
        />
      </div>

      {/* Create project modal */}
      {showCreate && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div className="card" style={{ width: 360, padding: 24 }}>
            <h3 style={{ margin: "0 0 16px", fontFamily: "var(--font-display)", fontSize: 16 }}>
              {dict.vault.newProject}
            </h3>
            <input
              className="input"
              style={{ width: "100%", marginBottom: 12 }}
              placeholder={dict.vault.projectNamePh}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createProject()}
              autoFocus
            />
            {error && <p style={{ color: "#c0392b", fontSize: 12, marginBottom: 8 }}>{error}</p>}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button
                className="btn btn-sm"
                onClick={() => {
                  setShowCreate(false);
                  setError(null);
                }}
              >
                {dict.vault.cancel}
              </button>
              <button
                className="btn btn-sm btn-primary"
                onClick={createProject}
                disabled={creating || !newName.trim()}
              >
                {creating ? dict.vault.creating : dict.vault.create}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search & Table */}
      <div className="vault-files-section">
        <div className="vault-files-header">
          <h2 style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 600, margin: 0 }}>
            {dict.vault.projectsTitle}
          </h2>
          <div className="vault-files-meta">
            <div className="vault-search-wrap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                className="vault-search-input"
                placeholder={dict.vault.searchPh}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button className="btn btn-sm" onClick={loadProjects}>
              {dict.vault.refresh}
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ color: "var(--text-muted)", fontSize: 14, padding: "24px 0" }}>
            {dict.vault.loadingProjects}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ color: "var(--text-muted)", fontSize: 14, padding: "24px 0", textAlign: "center" }}>
            {projects.length === 0
              ? dict.vault.emptyProjects
              : dict.vault.noMatchProjects}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{dict.vault.colName}</th>
                <th>{dict.vault.colType}</th>
                <th>{dict.vault.colFiles}</th>
                <th>{dict.vault.colCreated}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr
                  key={p.id}
                  style={{ cursor: "pointer" }}
                  onClick={() => navigate(`/vault/${p.id}`)}
                >
                  <td>
                    <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--text-muted)" stroke="none">
                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                      </svg>
                      {p.name}
                    </span>
                  </td>
                  <td>
                    <span className="badge" style={{ background: "rgba(60,42,30,0.08)", color: "var(--text-primary)" }}>
                      {p.type}
                    </span>
                  </td>
                  <td>{p.file_count}</td>
                  <td>{new Date(p.created_at).toLocaleDateString()}</td>
                  <td>
                    <button
                      className="btn btn-sm"
                      style={{ color: "#c0392b" }}
                      onClick={(e) => deleteProject(p.id, e)}
                    >
                      {dict.vault.deleteBtn}
                    </button>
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
