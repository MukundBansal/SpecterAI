import { useState } from "react";

export default function Settings() {
  const [name, setName] = useState("Mukund Bansal");
  const [email, setEmail] = useState("mukund@specterai.com");
  const [org, setOrg] = useState("SpecterAI");
  const [defaultModel, setDefaultModel] = useState("gpt4");
  const [autoSave, setAutoSave] = useState(true);
  const [citations, setCitations] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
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
            <label className="settings-label">Organization</label>
            <input className="input" value={org} onChange={(e) => setOrg(e.target.value)} />
          </div>
          <div className="settings-field">
            <label className="settings-label">Default Model</label>
            <select className="input" value={defaultModel} onChange={(e) => setDefaultModel(e.target.value)}>
              <option value="gpt4">GPT-4</option>
              <option value="claude">Claude 3.5</option>
              <option value="gemini">Gemini Pro</option>
            </select>
          </div>
        </div>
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

      {/* Integrations */}
      <div className="card settings-section" style={{ marginTop: 20 }}>
        <h3 className="settings-section-title">Integrations</h3>
        <div className="settings-integrations">
          {[
            { name: "Google Drive", connected: true },
            { name: "Microsoft 365", connected: false },
            { name: "Slack", connected: false },
          ].map((intg) => (
            <div key={intg.name} className="settings-integration-row">
              <span className="settings-integration-name">{intg.name}</span>
              {intg.connected ? (
                <span className="badge badge-green">Connected</span>
              ) : (
                <button className="btn btn-sm">Connect</button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
