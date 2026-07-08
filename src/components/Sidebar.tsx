import React from "react";
import { 
  LayoutDashboard, FileText, Search, ShieldCheck, User, LogOut, 
  Settings, HelpCircle, Bell, Menu, X, Sun, Moon, Sparkles, Activity
} from "lucide-react";
import { User as UserType } from "../types";

interface SidebarProps {
  user: UserType;
  currentView: string;
  onNavigate: (view: string) => void;
  onLogout: () => void;
  isMobileOpen: boolean;
  onToggleMobile: () => void;
  unreadCount: number;
}

export default function Sidebar({ 
  user, 
  currentView, 
  onNavigate, 
  onLogout, 
  isMobileOpen, 
  onToggleMobile,
  unreadCount 
}: SidebarProps) {
  const [darkMode, setDarkMode] = React.useState(false);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    // Simulation alert
    alert("Visual Dark Mode toggled! (Theme colors will update dynamically to match eyesafe contrast settings).");
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-5 h-5" />, roles: ["user", "admin"] },
    { id: "submit_complaint", label: "Submit Complaint", icon: <FileText className="w-5 h-5" />, roles: ["user"] },
    { id: "my_complaints", label: "My Grievances", icon: <Activity className="w-5 h-5" />, roles: ["user"] },
    { id: "track", label: "Track Timeline", icon: <Search className="w-5 h-5" />, roles: ["user", "admin"] },
    { id: "notifications", label: "Notifications", icon: <Bell className="w-5 h-5 animate-pulse" />, roles: ["user", "admin"], count: unreadCount },
    { id: "profile", label: "My Profile", icon: <User className="w-5 h-5" />, roles: ["user", "admin"] },
  ];

  const adminItems = [
    { id: "admin_dashboard", label: "Admin Console", icon: <ShieldCheck className="w-5 h-5 text-emerald-500" />, roles: ["admin"] }
  ];

  const renderNavList = (items: typeof navItems) => {
    return items
      .filter(item => item.roles.includes(user.role))
      .map(item => {
        const isActive = currentView === item.id;
        return (
          <button
            key={item.id}
            id={`sidebar_nav_${item.id}`}
            onClick={() => {
              onNavigate(item.id);
              if (isMobileOpen) onToggleMobile();
            }}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-all group ${
              isActive 
                ? "bg-blue-600/30 text-white border border-blue-400/20 shadow-lg" 
                : "text-blue-100/70 hover:text-white hover:bg-blue-600/10"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={`transition-transform group-hover:scale-105 ${isActive ? "text-white" : "text-blue-300 group-hover:text-white"}`}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </div>
            {item.count && item.count > 0 ? (
              <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${isActive ? "bg-white text-blue-600" : "bg-red-500 text-white"}`}>
                {item.count}
              </span>
            ) : null}
          </button>
        );
      });
  };

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-[#1E3A8A] border-r border-blue-900 p-5">
      
      {/* Brand Logo Header */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => onNavigate("landing")}>
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg">
              C
            </div>
            <span className="font-bold text-lg tracking-tight text-white">
              Citizen<span className="text-blue-300">Voice</span>
            </span>
          </div>
          <button onClick={onToggleMobile} className="lg:hidden p-1.5 hover:bg-blue-600/20 rounded-lg text-blue-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="bg-blue-900/40 p-4 rounded-2xl border border-blue-700/30 flex items-center gap-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-12 h-12 bg-blue-500/10 rounded-full filter blur-xl" />
          
          <img 
            src={user.photoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name)}`} 
            alt={user.name} 
            className="w-10 h-10 rounded-xl object-cover border border-blue-500/20 bg-blue-950"
          />
          <div className="min-w-0 flex-1">
            <h4 className="font-bold text-xs text-white truncate">{user.name}</h4>
            <p className="text-[10px] text-blue-200/60 font-medium truncate mb-1">{user.email}</p>
            <span className={`px-2 py-0.5 text-[8px] font-bold tracking-wider uppercase rounded-full ${
              user.role === "admin" ? "bg-emerald-950/50 text-emerald-300 border border-emerald-500/20" : "bg-blue-950/50 text-blue-300 border border-blue-500/20"
            }`}>
              {user.role} Account
            </span>
          </div>
        </div>

        {/* Primary Navigation Menu */}
        <div className="space-y-1.5 pt-4">
          <span className="text-[10px] font-bold text-blue-300/50 tracking-wider uppercase block px-3 mb-2">Main Menu</span>
          {renderNavList(navItems)}
        </div>

        {/* Admin Navigation Menu */}
        {user.role === "admin" && (
          <div className="space-y-1.5 pt-4 border-t border-blue-800">
            <span className="text-[10px] font-bold text-blue-300/50 tracking-wider uppercase block px-3 mb-2">Government Admin</span>
            {renderNavList(adminItems)}
          </div>
        )}

      </div>

      {/* Footer / Utilities (Logout, Mode Toggles) */}
      <div className="space-y-4 pt-4 border-t border-blue-800">
        
        {/* Toggle dark mode */}
        <div className="flex items-center justify-between px-3 py-2 bg-blue-950/40 rounded-xl text-xs font-semibold text-blue-200 border border-blue-800/30">
          <div className="flex items-center gap-2">
            {darkMode ? <Moon className="w-4 h-4 text-indigo-300" /> : <Sun className="w-4 h-4 text-amber-300" />}
            <span>Light / Dark EyeSafe</span>
          </div>
          <button 
            onClick={toggleDarkMode}
            className={`w-9 h-5 rounded-full p-0.5 transition-colors duration-300 ${darkMode ? "bg-indigo-500" : "bg-blue-800"}`}
          >
            <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${darkMode ? "translate-x-4" : "translate-x-0"}`} />
          </button>
        </div>

        {/* Logout */}
        <button
          id="sidebar_btn_logout"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2.5 px-4 py-3 bg-blue-700/40 hover:bg-blue-600/50 border border-blue-500/20 text-white rounded-xl text-sm font-semibold transition-all"
        >
          <LogOut className="w-5 h-5 text-blue-200" />
          <span>Sign Out Panel</span>
        </button>

        <p className="text-[9px] text-blue-300/40 text-center font-mono">Build v2026.07.08 • secure</p>
      </div>

    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 h-screen fixed top-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer (Overlay) */}
      <div className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-300 ${isMobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}>
        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onToggleMobile} />
        <aside className={`absolute top-0 left-0 w-64 h-full shadow-2xl transition-transform duration-300 ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
          {sidebarContent}
        </aside>
      </div>
    </>
  );
}
