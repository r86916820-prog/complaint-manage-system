import React, { useState, useEffect } from "react";
import { 
  PlusCircle, Sparkles, AlertTriangle, Milestone, Upload, FileText, Image, 
  Trash2, MapPin, CheckCircle, HelpCircle, FileUp, AlertCircle, Loader2
} from "lucide-react";
import { Category } from "../types";

interface SubmitComplaintProps {
  onNavigate: (view: string) => void;
  onSetTrackId: (id: string) => void;
}

export default function SubmitComplaint({ onNavigate, onSetTrackId }: SubmitComplaintProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  
  // Form values
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [address, setAddress] = useState("");
  
  // File upload states
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; type: string; url: string }[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);

  // Form submit states
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  // AI Suggestion states
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<any>(null);

  useEffect(() => {
    // Fetch categories on load
    fetch("/api/categories")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setCategories(data);
          // Set default category
          if (data.length > 0) setCategoryId(data[0].id);
        }
      })
      .catch(err => console.error(err));
  }, []);

  // Trigger Gemini AI Suggestion & Classification
  const triggerAIConsultation = async () => {
    if (!title.trim() || !description.trim()) {
      alert("Please provide at least a Title and Description for the Gemini AI Suggestion engine to analyze.");
      return;
    }

    setAiLoading(true);
    setAiSuggestion(null);

    try {
      const res = await fetch("/api/ai/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "AI consultation failed. Local rule-based analyzer will suggest instead.");
      } else {
        setAiSuggestion(data);
      }
    } catch (e) {
      console.error(e);
      alert("Failed to communicate with AI Classification server.");
    } finally {
      setAiLoading(false);
    }
  };

  // Auto-Fill AI Suggestions
  const applyAISuggestion = () => {
    if (!aiSuggestion) return;
    setCategoryId(aiSuggestion.categoryId);
    setPriority(aiSuggestion.priority);
  };

  // Handle Drag & Drop uploading
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleManualFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
  };

  // Convert files to Base64 and upload to the persistent backend storage
  const processFiles = async (files: FileList) => {
    setUploadLoading(true);
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64Data = e.target?.result as string;
        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: file.name,
              fileType: file.type,
              fileData: base64Data
            })
          });
          const data = await res.json();
          if (res.ok) {
            setUploadedFiles(prev => [...prev, {
              name: file.name,
              type: file.type,
              url: data.fileUrl
            }]);
          } else {
            alert("Upload failed: " + (data.error || "Server issue"));
          }
        } catch (err) {
          console.error(err);
          alert("Failed to upload " + file.name);
        }
      };
      reader.readAsDataURL(file);
    }
    setUploadLoading(false);
  };

  const removeFile = (index: number) => {
    setUploadedFiles(uploadedFiles.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!title.trim() || !description.trim() || !location.trim() || !categoryId) {
      setFormError("Please fill out all required fields: Title, Category, Description and Location.");
      return;
    }

    setFormLoading(true);

    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          categoryId,
          priority,
          description,
          location,
          address,
          files: uploadedFiles
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to lodge grievance.");
      } else {
        setFormSuccess(`Grievance submitted successfully under reference ${data.id}!`);
        
        // Trigger redirect after a short visual delay
        setTimeout(() => {
          onSetTrackId(data.id);
          onNavigate("track");
        }, 1800);
      }
    } catch (err) {
      setFormError("Server communications failed during grievance submission.");
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Lodge a New Grievance</h1>
        <p className="text-sm text-slate-500 mt-1">Submit your public complaint. Our AI-advisor can assist in departments matching.</p>
      </div>

      {formSuccess && (
        <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl border border-emerald-100 flex items-center gap-3 animate-bounce">
          <CheckCircle className="w-5 h-5 text-emerald-600" />
          <span className="font-semibold text-sm">{formSuccess}</span>
        </div>
      )}

      {formError && (
        <div className="p-4 bg-red-50 text-red-800 rounded-2xl border border-red-100 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <span className="font-semibold text-sm">{formError}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Main Form Workspace (8 Cols) */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 sm:p-8 space-y-6">
          
          {/* Complaint Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Complaint Title *</label>
            <input 
              id="submit_input_title"
              type="text" 
              placeholder="e.g. Broken water mains flooding Sidewalk" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800 transition-all"
            />
          </div>

          {/* Title & Description triggering block */}
          <div className="grid sm:grid-cols-2 gap-4">
            
            {/* Category selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Department Category *</label>
              <select
                id="submit_select_category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800 transition-all"
              >
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Priority selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Urgency Priority *</label>
              <select
                id="submit_select_priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800 transition-all"
              >
                <option value="low">Low (Routine Upkeep)</option>
                <option value="medium">Medium (Standard Interference)</option>
                <option value="high">High (Disruptions & Safety hazards)</option>
                <option value="urgent">Urgent (Immediate Infrastructure Hazards)</option>
              </select>
            </div>

          </div>

          {/* Description */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Detailed Description *</label>
              <button
                type="button"
                onClick={triggerAIConsultation}
                disabled={aiLoading}
                className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1 bg-blue-50 px-2.5 py-1 rounded-lg hover:bg-blue-100/80 transition-all disabled:opacity-50"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
                    AI Category Suggest
                  </>
                )}
              </button>
            </div>
            <textarea
              id="submit_input_description"
              rows={5}
              placeholder="Provide a complete description of the civic problem. Mention severity, buzzer transformer sounds, toxic chemicals, approximate sizing, etc."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all leading-relaxed"
            />
          </div>

          {/* Location details */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Grievance Coordinates / Landmark *</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                <input 
                  id="submit_input_location"
                  type="text" 
                  placeholder="e.g. Sidewalk opposite Central Library" 
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Street Address (Residency)</label>
              <input 
                id="submit_input_address"
                type="text" 
                placeholder="e.g. 104 Library Boulevard, Sector 4B" 
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800 transition-all"
              />
            </div>
          </div>

          {/* File Upload Zone with drag-and-drop & manual selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">Document Evidence & Photo Uploads</label>
            
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleFileDrop}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                isDragging 
                  ? "border-blue-500 bg-blue-50/50" 
                  : "border-slate-200 hover:border-blue-500 hover:bg-slate-50/30"
              }`}
            >
              <input 
                id="submit_input_file"
                type="file" 
                multiple 
                onChange={handleManualFile} 
                className="hidden" 
              />
              <label htmlFor="submit_input_file" className="cursor-pointer space-y-3 block">
                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center mx-auto text-slate-400">
                  <FileUp className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Drag and Drop files here, or <span className="text-blue-600">click to browse</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Supports Images (.jpg, .png) & PDFs up to 10MB</p>
                </div>
              </label>
            </div>

            {/* Display list/previews of uploaded files */}
            {uploadedFiles.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4">
                {uploadedFiles.map((file, idx) => {
                  const isImg = file.type.startsWith("image/");
                  return (
                    <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-between relative group shadow-sm">
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="absolute top-2 right-2 p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex-1 flex flex-col justify-center items-center py-4">
                        {isImg ? (
                          <img 
                            src={file.url} 
                            alt={file.name} 
                            className="w-16 h-16 object-cover rounded-lg mb-2"
                          />
                        ) : (
                          <FileText className="w-12 h-12 text-slate-400 mb-2" />
                        )}
                        <span className="text-[10px] font-bold text-slate-700 truncate w-full text-center px-2">{file.name}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="px-5 py-3 text-xs font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-xl transition-all"
            >
              Cancel
            </button>
            <button
              id="submit_btn_save"
              type="submit"
              disabled={formLoading}
              className="px-6 py-3 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-lg shadow-blue-500/15 hover:shadow-blue-500/25 disabled:opacity-50 flex items-center gap-1.5"
            >
              {formLoading ? "Recording Grievance..." : "File Complaint & Autoresolve"}
            </button>
          </div>

        </form>

        {/* Right Side: AI Insight advisor module (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          {aiLoading && (
            <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-lg shadow-blue-500/5 flex flex-col items-center justify-center space-y-4 animate-pulse">
              <Sparkles className="w-8 h-8 text-blue-500 animate-spin" />
              <p className="text-sm font-bold text-slate-800 text-center">Gemini AI is parsing details...</p>
              <p className="text-xs text-slate-400 text-center">Analyzing severity, department, and SLA urgency level.</p>
            </div>
          )}

          {aiSuggestion && (
            <div className="bg-gradient-to-br from-indigo-900 via-blue-950 to-slate-950 p-6 rounded-3xl border border-indigo-800 text-white shadow-xl relative overflow-hidden space-y-4 animate-fade-in">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full filter blur-2xl" />
              
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400 fill-amber-400 animate-pulse" />
                <h4 className="font-bold text-sm tracking-wider uppercase text-blue-400">Gemini AI Insight Advisor</h4>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-indigo-300 block mb-1">PROPOSED DEPARTMENT</span>
                  <div className="font-bold text-sm text-white">
                    {categories.find(c => c.id === aiSuggestion.categoryId)?.name || "Others (Default)"}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-indigo-300 block mb-1">RECOMMENDED URGENCY</span>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-white/10 border border-white/20 uppercase text-amber-300">
                      {aiSuggestion.priority}
                    </span>
                  </div>
                </div>

                <div className="border-t border-white/10 pt-3">
                  <span className="text-[10px] uppercase font-bold text-indigo-300 block mb-1">AI EXPLANATION ANALYSIS</span>
                  <p className="text-indigo-100 font-medium leading-relaxed">{aiSuggestion.reasoning}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={applyAISuggestion}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all shadow-md mt-4 block text-center"
              >
                Auto-Fill Suggested Category & Priority
              </button>
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200/50 rounded-3xl p-6 text-xs text-slate-500 space-y-3.5">
            <h5 className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">Guidelines for submission</h5>
            <p className="leading-relaxed">
              1. **Be Precise**: Providing specific landmarks and details helps physical crews localize the water pipe, pothole, or cable line.
            </p>
            <p className="leading-relaxed">
              2. **Add Photos**: Visually certified uploads expedite first-review approvals from 24 hours down to minutes.
            </p>
            <p className="leading-relaxed">
              3. **Privacy**: Complainant details are securely concealed from third-party lookup indexes and handled safely.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
