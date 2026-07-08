import React, { useState, useEffect } from "react";
import { 
  Search, Calendar, User, FileText, CheckCircle2, Milestone, Clock, AlertTriangle, 
  HelpCircle, ChevronRight, MapPin, ShieldAlert, Download, ExternalLink, ArrowLeft, Eye
} from "lucide-react";
import { db } from "../../server/db";

interface TrackComplaintProps {
  initialTrackId?: string;
  onClearTrackId?: () => void;
  onNavigate?: (view: string) => void;
  isAuthenticated?: boolean;
}

export default function TrackComplaint({ 
  initialTrackId = "", 
  onClearTrackId,
  onNavigate,
  isAuthenticated = true 
}: TrackComplaintProps) {
  const [searchId, setSearchId] = useState(initialTrackId);
  const [searchContact, setSearchContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [complaint, setComplaint] = useState<any>(null);
  const [error, setError] = useState("");

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchId.trim()) {
      setError("Please specify a valid Complaint ID.");
      return;
    }

    setLoading(true);
    setError("");
    setComplaint(null);

    try {
      let url = `/api/complaints/track?id=${encodeURIComponent(searchId.trim())}`;
      if (searchContact.trim()) {
        url += `&contact=${encodeURIComponent(searchContact.trim())}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      
      if (!res.ok) {
        setError(data.error || "Grievance ID not found or verification contact mismatch.");
      } else {
        setComplaint(data);
      }
    } catch (err) {
      setError("Server failed to respond to tracking query.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTrackId) {
      setSearchId(initialTrackId);
      // Trigger lookup
      setLoading(true);
      fetch(`/api/complaints/track?id=${encodeURIComponent(initialTrackId)}`)
        .then(res => res.json())
        .then(data => {
          if (data.error) {
            setError(data.error);
          } else {
            setComplaint(data);
          }
        })
        .catch(() => setError("Failed to auto-load track details"))
        .finally(() => setLoading(false));
    }
  }, [initialTrackId]);

  const milestones = [
    { key: "submitted", label: "Grievance Lodged", desc: "Citizen complaint registered on CitizenVoice ledger." },
    { key: "under_review", label: "Under Review", desc: "Assigned admin reviews authenticity and details." },
    { key: "assigned", label: "Officer Assigned", desc: "Routed to correct municipal department squad lead." },
    { key: "in_progress", label: "Remediation In Progress", desc: "Field crew dispatched for physical repairs/remedy." },
    { key: "resolved", label: "Resolved", desc: "Issue successfully rectified. Resolution reported." },
    { key: "closed", label: "Closed Case", desc: "Case closed by citizen/administrator." }
  ];

  const getMilestoneIndex = (status: string) => {
    if (status === "rejected") return -1;
    return milestones.findIndex(m => m.key === status);
  };

  const getMilestoneStatus = (idx: number, status: string) => {
    if (status === "rejected") return "rejected";
    const currentIdx = getMilestoneIndex(status);
    if (idx < currentIdx) return "completed";
    if (idx === currentIdx) return "active";
    return "pending";
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Status Timeline Tracker</h1>
          <p className="text-sm text-slate-500 mt-1">Audit status milestones, assigned task force, and official comments.</p>
        </div>
        {onClearTrackId && initialTrackId && (
          <button
            onClick={() => {
              onClearTrackId();
              setComplaint(null);
              setSearchId("");
            }}
            className="px-4 py-2 bg-slate-50 border border-slate-200/50 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-100 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Clear Lookup
          </button>
        )}
      </div>

      {/* Manual lookup search bar when not pre-selected */}
      {!initialTrackId && (
        <form onSubmit={handleSearch} className="bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">COMPLAINT ID *</label>
            <input 
              id="track_search_id"
              type="text" 
              placeholder="e.g. CMP-2026-000001" 
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800 transition-all"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">CONTACT EMAIL (OPTIONAL)</label>
            <input 
              id="track_search_contact"
              type="text" 
              placeholder="e.g. john@doe.com" 
              value={searchContact}
              onChange={(e) => setSearchContact(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800 transition-all"
            />
          </div>

          <div className="md:col-span-3">
            <button
              id="track_search_submit"
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
            >
              <Search className="w-4 h-4" /> Lookup Grievance
            </button>
          </div>
        </form>
      )}

      {loading && (
        <div className="p-8 flex flex-col items-center justify-center min-h-[30vh] space-y-4">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-medium text-xs">Accessing ledger records...</p>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 text-red-800 rounded-2xl border border-red-100 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          <span className="font-semibold text-xs">{error}</span>
        </div>
      )}

      {/* Main Track Detail Panels */}
      {complaint && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          {/* Timeline Milestones (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 sm:p-8 space-y-6">
            <h3 className="font-black text-slate-900 text-base">Resolution Milestone Timeline</h3>
            
            {/* If Rejected */}
            {complaint.currentStatus === "rejected" ? (
              <div className="p-5 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-800">
                <ShieldAlert className="w-5 h-5 text-red-600 flex-shrink-0" />
                <div>
                  <h4 className="font-extrabold text-sm">Complaint Rejected</h4>
                  <p className="text-xs text-red-600 mt-1 leading-relaxed">
                    This complaint has been audited as invalid, duplicate, or unrelated to department utilities.
                  </p>
                  {complaint.adminRemarks && (
                    <div className="bg-white p-3 rounded-lg border border-red-100 mt-3 text-xs text-slate-700 font-medium">
                      <span className="font-bold text-red-700 block mb-1 uppercase text-[9px] tracking-wider">Official Rejection Remarks</span>
                      {complaint.adminRemarks}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Milestone Nodes list */
              <div className="relative pl-6 space-y-8 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
                {milestones.map((mil, idx) => {
                  const mStatus = getMilestoneStatus(idx, complaint.currentStatus);
                  
                  return (
                    <div key={mil.key} className="relative flex gap-4 text-xs">
                      {/* Timeline Dot */}
                      <span className={`absolute -left-6 top-1 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center transition-all ${
                        mStatus === "completed" 
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : mStatus === "active"
                          ? "bg-white border-blue-600 text-blue-600 shadow-md ring-4 ring-blue-50"
                          : "bg-white border-slate-200 text-slate-400"
                      }`}>
                        {mStatus === "completed" && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {mStatus === "active" && <Clock className="w-3 h-3 animate-pulse" />}
                        {mStatus === "pending" && <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                      </span>

                      <div className="flex-1">
                        <h4 className={`font-bold ${
                          mStatus === "completed" ? "text-emerald-800" : mStatus === "active" ? "text-blue-600 text-sm font-black" : "text-slate-400"
                        }`}>
                          {mil.label}
                        </h4>
                        <p className={`mt-0.5 ${mStatus === "pending" ? "text-slate-300" : "text-slate-500"}`}>{mil.desc}</p>
                        
                        {/* Custom sub-milestone dates if applicable */}
                        {mil.key === "submitted" && (
                          <span className="text-[10px] text-slate-400 font-bold block mt-1">
                            Lodge: {new Date(complaint.createdAt).toLocaleString()}
                          </span>
                        )}
                        {mil.key === "resolved" && complaint.resolvedAt && (
                          <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                            Resolved: {new Date(complaint.resolvedAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Side Info Panels (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* General Grievance stats */}
            <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <span className="font-mono text-xs text-blue-600 font-bold">{complaint.id}</span>
                <span className={`px-2 py-0.5 text-[9px] font-bold rounded border uppercase ${
                  complaint.priority === "urgent" ? "bg-red-50 text-red-700 border-red-100" : "bg-blue-50 text-blue-700 border-blue-100"
                }`}>
                  {complaint.priority} priority
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <h4 className="font-extrabold text-slate-800 text-sm leading-snug">{complaint.title}</h4>
                <div className="flex items-center gap-1.5 text-slate-400 font-semibold text-[10px] uppercase">
                  <span>Category: {complaint.categoryName}</span>
                </div>
                <p className="text-slate-500 leading-relaxed font-medium pt-1">{complaint.description}</p>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-2 text-xs">
                <div className="flex items-start gap-2 text-slate-500">
                  <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-700 block text-[10px] uppercase">Grievance coordinates</span>
                    <p className="text-slate-500 font-semibold">{complaint.location}</p>
                    {complaint.address && <p className="text-slate-400 text-[10px]">{complaint.address}</p>}
                  </div>
                </div>

                <div className="flex items-start gap-2 text-slate-500 pt-1">
                  <User className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-700 block text-[10px] uppercase">Assigned Case Officer</span>
                    <p className="text-slate-600 font-bold">{complaint.assignedOfficer || "Awaiting Assignment queue"}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Official resolution Remarks */}
            {complaint.adminRemarks && (
              <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-6 rounded-3xl border border-slate-800 text-white shadow-md space-y-2">
                <span className="font-bold text-blue-400 text-[9px] uppercase tracking-wider block">Official Case Actions</span>
                <h4 className="font-extrabold text-sm text-white">Desk Remarks</h4>
                <p className="text-xs text-indigo-100/90 leading-relaxed font-medium">{complaint.adminRemarks}</p>
              </div>
            )}

            {/* Uploaded Evidence files */}
            {complaint.attachments && complaint.attachments.length > 0 && (
              <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-4">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-400">Attached Evidence</h4>
                <div className="grid grid-cols-2 gap-3.5">
                  {complaint.attachments.map((att: any, idx: number) => {
                    const isImg = att.fileType?.startsWith("image/") || att.fileUrl?.endsWith(".jpg") || att.fileUrl?.endsWith(".png");
                    return (
                      <div key={idx} className="border border-slate-100 rounded-xl p-2.5 text-xs text-center flex flex-col justify-between hover:bg-slate-50/40 transition-colors">
                        {isImg ? (
                          <img 
                            src={att.fileUrl} 
                            alt={att.fileName} 
                            className="w-full h-24 object-cover rounded-lg mb-2"
                          />
                        ) : (
                          <div className="w-full h-24 bg-slate-50 rounded-lg flex items-center justify-center text-slate-400 mb-2">
                            <FileText className="w-10 h-10" />
                          </div>
                        )}
                        <span className="truncate block font-bold text-slate-700 text-[10px] px-1">{att.fileName}</span>
                        <a
                          href={att.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10px] text-blue-600 font-bold hover:underline flex items-center justify-center gap-1 mt-2 bg-blue-50 py-1.5 rounded-lg"
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview File
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}
