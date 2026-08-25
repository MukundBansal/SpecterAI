const TOP_USERS = [
  { name: "Priya Sharma", days: 31 },
  { name: "Karan Mehta", days: 27 },
  { name: "Anita Agarwal", days: 20 },
  { name: "Arjun Kapoor", days: 16 },
  { name: "Rashmi Singh", days: 14 },
  { name: "Vikram Patel", days: 12 },
];

const PRODUCT_BARS = [
  { label: "Assistant", org: 85, peers: 60 },
  { label: "Workflows", org: 45, peers: 55 },
  { label: "Vault", org: 70, peers: 50 },
  { label: "Knowledge", org: 35, peers: 40 },
  { label: "Spaces", org: 20, peers: 30 },
];

export default function Dashboard() {
  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Whitford Lane's Command Center</h1>
        <div className="page-actions">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '16px' }}>
            <div style={{ width: '32px', height: '18px', background: 'var(--text-muted)', borderRadius: '9px', position: 'relative' }}>
              <div style={{ width: '14px', height: '14px', background: '#fff', borderRadius: '50%', position: 'absolute', left: '2px', top: '2px' }} />
            </div>
            <span style={{ fontSize: '12px', fontWeight: 500 }}>Peers</span>
          </div>
          <button className="btn btn-sm">View all analytics</button>
          <button className="btn btn-sm" style={{ background: '#111', color: '#fff', border: 'none' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            Ask SpecterAI
          </button>
        </div>
      </div>

      {/* Info banner */}
      <div className="dashboard-banner card" style={{ padding: '12px 16px', background: '#fff' }}>
        <div style={{ width: '20px', height: '20px', background: '#111', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '12px', fontWeight: 'bold' }}>S</div>
        <span>There are <strong>15 recommended actions</strong> to increase your SpecterAI usage</span>
      </div>

      {/* Top row — 2 cards */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Usage rate card */}
        <div className="card">
          <div className="dash-card-header">
            <div>
              <span className="dash-big-number">49.5%</span>
              <span className="badge badge-green" style={{ marginLeft: 8 }}>↑ 5%</span>
            </div>
            <div className="dash-card-filters">
              <span className="dash-filter-pill">6 months ▾</span>
              <span className="dash-filter-pill">2026 ▾</span>
            </div>
          </div>
          <div className="dash-card-subtitle">DAU/MAU</div>
          {/* SVG area chart with thin bars */}
          <svg viewBox="0 0 400 120" className="dash-chart">
            {/* Thin bars background */}
            {[...Array(80)].map((_, i) => {
              const h = 15 + Math.sin(i / 10) * 10 + (i / 80) * 50;
              return <rect key={i} x={i * 5} y={100 - h} width="2" height={h} fill="rgba(0,0,0,0.15)" rx="1" />
            })}
            <path d="M0,85 Q100,75 200,60 T400,25" fill="none" stroke="#8ba5c4" strokeWidth="1.5" />
          </svg>
          <div className="dash-chart-labels">
            {["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map(m => <span key={m}>{m}</span>)}
          </div>
          <div className="dash-legend">
            <span className="dash-legend-item"><span className="dash-legend-dot" style={{ background: "var(--accent)" }} /> Your organization</span>
            <span className="dash-legend-item"><span className="dash-legend-dot" style={{ background: "var(--text-muted)" }} /> Peers</span>
          </div>
        </div>

        {/* Product usage card */}
        <div className="card">
          <div className="dash-card-header">
            <span className="dash-card-title">Product usage</span>
            <span className="dash-filter-pill">This week ▾</span>
          </div>
          <div className="dash-card-subtitle">Based on percentage of users using each product</div>
          <div className="dash-bars">
            {PRODUCT_BARS.map((b) => (
              <div key={b.label} className="dash-bar-row">
                <span className="dash-bar-label">{b.label}</span>
                <div className="dash-bar-track">
                  <div className="dash-bar-fill" style={{ width: b.org + "%", background: "var(--accent)" }} />
                  <div className="dash-bar-fill dash-bar-fill-peer" style={{ width: b.peers + "%", background: "var(--text-muted)", opacity: 0.3 }} />
                </div>
              </div>
            ))}
          </div>
          <div className="dash-legend" style={{ marginTop: 12 }}>
            <span className="dash-legend-item"><span className="dash-legend-dot" style={{ background: "var(--accent)" }} /> Your organization</span>
            <span className="dash-legend-item"><span className="dash-legend-dot" style={{ background: "var(--text-muted)" }} /> Peers</span>
            <span className="dash-legend-item"><span className="dash-legend-dot" style={{ background: "#c0392b" }} /> Needs attention</span>
          </div>
        </div>
      </div>

      {/* Bottom row — 2 cards */}
      <div className="grid-2">
        {/* Active users */}
        <div className="card">
          <div className="dash-card-header">
            <div>
              <span className="dash-big-number">305</span>
              <span className="badge badge-green" style={{ marginLeft: 8 }}>↑ 10%</span>
            </div>
            <div className="dash-card-filters">
              <span className="dash-filter-pill">Weekly</span>
              <span className="dash-filter-pill">This week ▾</span>
            </div>
          </div>
          <div className="dash-card-subtitle">Active users</div>
          <svg viewBox="0 0 400 100" className="dash-chart">
            {/* Thin density bars */}
            {[...Array(80)].map((_, i) => {
              const h = 20 + Math.sin(i / 8) * 15 + (i / 80) * 45;
              return <rect key={i} x={i * 5} y={100 - h} width="2.5" height={h} fill="rgba(0,0,0,0.15)" rx="1" />
            })}
          </svg>
        </div>

        {/* Top power users */}
        <div className="card">
          <div className="dash-card-header">
            <span className="dash-card-title">Top power users</span>
            <span className="dash-filter-pill">Past month ▾</span>
          </div>
          <div className="dash-card-subtitle">Based on number of active days</div>
          <div className="dash-users">
            {TOP_USERS.map((u) => (
              <div key={u.name} className="dash-user-row">
                <span className="dash-user-name">{u.name}</span>
                <div className="dash-user-bar-track">
                  <div className="dash-user-bar" style={{ width: (u.days / 31 * 100) + "%" }} />
                </div>
                <span className="dash-user-days">{u.days} days</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
