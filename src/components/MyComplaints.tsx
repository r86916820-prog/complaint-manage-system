import React, { useState, useEffect } from "react";
import { 
  Search, FileText, Download, Printer, ArrowRight, Eye, ArrowUpDown, 
  HelpCircle, SlidersHorizontal, ChevronLeft, ChevronRight, FilterX
} from "lucide-react";
import { Complaint, Category } from "../types";

interface MyComplaintsProps {
  onNavigate: (view: string) => void;
  onSelectComplaint: (id: string) => void;
}

export default function MyComplaints({ onNavigate, onSelectComplaint }: MyComplaintsProps) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter and Search States
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "title" | "id">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const compRes = await fetch("/api/complaints");
        const compData = await compRes.json();
        
        const catRes = await fetch("/api/categories");
        const catData = await catRes.json();

        if (Array.isArray(compData)) setComplaints(compData);
        if (Array.isArray(catData)) setCategories(catData);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Filter complaints
  const filteredComplaints = complaints.filter(comp => {
    const matchesSearch = 
      comp.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      comp.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      comp.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "" || comp.currentStatus === statusFilter;
    const matchesCategory = categoryFilter === "" || comp.categoryId === categoryFilter;
    const matchesPriority = priorityFilter === "" || comp.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
  });

  // Sort complaints
  const sortedComplaints = [...filteredComplaints].sort((a, b) => {
    let comparison = 0;
    if (sortBy === "createdAt") {
      comparison = a.createdAt.localeCompare(b.createdAt);
    } else if (sortBy === "title") {
      comparison = a.title.localeCompare(b.title);
    } else if (sortBy === "id") {
      comparison = a.id.localeCompare(b.id);
    }

    return sortOrder === "asc" ? comparison : -comparison;
  });

  // Pagination calculations
  const totalPages = Math.ceil(sortedComplaints.length / itemsPerPage) || 1;
  const paginatedComplaints = sortedComplaints.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const toggleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("");
    setCategoryFilter("");
    setPriorityFilter("");
    setSortBy("createdAt");
    setSortOrder("desc");
    setCurrentPage(1);
  };

  // NATIVE EXPORTS: CSV (Requires no packages, 100% stable)
  const exportToCSV = () => {
    if (sortedComplaints.length === 0) return;

    // Headers
    const headers = ["Ticket ID", "Title", "Category ID", "Priority", "Status", "Officer", "Date Created"];
    const rows = sortedComplaints.map(c => [
      c.id,
      `"${c.title.replace(/"/g, '""')}"`,
      c.categoryId,
      c.priority,
      c.currentStatus,
      c.assignedOfficer || "Unassigned",
      new Date(c.createdAt).toLocaleDateString()
    ]);

    const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `citizen_grievances_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // NATIVE PRINT: Isolates table and calls system print dialog
  const handlePrint = () => {
    window.print();
  };

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-50 text-red-700 border-red-100";
      case "high":
        return "bg-amber-50 text-amber-700 border-amber-100";
      case "medium":
        return "bg-blue-50 text-blue-700 border-blue-100";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "submitted":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-700">Submitted</span>;
      case "under_review":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-purple-50 text-purple-700">Under Review</span>;
      case "assigned":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700">Assigned</span>;
      case "in_progress":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-50 text-amber-700">In Progress</span>;
      case "resolved":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">Resolved</span>;
      case "closed":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-800">Closed</span>;
      case "rejected":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-50 text-red-700">Rejected</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-gray-50 text-gray-700">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 font-medium text-xs">Accessing citizen ledger files...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 print:bg-white print:p-0">
      
      {/* Page Header (hidden during printing) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">My Grievances Ledger</h1>
          <p className="text-sm text-slate-500 mt-1">Review, sort, download, or track timelines of all submitted issues.</p>
        </div>
        <div className="flex gap-2.5">
          <button
            onClick={exportToCSV}
            className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 shadow-sm flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-slate-400" /> Export CSV
          </button>
          <button
            onClick={handlePrint}
            className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 shadow-sm flex items-center gap-2"
          >
            <Printer className="w-4 h-4 text-slate-400" /> Print Table
          </button>
        </div>
      </div>

      {/* Advanced Filter Rail (hidden during printing) */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/60 shadow-sm space-y-4 print:hidden">
        <div className="flex flex-col md:flex-row gap-3.5">
          
          {/* Search bar */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
            <input 
              id="ledger_search_term"
              type="text" 
              placeholder="Search by ID, keyword, or summary text..." 
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 md:w-auto">
            {/* Status Selector */}
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              className="px-3 py-3 bg-slate-50/50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-700 focus:bg-white"
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
              <option value="rejected">Rejected</option>
            </select>

            {/* Category Selector */}
            <select
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
              className="px-3 py-3 bg-slate-50/50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-700 focus:bg-white"
            >
              <option value="">All Departments</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            {/* Priority Selector */}
            <select
              value={priorityFilter}
              onChange={(e) => { setPriorityFilter(e.target.value); setCurrentPage(1); }}
              className="px-3 py-3 bg-slate-50/50 border border-slate-200 rounded-xl outline-none text-xs font-bold text-slate-700 focus:bg-white"
            >
              <option value="">All Urgencies</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          {/* Reset Filters */}
          {(searchTerm || statusFilter || categoryFilter || priorityFilter) && (
            <button
              onClick={resetFilters}
              className="px-4 py-3 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 text-xs font-bold transition-all flex items-center gap-1.5 justify-center"
            >
              <FilterX className="w-4 h-4" /> Reset
            </button>
          )}

        </div>
      </div>

      {/* Grid Table Workspace */}
      <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden print:border-none print:shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold text-[10px] tracking-wider uppercase select-none print:bg-white">
                <th className="py-4.5 px-6 cursor-pointer hover:text-slate-700" onClick={() => toggleSort("id")}>
                  <div className="flex items-center gap-1">Ticket ID <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="py-4.5 px-6 cursor-pointer hover:text-slate-700" onClick={() => toggleSort("title")}>
                  <div className="flex items-center gap-1">Grievance Summary <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="py-4.5 px-6">Department</th>
                <th className="py-4.5 px-6">Urgency</th>
                <th className="py-4.5 px-6 cursor-pointer hover:text-slate-700" onClick={() => toggleSort("createdAt")}>
                  <div className="flex items-center gap-1">Date Lodged <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="py-4.5 px-6">Status State</th>
                <th className="py-4.5 px-6 text-right print:hidden">Timeline Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
              {paginatedComplaints.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400">
                    <FileText className="w-12 h-12 mx-auto mb-3 text-slate-200" />
                    <p className="text-sm font-semibold">No complaints match current filters.</p>
                    <button onClick={resetFilters} className="mt-2 text-xs text-blue-600 font-bold hover:underline">Clear Filters</button>
                  </td>
                </tr>
              ) : (
                paginatedComplaints.map(comp => {
                  const catName = categories.find(c => c.id === comp.categoryId)?.name || "Others";
                  return (
                    <tr key={comp.id} className="hover:bg-slate-50/40 transition-colors print:hover:bg-transparent">
                      <td className="py-4.5 px-6 font-mono text-xs font-bold text-blue-600">
                        {comp.id}
                      </td>
                      <td className="py-4.5 px-6 max-w-xs">
                        <div className="font-bold text-slate-900 truncate">{comp.title}</div>
                        <p className="text-xs text-slate-400 truncate mt-0.5">{comp.description}</p>
                      </td>
                      <td className="py-4.5 px-6 text-xs text-slate-500 font-bold">
                        {catName}
                      </td>
                      <td className="py-4.5 px-6">
                        <span className={`px-2 py-0.5 text-[9px] font-bold tracking-wide uppercase border rounded ${getPriorityStyle(comp.priority)}`}>
                          {comp.priority}
                        </span>
                      </td>
                      <td className="py-4.5 px-6 text-xs text-slate-400 font-semibold">
                        {new Date(comp.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4.5 px-6">
                        {getStatusBadge(comp.currentStatus)}
                      </td>
                      <td className="py-4.5 px-6 text-right print:hidden">
                        <button
                          onClick={() => {
                            onSelectComplaint(comp.id);
                            onNavigate("track");
                          }}
                          className="px-3.5 py-1.5 text-xs text-blue-600 font-bold bg-blue-50 hover:bg-blue-100 rounded-lg transition-all inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> Track
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination bar (hidden during printing) */}
        {sortedComplaints.length > itemsPerPage && (
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between print:hidden">
            <span className="text-xs text-slate-400 font-semibold">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, sortedComplaints.length)} of {sortedComplaints.length} tickets
            </span>
            <div className="flex gap-1.5">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                className="p-1.5 border border-slate-200/80 bg-white rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                className="p-1.5 border border-slate-200/80 bg-white rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
