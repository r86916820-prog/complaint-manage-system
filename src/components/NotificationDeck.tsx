import React, { useState, useEffect } from "react";
import { Bell, Check, CheckSquare, Trash2, MailOpen, ShieldAlert, Sparkles, Clock } from "lucide-react";
import { Notification } from "../types";

interface NotificationDeckProps {
  onRefreshNotifications: () => void;
}

export default function NotificationDeck({ onRefreshNotifications }: NotificationDeckProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/notifications");
      const data = await res.json();
      if (Array.isArray(data)) {
        setNotifications(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}/read`, { method: "POST" });
      if (res.ok) {
        setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
        onRefreshNotifications();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const markAllRead = async () => {
    try {
      const res = await fetch("/api/notifications/mark-all-read", { method: "POST" });
      if (res.ok) {
        setNotifications(notifications.map(n => ({ ...n, isRead: true })));
        onRefreshNotifications();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const clearAllNotifications = async () => {
    if (!confirm("Are you sure you want to purge all messages in your Inbox?")) return;
    try {
      const res = await fetch("/api/notifications/clear-all", { method: "POST" });
      if (res.ok) {
        setNotifications([]);
        onRefreshNotifications();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 font-medium text-xs">Opening notification folders...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">System Message Center</h1>
          <p className="text-sm text-slate-500 mt-1">Grievance progression logs, system notifications, and admin alerts.</p>
        </div>
        
        {notifications.length > 0 && (
          <div className="flex gap-2">
            <button
              onClick={markAllRead}
              className="px-4 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 flex items-center gap-1.5 shadow-sm"
            >
              <CheckSquare className="w-4 h-4 text-slate-400" /> Mark All Read
            </button>
            <button
              onClick={clearAllNotifications}
              className="px-4 py-2 bg-red-50 text-red-600 text-xs font-bold rounded-xl hover:bg-red-100 flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" /> Purge All
            </button>
          </div>
        )}
      </div>

      <div className="max-w-3xl mx-auto space-y-4">
        {notifications.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/60 p-12 text-center text-slate-400 shadow-sm">
            <Bell className="w-12 h-12 mx-auto mb-3 text-slate-200" />
            <h4 className="font-bold text-slate-800 text-base">All caught up!</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-sm mx-auto">
              You do not have any pending notifications. CitizenVoice will dispatch real-time alerts upon category updates.
            </p>
          </div>
        ) : (
          notifications.map(not => (
            <div 
              key={not.id} 
              className={`p-5 rounded-2xl border transition-all relative ${
                not.isRead 
                  ? "bg-white border-slate-200/50 hover:bg-slate-50/20" 
                  : "bg-gradient-to-r from-blue-50/20 via-blue-50/10 to-transparent border-blue-200/70 shadow-sm"
              }`}
            >
              {/* Blue glowing pill if unread */}
              {!not.isRead && (
                <span className="absolute top-5 right-5 w-2.5 h-2.5 bg-blue-600 rounded-full ring-4 ring-blue-100" />
              )}

              <div className="flex items-start gap-4">
                <div className={`p-2.5 rounded-xl ${not.isRead ? "bg-slate-50 text-slate-400" : "bg-blue-50 text-blue-600"}`}>
                  {not.title.toLowerCase().includes("status") ? <Clock className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
                </div>

                <div className="flex-1 space-y-1 pr-6 text-xs">
                  <h4 className={`font-bold text-slate-900 text-sm ${not.isRead ? "opacity-80" : ""}`}>
                    {not.title}
                  </h4>
                  <p className="text-slate-500 font-medium leading-relaxed">
                    {not.message}
                  </p>
                  
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-[10px] text-slate-400 font-bold">
                      Sent: {new Date(not.createdAt).toLocaleString()}
                    </span>
                    
                    {!not.isRead && (
                      <button
                        onClick={() => markAsRead(not.id)}
                        className="text-[11px] text-blue-600 font-bold hover:underline flex items-center gap-1 bg-blue-50/50 px-2.5 py-1 rounded-lg"
                      >
                        <Check className="w-3.5 h-3.5" /> Mark as Read
                      </button>
                    )}
                  </div>
                </div>
              </div>

            </div>
          ))
        )}
      </div>

    </div>
  );
}
