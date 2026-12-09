import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { isFirebaseConfigured } from "../lib/firebase";

export default function AuthModal({ onClose, onSuccess, initialMode = "login" }) {
  const { login, register, loginWithGoogle } = useAuth();
  const { dict } = useLanguage();
  const [mode, setMode] = useState(initialMode); // "login" | "register"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [workspace, setWorkspace] = useState("My Workspace");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password, name, workspace);
      }
      onSuccess ? onSuccess() : onClose();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    if (!isFirebaseConfigured) {
      setError(dict.auth.googleNotice);
      return;
    }
    setLoading(true);
    try {
      await loginWithGoogle(workspace.trim() || "My Workspace");
      onSuccess ? onSuccess() : onClose();
    } catch (err) {
      if (
        err?.code === "auth/popup-closed-by-user" ||
        err?.code === "auth/cancelled-popup-request"
      ) {
        return;
      }
      setError(err.message || "Google sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
        <button className="auth-close" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <h2 className="auth-title">
          {mode === "login" ? dict.auth.modalWelcome : dict.auth.modalCreate}
        </h2>
        <p className="auth-subtitle">
          {mode === "login"
            ? dict.auth.modalSubLogin
            : dict.auth.modalSubRegister}
        </p>

        {error && <div className="auth-error">{error}</div>}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            padding: "10px 14px",
            marginBottom: "14px",
            borderRadius: "8px",
            border: "1px solid var(--border-strong)",
            background: "var(--panel)",
            color: "var(--text)",
            fontSize: "13px",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </svg>
          <span>{dict.auth.continueGoogle}</span>
        </button>

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "register" && (
            <>
              <div className="auth-field">
                <label className="auth-label">{dict.auth.fullNameLabel}</label>
                <input
                  className="auth-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={dict.contact.fullNamePh}
                  required
                />
              </div>
              <div className="auth-field">
                <label className="auth-label">{dict.auth.workspaceLabel}</label>
                <input
                  className="auth-input"
                  type="text"
                  value={workspace}
                  onChange={(e) => setWorkspace(e.target.value)}
                  placeholder={dict.auth.workspacePh}
                />
              </div>
            </>
          )}
          <div className="auth-field">
            <label className="auth-label">{dict.auth.emailLabel}</label>
            <input
              className="auth-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
            />
          </div>
          <div className="auth-field">
            <label className="auth-label">{dict.auth.passwordLabel}</label>
            <input
              className="auth-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
            />
          </div>

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading
              ? dict.auth.pleaseWait
              : mode === "login"
              ? dict.auth.signInBtn
              : dict.auth.createAccountBtn}
          </button>
        </form>

        <p className="auth-switch">
          {mode === "login" ? (
            <>
              {dict.auth.noAccount}{" "}
              <button onClick={() => { setMode("register"); setError(""); }}>
                {dict.auth.signUp}
              </button>
            </>
          ) : (
            <>
              {dict.auth.hasAccount}{" "}
              <button onClick={() => { setMode("login"); setError(""); }}>
                {dict.auth.signInBtn}
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
