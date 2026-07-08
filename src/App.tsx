import React, { useState, useEffect } from "react";
import { Menu, X, Bell, User as UserIcon, LogOut, ArrowLeft, ShieldAlert } from "lucide-react";
import LandingPage from "./components/LandingPage";
import AuthPages from "./components/AuthPages";
import Sidebar from "./components/Sidebar";
import DashboardHome from "./components/DashboardHome";
import SubmitComplaint from "./components/SubmitComplaint";
import TrackComplaint from "./components/TrackComplaint";
import MyComplaints from "./components/MyComplaints";
import NotificationDeck from "./components/NotificationDeck";
import Profile from "./components/Profile";
import AdminDashboard from "./components/AdminDashboard";
import { User } from "./types";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<string>("landing");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [trackId, setTrackId] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);

  // Checks for active session on load
  const checkSession = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        setCurrentView("dashboard");
        fetchUnreadCount();
      } else {
        setUser(null);
      }
    } catch (e) {
      console.error("Session sync failed:", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const count = data.filter((n: any) => !n.isRead).length;
          setUnreadCount(count);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const handleLoginSuccess = (userData: any) => {
    setUser(userData);
    setCurrentView("dashboard");
    fetchUnreadCount();
  };

  const handleLogout = async () => {
    if (!confirm("Are you sure you want to log out of your session?")) return;
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      setCurrentView("landing");
    } catch (e) {
      console.error(e);
    }
  };

  const navigateToAuth = (mode: "login" | "register") => {
    setAuthMode(mode);
    setCurrentView("auth");
  };

  const renderActiveView = () => {
    if (!user) {
      if (currentView === "auth") {
        return (
          <AuthPages 
            currentView={authMode} 
            onNavigate={(view) => {
              if (view === "landing") setCurrentView("landing");
            }}
            onLoginSuccess={handleLoginSuccess}
          />
        );
      }
      return (
        <LandingPage 
          onNavigate={navigateToAuth} 
          onSetTrackId={(id) => {
            setTrackId(id);
            setCurrentView("track_anonymous");
          }}
        />
      );
    }

    // Authenticated Views
    switch (currentView) {
      case "dashboard":
        return (
          <DashboardHome 
            user={user} 
            onNavigate={setCurrentView} 
            onSelectComplaint={(id) => {
              setTrackId(id);
            }}
          />
        );
      case "submit_complaint":
        return (
          <SubmitComplaint 
            onNavigate={setCurrentView} 
            onSetTrackId={(id) => {
              setTrackId(id);
            }}
          />
        );
      case "my_complaints":
        return (
          <MyComplaints 
            onNavigate={setCurrentView} 
            onSelectComplaint={(id) => {
              setTrackId(id);
            }}
          />
        );
      case "track":
        return (
          <TrackComplaint 
            initialTrackId={trackId} 
            onClearTrackId={() => setTrackId("")}
            isAuthenticated={true}
          />
        );
      case "notifications":
        return (
          <NotificationDeck 
            onRefreshNotifications={fetchUnreadCount} 
          />
        );
      case "profile":
        return (
          <Profile 
            user={user} 
            onUpdateUser={(updated) => setUser(updated)} 
          />
        );
      case "admin_dashboard":
        if (user.role === "admin") {
          return <AdminDashboard />;
        }
        return (
          <div className="p-8 text-center space-y-4">
            <ShieldAlert className="w-16 h-16 text-red-500 mx-auto animate-bounce" />
            <h2 className="text-xl font-bold text-slate-800">Administrative Access Denied</h2>
            <p className="text-sm text-slate-500">Your current login role is registered as Citizen. Please contact department lead.</p>
            <button onClick={() => setCurrentView("dashboard")} className="px-5 py-2.5 bg-blue-600 text-white font-bold text-xs rounded-xl">
              Back to Citizen Dashboard
            </button>
          </div>
        );
      default:
        return (
          <DashboardHome 
            user={user} 
            onNavigate={setCurrentView} 
            onSelectComplaint={(id) => {
              setTrackId(id);
            }}
          />
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dashboard flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <h3 className="font-extrabold text-slate-900 tracking-tight">CitizenVoice Platform</h3>
        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Synchronizing secure handshake token...</p>
      </div>
    );
  }

  // Render Anonymous Public Tracker outside of auth
  if (!user && currentView === "track_anonymous") {
    return (
      <div className="min-h-screen bg-dashboard py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <button
            onClick={() => setCurrentView("landing")}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Back to CitizenVoice Landing Page
          </button>
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/60 shadow-lg">
            <TrackComplaint 
              initialTrackId={trackId} 
              onClearTrackId={() => {
                setTrackId("");
                setCurrentView("landing");
              }}
              isAuthenticated={false}
            />
          </div>
        </div>
      </div>
    );
  }

  // If user is logged in, show authenticated frame layout (Sidebar + Container)
  if (user) {
    return (
      <div className="min-h-screen bg-dashboard flex">
        {/* Responsive Sidebar */}
        <Sidebar 
          user={user}
          currentView={currentView}
          onNavigate={setCurrentView}
          onLogout={handleLogout}
          isMobileOpen={isMobileOpen}
          onToggleMobile={() => setIsMobileOpen(!isMobileOpen)}
          unreadCount={unreadCount}
        />

        {/* Main Panel Content Container */}
        <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
          
          {/* Header toolbar on mobile */}
          <header className="lg:hidden bg-white border-b border-slate-200/80 px-6 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
            <button 
              onClick={() => setIsMobileOpen(true)}
              className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-600"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="font-bold text-sm tracking-tight text-slate-900">
              Citizen<span className="text-blue-600">Voice</span>
            </div>
            <button 
              onClick={() => setCurrentView("notifications")}
              className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-600 relative"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </button>
          </header>

          {/* Core Panel view workspace */}
          <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
            {renderActiveView()}
          </main>
        </div>
      </div>
    );
  }

  // Unauthenticated default
  return renderActiveView();
}
