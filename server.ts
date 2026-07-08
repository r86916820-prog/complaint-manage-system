import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { db, User, Complaint, Category, Notification, Attachment } from "./server/db.js";
import { suggestComplaintClassification } from "./server/ai.js";

// Session Store (in-memory mapping of sessionToken to User)
const SESSIONS = new Map<string, User>();

async function startServer() {
  const app = express();
  const PORT = 3000;

  const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  // Middleware for parsing JSON and large file uploads (base64)
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Helper: Simple Cookie parser
  function parseCookies(cookieHeader: string | undefined): Record<string, string> {
    const cookies: Record<string, string> = {};
    if (!cookieHeader) return cookies;
    cookieHeader.split(";").forEach(cookie => {
      const parts = cookie.split("=");
      if (parts.length === 2) {
        cookies[parts[0].trim()] = parts[1].trim();
      }
    });
    return cookies;
  }

  // Helper: Retrieve active authenticated user from request
  function getAuthenticatedUser(req: express.Request): User | null {
    const cookies = parseCookies(req.headers.cookie);
    const sessionToken = cookies["session_token"];
    if (!sessionToken) return null;
    const user = SESSIONS.get(sessionToken);
    if (!user) return null;
    
    // Refresh user from DB to capture state changes (e.g. suspension or updates)
    const freshUser = db.users.getById(user.id);
    if (!freshUser || freshUser.status === "suspended") {
      SESSIONS.delete(sessionToken); // Session invalidated
      return null;
    }
    return freshUser;
  }

  // ----------------------------------------------------
  // AUTHENTICATION ENDPOINTS
  // ----------------------------------------------------

  // Register
  app.post("/api/auth/register", (req, res) => {
    try {
      const { name, email, phone, username, password, address } = req.body;

      if (!name || !email || !phone || !username || !password) {
        return res.status(400).json({ error: "All fields are required" });
      }

      // Check duplicates
      if (db.users.getByUsername(username)) {
        return res.status(400).json({ error: "Username is already taken" });
      }
      if (db.users.getByEmail(email)) {
        return res.status(400).json({ error: "Email is already registered" });
      }

      const passwordHash = crypto.createHash("sha256").update(password).digest("hex");
      
      const newUser = db.users.create({
        name,
        email,
        phone,
        username,
        passwordHash,
        address: address || "",
        photoUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
        status: "active",
        role: "user"
      });

      // Create welcome notification
      db.notifications.create(
        newUser.id,
        "Welcome to CitizenVoice!",
        "Thank you for registering. You can now submit and track complaints on our platform.",
        "system"
      );

      // Log activity
      db.activityLogs.create(newUser.id, "REGISTER", `User registered: ${username}`, req.ip);

      res.status(201).json({ message: "Registration successful" });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // Login (Universal - user and admin)
  app.post("/api/auth/login", (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      const user = db.users.getByUsername(username);
      if (!user) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      if (user.status === "suspended") {
        return res.status(403).json({ error: "Your account has been suspended. Please contact support." });
      }

      const inputHash = crypto.createHash("sha256").update(password).digest("hex");
      if (inputHash !== user.passwordHash) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      // Create session
      const token = crypto.randomBytes(32).toString("hex");
      SESSIONS.set(token, user);

      // Log activity
      db.activityLogs.create(user.id, "LOGIN", `Successful login as ${user.role}`, req.ip);

      res.setHeader("Set-Cookie", `session_token=${token}; Path=/; HttpOnly; SameSite=Strict`);
      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        username: user.username,
        address: user.address,
        photoUrl: user.photoUrl,
        status: user.status,
        role: user.role
      });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // Get current user details
  app.get("/api/auth/me", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      username: user.username,
      address: user.address,
      photoUrl: user.photoUrl,
      status: user.status,
      role: user.role
    });
  });

  // Logout
  app.post("/api/auth/logout", (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies["session_token"];
    if (token) {
      const user = SESSIONS.get(token);
      if (user) {
        db.activityLogs.create(user.id, "LOGOUT", `User logged out`, req.ip);
      }
      SESSIONS.delete(token);
    }
    res.setHeader("Set-Cookie", "session_token=; Path=/; HttpOnly; Expires=Thu, 01 Jan 1970 00:00:00 GMT");
    res.json({ message: "Logged out successfully" });
  });

  // ----------------------------------------------------
  // PROFILE MANAGEMENT
  // ----------------------------------------------------
  app.put("/api/profile/update", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    try {
      const { name, email, phone, address, photoUrl } = req.body;
      if (!name || !email || !phone) {
        return res.status(400).json({ error: "Name, email and phone are required" });
      }

      // Check unique email if changing
      if (email.toLowerCase() !== user.email.toLowerCase()) {
        const existing = db.users.getByEmail(email);
        if (existing && existing.id !== user.id) {
          return res.status(400).json({ error: "Email is already in use" });
        }
      }

      const updated = db.users.update(user.id, { name, email, phone, address, photoUrl });
      db.activityLogs.create(user.id, "UPDATE_PROFILE", `Updated profile information`, req.ip);

      res.json(updated);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.put("/api/profile/password", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: "Current and new password are required" });
      }

      const currentHash = crypto.createHash("sha256").update(currentPassword).digest("hex");
      if (currentHash !== user.passwordHash) {
        return res.status(400).json({ error: "Incorrect current password" });
      }

      const newHash = crypto.createHash("sha256").update(newPassword).digest("hex");
      db.users.update(user.id, { passwordHash: newHash });
      db.activityLogs.create(user.id, "CHANGE_PASSWORD", `Changed password`, req.ip);

      res.json({ message: "Password updated successfully" });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // ----------------------------------------------------
  // FILE UPLOAD SYSTEM
  // ----------------------------------------------------
  app.post("/api/upload", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    try {
      const { fileName, fileType, fileData } = req.body;
      if (!fileName || !fileType || !fileData) {
        return res.status(400).json({ error: "Filename, type, and data are required" });
      }

      // Safe clean filename
      const ext = path.extname(fileName) || "";
      const baseName = path.basename(fileName, ext).replace(/[^a-zA-Z0-9]/g, "_");
      const cleanFileName = `${Date.now()}_${baseName}${ext}`;
      const filePath = path.join(UPLOADS_DIR, cleanFileName);

      // Strip out base64 prefixes if present (e.g. "data:image/png;base64,")
      const base64Data = fileData.replace(/^data:.*,/, "");
      fs.writeFileSync(filePath, Buffer.from(base64Data, "base64"));

      const relativeUrl = `/uploads/${cleanFileName}`;
      res.json({ fileUrl: relativeUrl, fileName: cleanFileName });
    } catch (e) {
      console.error("Upload error:", e);
      res.status(500).json({ error: "Failed to write uploaded file" });
    }
  });

  // Serve static uploads
  app.use("/uploads", express.static(UPLOADS_DIR));

  // ----------------------------------------------------
  // CATEGORIES ENDPOINTS
  // ----------------------------------------------------
  app.get("/api/categories", (req, res) => {
    res.json(db.categories.getAll());
  });

  app.post("/api/categories", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user || user.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    const { name, description, iconName } = req.body;
    if (!name || !description) return res.status(400).json({ error: "Name and description are required" });

    const cat = db.categories.create(name, description, iconName || "HelpCircle");
    db.activityLogs.create(user.id, "CREATE_CATEGORY", `Created category: ${name}`, req.ip);
    res.status(201).json(cat);
  });

  app.put("/api/categories/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user || user.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    const { name, description, iconName } = req.body;
    const cat = db.categories.update(req.params.id, { name, description, iconName });
    if (!cat) return res.status(404).json({ error: "Category not found" });

    db.activityLogs.create(user.id, "UPDATE_CATEGORY", `Updated category: ${name}`, req.ip);
    res.json(cat);
  });

  app.delete("/api/categories/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user || user.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    if (req.params.id === "cat-10") {
      return res.status(400).json({ error: "Cannot delete the default 'Others' category" });
    }

    const success = db.categories.delete(req.params.id);
    if (!success) return res.status(404).json({ error: "Category not found" });

    db.activityLogs.create(user.id, "DELETE_CATEGORY", `Deleted category ID: ${req.params.id}`, req.ip);
    res.json({ message: "Category deleted" });
  });

  // ----------------------------------------------------
  // COMPLAINT CLASSIFICATION API (GEMINI)
  // ----------------------------------------------------
  app.post("/api/ai/classify", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    try {
      const { title, description } = req.body;
      if (!title || !description) {
        return res.status(400).json({ error: "Title and description are required for AI analysis" });
      }

      const suggestion = await suggestComplaintClassification(title, description);
      res.json(suggestion);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "AI classification failed" });
    }
  });

  // ----------------------------------------------------
  // COMPLAINTS ENDPOINTS
  // ----------------------------------------------------

  // Get joined complaints (handles role filtering)
  app.get("/api/complaints", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const allComplaints = db.complaints.getJoined();
    if (user.role === "admin") {
      res.json(allComplaints);
    } else {
      // Regular user sees only their own complaints
      const userComplaints = allComplaints.filter(c => c.userId === user.id);
      res.json(userComplaints);
    }
  });

  // Anonymous Tracking API (no auth required)
  app.get("/api/complaints/track", (req, res) => {
    const { id, contact } = req.query; // contact can be email or phone
    if (!id) {
      return res.status(400).json({ error: "Complaint ID is required" });
    }

    const complaint = db.complaints.getById(id as string);
    if (!complaint) {
      return res.status(404).json({ error: "No complaint found with that ID" });
    }

    // Resolve owner
    const owner = db.users.getById(complaint.userId);
    if (!owner) {
      return res.status(404).json({ error: "Owner account missing" });
    }

    // Secure verification check (verify the user's email or phone if requested as second track parameter)
    if (contact) {
      const cleanContact = (contact as string).toLowerCase().trim();
      const matchEmail = owner.email.toLowerCase().trim() === cleanContact;
      const matchPhone = owner.phone.replace(/[^0-9+]/g, "") === cleanContact.replace(/[^0-9+]/g, "");
      if (!matchEmail && !matchPhone) {
        return res.status(403).json({ error: "Authentication details do not match the owner of this complaint" });
      }
    }

    const category = db.categories.getById(complaint.categoryId);
    const attachments = db.attachments.getByComplaintId(complaint.id);

    res.json({
      ...complaint,
      categoryName: category?.name || "Others",
      categoryIcon: category?.iconName || "HelpCircle",
      attachments: attachments.map(a => ({ fileName: a.fileName, fileUrl: a.fileUrl, fileType: a.fileType })),
      ownerName: owner.name,
      ownerEmail: owner.email
    });
  });

  // Submit Complaint
  app.post("/api/complaints", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    try {
      const { title, categoryId, priority, description, location, address, files } = req.body;

      if (!title || !categoryId || !priority || !description || !location) {
        return res.status(400).json({ error: "Title, Category, Priority, Description and Location are required" });
      }

      // Build complaint
      const newComplaint = db.complaints.create({
        userId: user.id,
        title,
        categoryId,
        priority,
        description,
        location,
        address: address || "",
      });

      // Handle attachments if provided
      if (files && Array.isArray(files)) {
        for (const file of files) {
          db.attachments.create(newComplaint.id, file.name, file.type, file.url, user.id);
        }
      }

      // Log activity
      db.activityLogs.create(user.id, "SUBMIT_COMPLAINT", `Submitted complaint: ${newComplaint.id}`, req.ip);

      // Create confirmation notification
      db.notifications.create(
        user.id,
        "Grievance Lodged Successfully",
        `Your complaint ${newComplaint.id} has been registered under "${db.categories.getById(categoryId)?.name || "Others"}". We will review it shortly.`,
        "complaint_update",
        newComplaint.id
      );

      res.status(201).json(newComplaint);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // Update Complaint Status & remarks (Admin only)
  app.put("/api/complaints/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user || user.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    try {
      const { currentStatus, assignedOfficer, adminRemarks } = req.body;
      const complaintId = req.params.id;

      const complaint = db.complaints.getById(complaintId);
      if (!complaint) return res.status(404).json({ error: "Complaint not found" });

      const oldStatus = complaint.currentStatus;
      const updated = db.complaints.update(complaintId, { currentStatus, assignedOfficer, adminRemarks });

      if (!updated) return res.status(400).json({ error: "Update failed" });

      // If status changed, notify the complainant
      if (currentStatus !== oldStatus) {
        const statusLabels: Record<string, string> = {
          submitted: "Submitted",
          under_review: "Under Review",
          assigned: "Assigned",
          in_progress: "In Progress",
          resolved: "Resolved",
          closed: "Closed",
          rejected: "Rejected"
        };
        db.notifications.create(
          complaint.userId,
          "Complaint Status Updated",
          `Complaint ${complaintId} status has changed from "${statusLabels[oldStatus] || oldStatus}" to "${statusLabels[currentStatus] || currentStatus}". Remarks: ${adminRemarks || "None."}`,
          "complaint_update",
          complaintId
        );
      }

      // Log activity
      db.activityLogs.create(
        user.id,
        "UPDATE_COMPLAINT",
        `Updated complaint ${complaintId} to status: ${currentStatus}`,
        req.ip
      );

      res.json(updated);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // Delete Complaint
  app.delete("/api/complaints/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user || user.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    const success = db.complaints.delete(req.params.id);
    if (!success) return res.status(404).json({ error: "Complaint not found" });

    db.activityLogs.create(user.id, "DELETE_COMPLAINT", `Deleted complaint: ${req.params.id}`, req.ip);
    res.json({ message: "Complaint deleted successfully" });
  });

  // ----------------------------------------------------
  // USER MANAGEMENT (ADMIN ONLY)
  // ----------------------------------------------------
  app.get("/api/admin/users", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user || user.role !== "admin") return res.status(403).json({ error: "Forbidden" });
    res.json(db.users.getAll().map(({ passwordHash, ...rest }) => rest));
  });

  app.post("/api/admin/users", (req, res) => {
    const adminUser = getAuthenticatedUser(req);
    if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    const { name, email, phone, username, password, role, address } = req.body;
    if (!name || !email || !phone || !username || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (db.users.getByUsername(username)) return res.status(400).json({ error: "Username already exists" });
    if (db.users.getByEmail(email)) return res.status(400).json({ error: "Email already exists" });

    const passwordHash = crypto.createHash("sha256").update(password).digest("hex");
    const newUser = db.users.create({
      name,
      email,
      phone,
      username,
      passwordHash,
      address: address || "",
      photoUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
      status: "active",
      role: role || "user"
    });

    db.activityLogs.create(adminUser.id, "ADMIN_CREATE_USER", `Admin created user: ${username}`, req.ip);
    res.status(201).json(newUser);
  });

  app.put("/api/admin/users/:id", (req, res) => {
    const adminUser = getAuthenticatedUser(req);
    if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    const { name, email, phone, address, role, status } = req.body;
    const updated = db.users.update(req.params.id, { name, email, phone, address, role, status });
    if (!updated) return res.status(404).json({ error: "User not found" });

    db.activityLogs.create(adminUser.id, "ADMIN_UPDATE_USER", `Admin updated user ID: ${req.params.id}`, req.ip);
    res.json(updated);
  });

  app.delete("/api/admin/users/:id", (req, res) => {
    const adminUser = getAuthenticatedUser(req);
    if (!adminUser || adminUser.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    if (req.params.id === adminUser.id) {
      return res.status(400).json({ error: "You cannot delete your own admin account" });
    }

    db.users.delete(req.params.id);
    db.activityLogs.create(adminUser.id, "ADMIN_DELETE_USER", `Admin deleted user ID: ${req.params.id}`, req.ip);
    res.json({ message: "User deleted" });
  });

  // ----------------------------------------------------
  // NOTIFICATIONS ENDPOINTS
  // ----------------------------------------------------
  app.get("/api/notifications", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    res.json(db.notifications.getByUserId(user.id));
  });

  app.post("/api/notifications/read-all", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    db.notifications.markAllAsRead(user.id);
    res.json({ success: true });
  });

  app.post("/api/notifications/:id/read", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    db.notifications.markAsRead(req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/notifications/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    db.notifications.delete(req.params.id);
    res.json({ success: true });
  });

  // ----------------------------------------------------
  // AUDIT LOGS & SETTINGS (ADMIN ONLY)
  // ----------------------------------------------------
  app.get("/api/admin/logs", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user || user.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    res.json(db.activityLogs.getAll());
  });

  app.get("/api/settings", (req, res) => {
    const settingsList = db.settings.getAll();
    const config: Record<string, string> = {};
    settingsList.forEach(s => { config[s.key] = s.value; });
    res.json(config);
  });

  app.put("/api/settings", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user || user.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    try {
      const updates = req.body; // Key-Value object
      Object.keys(updates).forEach(key => {
        db.settings.update(key, updates[key]);
      });
      db.activityLogs.create(user.id, "UPDATE_SETTINGS", `Updated system settings keys: ${Object.keys(updates).join(", ")}`, req.ip);
      res.json({ message: "Settings updated successfully" });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Failed to save settings" });
    }
  });

  // ----------------------------------------------------
  // ANALYTICS & REPORTS (ADMIN ONLY)
  // ----------------------------------------------------
  app.get("/api/admin/reports", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user || user.role !== "admin") return res.status(403).json({ error: "Forbidden" });

    try {
      const complaints = db.complaints.getJoined();
      const categories = db.categories.getAll();

      // Basic totals
      const total = complaints.length;
      const pending = complaints.filter(c => c.currentStatus === "submitted" || c.currentStatus === "under_review").length;
      const inProgress = complaints.filter(c => c.currentStatus === "assigned" || c.currentStatus === "in_progress").length;
      const resolved = complaints.filter(c => c.currentStatus === "resolved" || c.currentStatus === "closed").length;
      const rejected = complaints.filter(c => c.currentStatus === "rejected").length;

      // Category breakdown
      const categoryBreakdown = categories.map(cat => {
        const count = complaints.filter(c => c.categoryId === cat.id).length;
        const resolvedCount = complaints.filter(c => c.categoryId === cat.id && (c.currentStatus === "resolved" || c.currentStatus === "closed")).length;
        return {
          id: cat.id,
          name: cat.name,
          count,
          resolvedCount,
          rate: count > 0 ? Math.round((resolvedCount / count) * 100) : 0
        };
      });

      // Priority distribution
      const priorities = {
        low: complaints.filter(c => c.priority === "low").length,
        medium: complaints.filter(c => c.priority === "medium").length,
        high: complaints.filter(c => c.priority === "high").length,
        urgent: complaints.filter(c => c.priority === "urgent").length,
      };

      // Monthly submission trend (last 6 months)
      const monthlyTrends: Record<string, { submitted: number; resolved: number }> = {};
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      
      // Seed last 6 months with 0
      for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        monthlyTrends[key] = { submitted: 0, resolved: 0 };
      }

      complaints.forEach(c => {
        const d = new Date(c.createdAt);
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (monthlyTrends[key]) {
          monthlyTrends[key].submitted += 1;
        }

        if (c.resolvedAt) {
          const rd = new Date(c.resolvedAt);
          const rKey = `${monthNames[rd.getMonth()]} ${rd.getFullYear()}`;
          if (monthlyTrends[rKey]) {
            monthlyTrends[rKey].resolved += 1;
          }
        }
      });

      const trendsArray = Object.keys(monthlyTrends).map(key => ({
        month: key,
        submitted: monthlyTrends[key].submitted,
        resolved: monthlyTrends[key].resolved,
      }));

      res.json({
        statistics: { total, pending, inProgress, resolved, rejected },
        categoryBreakdown,
        priorityBreakdown: priorities,
        trends: trendsArray,
      });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Failed to generate reports" });
    }
  });

  // ----------------------------------------------------
  // PUBLIC CONTACT FORM POST
  // ----------------------------------------------------
  app.post("/api/contact", (req, res) => {
    try {
      const { name, email, subject, message } = req.body;
      if (!name || !email || !subject || !message) {
        return res.status(400).json({ error: "All fields are required" });
      }

      // Record in logs and fake success
      db.activityLogs.create("system", "CONTACT_SUBMISSION", `Message from ${name} (${email}): ${subject}`, req.ip);
      res.json({ message: "Thank you! Your message has been received and our desk officer will contact you shortly." });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Failed to submit contact message" });
    }
  });

  // ----------------------------------------------------
  // VITE DEV SERVER / PRODUCTION STATIC SERVER
  // ----------------------------------------------------
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Fallback 404 handler for API routes
  app.use("/api/*", (req, res) => {
    res.status(404).json({ error: `API route ${req.baseUrl} not found` });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Complaint Management System Server running on http://localhost:${PORT}`);
  });
}

startServer();
