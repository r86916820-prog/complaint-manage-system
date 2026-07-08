export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  username: string;
  address: string;
  photoUrl: string;
  status: "active" | "suspended";
  role: "user" | "admin";
}

export interface Category {
  id: string;
  name: string;
  description: string;
  iconName: string;
  createdAt: string;
}

export interface Attachment {
  id: string;
  complaintId: string;
  fileName: string;
  fileType: string;
  fileUrl: string;
  uploadedBy: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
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

export interface JoinedComplaint extends Complaint {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    photoUrl: string;
  } | null;
  category: Category | null;
  attachments: Attachment[];
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  type: "complaint_update" | "announcement" | "system";
  referenceId?: string;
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

export interface DashboardStats {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  rejected: number;
}

export interface CategoryBreakdown {
  id: string;
  name: string;
  count: number;
  resolvedCount: number;
  rate: number;
}

export interface TrendData {
  month: string;
  submitted: number;
  resolved: number;
}

export interface ReportData {
  statistics: DashboardStats;
  categoryBreakdown: CategoryBreakdown[];
  priorityBreakdown: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
  trends: TrendData[];
}
