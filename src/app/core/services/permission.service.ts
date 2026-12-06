import { Injectable } from '@angular/core';

export interface TeacherPermissions {
  studentsView: boolean;
  studentsEdit: boolean;
  attendanceView: boolean;
  attendanceEdit: boolean;
  feesView: boolean;
  feesEdit: boolean;
  feeStructureView: boolean;
  feeStructureEdit: boolean;
  enquiriesView: boolean;
  enquiriesEdit: boolean;
  teachersView: boolean;
  teachersEdit: boolean;
  reportsView: boolean;
  fullAccess: boolean;
}

@Injectable({ providedIn: 'root' })
export class PermissionService {
  
  private permissions: TeacherPermissions | null = null;

  // Load permissions from localStorage when teacher logs in
  loadPermissions(): void {
    const permStr = localStorage.getItem('ml_teacher_permissions');
    if (permStr) {
      try {
        this.permissions = JSON.parse(permStr);
      } catch (e) {
        console.error('Failed to parse permissions:', e);
        this.permissions = null;
      }
    }
  }

  // Save permissions to localStorage
  savePermissions(permissions: TeacherPermissions): void {
    this.permissions = permissions;
    localStorage.setItem('ml_teacher_permissions', JSON.stringify(permissions));
  }

  // Clear permissions on logout
  clearPermissions(): void {
    this.permissions = null;
    localStorage.removeItem('ml_teacher_permissions');
  }

  // Get current permissions
  getPermissions(): TeacherPermissions | null {
    if (!this.permissions) {
      this.loadPermissions();
    }
    return this.permissions;
  }

  // Check if user has a specific permission
  hasPermission(permission: string): boolean {
    const perms = this.getPermissions();
    
    console.log('🔍 Checking permission:', permission);
    console.log('📦 Current permissions:', perms);
    
    if (!perms) {
      console.log('❌ No permissions found');
      return false;
    }

    // Full access grants everything
    if (perms.fullAccess) {
      console.log('✅ Full access granted');
      return true;
    }

    // Check specific permission
    const hasAccess = (perms as any)[permission] === true;
    console.log(`${hasAccess ? '✅' : '❌'} Permission ${permission}:`, hasAccess);
    
    return hasAccess;
  }

  // Convenience methods for common checks
  canViewStudents(): boolean {
    return this.hasPermission('studentsView');
  }

  canEditStudents(): boolean {
    return this.hasPermission('studentsEdit');
  }

  canViewAttendance(): boolean {
    return this.hasPermission('attendanceView');
  }

  canEditAttendance(): boolean {
    return this.hasPermission('attendanceEdit');
  }

  canViewFees(): boolean {
    return this.hasPermission('feesView');
  }

  canEditFees(): boolean {
    return this.hasPermission('feesEdit');
  }

  canViewFeeStructure(): boolean {
    return this.hasPermission('feeStructureView');
  }

  canEditFeeStructure(): boolean {
    return this.hasPermission('feeStructureEdit');
  }

  canViewEnquiries(): boolean {
    return this.hasPermission('enquiriesView');
  }

  canEditEnquiries(): boolean {
    return this.hasPermission('enquiriesEdit');
  }

  canViewTeachers(): boolean {
    return this.hasPermission('teachersView');
  }

  canEditTeachers(): boolean {
    return this.hasPermission('teachersEdit');
  }

  canViewReports(): boolean {
    return this.hasPermission('reportsView');
  }

  hasFullAccess(): boolean {
    const perms = this.getPermissions();
    return perms?.fullAccess === true;
  }
}
