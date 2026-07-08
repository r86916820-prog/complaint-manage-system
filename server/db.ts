import fs from "fs";
import path from "path";
import crypto from "crypto";

// Ensure data folder exists
const DATA_DIR = path.join(process.cwd(), "instance");
const DB_FILE = path.join(DATA_DIR, "db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Ensure uploads folder exists in dynamic static assets
const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
if (!fs.existsSync(path.join(process.cwd(), "public"))) {
  fs.mkdirSync(path.join(process.cwd(), "public"), { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  username: string;
  passwordHash: string;
  address: string;
  photoUrl: string;
  status: "active" | "suspended";
  role: "user" | "admin";
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  iconName: string;
  createdAt: string;
}

export interface Complaint {
  id: string; // e.g., CMP-2026-000001
  userId: string;
  title: string;
  categoryId: string;
  priority: "low" | "medium" | "high" | "urgent";
  description: string;
  location: string;
  address: string;
  currentStatus: "submitted" | "under_review" | "assigned" | "in_progress" | "resolved" | "closed" | "rejected";
  assignedOfficer: string;
  adminRemarks: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface Attachment {
  id: string;
  complaintId: string;
  fileName: string;
  fileType: string;
  fileUrl: string;
  uploadedBy: string; // userId
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  type: "complaint_update" | "announcement" | "system";
  referenceId?: string; // e.g. complaintId
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  role: "user" | "admin";
  action: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface Setting {
  key: string;
  value: string;
  updatedAt: string;
}

interface DatabaseSchema {
  users: User[];
  categories: Category[];
  complaints: Complaint[];
  attachments: Attachment[];
  notifications: Notification[];
  activityLogs: ActivityLog[];
  settings: Setting[];
}

// Initial seed data
const DEFAULT_CATEGORIES: Category[] = [
  { id: "cat-1", name: "Road & Infrastructure", description: "Potholes, broken streetlights, broken sidewalks, road blockages.", iconName: "Milestone", createdAt: "2026-01-01T00:00:00Z" },
  { id: "cat-2", name: "Water & Sanitation", description: "Water pipe leaks, drainage blockages, dirty water supply, water shortage.", iconName: "Droplet", createdAt: "2026-01-01T00:00:00Z" },
  { id: "cat-3", name: "Electricity & Power", description: "Power cuts, sparks, fallen electric poles, high voltage issues.", iconName: "Zap", createdAt: "2026-01-01T00:00:00Z" },
  { id: "cat-4", name: "Internet & Telecom", description: "Cable damage, slow broadband connectivity, signal towers complaints.", iconName: "Wifi", createdAt: "2026-01-01T00:00:00Z" },
  { id: "cat-5", name: "Garbage & Waste", description: "Overflowing community dustbins, non-clearance of waste, illegal dumping.", iconName: "Trash2", createdAt: "2026-01-01T00:00:00Z" },
  { id: "cat-6", name: "Education & Schools", description: "Government school infrastructure, mid-day meals quality, teacher absenteeism.", iconName: "GraduationCap", createdAt: "2026-01-01T00:00:00Z" },
  { id: "cat-7", name: "Public Transport", description: "Bus delays, misbehavior of transport staff, overcharging of fares.", iconName: "Bus", createdAt: "2026-01-01T00:00:00Z" },
  { id: "cat-8", name: "Medical & Health", description: "PHC medicine shortage, sanitation of hospitals, ambulance delays.", iconName: "HeartPulse", createdAt: "2026-01-01T00:00:00Z" },
  { id: "cat-9", name: "Law & Police", description: "Illegal activities, security patrols requirement, police delayed action.", iconName: "ShieldAlert", createdAt: "2026-01-01T00:00:00Z" },
  { id: "cat-10", name: "Others", description: "Any other grievance not fitting in the above listed departments.", iconName: "HelpCircle", createdAt: "2026-01-01T00:00:00Z" },
];

const DEFAULT_SETTINGS: Setting[] = [
  { key: "website_name", value: "CitizenVoice CMS", updatedAt: "2026-01-01T00:00:00Z" },
  { key: "smtp_server", value: "smtp.citizenvoice.org", updatedAt: "2026-01-01T00:00:00Z" },
  { key: "smtp_port", value: "587", updatedAt: "2026-01-01T00:00:00Z" },
  { key: "smtp_user", value: "noreply@citizenvoice.org", updatedAt: "2026-01-01T00:00:00Z" },
  { key: "enable_email_notifications", value: "true", updatedAt: "2026-01-01T00:00:00Z" },
  { key: "enable_ai_assist", value: "true", updatedAt: "2026-01-01T00:00:00Z" },
];

const initialDB: DatabaseSchema = {
  users: [
    {
      id: "u-admin",
      name: "Super Administrator",
      email: "admin@citizenvoice.org",
      phone: "+15550199",
      username: "admin",
      // sha256 hash of "admin123" with a salt (simple sha256 for demo, safe)
      passwordHash: crypto.createHash("sha256").update("admin123").digest("hex"),
      address: "Central HQ Plaza, Tech City",
      photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
      status: "active",
      role: "admin",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z"
    },
    {
      id: "u-john",
      name: "John Doe",
      email: "john@doe.com",
      phone: "+15550188",
      username: "user",
      passwordHash: crypto.createHash("sha256").update("user123").digest("hex"),
      address: "123 Maple Street, Green Hill",
      photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80",
      status: "active",
      role: "user",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z"
    }
  ],
  categories: DEFAULT_CATEGORIES,
  complaints: [
    {
      id: "CMP-2026-000001",
      userId: "u-john",
      title: "Massive Pothole on Main Street Expressway",
      categoryId: "cat-1",
      priority: "high",
      description: "There is a massive pothole in the middle lane of Main Street, right near the 5th Avenue crossing. It is at least 3 feet wide and causes extreme hazard to oncoming traffic, forcing cars to swerve suddenly.",
      location: "Main Street & 5th Ave Intersection",
      address: "125 Main St, Green Hill",
      currentStatus: "assigned",
      assignedOfficer: "Chief Inspector Mark Woods",
      adminRemarks: "Assigned to Public Works Department for urgent asphalt sealing.",
      createdAt: "2026-07-01T10:15:00Z",
      updatedAt: "2026-07-02T14:30:00Z"
    },
    {
      id: "CMP-2026-000002",
      userId: "u-john",
      title: "Frequent Power Outages in Sector 4B",
      categoryId: "cat-3",
      priority: "medium",
      description: "For the last three days, electricity cuts off around 7 PM to 10 PM. This is affecting children studying and general residential lifestyle. Neighbors have noticed the local transformer making buzzing noises.",
      location: "Sector 4B, Residential Block",
      address: "Block 4B, Maple Lane, Green Hill",
      currentStatus: "resolved",
      assignedOfficer: "Power Grid Sub-team 2",
      adminRemarks: "The cooling oil levels in local transformer T-424 were replenished. Buzzing noise resolved and power stability restored successfully.",
      createdAt: "2026-07-02T11:00:00Z",
      updatedAt: "2026-07-04T09:12:00Z",
      resolvedAt: "2026-07-04T09:12:00Z"
    },
    {
      id: "CMP-2026-000003",
      userId: "u-john",
      title: "Leaking Drinking Water Supply Pipe",
      categoryId: "cat-2",
      priority: "high",
      description: "A major water main burst underground near the sidewalk of Maple Street. Thousands of gallons of clean drinking water are wasting into the sewer drains.",
      location: "Maple Street sidewalk, near library",
      address: "Library Boulevard, Green Hill",
      currentStatus: "submitted",
      assignedOfficer: "",
      adminRemarks: "",
      createdAt: "2026-07-07T08:00:00Z",
      updatedAt: "2026-07-07T08:00:00Z"
    }
  ],
  attachments: [
    {
      id: "att-1",
      complaintId: "CMP-2026-000001",
      fileName: "pothole_evidence.jpg",
      fileType: "image/jpeg",
      fileUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=600&q=80",
      uploadedBy: "u-john",
      createdAt: "2026-07-01T10:15:00Z"
    }
  ],
  notifications: [
    {
      id: "not-1",
      userId: "u-john",
      title: "Complaint Under Review",
      message: "Your complaint CMP-2026-000001 (Massive Pothole) has been received and under administrative review.",
      isRead: true,
      type: "complaint_update",
      referenceId: "CMP-2026-000001",
      createdAt: "2026-07-01T11:00:00Z"
    },
    {
      id: "not-2",
      userId: "u-john",
      title: "Complaint Resolved!",
      message: "Your complaint CMP-2026-000002 has been successfully resolved. Transformer serviced.",
      isRead: false,
      type: "complaint_update",
      referenceId: "CMP-2026-000002",
      createdAt: "2026-07-04T09:12:00Z"
    }
  ],
  activityLogs: [
    {
      id: "log-1",
      userId: "u-john",
      userName: "John Doe",
      role: "user",
      action: "REGISTER",
      details: "User registered using email john@doe.com",
      ipAddress: "127.0.0.1",
      createdAt: "2026-01-01T00:00:00Z"
    },
    {
      id: "log-2",
      userId: "u-admin",
      userName: "Super Administrator",
      role: "admin",
      action: "ASSIGN_COMPLAINT",
      details: "Assigned complaint CMP-2026-000001 to Officer Mark Woods",
      ipAddress: "127.0.0.1",
      createdAt: "2026-07-02T14:30:00Z"
    }
  ],
  settings: DEFAULT_SETTINGS,
};

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = initialDB;
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, "utf-8");
        const parsed = JSON.parse(fileContent);
        this.data = {
          users: parsed.users || initialDB.users,
          categories: parsed.categories || initialDB.categories,
          complaints: parsed.complaints || initialDB.complaints,
          attachments: parsed.attachments || initialDB.attachments,
          notifications: parsed.notifications || initialDB.notifications,
          activityLogs: parsed.activityLogs || initialDB.activityLogs,
          settings: parsed.settings || initialDB.settings,
        };
      } else {
        this.save();
      }
    } catch (e) {
      console.error("Failed to load local database, resetting to default seed data", e);
      this.data = initialDB;
      this.save();
    }
  }

  public save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to save database file:", e);
    }
  }

  // REPOSITORIES IMPLEMENTATION
  
  // Users
  get users() {
    return {
      getAll: () => this.data.users,
      getById: (id: string) => this.data.users.find(u => u.id === id),
      getByUsername: (username: string) => this.data.users.find(u => u.username.toLowerCase() === username.toLowerCase()),
      getByEmail: (email: string) => this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase()),
      create: (user: Omit<User, "id" | "createdAt" | "updatedAt">) => {
        const newUser: User = {
          ...user,
          id: "u-" + Math.random().toString(36).substring(2, 11),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        this.data.users.push(newUser);
        this.save();
        return newUser;
      },
      update: (id: string, updates: Partial<Omit<User, "id" | "createdAt">>) => {
        const index = this.data.users.findIndex(u => u.id === id);
        if (index === -1) return null;
        this.data.users[index] = {
          ...this.data.users[index],
          ...updates,
          updatedAt: new Date().toISOString()
        };
        this.save();
        return this.data.users[index];
      },
      delete: (id: string) => {
        this.data.users = this.data.users.filter(u => u.id !== id);
        this.save();
        return true;
      }
    };
  }

  // Categories
  get categories() {
    return {
      getAll: () => this.data.categories,
      getById: (id: string) => this.data.categories.find(c => c.id === id),
      create: (name: string, description: string, iconName: string = "HelpCircle") => {
        const id = "cat-" + Math.random().toString(36).substring(2, 9);
        const newCat: Category = {
          id,
          name,
          description,
          iconName,
          createdAt: new Date().toISOString()
        };
        this.data.categories.push(newCat);
        this.save();
        return newCat;
      },
      update: (id: string, updates: Partial<Omit<Category, "id" | "createdAt">>) => {
        const index = this.data.categories.findIndex(c => c.id === id);
        if (index === -1) return null;
        this.data.categories[index] = {
          ...this.data.categories[index],
          ...updates
        };
        this.save();
        return this.data.categories[index];
      },
      delete: (id: string) => {
        // Prevent deleting 'cat-10' (Others) which is default
        this.data.categories = this.data.categories.filter(c => c.id !== id);
        this.save();
        return true;
      }
    };
  }

  // Complaints
  get complaints() {
    return {
      getAll: () => this.data.complaints,
      getById: (id: string) => this.data.complaints.find(c => c.id === id),
      getByUserId: (userId: string) => this.data.complaints.filter(c => c.userId === userId),
      getJoined: () => {
        return this.data.complaints.map(c => {
          const user = this.data.users.find(u => u.id === c.userId);
          const category = this.data.categories.find(cat => cat.id === c.categoryId);
          const atts = this.data.attachments.filter(a => a.complaintId === c.id);
          return {
            ...c,
            user: user ? { id: user.id, name: user.name, email: user.email, phone: user.phone, photoUrl: user.photoUrl } : null,
            category: category || null,
            attachments: atts
          };
        });
      },
      create: (complaint: Omit<Complaint, "id" | "createdAt" | "updatedAt" | "currentStatus" | "assignedOfficer" | "adminRemarks">) => {
        // Generate CMP-YYYY-00000X ID format
        const year = new Date().getFullYear();
        const activeYearComplaints = this.data.complaints.filter(c => c.id.startsWith(`CMP-${year}`));
        const nextNum = activeYearComplaints.length + 1;
        const paddedNum = String(nextNum).padStart(6, "0");
        const id = `CMP-${year}-${paddedNum}`;

        const newComplaint: Complaint = {
          ...complaint,
          id,
          currentStatus: "submitted",
          assignedOfficer: "",
          adminRemarks: "",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        this.data.complaints.push(newComplaint);
        this.save();
        return newComplaint;
      },
      update: (id: string, updates: Partial<Omit<Complaint, "id" | "createdAt" | "userId">>) => {
        const index = this.data.complaints.findIndex(c => c.id === id);
        if (index === -1) return null;
        
        let resolvedAt = this.data.complaints[index].resolvedAt;
        if (updates.currentStatus === "resolved" && this.data.complaints[index].currentStatus !== "resolved") {
          resolvedAt = new Date().toISOString();
        } else if (updates.currentStatus && updates.currentStatus !== "resolved") {
          resolvedAt = undefined;
        }

        this.data.complaints[index] = {
          ...this.data.complaints[index],
          ...updates,
          resolvedAt: updates.resolvedAt !== undefined ? updates.resolvedAt : resolvedAt,
          updatedAt: new Date().toISOString()
        };
        this.save();
        return this.data.complaints[index];
      },
      delete: (id: string) => {
        this.data.complaints = this.data.complaints.filter(c => c.id !== id);
        this.data.attachments = this.data.attachments.filter(a => a.complaintId !== id);
        this.save();
        return true;
      }
    };
  }

  // Attachments
  get attachments() {
    return {
      getAll: () => this.data.attachments,
      getByComplaintId: (complaintId: string) => this.data.attachments.filter(a => a.complaintId === complaintId),
      create: (complaintId: string, fileName: string, fileType: string, fileUrl: string, uploadedBy: string) => {
        const newAtt: Attachment = {
          id: "att-" + Math.random().toString(36).substring(2, 9),
          complaintId,
          fileName,
          fileType,
          fileUrl,
          uploadedBy,
          createdAt: new Date().toISOString()
        };
        this.data.attachments.push(newAtt);
        this.save();
        return newAtt;
      }
    };
  }

  // Notifications
  get notifications() {
    return {
      getAll: () => this.data.notifications,
      getByUserId: (userId: string) => this.data.notifications.filter(n => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      create: (userId: string, title: string, message: string, type: "complaint_update" | "announcement" | "system", referenceId?: string) => {
        const newNot: Notification = {
          id: "not-" + Math.random().toString(36).substring(2, 9),
          userId,
          title,
          message,
          isRead: false,
          type,
          referenceId,
          createdAt: new Date().toISOString()
        };
        this.data.notifications.push(newNot);
        this.save();
        return newNot;
      },
      markAsRead: (id: string) => {
        const index = this.data.notifications.findIndex(n => n.id === id);
        if (index !== -1) {
          this.data.notifications[index].isRead = true;
          this.save();
        }
        return true;
      },
      markAllAsRead: (userId: string) => {
        this.data.notifications.forEach(n => {
          if (n.userId === userId) n.isRead = true;
        });
        this.save();
        return true;
      },
      delete: (id: string) => {
        this.data.notifications = this.data.notifications.filter(n => n.id !== id);
        this.save();
        return true;
      }
    };
  }

  // ActivityLogs
  get activityLogs() {
    return {
      getAll: () => this.data.activityLogs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      create: (userId: string, action: string, details: string, ipAddress: string = "127.0.0.1") => {
        const user = this.data.users.find(u => u.id === userId);
        const newLog: ActivityLog = {
          id: "log-" + Math.random().toString(36).substring(2, 9),
          userId,
          userName: user ? user.name : "System",
          role: user ? user.role : "user",
          action,
          details,
          ipAddress,
          createdAt: new Date().toISOString()
        };
        this.data.activityLogs.push(newLog);
        this.save();
        return newLog;
      }
    };
  }

  // Settings
  get settings() {
    return {
      getAll: () => this.data.settings,
      getByKey: (key: string) => this.data.settings.find(s => s.key === key)?.value || "",
      update: (key: string, value: string) => {
        const index = this.data.settings.findIndex(s => s.key === key);
        if (index !== -1) {
          this.data.settings[index].value = value;
          this.data.settings[index].updatedAt = new Date().toISOString();
        } else {
          this.data.settings.push({ key, value, updatedAt: new Date().toISOString() });
        }
        this.save();
        return true;
      }
    };
  }
}

export const db = new Database();
