import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth';
import { PermissionService } from '../../core/services/permission.service';

@Component({
  selector: 'app-owner-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './owner-layout.html',
  styleUrl:    './owner-layout.scss'
})
export class OwnerLayoutComponent implements OnInit {

  private auth  = inject(AuthService);
  private permissionService = inject(PermissionService);
  public  router = inject(Router);

  sidebarOpen = signal(false);

  user    = this.auth.getUser();
  isOwner = this.auth.getUserRole() === 'owner';

  navItems = [
    { icon: '⬡',  label: 'Overview',   route: '/dashboard/overview', alwaysShow: true },
    { icon: '📝',  label: 'Admission',  route: '/dashboard/admission', ownerOnly: true },
    { icon: '👦',  label: 'Students',   route: '/dashboard/students', permission: 'studentsView' },
    { icon: '✅',  label: 'Attendance', route: '/dashboard/attendance', permission: 'attendanceView' },
    { icon: '💰',  label: 'Fees',       route: '/dashboard/fees', permission: 'feesView' },
    { icon: '⚙️',  label: 'Fee Structure', route: '/dashboard/fee-structure', ownerOnly: true },
    { icon: '💸',  label: 'Expenses',   route: '/dashboard/expenses', ownerOnly: true },
    { icon: '📊',  label: 'Analytics',  route: '/dashboard/analytics', permission: 'reportsView' },
    { icon: '👩‍🏫', label: 'Teachers',   route: '/dashboard/teachers', ownerOnly: true },
    { icon: '📋',  label: 'Enquiries',  route: '/dashboard/enquiries', permission: 'enquiriesView' },
  ];

  ngOnInit() {
    // Load permissions for teacher on component init
    if (!this.isOwner) {
      this.permissionService.loadPermissions();
      
      // Debug: Log permissions
      const perms = this.permissionService.getPermissions();
      console.log('🔐 Teacher Permissions Loaded:', perms);
      console.log('🔍 Visible Nav Items:', this.visibleNavItems.length);
    }
  }

  get visibleNavItems() {
    if (this.isOwner) {
      return this.navItems; // Owner sees everything
    }
    
    // Teacher - filter by permissions
    const filtered = this.navItems.filter(item => {
      // Always show items marked as alwaysShow (like Overview)
      if (item['alwaysShow']) {
        return true;
      }
      
      // Hide owner-only items
      if (item['ownerOnly']) {
        return false;
      }
      
      // If no permission specified, show it
      if (!item['permission']) {
        return true;
      }
      
      // Check if teacher has the required permission
      const hasAccess = this.permissionService.hasPermission(item['permission']);
      
      // Debug log
      console.log(`📋 ${item.label}: permission='${item['permission']}', hasAccess=${hasAccess}`);
      
      return hasAccess;
    });
    
    return filtered;
  }

  get portalLabel() { return this.isOwner ? 'Owner Portal' : 'Teacher Portal'; }
  get accentColor() { return this.isOwner ? 'var(--sun)' : 'var(--sky)'; }
  get logoGradient() {
    return this.isOwner
      ? 'linear-gradient(135deg,var(--sun),var(--rose))'
      : 'linear-gradient(135deg,var(--sky),var(--leaf))';
  }

  get today(): string {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }

  isActiveRoute(route: string): boolean {
    return this.router.url.startsWith(route);
  }

  toggleSidebar() { 
    this.sidebarOpen.update(v => !v);
    // Prevent body scroll on mobile when sidebar is open
    if (typeof document !== 'undefined') {
      document.body.style.overflow = this.sidebarOpen() ? 'hidden' : '';
    }
  }
  
  closeSidebar()  { 
    this.sidebarOpen.set(false);
    // Re-enable body scroll
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
  }

  logout() {
  this.auth.logout();
  this.router.navigate(['/']);
}
}