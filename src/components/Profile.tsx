import React, { useState } from "react";
import { User, Mail, Phone, MapPin, Key, Camera, CheckCircle, AlertCircle, Sparkles } from "lucide-react";
import { User as UserType } from "../types";

interface ProfileProps {
  user: UserType;
  onUpdateUser: (updatedUser: any) => void;
}

export default function Profile({ user, onUpdateUser }: ProfileProps) {
  // Profile states
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone || "");
  const [address, setAddress] = useState(user.address || "");
  const [photoUrl, setPhotoUrl] = useState(user.photoUrl || "");

  // Password states
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Control states
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  // Handle Profile Avatar Uplink
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: file.name,
              fileType: file.type,
              fileData: base64
            })
          });
          const data = await res.json();
          if (res.ok) {
            setPhotoUrl(data.fileUrl);
          } else {
            alert(data.error || "Failed to parse file.");
          }
        } catch (err) {
          console.error(err);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess("");

    if (!name.trim() || !email.trim()) {
      setProfileError("Full Name and Email are required fields.");
      return;
    }

    setProfileLoading(true);

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, address, photoUrl })
      });
      const data = await res.json();

      if (!res.ok) {
        setProfileError(data.error || "Profile update failed.");
      } else {
        setProfileSuccess("Demographics updated successfully!");
        onUpdateUser(data);
      }
    } catch (err) {
      setProfileError("Server communication failed.");
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!oldPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill out all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New Passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("New Password must be at least 6 characters.");
      return;
    }

    setPasswordLoading(true);

    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword })
      });
      const data = await res.json();

      if (!res.ok) {
        setPasswordError(data.error || "Could not modify password credentials.");
      } else {
        setPasswordSuccess("Secure passcode credentials changed successfully!");
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      setPasswordError("Failed to update credentials.");
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Citizen Identity Profile</h1>
        <p className="text-sm text-slate-500 mt-1">Manage contact demographics, home residence, and secure login credentials.</p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Hand: Avatar Card & Demographics Form (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          
          <form onSubmit={handleProfileSubmit} className="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 sm:p-8 space-y-6">
            <h3 className="font-extrabold text-slate-900 text-lg">Contact Demographics</h3>

            {profileSuccess && (
              <div className="p-3.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100 flex items-center gap-2 text-xs font-semibold">
                <CheckCircle className="w-4 h-4 text-emerald-600" /> {profileSuccess}
              </div>
            )}

            {profileError && (
              <div className="p-3.5 bg-red-50 text-red-800 rounded-xl border border-red-100 flex items-center gap-2 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 text-red-600" /> {profileError}
              </div>
            )}

            {/* Avatar upload center */}
            <div className="flex flex-col sm:flex-row items-center gap-5 pb-4 border-b border-slate-100">
              <div className="relative">
                <img 
                  src={photoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`} 
                  alt={name} 
                  className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shadow-inner"
                />
                <label className="absolute -bottom-1 -right-1 p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow cursor-pointer">
                  <Camera className="w-4 h-4" />
                  <input type="file" onChange={handlePhotoUpload} className="hidden" accept="image/*" />
                </label>
              </div>
              <div className="space-y-1 text-center sm:text-left">
                <h4 className="font-bold text-slate-800 text-sm">Upload custom photo</h4>
                <p className="text-[11px] text-slate-400">JPG or PNG up to 5MB. Highly recommended for field identity verification.</p>
              </div>
            </div>

            {/* Grid fields */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Full Name *</label>
                <div className="relative">
                  <User className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Email Address *</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Telephone contact</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="e.g. +1 555-0188"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Home Residency address</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="e.g. 104 Library Blvd, Sector 4B"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-semibold text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={profileLoading}
                className="px-5 py-3 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-md disabled:opacity-50"
              >
                {profileLoading ? "Saving details..." : "Save Demographics"}
              </button>
            </div>

          </form>

        </div>

        {/* Right Hand: Password Credentials (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          <form onSubmit={handlePasswordSubmit} className="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Key className="w-5 h-5 text-indigo-500" />
              <h3 className="font-extrabold text-slate-900 text-sm">Security & Access</h3>
            </div>

            {passwordSuccess && (
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100 text-[11px] font-semibold">
                {passwordSuccess}
              </div>
            )}

            {passwordError && (
              <div className="p-3 bg-red-50 text-red-800 rounded-xl border border-red-100 text-[11px] font-semibold">
                {passwordError}
              </div>
            )}

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">CURRENT PASSWORD</label>
                <input 
                  type="password" 
                  placeholder="••••••••"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none font-semibold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">NEW PASSWORD</label>
                <input 
                  type="password" 
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none font-semibold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">CONFIRM NEW PASSWORD</label>
                <input 
                  type="password" 
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none font-semibold"
                />
              </div>

              <button
                type="submit"
                disabled={passwordLoading}
                className="w-full py-3 text-xs font-bold text-white bg-slate-905 hover:bg-slate-800 rounded-xl transition-all shadow-md disabled:opacity-50 mt-2"
              >
                {passwordLoading ? "Updating credentials..." : "Change Passcode"}
              </button>
            </div>
          </form>

          <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 text-[11px] text-slate-400 leading-relaxed">
            <span className="font-bold text-slate-700 block mb-1">Session Protocol</span>
            Password revisions trigger automated security audits on our central activity ledger. Make sure to choose a strong mix of characters to keep local compliance scores high.
          </div>

        </div>

      </div>

    </div>
  );
}
