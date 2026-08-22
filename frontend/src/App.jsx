import { BrowserRouter, Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import Assistant from "./pages/Assistant";
import Vault from "./pages/Vault";
import VaultProject from "./pages/VaultProject";
import Knowledge from "./pages/Knowledge";
import Workflows from "./pages/Workflows";
import Dashboard from "./pages/Dashboard";
import Space from "./pages/Space";
import Settings from "./pages/Settings";

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Sidebar />
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/vault" element={<Vault />} />
            <Route path="/vault/:id" element={<VaultProject />} />
            <Route path="/knowledge" element={<Knowledge />} />
            <Route path="/workflows" element={<Workflows />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/spaces/:id" element={<Space />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
