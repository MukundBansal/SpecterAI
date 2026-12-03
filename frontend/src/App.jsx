import { BrowserRouter, Routes, Route, Outlet, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import Contact from "./pages/Contact";
import Assistant from "./pages/Assistant";
import Vault from "./pages/Vault";
import VaultProject from "./pages/VaultProject";
import Knowledge from "./pages/Knowledge";
import Workflows from "./pages/Workflows";
import Dashboard from "./pages/Dashboard";
import Space from "./pages/Space";
import Settings from "./pages/Settings";

/* Guard: redirect to home if not authenticated */
function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null; // wait for auth check
  if (!isAuthenticated) return <Navigate to="/" replace />;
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
        {/* Public landing & contact pages — no sidebar */}
        <Route path="/" element={<Home />} />
        <Route path="/contact" element={<Contact />} />

        {/* App shell — protected, needs auth */}
        <Route element={<ProtectedRoute />}>
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/vault" element={<Vault />} />
          <Route path="/vault/:id" element={<VaultProject />} />
          <Route path="/knowledge" element={<Knowledge />} />
          <Route path="/workflows" element={<Workflows />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/spaces/:id" element={<Space />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
