import React, { useState, useEffect } from "react";
import { 
  FileText, Activity, CheckCircle2, Clock, Ban, ArrowRight, PlusCircle, 
  Settings, Search, Bell, Sparkles, Check, ChevronRight, LogIn, Calendar, ShieldCheck
} from "lucide-react";
import { User, Complaint, Notification, ActivityLog } from "../types";

interface DashboardHomeProps {
  user: User;
  onNavigate: (view: string) => void;
  onSelectComplaint: (id: string) => void;
}

export default function DashboardHome({ user, onNavigate, onSelectComplaint }: DashboardHomeProps) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        // Fetch complaints
        const compRes = await fetch("/api/complaints");
        const compData = await compRes.json();
        
        // Fetch notifications
        const notRes = await fetch("/api/notifications");
        const notData = await notRes.json();

        // Fetch activity logs (Admin logs or mock/relevant user logs)
        let logData = [];
        if (user.role === "admin") {
          const logRes = await fetch("/api/admin/logs");
          logData = await logRes.json();
        } else {
          // Filter logs (the server logs are loaded, but we can display the relevant logs)
          const logRes = await fetch("/api/admin/logs");
          const allLogs = await logRes.json();
          logData = allLogs.filter((l: any) => l.userId === user.id);
        }

        if (Array.isArray(compData)) setComplaints(compData);
        if (Array.isArray(notData)) setNotifications(notData);
        if (Array.isArray(logData)) setActivityLogs(logData);
      } catch (e) {
        console.error("Dashboard data load error:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user.id, user.role]);

  // Calculations
  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.currentStatus === "submitted" || c.currentStatus === "under_review").length,
    inProgress: complaints.filter(c => c.currentStatus === "assigned" || c.currentStatus === "in_progress").length,
    resolved: complaints.filter(c => c.currentStatus === "resolved" || c.currentStatus === "closed").length,
    rejected: complaints.filter(c => c.currentStatus === "rejected").length,
  };

  const markNotificationRead = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}/read`, { method: "POST" });
      if (res.ok) {
        setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-50 text-red-700 border-red-200";
      case "high":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "medium":
        return "bg-blue-50 text-blue-700 border-blue-200";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "submitted":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-50 text-blue-700">Submitted</span>;
      case "under_review":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-purple-50 text-purple-700">Under Review</span>;
      case "assigned":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-indigo-50 text-indigo-700">Assigned</span>;
      case "in_progress":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-50 text-amber-700">In Progress</span>;
      case "resolved":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800">Resolved</span>;
      case "closed":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 text-slate-800">Closed</span>;
      case "rejected":
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-50 text-red-700">Rejected</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-gray-50 text-gray-700">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 font-medium text-sm animate-pulse">Assembling secure SaaS analytics deck...</p>
      </div>
    );
  }

  return (
    <div id="dashboard_view" className="space-y-8 pb-12">
      
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-blue-500/10 to-indigo-500/5 rounded-full filter blur-2xl -z-10" />
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Hello, {user.name} <Sparkles className="w-5 h-5 text-amber-500 fill-amber-500 animate-pulse" />
          </h1>
          <p className="text-sm text-slate-500">
            {user.role === "admin" 
              ? "Supervising overall municipal complaints, department queues, and compliance SLAs." 
              : "Lodge, review, and follow your municipal grievance resolutions."}
          </p>
        </div>
        <div className="flex gap-3">
          {user.role === "admin" ? (
            <button
              onClick={() => onNavigate("admin_dashboard")}
              className="px-5 py-3 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-all shadow-md flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Administrative Console
            </button>
          ) : (
            <button
              id="dash_btn_new_complaint"
              onClick={() => onNavigate("submit_complaint")}
              className="px-5 py-3 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-lg shadow-blue-500/20 flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" /> Lodge New Complaint
            </button>
          )}
          <button
            onClick={() => onNavigate("profile")}
            className="px-5 py-3 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200/40 transition-all flex items-center gap-2"
          >
            <Settings className="w-4 h-4 text-slate-400" /> Edit Profile Settings
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Card 1: Total */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm flex flex-col justify-between hover-scale">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Filed</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><FileText className="w-4 h-4" /></div>
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-900">{stats.total}</h3>
            <p className="text-[10px] text-slate-400 font-medium mt-1">Lodge volume</p>
          </div>
        </div>

        {/* Card 2: Pending */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm flex flex-col justify-between hover-scale">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pending Review</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl"><Clock className="w-4 h-4" /></div>
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-900">{stats.pending}</h3>
            <p className="text-[10px] text-slate-400 font-medium mt-1">Reviewing SLA</p>
          </div>
        </div>

        {/* Card 3: In Progress */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm flex flex-col justify-between hover-scale">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">In Progress</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl"><Activity className="w-4 h-4" /></div>
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-900">{stats.inProgress}</h3>
            <p className="text-[10px] text-slate-400 font-medium mt-1">Assigned squads</p>
          </div>
        </div>

        {/* Card 4: Resolved */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm flex flex-col justify-between hover-scale col-span-1">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Resolved</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><CheckCircle2 className="w-4 h-4" /></div>
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-900">{stats.resolved}</h3>
            <p className="text-[10px] text-slate-400 font-medium mt-1">Successfully solved</p>
          </div>
        </div>

        {/* Card 5: Rejected */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/50 shadow-sm flex flex-col justify-between hover-scale col-span-2 lg:col-span-1">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Rejected</span>
            <div className="p-2 bg-red-50 text-red-600 rounded-xl"><Ban className="w-4 h-4" /></div>
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-900">{stats.rejected}</h3>
            <p className="text-[10px] text-slate-400 font-medium mt-1">Invalid grievances</p>
          </div>
        </div>

      </div>

      {/* Main Content Layout Block (Grievances, Notifications, Actions) */}
      <div className="grid lg:grid-cols-12 gap-6">
        
        {/* Left Side: Recent Active Complaints (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">My Active Complaints</h3>
                <p className="text-xs text-slate-400 mt-0.5">Timeline status of recent grievances lodged by your account.</p>
              </div>
              <button
                onClick={() => onNavigate("my_complaints")}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 hover:underline"
              >
                View All <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {complaints.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <FileText className="w-12 h-12 mx-auto mb-3 text-slate-200" />
                  <p className="text-sm font-medium">No complaints lodged yet.</p>
                  <button
                    onClick={() => onNavigate("submit_complaint")}
                    className="mt-3 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 font-semibold text-xs rounded-lg transition-colors"
                  >
                    Submit Your First Grievance
                  </button>
                </div>
              ) : (
                complaints.slice(0, 4).map((comp) => (
                  <div key={comp.id} className="p-5 flex items-center justify-between hover:bg-slate-50/40 transition-colors">
                    <div className="space-y-1.5 min-w-0 pr-4">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-[10px] font-bold text-blue-600">{comp.id}</span>
                        <span className={`px-2 py-0.5 text-[9px] font-bold rounded border uppercase ${getPriorityStyle(comp.priority)}`}>
                          {comp.priority}
                        </span>
                      </div>
                      <h4 
                        onClick={() => {
                          onSelectComplaint(comp.id);
                          onNavigate("track");
                        }}
                        className="font-bold text-sm text-slate-800 hover:text-blue-600 cursor-pointer truncate"
                      >
                        {comp.title}
                      </h4>
                      <p className="text-xs text-slate-500 line-clamp-1">{comp.description}</p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      {getStatusBadge(comp.currentStatus)}
                      <span className="text-[10px] text-slate-400 font-semibold">
                        {new Date(comp.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Activity / Audit Logs for security transparency */}
          <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-4">
            <h4 className="font-bold text-slate-900 text-base">Your Dashboard Audit Trail</h4>
            <div className="space-y-3.5">
              {activityLogs.length === 0 ? (
                <p className="text-xs text-slate-400">No activity trail recorded for this session.</p>
              ) : (
                activityLogs.slice(0, 3).map((log) => (
                  <div key={log.id} className="flex items-start gap-3.5 text-xs">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500">
                      <LogIn className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between">
                        <span className="font-bold text-slate-800">{log.action}</span>
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-slate-500 mt-0.5">{log.details}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right Side: Notifications & Quick Operations (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Notifications Deck */}
          <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-5">
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-slate-900 text-base">Recent Messages</h4>
              <button 
                onClick={() => onNavigate("notifications")}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                View Deck
              </button>
            </div>

            <div className="space-y-4">
              {notifications.length === 0 ? (
                <div className="text-center py-6 text-slate-400">
                  <Bell className="w-10 h-10 mx-auto mb-2 text-slate-200" />
                  <p className="text-xs font-medium">Inbox is empty</p>
                </div>
              ) : (
                notifications.slice(0, 4).map((not) => (
                  <div 
                    key={not.id} 
                    className={`p-3.5 rounded-2xl border transition-all text-xs relative ${
                      not.isRead 
                        ? "bg-white border-slate-100" 
                        : "bg-blue-50/50 border-blue-100/50"
                    }`}
                  >
                    {!not.isRead && (
                      <span className="absolute top-3.5 right-3.5 w-2 h-2 bg-blue-600 rounded-full" />
                    )}
                    <h5 className="font-bold text-slate-800 pr-4">{not.title}</h5>
                    <p className="text-slate-500 mt-1 leading-relaxed">{not.message}</p>
                    <div className="flex justify-between items-center mt-2.5">
                      <span className="text-[9px] text-slate-400 font-semibold">
                        {new Date(not.createdAt).toLocaleDateString()}
                      </span>
                      {!not.isRead && (
                        <button
                          onClick={() => markNotificationRead(not.id)}
                          className="text-[10px] text-blue-600 font-bold hover:underline flex items-center gap-0.5"
                        >
                          <Check className="w-3.5 h-3.5" /> Read
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* SLA Assurance banner */}
          <div className="bg-gradient-to-br from-blue-900 to-indigo-950 p-6 rounded-3xl border border-slate-800 text-white shadow-md relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full filter blur-xl" />
            <h4 className="font-bold text-sm uppercase tracking-wider text-blue-400 mb-2">Municipal Pledge</h4>
            <h5 className="font-extrabold text-base mb-1">72-Hour Resolution SLA</h5>
            <p className="text-xs text-blue-200/80 leading-relaxed">
              Our departments are operationally audited to review grievances under 24 hours, and deploy field dispatch squads for physical remediation under 72 hours.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
