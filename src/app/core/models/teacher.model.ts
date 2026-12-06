export type TeacherRole =
  | 'Lead Teacher'
  | 'Assistant Teacher'
  | 'Activity Coordinator'
  | 'Admin Staff';

export interface TeacherPermissions {
  // Students Module
  studentsView: boolean;
  studentsEdit: boolean;
  
  // Attendance Module
  attendanceView: boolean;
  attendanceEdit: boolean;
  
  // Fees Module
  feesView: boolean;
  feesEdit: boolean;
  
  // Fee Structure Module
  feeStructureView: boolean;
  feeStructureEdit: boolean;
  
  // Enquiries Module
  enquiriesView: boolean;
  enquiriesEdit: boolean;
  
  // Teachers Module
  teachersView: boolean;
  teachersEdit: boolean;
  
  // Reports/Analytics
  reportsView: boolean;
  
  // Full Access (Owner Level)
  fullAccess: boolean;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  role: TeacherRole;
  classAssigned: string;
  contact: string;
  joinDate: string;
  salary: number;
  status: 'Active' | 'Inactive';
  permissions?: TeacherPermissions;  // New: Granular permissions
}