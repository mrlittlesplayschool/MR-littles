import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/services/auth';
import { PermissionService } from '../../core/services/permission.service';
import { UiHostComponent } from '../../shared/ui-host/ui-host';
import { avatarColor, initials } from '../../core/school';

interface NavItem {
  label: string;
  route: string;
  icon: string;          // SVG path data (24×24, stroked)
  ownerOnly?: boolean;
  permission?: string;   // teacher permission needed to see it
}

interface NavGroup { title: string; items: NavItem[]; }

const ICONS = {
  overview:   'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
  admission:  'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M19 8v6 M22 11h-6',
  students:   'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  attendance: 'M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  fees:       'M21 12V7H5a2 2 0 0 1 0-4h14v4 M3 5v14a2 2 0 0 0 2 2h16v-5 M18 12a2 2 0 0 0 0 4h4v-4z',
  structure:  'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z M7 7h.01',
  expenses:   'M4 2v20l3-2 3 2 3-2 3 2 3-2 3 2V2l-3 2-3-2-3 2-3-2-3 2z M8 8h8 M8 12h8 M8 16h5',
  analytics:  'M18 20V10 M12 20V4 M6 20v-6',
  teachers:   'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  report:     'M3 3v18h18 M7 15l3-3 3 3 5-6',
  nextterm:   'M5 12h14 M13 6l6 6-6 6',
  calendar:   'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M8 14h.01 M12 14h.01 M16 14h.01 M8 18h.01 M12 18h.01',
  enquiries:  'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
};

@Component({
  selector: 'app-owner-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, UiHostComponent],
  templateUrl: './owner-layout.html',
  styleUrl: './owner-layout.scss'
})
export class OwnerLayoutComponent implements OnInit {
  private auth = inject(AuthService);
  private permissions = inject(PermissionService);
  private destroyRef = inject(DestroyRef);
  router = inject(Router);

  sidebarOpen = signal(false);
  title = signal('');

  user    = this.auth.getUser();
  isOwner = this.auth.getUserRole() === 'owner';
  initials = initials(this.user?.name || (this.isOwner ? 'Owner' : 'Teacher'));
  avatarColor = avatarColor(this.user?.name);

  private groups: NavGroup[] = [
    { title: 'Today', items: [
      { label: 'Overview',   route: '/dashboard/overview',   icon: ICONS.overview },
      { label: 'Attendance', route: '/dashboard/attendance', icon: ICONS.attendance, permission: 'attendanceView' },
      { label: 'Attendance report', route: '/dashboard/attendance-report', icon: ICONS.report, permission: 'attendanceView' },
      { label: 'Enquiries',  route: '/dashboard/enquiries',  icon: ICONS.enquiries,  permission: 'enquiriesView' },
    ]},
    { title: 'Students', items: [
      { label: 'New admission', route: '/dashboard/admission', icon: ICONS.admission, permission: 'admissionAdd' },
      { label: 'Students',      route: '/dashboard/students',  icon: ICONS.students,  permission: 'studentsView' },
      { label: 'Fees',          route: '/dashboard/fees',      icon: ICONS.fees,      permission: 'feesView' },
    ]},
    { title: 'School', items: [
      { label: 'School calendar', route: '/dashboard/calendar', icon: ICONS.calendar, ownerOnly: true },
      { label: 'Next term', route: '/dashboard/next-term', icon: ICONS.nextterm, ownerOnly: true },
      { label: 'Fee structure', route: '/dashboard/fee-structure', icon: ICONS.structure, ownerOnly: true },
      { label: 'Expenses',      route: '/dashboard/expenses',      icon: ICONS.expenses,  ownerOnly: true },
      { label: 'Teachers',      route: '/dashboard/teachers',      icon: ICONS.teachers,  ownerOnly: true },
      { label: 'Analytics',     route: '/dashboard/analytics',     icon: ICONS.analytics, permission: 'reportsView' },
    ]},
  ];

  visibleGroups: NavGroup[] = [];
  canAdmit = this.isOwner;

  ngOnInit() {
    if (!this.isOwner) this.permissions.loadPermissions();
    this.visibleGroups = this.groups
      .map(g => ({ ...g, items: g.items.filter(i => this.canSee(i)) }))
      .filter(g => g.items.length);
    this.canAdmit = this.isOwner || this.permissions.hasPermission('admissionAdd');

    this.updateTitle(this.router.url);
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe(e => { this.updateTitle((e as NavigationEnd).urlAfterRedirects); this.closeSidebar(); });
  }

  private canSee(item: NavItem): boolean {
    if (this.isOwner) return true;
    if (item.ownerOnly) return false;
    return !item.permission || this.permissions.hasPermission(item.permission);
  }

  private updateTitle(url: string) {
    const all = this.groups.flatMap(g => g.items);
    this.title.set(all.find(i => url === i.route || url.startsWith(i.route + '/') || url.startsWith(i.route + '?'))?.label ?? 'Dashboard');
  }

  get portalLabel() { return this.isOwner ? 'Owner portal' : 'Teacher portal'; }

  get today(): string {
    return new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  toggleSidebar() { this.sidebarOpen.update(v => !v); }
  closeSidebar()  { this.sidebarOpen.set(false); }

  logout() {
    const wasOwner = this.isOwner;
    this.auth.logout();
    this.router.navigate([wasOwner ? '/secure-admin-portal-2024' : '/teacher-login']);
  }
}
