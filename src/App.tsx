import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/AuthContext";
import { LayoutDashboard, Truck, AlertTriangle, Settings, LogOut, Package, User } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import ShipmentDetail from "./pages/ShipmentDetail";
import AdminPanel from "./pages/AdminPanel";
import Login from "./pages/Login";
import { motion } from "motion/react";

const ProtectedRoute = ({ children, roles }: { children: React.ReactNode; roles?: string[] }) => {
  const { user, profile, loading } = useAuth();
  if (loading) return <div className="h-screen w-full flex items-center justify-center bg-gray-50">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (roles && profile && !roles.includes(profile.role)) return <Navigate to="/" />;
  return <>{children}</>;
};

const NavigationSidebar = () => {
  const { profile, logout } = useAuth();
  const location = useLocation();

  const links = [
    { to: "/", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/shipments", icon: Truck, label: "Shipments" },
    { to: "/disruptions", icon: AlertTriangle, label: "Route Opti" }, // Updated label for theme
    { to: "/admin", icon: Settings, label: "Admin Panel", roles: ["Admin"] }, // Updated label for theme
  ];

  return (
    <aside className="w-64 bg-slate-900 text-white flex flex-col h-screen fixed left-0 top-0">
      <div className="p-6">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center font-bold text-lg">S</div>
          <span className="font-bold text-lg tracking-tight">SmartChain</span>
        </div>
        
        <nav className="space-y-1">
          {links.map((link) => {
            if (link.roles && profile && !link.roles.includes(profile.role)) return null;
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`sidebar-link ${isActive ? "active" : ""}`}
              >
                <link.icon size={18} />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-6 border-t border-slate-800">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center font-bold text-sm">
            {profile?.username?.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-medium">{profile?.username}</p>
            <p className="text-xs text-slate-500">{profile?.role}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-xs text-slate-500 hover:text-white transition-colors"
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </aside>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <div className="flex min-h-screen bg-gray-50">
                  <NavigationSidebar />
                  <main className="flex-1 ml-64 p-8">
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/shipments" element={<Dashboard />} /> {/* Simplified for demo */}
                      <Route path="/shipment/:id" element={<ShipmentDetail />} />
                      <Route path="/admin" element={<ProtectedRoute roles={["Admin"]}><AdminPanel /></ProtectedRoute>} />
                      <Route path="/disruptions" element={<Dashboard />} />
                    </Routes>
                  </main>
                </div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
