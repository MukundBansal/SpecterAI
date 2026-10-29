import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { settingsApi } from "../api/client";
import { useAuth } from "../context/AuthContext";
import AuthModal from "../components/AuthModal";

export default function Settings() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [org, setOrg] = useState("");
  const [autoSave, setAutoSave] = useState(true);
  const [citations, setCitations] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    settingsApi.get()
      .then((data) => {
        setName(data.user?.name || "");
        setEmail(data.user?.email || "");
        setOrg(data.workspace?.name || "");
      })
      .catch(() => {
        // Fallback to auth context if settings endpoint fails
        if (user) {
          setName(user.name || "");
          setEmail(user.email || "");
        }
      })
      .finally(() => setLoading(false));
  }, [user]);

  const saveProfile = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await settingsApi.updateProfile({ name, email });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const saveWorkspace = async () => {
    setSaving(true);
    setError(null);
    try {
      await settingsApi.updateWorkspace(org);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err.message || "Failed to save workspace");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="page-header"><h1 className="page-title">Settings</h1></div>
        <div style={{ color: "var(--text-muted)", fontSize: 14, padding: 24 }}>Loading…</div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <div className="page-actions">
          {saved && <span style={{ fontSize: 12, color: "#27ae60", fontFamily: "var(--font-body)" }}>✓ Saved</span>}
          {error && <span style={{ fontSize: 12, color: "#c0392b", fontFamily: "var(--font-body)" }}>{error}</span>}
        </div>
      </div>

      {/* Profile */}
      <div className="card settings-section">
        <h3 className="settings-section-title">Profile</h3>
        <div className="settings-grid">
          <div className="settings-field">
            <label className="settings-label">Full Name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="settings-field">
            <label className="settings-label">Email</label>
            <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="settings-field">
            <label className="settings-label">Role</label>
            <input className="input" value={user?.role || "member"} disabled style={{ opacity: 0.6 }} />
          </div>
        </div>
        <button
          className="btn btn-sm btn-primary"
          style={{ marginTop: 16 }}
          onClick={saveProfile}
          disabled={saving}
        >
          {saving ? "Saving…" : "Save Profile"}
        </button>
      </div>

      {/* Workspace */}
      <div className="card settings-section" style={{ marginTop: 20 }}>
        <h3 className="settings-section-title">Workspace</h3>
        <div className="settings-grid">
          <div className="settings-field">
            <label className="settings-label">Workspace Name</label>
            <input className="input" value={org} onChange={(e) => setOrg(e.target.value)} />
          </div>
        </div>
        <button
          className="btn btn-sm btn-primary"
          style={{ marginTop: 16 }}
          onClick={saveWorkspace}
          disabled={saving}
        >
          {saving ? "Saving…" : "Save Workspace"}
        </button>
      </div>

      {/* Preferences */}
      <div className="card settings-section" style={{ marginTop: 20 }}>
        <h3 className="settings-section-title">Preferences</h3>
        <div className="settings-toggles">
          <div className="settings-toggle-row">
            <div>
              <span className="settings-toggle-label">Auto-save threads</span>
              <span className="settings-toggle-desc">Automatically save all conversation threads to your history</span>
            </div>
            <button
              className={`settings-toggle ${autoSave ? "active" : ""}`}
              onClick={() => setAutoSave(!autoSave)}
            >
              <span className="settings-toggle-knob" />
            </button>
          </div>
          <hr className="divider" />
          <div className="settings-toggle-row">
            <div>
              <span className="settings-toggle-label">Show citations</span>
              <span className="settings-toggle-desc">Display source citations inline in assistant responses</span>
            </div>
            <button
              className={`settings-toggle ${citations ? "active" : ""}`}
              onClick={() => setCitations(!citations)}
            >
              <span className="settings-toggle-knob" />
            </button>
          </div>
          <hr className="divider" />
          <div className="settings-toggle-row">
            <div>
              <span className="settings-toggle-label">Dark mode</span>
              <span className="settings-toggle-desc">Switch to a dark color scheme (coming soon)</span>
            </div>
            <button
              className={`settings-toggle ${darkMode ? "active" : ""}`}
              onClick={() => setDarkMode(!darkMode)}
            >
              <span className="settings-toggle-knob" />
            </button>
          </div>
        </div>
      </div>

      {/* Account & Session */}
      <div className="card settings-section" style={{ marginTop: 20 }}>
        <h3 className="settings-section-title">Session & Authentication</h3>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0" }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>
              {isAuthenticated ? (user?.name || user?.email || "Authorized Member") : "Guest User"}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
              {isAuthenticated
                ? `Signed in as ${user?.email || "active session"} • Workspace: ${org || "SpecterAI Workspace"}`
                : "You are currently exploring SpecterAI in unauthenticated guest mode."}
            </div>
          </div>
          {isAuthenticated ? (
            <button
              className="btn btn-sm"
              style={{
                borderColor: "rgba(192, 57, 43, 0.4)",
                color: "#c0392b",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "7px 14px"
              }}
              onClick={() => {
                logout();
                navigate("/");
              }}
              title="Sign out of your session"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Log Out
            </button>
          ) : (
            <button
              className="btn btn-sm btn-primary"
              style={{ padding: "7px 16px" }}
              onClick={() => setShowAuthModal(true)}
            >
              Log In
            </button>
          )}
        </div>
      </div>

      {showAuthModal && (
        <AuthModal
          initialMode="login"
          onClose={() => setShowAuthModal(false)}
          onSuccess={() => setShowAuthModal(false)}
        />
      )}
    </div>
  );
}
