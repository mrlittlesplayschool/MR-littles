export type TeacherRole =
  | 'Lead Teacher'
  | 'Assistant Teacher'
  | 'Activity Coordinator'
  | 'Admin Staff';

export interface TeacherPermissions {
  viewStudents: boolean;
  editStudents: boolean;
  viewAttendance: boolean;
  markAttendance: boolean;
  viewFees: boolean;
  collectFees: boolean;
  manageFeeStructure: boolean;  // New: Can add/edit fee structures
  viewEnquiries: boolean;
  manageEnquiries: boolean;
  viewReports: boolean;
  fullAccess: boolean;           // Owner-level access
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