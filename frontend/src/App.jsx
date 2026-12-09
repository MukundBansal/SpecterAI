import { BrowserRouter, Routes, Route, Outlet, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import Features from "./pages/Features";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import Assistant from "./pages/Assistant";
import Vault from "./pages/Vault";
import VaultProject from "./pages/VaultProject";
import Knowledge from "./pages/Knowledge";
import Workflows from "./pages/Workflows";
import ComplianceCalendar from "./pages/ComplianceCalendar";
import Dashboard from "./pages/Dashboard";
import Space from "./pages/Space";
import Settings from "./pages/Settings";

/* Guard: redirect to login if not authenticated */
function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return null; // wait for auth check
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  return <AppShell />;
}

/* Sidebar + main wrapper for all authenticated / in-app routes */
function AppShell() {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-content">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public landing, auth & contact pages — no sidebar */}
        <Route path="/" element={<Home />} />
        <Route path="/features" element={<Features />} />
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<Login initialMode="login" />} />
        <Route path="/signup" element={<Login initialMode="register" />} />

        <Route path="/contact" element={<Contact />} />

        {/* App shell — protected, needs auth */}
        <Route element={<ProtectedRoute />}>
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/vault" element={<Vault />} />
          <Route path="/vault/:id" element={<VaultProject />} />
          <Route path="/knowledge" element={<Knowledge />} />
          <Route path="/workflows" element={<Workflows />} />
          <Route path="/calendar" element={<ComplianceCalendar />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/spaces/:id" element={<Space />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
