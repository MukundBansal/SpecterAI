import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/assistant", label: "Assistant" },
  { to: "/vault", label: "Vault" },
  { to: "/workflows", label: "Workflows" },
  { to: "/dashboard", label: "Command Center" },
  { to: "/settings", label: "Settings" },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-workspace">
        {/* Workspace switcher - wired up once auth/workspaces module exists */}
        <span className="workspace-name">SpecterAI</span>
      </div>

      <button className="sidebar-create-btn">+ Create</button>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              isActive ? "sidebar-link active" : "sidebar-link"
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <a href="#" className="sidebar-link">History</a>
        <a href="#" className="sidebar-link">Library</a>
        <a href="#" className="sidebar-link">Guidance</a>
      </div>
    </aside>
  );
}
