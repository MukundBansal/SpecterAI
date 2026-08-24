import { NavLink, Link } from "react-router-dom";

/* ---- Icon components ---- */
const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const ChatIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

const VaultIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
);

const BookIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);

const BarChartIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

const WorkflowIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="16 3 21 3 21 8" /><line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" /><line x1="15" y1="15" x2="21" y2="21" />
    <line x1="4" y1="4" x2="9" y2="9" />
  </svg>
);

const SettingsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

const MoreIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const navItems = [
  { to: "/assistant", label: "Assistant", Icon: ChatIcon },
  { to: "/vault", label: "Vaults", Icon: VaultIcon },
  { to: "/knowledge", label: "Knowledge", Icon: BookIcon },
  { to: "/dashboard", label: "Command Center", Icon: BarChartIcon },
  { to: "/workflows", label: "Workflows", Icon: WorkflowIcon },
];

const recentItems = [
  "Overview of Transaction",
  "Key Issues in Compliance",
  "Essential Points in SEBI",
  "Contract Review Summary",
];

const spaceItems = [
  { name: "Acme Acquisition", color: "#c0392b" },
  { name: "Project Compass", color: "#2980b9" },
  { name: "Delphi Litigation", color: "#27ae60" },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      {/* ---- Header with logo ---- */}
      <div className="sidebar-header">
        <Link to="/" className="sidebar-logo">SpecterAI</Link>
        <div className="sidebar-header-actions">
          <button className="sidebar-icon-btn" title="Search">
            <SearchIcon />
          </button>
        </div>
      </div>

      {/* ---- New Thread button ---- */}
      <Link to="/assistant" className="sidebar-new-btn">
        <PlusIcon />
        New Thread
      </Link>

      {/* ---- Primary nav ---- */}
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              isActive ? "sidebar-link active" : "sidebar-link"
            }
          >
            <item.Icon />
            {item.label}
          </NavLink>
        ))}
        <button className="sidebar-link" style={{ border: "none", background: "none", cursor: "pointer", textAlign: "left" }}>
          <MoreIcon />
          More
        </button>
      </nav>

      {/* ---- Recents ---- */}
      <div className="sidebar-recents">
        <p className="sidebar-section-label">Recents</p>
        {recentItems.map((item) => (
          <div key={item} className="sidebar-recent-item">
            <span className="sidebar-recent-dot" />
            {item}
          </div>
        ))}
      </div>

      {/* ---- Spaces ---- */}
      <div className="sidebar-spaces">
        <p className="sidebar-section-label">Spaces</p>
        {spaceItems.map((item) => (
          <Link key={item.name} to={`/spaces/${item.name.toLowerCase().replace(/\s+/g, '-')}`} className="sidebar-space-item">
            <span className="sidebar-space-icon" style={{ background: item.color + '18', color: item.color }}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="3" /></svg>
            </span>
            {item.name}
          </Link>
        ))}
      </div>

      {/* ---- Footer: Settings + User ---- */}
      <div className="sidebar-footer">
        <NavLink
          to="/settings"
          className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
        >
          <SettingsIcon />
          Settings
        </NavLink>
        <div className="sidebar-user">
          <span className="sidebar-user-avatar">M</span>
          <span className="sidebar-user-name">Mukund Bansal</span>
        </div>
      </div>
    </aside>
  );
}
