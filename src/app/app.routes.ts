import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { roleGuard } from './core/guards/role-guard';
import { permissionGuard } from './core/guards/permission-guard';

export const routes: Routes = [

  // ── Public website (navbar + footer layout)
  {
    path: '',
    loadComponent: () =>
      import('./public/public-layout/public-layout').then(m => m.PublicLayoutComponent),
    children: [
      {
        // The home page is now the static animated site in public/index.html.
        // In-app links to "/" reload the page so that site is shown.
        path: '',
        pathMatch: 'full',
        canActivate: [() => { window.location.assign('/'); return false; }],
        loadComponent: () =>
          import('./public/home/home').then(m => m.HomeComponent)
      },
      {
        path: 'privacy',
        title: 'Privacy Policy · MR.Littles Playschool',
        loadComponent: () =>
          import('./public/privacy/privacy').then(m => m.PrivacyComponent)
      },
    ]
  },

  // ── Auth pages (no navbar/footer)
  {
    path: 'secure-admin-portal-2024',  // 🔒 SECURITY: Hidden owner login URL
    loadComponent: () => import('./auth/owner-login/owner-login')
      .then(m => m.OwnerLoginComponent)
  },

  // ── Teacher Login
  {
    path: 'teacher-login',
    loadComponent: () => import('./auth/teacher-login/teacher-login')
      .then(m => m.TeacherLoginComponent)
  },

  // ── Shared Dashboard (owner + teacher, same layout)
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./dashboard/owner-layout/owner-layout')
      .then(m => m.OwnerLayoutComponent),
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      {
        path: 'overview',
        loadComponent: () => import('./dashboard/dashboard/dashboard')
          .then(m => m.DashboardComponent)
      },
      {
        path: 'students',
        canActivate: [permissionGuard],
        data: { permission: 'studentsView' },
        loadComponent: () => import('./dashboard/students/students')
          .then(m => m.StudentsComponent)
      },
      {
        path: 'admission',
        canActivate: [permissionGuard],
        data: { permission: 'admissionAdd' },
        loadComponent: () => import('./dashboard/students/student-admission')
          .then(m => m.StudentAdmissionComponent)
      },
      {
        path: 'attendance',
        canActivate: [permissionGuard],
        data: { permission: 'attendanceView' },
        loadComponent: () => import('./dashboard/attendance/attendance')
          .then(m => m.AttendanceComponent)
      },
      {
        path: 'fees',
        canActivate: [permissionGuard],
        data: { permission: 'feesView' },
        loadComponent: () => import('./dashboard/fees/fees')
          .then(m => m.FeesComponent)
      },
      {
        path: 'attendance-report',
        canActivate: [permissionGuard],
        data: { permission: 'attendanceView' },
        loadComponent: () => import('./dashboard/attendance-report/attendance-report')
          .then(m => m.AttendanceReportComponent)
      },
      {
        path: 'next-term',
        canActivate: [roleGuard],
        data: { role: 'owner' },
        loadComponent: () => import('./dashboard/next-term/next-term')
          .then(m => m.NextTermComponent)
      },
      {
        path: 'calendar',
        canActivate: [roleGuard],
        data: { role: 'owner' },
        loadComponent: () => import('./dashboard/calendar/calendar')
          .then(m => m.CalendarComponent)
      },
      {
        path: 'fee-structure',
        canActivate: [roleGuard],
        data: { role: 'owner' },
        loadComponent: () => import('./dashboard/fee-structure/fee-structure')
          .then(m => m.FeeStructureComponent)
      },
      {
        path: 'teachers',
        canActivate: [roleGuard],
        data: { role: 'owner' },
        loadComponent: () => import('./dashboard/teachers/teachers')
          .then(m => m.TeachersComponent)
      },
      {
        path: 'expenses',
        canActivate: [roleGuard],
        data: { role: 'owner' },
        loadComponent: () => import('./dashboard/expenses/expenses')
          .then(m => m.ExpensesComponent)
      },
      {
        path: 'analytics',
        canActivate: [permissionGuard],
        data: { permission: 'reportsView' },
        loadComponent: () => import('./dashboard/analytics/analytics')
          .then(m => m.AnalyticsComponent)
      },
      {
        path: 'enquiries',
        canActivate: [permissionGuard],
        data: { permission: 'enquiriesView' },
        loadComponent: () => import('./dashboard/enquiries/enquiries')
          .then(m => m.EnquiriesComponent)
      },
    ]
  },

  // ── Fallback
  { path: '**', redirectTo: '' }

];