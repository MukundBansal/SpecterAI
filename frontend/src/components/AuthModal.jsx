import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function AuthModal({ onClose, onSuccess, initialMode = "login" }) {
  const { login, register } = useAuth();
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
