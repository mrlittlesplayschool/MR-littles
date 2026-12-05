import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './analytics.html',
  styleUrl: './analytics.scss'
})
export class AnalyticsComponent implements OnInit {
  private api = inject(ApiService);

  loading = signal(true);
  selectedYear = this.getCurrentAcademicYear();

  // Dashboard stats
  dashboardStats = signal<any>({
    students: { total: 0, thisYear: 0 },
    enquiries: { pending: 0 },
    revenue: { thisMonth: 0, pending: 0 },
    expenses: { thisMonth: 0 },
    profit: { thisMonth: 0 }
  });

  // Student growth
  studentGrowth = signal<any[]>([]);
  growthTrend = signal<any[]>([]);
  
  // Program distribution
  programDistribution = signal<any[]>([]);
  
  // Revenue vs Expenses
  revenueExpenses = signal<any>({
    monthly: [],
    yearly: { revenue: 0, expenses: 0, profit: 0 }
  });

  // Fee collection
  feeCollection = signal<any>({
    by_status: [],
    monthly_trend: []
  });

  // Enquiry conversion
  enquiryConversion = signal<any>({
    details: [],
    summary: { total_enquiries: 0, total_enrollments: 0, conversion_rate: 0 }
  });

  // Yearly summary
  yearlySummary = signal<any>({
    academic_year: '',
    students: { total: 0, active: 0 },
    revenue: 0,
    expenses: 0,
    profit: 0,
    enquiries: 0,
    avg_attendance_rate: 0
  });

  ngOnInit() {
    this.loadAllAnalytics();
  }

  getCurrentAcademicYear(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    if (month < 3) {
      return `${year - 1}-${year.toString().slice(2)}`;
    }
    return `${year}-${(year + 1).toString().slice(2)}`;
  }

  loadAllAnalytics() {
    this.loading.set(true);
    
    // Dashboard overview
    this.api.get('analytics/dashboard').subscribe({
      next: (data) => this.dashboardStats.set(data),
      error: (err) => console.error('Error loading dashboard:', err)
    });

    // Student growth
    this.api.get('analytics/student-growth', { academic_year: this.selectedYear }).subscribe({
      next: (data) => this.studentGrowth.set(data),
      error: (err) => console.error('Error loading student growth:', err)
    });

    // Growth trend
    this.api.get('analytics/student-growth/trend').subscribe({
      next: (data) => this.growthTrend.set(data),
      error: (err) => console.error('Error loading growth trend:', err)
    });

    // Program distribution
    this.api.get('analytics/program-distribution', { academic_year: this.selectedYear }).subscribe({
      next: (data) => this.programDistribution.set(data),
      error: (err) => console.error('Error loading program distribution:', err)
    });

    // Revenue vs Expenses
    this.api.get('analytics/revenue-expenses', { academic_year: this.selectedYear }).subscribe({
      next: (data) => this.revenueExpenses.set(data),
      error: (err) => console.error('Error loading revenue-expenses:', err)
    });

    // Fee collection
    this.api.get('analytics/fee-collection', { academic_year: this.selectedYear }).subscribe({
      next: (data) => this.feeCollection.set(data),
      error: (err) => console.error('Error loading fee collection:', err)
    });

    // Enquiry conversion
    this.api.get('analytics/enquiry-conversion', { academic_year: this.selectedYear }).subscribe({
      next: (data) => this.enquiryConversion.set(data),
      error: (err) => console.error('Error loading enquiry conversion:', err)
    });

    // Yearly summary
    this.api.get('analytics/yearly-summary', { academic_year: this.selectedYear }).subscribe({
      next: (data) => {
        this.yearlySummary.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading yearly summary:', err);
        this.loading.set(false);
      }
    });
  }

  // Chart helpers
  getMaxValue(data: any[], key: string): number {
    if (!data || data.length === 0) return 100;
    return Math.max(...data.map(d => parseFloat(d[key] || 0)));
  }

  getBarWidth(value: number, max: number): number {
    if (max === 0) return 0;
    return (value / max) * 100;
  }

  getPercentage(value: number, total: number): number {
    if (total === 0) return 0;
    return (value / total) * 100;
  }

  // Export functions
  exportToPDF() {
    alert('📄 PDF export will be implemented with a library like jsPDF');
    // TODO: Implement PDF export
  }

  exportToExcel() {
    alert('📊 Excel export will be implemented with a library like XLSX');
    // TODO: Implement Excel export
  }

  printReport() {
    window.print();
  }

  fmt(amount: number): string {
    return '₹' + (amount || 0).toLocaleString('en-IN');
  }

  getProgramIcon(program: string): string {
    const icons: any = {
      'Little Explorers': '🌱',
      'Little Juniors': '🦋',
      'Little Seniors': '⭐',
      'DayCare': '🏠'
    };
    return icons[program] || '👶';
  }

  getProgramColor(program: string): string {
    const colors: any = {
      'Little Explorers': 'var(--sun)',
      'Little Juniors': 'var(--sky)',
      'Little Seniors': 'var(--leaf)',
      'DayCare': 'var(--rose)'
    };
    return colors[program] || 'var(--chalk)';
  }

  getStatusColor(status: string): string {
    const colors: any = {
      'Paid': 'var(--leaf)',
      'Partial': 'var(--sun)',
      'Pending': '#ff6b6b'
    };
    return colors[status] || 'var(--chalk-3)';
  }
}
