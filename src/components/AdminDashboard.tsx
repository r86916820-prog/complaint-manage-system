import React, { useState, useEffect } from "react";
import { 
  ShieldCheck, LayoutDashboard, FileText, FolderTree, Users, BarChart3, 
  Activity, CheckCircle, AlertCircle, Trash2, Edit3, Plus, UserPlus, 
  Save, Calendar, Send, Download, SlidersHorizontal, RefreshCw, Sparkles, Filter, Search
} from "lucide-react";
import { 
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie
} from "recharts";
import { Complaint, Category, User, ActivityLog } from "../types";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<"grievances" | "categories" | "users" | "reports" | "logs">("grievances");
  
  // Data lists
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Status/Edit state for active grievance
  const [editingComplaint, setEditingComplaint] = useState<Complaint | null>(null);
  const [editStatus, setEditStatus] = useState("");
  const [editOfficer, setEditOfficer] = useState("");
  const [editRemarks, setEditRemarks] = useState("");
  
  // Category Form State
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Notifications feedback
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Search & Filter state for administrative list
  const [searchGrievance, setSearchGrievance] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // Refresh Database records
  const loadAllData = async () => {
    try {
      setLoading(true);
      
      const compRes = await fetch("/api/complaints");
      const compData = await compRes.json();
      
      const catRes = await fetch("/api/categories");
      const catData = await catRes.json();

      const userRes = await fetch("/api/admin/users");
      const userData = await userRes.json();

      const logRes = await fetch("/api/admin/logs");
      const logData = await logRes.json();

      if (Array.isArray(compData)) setComplaints(compData);
      if (Array.isArray(catData)) setCategories(catData);
      if (Array.isArray(userData)) setUsers(userData);
      if (Array.isArray(logData)) setLogs(logData);
    } catch (e) {
      console.error(e);
      setErrorMsg("Failed to synchronize with central database.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const triggerSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 2500);
  };

  // 1. UPDATE COMPLAINT (Status, Officer, Remarks)
  const handleUpdateComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComplaint) return;

    try {
      const res = await fetch(`/api/admin/complaints/${editingComplaint.id}/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          assignedOfficer: editOfficer,
          adminRemarks: editRemarks
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Grievance status update failed.");
      } else {
        triggerSuccess(`Ticket ${editingComplaint.id} successfully updated!`);
        setEditingComplaint(null);
        loadAllData();
      }
    } catch (err) {
      setErrorMsg("Network error trying to contact dispatch ledger.");
    }
  };

  // 2. CATEGORY MANAGEMENT: ADD/EDIT/DELETE
  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      alert("Category name is required.");
      return;
    }

    try {
      let url = "/api/admin/categories";
      let method = "POST";
      let body: any = { name: catName, description: catDesc };

      if (editingCategory) {
        url = `/api/admin/categories/${editingCategory.id}/update`;
        method = "POST";
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Category creation failed.");
      } else {
        triggerSuccess(editingCategory ? "Category updated!" : "New Category Added!");
        setCatName("");
        setCatDesc("");
        setEditingCategory(null);
        loadAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Category? System will assign affected complaints to 'Others'.")) return;
    try {
      const res = await fetch(`/api/admin/categories/${id}/delete`, { method: "POST" });
      if (res.ok) {
        triggerSuccess("Category deleted successfully.");
        loadAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 3. USER MANAGEMENT ROLE MODIFIERS
  const toggleUserRole = async (userId: string, currentRole: "user" | "admin") => {
    const targetRole = currentRole === "admin" ? "user" : "admin";
    if (!confirm(`Are you sure you want to change this user's role to ${targetRole}?`)) return;

    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: targetRole })
      });
      if (res.ok) {
        triggerSuccess("User privilege settings updated successfully!");
        loadAllData();
      } else {
        setErrorMsg("Failed to modify security credentials.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to purge this user? This will remove demographic history.")) return;
    try {
      const res = await fetch(`/api/admin/users/${userId}/delete`, { method: "POST" });
      if (res.ok) {
        triggerSuccess("User wiped from directory database.");
        loadAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Reports Exports Natively (CSV format)
  const exportReportsCSV = () => {
    if (complaints.length === 0) return;
    const headers = ["ID", "Title", "Category", "Priority", "Status", "Officer", "Date"];
    const rows = complaints.map(c => [
      c.id,
      `"${c.title.replace(/"/g, '""')}"`,
      categories.find(cat => cat.id === c.categoryId)?.name || "Others",
      c.priority,
      c.currentStatus,
      c.assignedOfficer || "Unassigned",
      new Date(c.createdAt).toLocaleDateString()
    ]);
    const content = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `admin_report_ledger_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter complaints list
  const filteredComplaints = complaints.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(searchGrievance.toLowerCase()) || c.id.toLowerCase().includes(searchGrievance.toLowerCase());
    const matchesCat = !filterCategory || c.categoryId === filterCategory;
    const matchesPrio = !filterPriority || c.priority === filterPriority;
    const matchesStatus = !filterStatus || c.currentStatus === filterStatus;
    return matchesSearch && matchesCat && matchesPrio && matchesStatus;
  });

  // Recharts Analytics prep (Complaints by Category)
  const getCategoryData = () => {
    return categories.map(cat => {
      const count = complaints.filter(comp => comp.categoryId === cat.id).length;
      return { name: cat.name, count };
    });
  };

  // Recharts Analytics prep (Complaints by Status)
  const getStatusData = () => {
    const statuses = ["submitted", "under_review", "assigned", "in_progress", "resolved", "rejected"];
    return statuses.map(s => {
      const count = complaints.filter(c => c.currentStatus === s).length;
      return { name: s.replace("_", " ").toUpperCase(), count };
    });
  };

  // Recharts Analytics prep (Priority distribution)
  const getPriorityData = () => {
    const priorities = ["low", "medium", "high", "urgent"];
    const colors = ["#4ade80", "#60a5fa", "#f59e0b", "#ef4444"];
    return priorities.map((p, idx) => {
      const count = complaints.filter(c => c.priority === p).length;
      return { name: p.toUpperCase(), value: count, color: colors[idx] };
    });
  };

  const getPriorityColor = (prio: string) => {
    switch (prio) {
      case "urgent": return "bg-red-50 text-red-700 border-red-200";
      case "high": return "bg-amber-50 text-amber-700 border-amber-200";
      case "medium": return "bg-blue-50 text-blue-700 border-blue-200";
      default: return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 font-bold text-sm">Opening Secure Government Ledger Workspace...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      
      {/* Top Welcome Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-36 h-36 bg-blue-500/10 rounded-full filter blur-xl" />
        <div className="space-y-1">
          <h1 className="text-xl font-black tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" /> Government Administrative Console
          </h1>
          <p className="text-xs text-slate-400">Department Routing • Live Field Dispatching • SLA Diagnostics</p>
        </div>
        <button
          onClick={loadAllData}
          className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all"
        >
          <RefreshCw className="w-4 h-4 text-blue-400" /> Sync Central database
        </button>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl border border-emerald-100 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-emerald-600" />
          <span className="font-semibold text-xs">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-red-50 text-red-800 rounded-2xl border border-red-100 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <span className="font-semibold text-xs">{errorMsg}</span>
        </div>
      )}

      {/* Admin Tab Selectors */}
      <div className="flex flex-wrap gap-2 pb-1 border-b border-slate-100">
        {[
          { id: "grievances", label: "Grievances Desk", icon: <FileText className="w-4 h-4" /> },
          { id: "categories", label: "Municipal Departments", icon: <FolderTree className="w-4 h-4" /> },
          { id: "users", label: "User Access Directory", icon: <Users className="w-4 h-4" /> },
          { id: "reports", label: "Analytics & Reports", icon: <BarChart3 className="w-4 h-4" /> },
          { id: "logs", label: "Ledger Audit Trails", icon: <Activity className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            id={`admin_tab_${tab.id}`}
            onClick={() => {
              setActiveTab(tab.id as any);
              setEditingComplaint(null);
              setEditingCategory(null);
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeTab === tab.id 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-500/10" 
                : "bg-white border border-slate-200/50 text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. COMPLAINT LIST & DISPATCH MODAL */}
      {activeTab === "grievances" && (
        <div className="space-y-6">
          
          {editingComplaint ? (
            /* Editing dispatch drawer panel */
            <form onSubmit={handleUpdateComplaint} className="bg-white rounded-3xl border border-blue-100 p-6 sm:p-8 space-y-5 shadow-lg shadow-blue-500/5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Ticket Management Desk</span>
                  <h3 className="font-black text-slate-900 text-base">Route Ticket: {editingComplaint.id}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingComplaint(null)}
                  className="text-xs text-slate-400 font-bold hover:text-slate-600"
                >
                  Close Desk
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Status state</label>
                  <select
                    id="edit_select_status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl outline-none font-semibold text-slate-800 text-xs"
                  >
                    <option value="submitted">Submitted (Grievance Logged)</option>
                    <option value="under_review">Under Review (Authenticating)</option>
                    <option value="assigned">Assigned (Rerouting to Field squad)</option>
                    <option value="in_progress">In Progress (Dispatch Team on-site)</option>
                    <option value="resolved">Resolved (Issue closed successfully)</option>
                    <option value="closed">Closed Case (Terminated)</option>
                    <option value="rejected">Rejected Case (Invalid)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Task Force Leader</label>
                  <input 
                    id="edit_input_officer"
                    type="text" 
                    placeholder="e.g. Inspector Davis (Water Crew Lead)" 
                    value={editOfficer}
                    onChange={(e) => setEditOfficer(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl outline-none font-semibold text-slate-800 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Desk remarks (Audited and sent to citizen)</label>
                <textarea
                  id="edit_textarea_remarks"
                  rows={4}
                  placeholder="e.g. Field repair crews dispatched at 14:00. Pothole asphalt layer replaced. Waiting for curing inspect..."
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl outline-none text-xs text-slate-800 leading-relaxed font-semibold"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingComplaint(null)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-50 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  id="edit_btn_save"
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow shadow-blue-500/10"
                >
                  Update Ticket & Notify Complainant
                </button>
              </div>
            </form>
          ) : null}

          {/* Search and Filters inside grievances dashboard */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200/60 shadow-sm flex flex-col md:flex-row gap-3.5 items-center">
            
            <div className="w-full md:flex-1 relative">
              <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search ticket ID or text..." 
                value={searchGrievance}
                onChange={(e) => setSearchGrievance(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 w-full md:w-auto">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-3 bg-slate-50/50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-600 focus:bg-white"
              >
                <option value="">All Categories</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="px-3 py-3 bg-slate-50/50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-600 focus:bg-white"
              >
                <option value="">All Urgencies</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-3 bg-slate-50/50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-600 focus:bg-white"
              >
                <option value="">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Grievances list desk */}
          <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold text-[10px] tracking-wider uppercase select-none">
                    <th className="py-4.5 px-6">Ticket ID</th>
                    <th className="py-4.5 px-6">Grievance Summary</th>
                    <th className="py-4.5 px-6">Department</th>
                    <th className="py-4.5 px-6">Urgency</th>
                    <th className="py-4.5 px-6">Case Officer</th>
                    <th className="py-4.5 px-6">Date</th>
                    <th className="py-4.5 px-6 text-right">Desk operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                  {filteredComplaints.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-12 text-center text-slate-400">
                        <FileText className="w-12 h-12 mx-auto mb-3 text-slate-200" />
                        <p className="font-semibold">No complaints registered in municipal ledger.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredComplaints.map(comp => {
                      const catName = categories.find(c => c.id === comp.categoryId)?.name || "Others";
                      return (
                        <tr key={comp.id} className="hover:bg-slate-50/40 transition-colors">
                          <td className="py-4 px-6 font-mono font-bold text-blue-600">
                            {comp.id}
                          </td>
                          <td className="py-4 px-6 max-w-xs">
                            <div className="font-bold text-slate-900 truncate">{comp.title}</div>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">{comp.description}</p>
                          </td>
                          <td className="py-4 px-6 font-bold text-slate-500">
                            {catName}
                          </td>
                          <td className="py-4 px-6">
                            <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded border ${getPriorityColor(comp.priority)}`}>
                              {comp.priority}
                            </span>
                          </td>
                          <td className="py-4 px-6 font-bold text-slate-600">
                            {comp.assignedOfficer || <span className="text-slate-300 font-medium font-mono">QUEUE</span>}
                          </td>
                          <td className="py-4 px-6 text-slate-400 font-semibold">
                            {new Date(comp.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button
                              id={`admin_dispatch_${comp.id}`}
                              onClick={() => {
                                setEditingComplaint(comp);
                                setEditStatus(comp.currentStatus);
                                setEditOfficer(comp.assignedOfficer || "");
                                setEditRemarks(comp.adminRemarks || "");
                              }}
                              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold rounded-lg transition-all"
                            >
                              Dispatch Lead
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* 2. CATEGORIES TABLE (CRUD) */}
      {activeTab === "categories" && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          {/* Category creation Form */}
          <form onSubmit={handleCategorySubmit} className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-950 text-sm">
              {editingCategory ? "Modify Department" : "Register Department Category"}
            </h3>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Department Title</label>
                <input 
                  type="text" 
                  placeholder="e.g. Electrical grids" 
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-lg outline-none focus:bg-white font-semibold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Scope description</label>
                <textarea 
                  rows={4}
                  placeholder="Describe physical remediation scope (wiring faults, transformer buzzers)..." 
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-lg outline-none focus:bg-white font-semibold text-slate-800 leading-relaxed"
                />
              </div>

              <div className="flex gap-2 pt-2">
                {editingCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategory(null);
                      setCatName("");
                      setCatDesc("");
                    }}
                    className="w-1/2 py-2.5 bg-slate-50 border border-slate-200 text-slate-600 font-bold rounded-xl"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow shadow-blue-500/10"
                >
                  {editingCategory ? "Save Changes" : "Register Category"}
                </button>
              </div>
            </div>
          </form>

          {/* Category table directory */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden p-6 space-y-4">
            <h3 className="font-extrabold text-slate-900 text-sm">Authorized departments Directory</h3>
            
            <div className="divide-y divide-slate-100">
              {categories.map(cat => (
                <div key={cat.id} className="py-4 flex items-center justify-between hover:bg-slate-50/20 transition-all px-3 rounded-xl">
                  <div className="space-y-1 pr-4">
                    <h4 className="font-extrabold text-slate-900 text-xs">{cat.name}</h4>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{cat.description}</p>
                    <span className="text-[9px] font-mono text-slate-300 font-semibold uppercase">Category ID: {cat.id}</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditingCategory(cat);
                        setCatName(cat.name);
                        setCatDesc(cat.description || "");
                      }}
                      className="p-1.5 bg-slate-50 border border-slate-100 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="p-1.5 bg-red-50 border border-red-100 rounded-lg hover:bg-red-100 text-red-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* 3. USERS MANAGEMENT TABLE */}
      {activeTab === "users" && (
        <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden p-6 space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <h3 className="font-extrabold text-slate-950 text-base">Municipal User Directory</h3>
            <span className="text-xs font-bold text-slate-400">{users.length} citizens registered</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-bold text-[10px] uppercase select-none border-b border-slate-100">
                  <th className="py-4 px-6">Full Name</th>
                  <th className="py-4 px-6">Username</th>
                  <th className="py-4 px-6">Email Address</th>
                  <th className="py-4 px-6">Phone Contact</th>
                  <th className="py-4 px-6">Role Rank</th>
                  <th className="py-4 px-6 text-right font-bold">Account Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-600">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50/20">
                    <td className="py-4 px-6 font-bold text-slate-900">{u.name}</td>
                    <td className="py-4 px-6 font-mono font-bold text-slate-500">{u.username}</td>
                    <td className="py-4 px-6 text-slate-500">{u.email}</td>
                    <td className="py-4 px-6 text-slate-400">{u.phone || "None"}</td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded uppercase ${
                        u.role === "admin" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right flex gap-1.5 justify-end">
                      <button
                        onClick={() => toggleUserRole(u.id, u.role)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-all"
                      >
                        Change Rank
                      </button>
                      <button
                        onClick={() => deleteUser(u.id)}
                        className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg border border-red-100 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. ANALYTICS & REPORTS (RECHARTS) */}
      {activeTab === "reports" && (
        <div className="space-y-8">
          
          {/* Quick Header and exporter */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 bg-white rounded-3xl border border-slate-200/60 shadow-sm">
            <div className="space-y-0.5">
              <h3 className="font-extrabold text-slate-900 text-sm">Statistical SLA diagnostics reports</h3>
              <p className="text-xs text-slate-400">Review departmental metrics and resolution outcomes.</p>
            </div>
            <button
              onClick={exportReportsCSV}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-emerald-400" /> Export Administrative Ledger (CSV)
            </button>
          </div>

          <div className="grid md:grid-cols-12 gap-6">
            
            {/* Chart A: Department breakdown */}
            <div className="md:col-span-8 bg-white rounded-3xl border border-slate-200/60 p-6 shadow-sm space-y-4">
              <h4 className="font-bold text-slate-950 text-xs uppercase tracking-wider text-slate-400">Complaints filed by Department</h4>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={getCategoryData()}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <Tooltip cursor={{ fill: '#f8fafc' }} />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart B: Priority Distribution Pie */}
            <div className="md:col-span-4 bg-white rounded-3xl border border-slate-200/60 p-6 shadow-sm space-y-4">
              <h4 className="font-bold text-slate-950 text-xs uppercase tracking-wider text-slate-400">Severity Distribution</h4>
              <div className="h-72 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={getPriorityData()}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {getPriorityData().map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend layout="horizontal" align="center" verticalAlign="bottom" wrapperStyle={{ fontSize: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart C: Status timeline check */}
            <div className="md:col-span-12 bg-white rounded-3xl border border-slate-200/60 p-6 shadow-sm space-y-4">
              <h4 className="font-bold text-slate-950 text-xs uppercase tracking-wider text-slate-400">Processing queues distribution</h4>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={getStatusData()}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#818cf8" radius={[4, 4, 0, 0]} barSize={50} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* 5. AUDIT LOGS TRAIL */}
      {activeTab === "logs" && (
        <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <h3 className="font-extrabold text-slate-950 text-base">Security audit trails</h3>
            <span className="text-xs text-slate-400 font-bold">{logs.length} handshakes registered</span>
          </div>

          <div className="space-y-4">
            {logs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No audits recorded inside databases.</p>
            ) : (
              logs.map((lg) => (
                <div key={lg.id} className="p-4 bg-slate-50/70 border border-slate-100 rounded-2xl flex items-start gap-4 text-xs">
                  <div className="p-2 bg-slate-200/60 rounded-xl font-mono text-[9px] font-bold text-slate-600">
                    LOG
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-800 uppercase tracking-wide text-[10px]">
                        {lg.action}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold">
                        {new Date(lg.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-500 font-medium">{lg.details}</p>
                    <div className="text-[9px] text-slate-400 font-semibold font-mono">
                      Security hash: sha256_chk_hash • User ID: {lg.userId}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

    </div>
  );
}
