import React, { useState } from "react";
import { 
  ArrowRight, CheckCircle2, Shield, Search, Milestone, Droplet, Zap, Wifi, 
  Trash2, GraduationCap, HelpCircle, Mail, Phone, MapPin, Sparkles, Activity, Clock
} from "lucide-react";
import { motion } from "motion/react";

interface LandingPageProps {
  onNavigate: (view: string) => void;
  onSetTrackId: (id: string) => void;
}

export default function LandingPage({ onNavigate, onSetTrackId }: LandingPageProps) {
  const [trackId, setTrackId] = useState("");
  const [trackContact, setTrackContact] = useState("");
  const [trackError, setTrackError] = useState("");
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackResult, setTrackResult] = useState<any>(null);

  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const stats = [
    { value: "98.4%", label: "Resolution Rate", desc: "Citizen complaints resolved within SLA" },
    { value: "24 Hrs", label: "Average Response", desc: "Acreedited first response time" },
    { value: "45,000+", label: "Complaints Addressed", desc: "Grievances logged & solved" },
    { value: "10+", label: "Departments", desc: "Coordinated municipal wings" }
  ];

  const features = [
    {
      icon: <Sparkles className="w-6 h-6 text-blue-600" />,
      title: "AI Suggestion Engine",
      description: "Our Gemini-powered assistant automatically categorizes and detects priority, routing complaints to correct municipal squads."
    },
    {
      icon: <Activity className="w-6 h-6 text-emerald-600" />,
      title: "Real-Time Tracking",
      description: "Track status milestones instantly through transparent workflow timelines from Submission up to Resolution."
    },
    {
      icon: <Shield className="w-6 h-6 text-indigo-600" />,
      title: "Secure Verification",
      description: "Your files, contacts, and logs are fortified. Secure role-based control preserves civic privacy."
    },
    {
      icon: <Clock className="w-6 h-6 text-amber-600" />,
      title: "SLA Escalate Alerts",
      description: "Automated deadlines alert officers for high-priority complaints, ensuring quick civic accountability."
    }
  ];

  const categories = [
    { icon: <Milestone className="w-5 h-5 text-blue-600" />, name: "Roads & Sidewalks", desc: "Potholes & light poles" },
    { icon: <Droplet className="w-5 h-5 text-cyan-500" />, name: "Water & Plumbing", desc: "Burst pipes & drainage" },
    { icon: <Zap className="w-5 h-5 text-amber-500" />, name: "Power Grid", desc: "High voltage & electricity" },
    { icon: <Wifi className="w-5 h-5 text-indigo-500" />, name: "Telecom & Net", desc: "Fiber damage & drops" },
    { icon: <Trash2 className="w-5 h-5 text-emerald-500" />, name: "Waste Management", desc: "Illegal dump & garbage" },
    { icon: <GraduationCap className="w-5 h-5 text-purple-500" />, name: "Public Education", desc: "School buildings & meals" }
  ];

  const faqItems = [
    {
      question: "How do I submit a complaint?",
      answer: "Create a free account, go to the Submit Complaint page, fill out the form, upload any photos or files, and submit. Our AI suggestions can even assist in categorizing and rating the priority of your grievance."
    },
    {
      question: "Can I track my complaint without logging in?",
      answer: "Yes! Use the Quick Track widget on the home page. Just input your unique Complaint ID (e.g., CMP-2026-000001) along with your registered email or phone to view the status timeline."
    },
    {
      question: "How are complaint priorities assigned?",
      answer: "We use a combination of automated AI priority assessment and administrative audit. Urgent safety hazards (like exposed live wires or chemical spills) are designated as 'Urgent' or 'High' priority and solved on expedited SLAs."
    },
    {
      question: "What is the resolution timeline?",
      answer: "Standard complaints are processed under a 72-hour review period. Urgent issues are flagged for emergency dispatch, with most issues being routed to field squads within 4 hours."
    }
  ];

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackId.trim()) {
      setTrackError("Complaint ID is required");
      return;
    }
    setTrackError("");
    setTrackLoading(true);
    setTrackResult(null);

    try {
      let url = `/api/complaints/track?id=${encodeURIComponent(trackId)}`;
      if (trackContact.trim()) {
        url += `&contact=${encodeURIComponent(trackContact)}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) {
        setTrackError(data.error || "Complaint ID not found or details mismatch.");
      } else {
        setTrackResult(data);
      }
    } catch (err) {
      setTrackError("Network error. Please try again.");
    } finally {
      setTrackLoading(false);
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

  return (
    <div id="home_view" className="bg-dashboard min-h-screen font-sans text-slate-800">
      
      {/* Floating Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onNavigate("landing")}>
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md shadow-blue-500/20">
              C
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900">
              Citizen<span className="text-blue-600">Voice</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 font-medium text-slate-600">
            <a href="#features" className="hover:text-blue-600 transition-colors">Features</a>
            <a href="#departments" className="hover:text-blue-600 transition-colors">Departments</a>
            <a href="#track" className="hover:text-blue-600 transition-colors">Track Grievance</a>
            <a href="#faq" className="hover:text-blue-600 transition-colors">Help & FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            <button 
              id="landing_btn_login"
              onClick={() => onNavigate("login")} 
              className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-blue-600 transition-colors"
            >
              Sign In
            </button>
            <button 
              id="landing_btn_register"
              onClick={() => onNavigate("register")} 
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-xl shadow-lg shadow-blue-500/20 hover:bg-blue-700 hover:shadow-blue-500/30 transition-all transform hover:-translate-y-0.5"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-24 md:pt-20 md:pb-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            
            {/* Hero Left Content */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-full">
                <Sparkles className="w-3.5 h-3.5" /> Empowering Public Accountability
              </div>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-950 leading-tight">
                Modern Civic <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-700">
                  Grievance & Audit
                </span> <br />
                System
              </h1>
              
              <p className="text-lg text-slate-600 max-w-xl mx-auto lg:mx-0">
                Lodge civic complaints, utilize automated Gemini AI category and priority suggestion, and follow resolutions in real-time through transparent government tracking.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <button 
                  id="hero_btn_submit"
                  onClick={() => onNavigate("login")} 
                  className="w-full sm:w-auto px-8 py-4 bg-blue-600 text-white font-semibold rounded-xl shadow-xl shadow-blue-500/20 hover:bg-blue-700 hover:shadow-blue-500/30 hover:scale-102 transition-all flex items-center justify-center gap-2"
                >
                  Submit a Complaint <ArrowRight className="w-5 h-5" />
                </button>
                <a 
                  href="#track" 
                  className="w-full sm:w-auto px-8 py-4 bg-white text-slate-800 font-semibold rounded-xl shadow-md border border-slate-200/60 hover:bg-slate-50 hover:scale-102 transition-all flex items-center justify-center gap-2"
                >
                  Quick Tracking
                </a>
              </div>
            </div>

            {/* Hero Right Widget (Interactive Live Tracking) */}
            <div id="track" className="lg:col-span-5">
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="bg-white rounded-3xl border border-slate-200/60 shadow-xl p-6 sm:p-8 relative"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full filter blur-3xl -z-10" />
                
                <h3 className="font-bold text-xl text-slate-900 mb-2">Grievance Quick Tracker</h3>
                <p className="text-sm text-slate-500 mb-6">Track any complaint ID instantly with your registered verification details.</p>

                <form onSubmit={handleTrack} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">COMPLAINT ID *</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                      <input 
                        id="track_input_id"
                        type="text" 
                        placeholder="e.g. CMP-2026-000001" 
                        value={trackId}
                        onChange={(e) => setTrackId(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">EMAIL / PHONE (OPTIONAL VERIFICATION)</label>
                    <input 
                      id="track_input_contact"
                      type="text" 
                      placeholder="e.g. john@doe.com or +1555..." 
                      value={trackContact}
                      onChange={(e) => setTrackContact(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                    />
                  </div>

                  {trackError && (
                    <div className="p-3 bg-red-50 text-red-700 text-xs rounded-lg font-medium">
                      {trackError}
                    </div>
                  )}

                  <button 
                    id="track_btn_submit"
                    type="submit" 
                    disabled={trackLoading}
                    className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-sm transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {trackLoading ? "Searching..." : "Fetch Status Details"}
                  </button>
                </form>

                {/* Tracking Response Panel */}
                {trackResult && (
                  <div className="mt-6 p-5 bg-slate-50/80 border border-slate-100 rounded-2xl space-y-4 text-sm animate-fade-in">
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-xs text-blue-600 font-bold">{trackResult.id}</span>
                      {getStatusBadge(trackResult.currentStatus)}
                    </div>
                    
                    <div>
                      <h4 className="font-bold text-slate-800">{trackResult.title}</h4>
                      <div className="flex gap-2 items-center mt-1">
                        <span className="text-xs text-slate-500 font-medium">Category: {trackResult.categoryName}</span>
                        <span className="text-xs text-slate-300">•</span>
                        <span className="text-xs text-slate-500 font-medium">Priority: <span className="font-bold uppercase text-[10px] tracking-wider text-amber-700">{trackResult.priority}</span></span>
                      </div>
                    </div>

                    <div className="border-t border-slate-200/50 pt-3 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Complainant:</span>
                        <span className="font-semibold text-slate-700">{trackResult.ownerName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Lodge Date:</span>
                        <span className="font-semibold text-slate-700">{new Date(trackResult.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Assigned Officer:</span>
                        <span className="font-semibold text-slate-700">{trackResult.assignedOfficer || "Awaiting assignment"}</span>
                      </div>
                      {trackResult.adminRemarks && (
                        <div className="bg-white p-2.5 rounded-lg border border-slate-200/40 mt-2">
                          <span className="font-bold text-slate-500 block mb-1 text-[10px] uppercase">Official Remarks</span>
                          <p className="text-slate-600 font-medium leading-relaxed">{trackResult.adminRemarks}</p>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        onSetTrackId(trackResult.id);
                        onNavigate("track_public");
                      }}
                      className="w-full mt-2 py-2 text-center text-xs text-blue-600 font-semibold bg-blue-50 rounded-lg hover:bg-blue-100 transition-all block"
                    >
                      View Full Details Timeline
                    </button>
                  </div>
                )}

              </motion.div>
            </div>

          </div>
        </div>
      </section>

      {/* Feature Section */}
      <section id="features" className="py-20 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
              Enterprise Grievance Management
            </h2>
            <p className="text-slate-500 text-lg">
              Designed as a modern civic SaaS utility, we combine deep data transparency, AI, and workflow automation.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feat, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-md hover:scale-101 transition-all duration-300">
                <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center mb-5">
                  {feat.icon}
                </div>
                <h4 className="font-bold text-lg text-slate-900 mb-2">{feat.title}</h4>
                <p className="text-sm text-slate-500 leading-relaxed">{feat.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Department Section */}
      <section id="departments" className="py-20 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Supported Municipal Divisions
            </h2>
            <p className="text-slate-500">
              Our automated systems route issues across coordinates and specialized teams.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat, idx) => (
              <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200/40 shadow-sm flex items-start gap-4">
                <div className="p-3 bg-blue-50 rounded-xl flex-shrink-0">
                  {cat.icon}
                </div>
                <div>
                  <h5 className="font-bold text-slate-900">{cat.name}</h5>
                  <p className="text-xs text-slate-500 mt-1">{cat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-16 bg-blue-900 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full filter blur-3xl" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {stats.map((stat, idx) => (
              <div key={idx} className="space-y-2">
                <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-blue-400">
                  {stat.value}
                </div>
                <div className="font-semibold text-lg">{stat.label}</div>
                <div className="text-xs text-blue-200/70">{stat.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 space-y-3">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-slate-500">
              Everything you need to know about civic lodging, SLAs, and accountability.
            </p>
          </div>

          <div className="space-y-4">
            {faqItems.map((faq, idx) => (
              <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden transition-all duration-300">
                <button
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                  className="w-full p-5 text-left font-semibold text-slate-800 flex justify-between items-center hover:bg-slate-50 transition-colors"
                >
                  <span>{faq.question}</span>
                  <span className="text-blue-600 font-bold text-xl">{activeFaq === idx ? "−" : "+"}</span>
                </button>
                {activeFaq === idx && (
                  <div className="p-5 pt-0 text-sm text-slate-500 border-t border-slate-100 bg-slate-50/30 leading-relaxed">
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-12 gap-8 mb-8">
          
          <div className="md:col-span-4 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                C
              </div>
              <span className="font-bold text-white text-lg tracking-tight">
                Citizen<span className="text-blue-500">Voice</span>
              </span>
            </div>
            <p className="text-xs leading-relaxed max-w-sm">
              An enterprise-grade platform dedicated to bridging local municipalities and public grievances with the utmost security, AI intelligence, and civic efficiency.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h6 className="text-xs font-semibold text-white tracking-wider uppercase">Contact Channels</h6>
            <ul className="text-xs space-y-2.5">
              <li className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-blue-500" /> +1 (555) 019-9000</li>
              <li className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-blue-500" /> support@citizenvoice.org</li>
              <li className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-blue-500" /> 101 Town Hall Plaza, City Centre</li>
            </ul>
          </div>

          <div className="md:col-span-5 space-y-3">
            <h6 className="text-xs font-semibold text-white tracking-wider uppercase">Administrative Portal</h6>
            <p className="text-xs leading-relaxed">
              Assigned municipal directors, desk officers, and supervisors can sign in through our dedicated dashboard portals to resolve assignments.
            </p>
            <button
              onClick={() => onNavigate("login")}
              className="mt-2 text-xs text-blue-400 font-bold hover:text-blue-300 transition-colors flex items-center gap-1"
            >
              Access Officer Admin Portal <ArrowRight className="w-3 h-3" />
            </button>
          </div>

        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row justify-between items-center text-[11px] text-slate-500">
          <p>© 2026 CitizenVoice Inc. All rights reserved.</p>
          <div className="flex gap-4 mt-4 sm:mt-0">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">SLA Guidelines</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
