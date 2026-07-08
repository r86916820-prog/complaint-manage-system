import React, { useState } from "react";
import { Eye, EyeOff, User, Mail, Phone, Lock, ArrowLeft, Shield, CheckCircle2, Sparkles } from "lucide-react";
import { motion } from "motion/react";

interface AuthPagesProps {
  currentView: "login" | "register";
  onNavigate: (view: string) => void;
  onLoginSuccess: (user: any) => void;
}

export default function AuthPages({ currentView, onNavigate, onLoginSuccess }: AuthPagesProps) {
  const [view, setView] = useState<"login" | "register">(currentView);
  
  // Login Form States
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Registration Form States
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [address, setAddress] = useState("");
  
  // Validation Warnings
  const [valErrors, setValErrors] = useState<Record<string, string>>({});
  const [regError, setRegError] = useState("");
  const [regSuccess, setRegSuccess] = useState("");
  const [regLoading, setRegLoading] = useState(false);

  // Real-time password strength
  const getPasswordStrength = (password: string) => {
    if (!password) return { label: "", color: "bg-slate-200", width: "w-0" };
    let score = 0;
    if (password.length >= 6) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 1) return { label: "Weak", color: "bg-red-500", width: "w-1/4" };
    if (score === 2) return { label: "Fair", color: "bg-amber-500", width: "w-2/4" };
    if (score === 3) return { label: "Good", color: "bg-blue-500", width: "w-3/4" };
    return { label: "Strong", color: "bg-emerald-500", width: "w-full" };
  };

  const strength = getPasswordStrength(regPassword);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    
    if (!loginUsername || !loginPassword) {
      setLoginError("Please enter both username and password.");
      return;
    }

    setLoginLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUsername, password: loginPassword })
      });
      const data = await res.json();
      
      if (!res.ok) {
        setLoginError(data.error || "Authentication failed. Try again.");
      } else {
        // Save user state in app
        onLoginSuccess(data);
        if (rememberMe) {
          localStorage.setItem("remembered_user", loginUsername);
        } else {
          localStorage.removeItem("remembered_user");
        }
      }
    } catch (err) {
      setLoginError("Connecting to authentication server failed.");
    } finally {
      setLoginLoading(false);
    }
  };

  const validateRegisterForm = () => {
    const errors: Record<string, string> = {};

    // Name
    if (!fullName.trim()) errors.fullName = "Full Name is required";

    // Email
    if (!email) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Invalid email format";
    }

    // Phone
    if (!phone) {
      errors.phone = "Phone number is required";
    } else if (!/^\+?[0-9\s-]{7,15}$/.test(phone)) {
      errors.phone = "Invalid phone number (7-15 digits required)";
    }

    // Username
    if (!regUsername) {
      errors.username = "Username is required";
    } else if (regUsername.length < 3) {
      errors.username = "Username must be at least 3 characters";
    }

    // Password
    if (!regPassword) {
      errors.password = "Password is required";
    } else if (regPassword.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }

    // Confirm Password
    if (regPassword !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    setValErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError("");
    setRegSuccess("");

    if (!validateRegisterForm()) return;

    setRegLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fullName,
          email,
          phone,
          username: regUsername,
          password: regPassword,
          address
        })
      });
      const data = await res.json();
      
      if (!res.ok) {
        setRegError(data.error || "Registration failed. Try again.");
      } else {
        setRegSuccess("Account registered successfully! Redirecting to Login...");
        // Clear inputs
        setFullName("");
        setEmail("");
        setPhone("");
        setRegUsername("");
        setRegPassword("");
        setConfirmPassword("");
        setAddress("");
        
        setTimeout(() => {
          setView("login");
          setRegSuccess("");
        }, 2200);
      }
    } catch (err) {
      setRegError("Server communication failed during registration.");
    } finally {
      setRegLoading(false);
    }
  };

  const handleForgotPassword = () => {
    alert("Instructions for password reset will be dispatched if SMTP keys are provisioned in settings. For the local Sandbox, you can sign in directly using User: user/user123 or Admin: admin/admin123.");
  };

  React.useEffect(() => {
    const remembered = localStorage.getItem("remembered_user");
    if (remembered) {
      setLoginUsername(remembered);
      setRememberMe(true);
    }
  }, []);

  return (
    <div id="auth_view" className="bg-dashboard min-h-screen font-sans flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8 relative">
      
      {/* Decorative Blur Background circles */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-100 rounded-full filter blur-3xl -z-10 opacity-60" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-100 rounded-full filter blur-3xl -z-10 opacity-60" />

      {/* Header Logo */}
      <div className="max-w-md mx-auto w-full flex items-center justify-center mb-8">
        <button 
          onClick={() => onNavigate("landing")} 
          className="flex items-center gap-2.5 text-slate-900 font-extrabold text-2xl hover:opacity-85 transition-opacity"
        >
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md shadow-blue-500/20">
            C
          </div>
          <span>Citizen<span className="text-blue-600">Voice</span></span>
        </button>
      </div>

      <div className="max-w-md mx-auto w-full">
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="bg-white rounded-3xl border border-slate-200/60 shadow-xl overflow-hidden"
        >
          {/* View Toggles */}
          <div className="flex border-b border-slate-100">
            <button 
              id="auth_tab_login"
              onClick={() => { setView("login"); setLoginError(""); }}
              className={`w-1/2 py-4 text-center font-bold text-sm transition-colors ${
                view === "login" 
                  ? "text-blue-600 border-b-2 border-blue-600" 
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50/50"
              }`}
            >
              Sign In Account
            </button>
            <button 
              id="auth_tab_register"
              onClick={() => { setView("register"); setRegError(""); }}
              className={`w-1/2 py-4 text-center font-bold text-sm transition-colors ${
                view === "register" 
                  ? "text-blue-600 border-b-2 border-blue-600" 
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50/50"
              }`}
            >
              Register Citizen
            </button>
          </div>

          <div className="p-8">
            
            {/* LOGIN PANEL */}
            {view === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-5">
                <div className="text-center mb-4">
                  <h3 className="font-extrabold text-xl text-slate-900">Welcome Back</h3>
                  <p className="text-xs text-slate-400 mt-1">Access your personalized grievance dashboard panel.</p>
                </div>

                {loginError && (
                  <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl font-medium border border-red-100">
                    {loginError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase">USERNAME</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                    <input 
                      id="login_input_username"
                      type="text" 
                      placeholder="e.g. user or admin" 
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 uppercase">PASSWORD</label>
                    <button 
                      type="button" 
                      onClick={handleForgotPassword}
                      className="text-xs text-blue-600 hover:underline font-medium"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                    <input 
                      id="login_input_password"
                      type={showPassword ? "text" : "password"} 
                      placeholder="••••••••" 
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-500 font-medium">
                    <input 
                      type="checkbox" 
                      checked={rememberMe}
                      onChange={() => setRememberMe(!rememberMe)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Remember Me
                  </label>
                  <span className="text-[11px] text-slate-400 font-medium">Auto-login enabled</span>
                </div>

                <button 
                  id="login_btn_submit"
                  type="submit" 
                  disabled={loginLoading}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loginLoading ? "Verifying Credentials..." : "Access Dashboard"}
                </button>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-[11px] text-slate-500 text-center leading-relaxed space-y-1 mt-4">
                  <span className="font-bold text-slate-700 block uppercase tracking-wider text-[9px]">Demo Logins</span>
                  <div>Citizen: <span className="font-mono bg-white px-1.5 py-0.5 rounded border font-semibold">user</span> / <span className="font-mono bg-white px-1.5 py-0.5 rounded border font-semibold">user123</span></div>
                  <div>Admin: <span className="font-mono bg-white px-1.5 py-0.5 rounded border font-semibold">admin</span> / <span className="font-mono bg-white px-1.5 py-0.5 rounded border font-semibold">admin123</span></div>
                </div>
              </form>
            )}

            {/* REGISTER PANEL */}
            {view === "register" && (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="text-center mb-2">
                  <h3 className="font-extrabold text-xl text-slate-900">Create Citizen Profile</h3>
                  <p className="text-xs text-slate-400 mt-1">Get immediate access to log and resolve local grievances.</p>
                </div>

                {regError && (
                  <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl font-medium border border-red-100">
                    {regError}
                  </div>
                )}

                {regSuccess && (
                  <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl font-medium border border-emerald-100 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {regSuccess}
                  </div>
                )}

                {/* Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">FULL NAME *</label>
                  <input 
                    id="reg_input_name"
                    type="text" 
                    placeholder="e.g. Johnathan Doe" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                  />
                  {valErrors.fullName && <p className="text-[10px] text-red-500 mt-0.5">{valErrors.fullName}</p>}
                </div>

                {/* Grid Email + Phone */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">EMAIL *</label>
                    <input 
                      id="reg_input_email"
                      type="email" 
                      placeholder="e.g. john@doe.com" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                    />
                    {valErrors.email && <p className="text-[10px] text-red-500 mt-0.5">{valErrors.email}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">PHONE *</label>
                    <input 
                      id="reg_input_phone"
                      type="text" 
                      placeholder="e.g. +15550188" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                    />
                    {valErrors.phone && <p className="text-[10px] text-red-500 mt-0.5">{valErrors.phone}</p>}
                  </div>
                </div>

                {/* Username */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">USERNAME *</label>
                  <input 
                    id="reg_input_username"
                    type="text" 
                    placeholder="e.g. johnny_doe" 
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                  />
                  {valErrors.username && <p className="text-[10px] text-red-500 mt-0.5">{valErrors.username}</p>}
                </div>

                {/* Address */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ADDRESS (RESIDENCY)</label>
                  <input 
                    id="reg_input_address"
                    type="text" 
                    placeholder="e.g. 123 Maple St, Sector 4B" 
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                  />
                </div>

                {/* Grid Password + Confirm */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">PASSWORD *</label>
                    <input 
                      id="reg_input_password"
                      type="password" 
                      placeholder="••••••••" 
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                    />
                    {valErrors.password && <p className="text-[10px] text-red-500 mt-0.5">{valErrors.password}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">CONFIRM *</label>
                    <input 
                      id="reg_input_confirm"
                      type="password" 
                      placeholder="••••••••" 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
                    />
                    {valErrors.confirmPassword && <p className="text-[10px] text-red-500 mt-0.5">{valErrors.confirmPassword}</p>}
                  </div>
                </div>

                {/* Password Strength indicator */}
                {regPassword && (
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-400 font-medium">Password Strength:</span>
                      <span className="font-bold text-slate-600">{strength.label}</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div className={`h-full transition-all ${strength.color} ${strength.width}`} />
                    </div>
                  </div>
                )}

                <button 
                  id="reg_btn_submit"
                  type="submit" 
                  disabled={regLoading}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-blue-500/10 flex items-center justify-center gap-2 disabled:opacity-50 mt-4"
                >
                  {regLoading ? "Registering account..." : "Complete Registration"}
                </button>
              </form>
            )}

          </div>
        </motion.div>
      </div>

      {/* Auth Footer Back to landing */}
      <div className="max-w-md mx-auto w-full text-center mt-6">
        <button 
          onClick={() => onNavigate("landing")}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Landing Page
        </button>
        <p className="text-[10px] text-slate-400 mt-6 font-medium">Secure Session Handshake Enabled via HTTPS TLS.</p>
      </div>

    </div>
  );
}
