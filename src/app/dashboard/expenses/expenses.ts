import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

interface Expense {
  id?: number;
  category: string;
  subcategory?: string;
  description: string;
  amount: number;
  payment_method?: string;
  vendor_name?: string;
  bill_number?: string;
  date: string;
  month: string;
  academic_year: string;
  status: string;
  receipt_url?: string;
  notes?: string;
  added_by_name?: string;
}

@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './expenses.html',
  styleUrl: './expenses.scss'
})
export class ExpensesComponent implements OnInit {
  private api = inject(ApiService);

  expenses = signal<Expense[]>([]);
  loading = signal(true);
  saving = signal(false);
  showForm = false;
  editMode = false;
  editId: number | null = null;

  // Filters
  filterCategory = '';
  filterMonth = '';
  search = '';

  // Categories
  categories = [
    'Salary',
    'Rent',
    'Utilities',
    'Supplies',
    'Maintenance',
    'Marketing',
    'Food',
    'Transport',
    'Insurance',
    'Other'
  ];

  paymentMethods = ['Cash', 'Bank Transfer', 'Card', 'Cheque', 'UPI'];

  currentYear = this.getCurrentAcademicYear();
  currentMonth = this.getCurrentMonth();

  newExpense: Expense = {
    category: 'Salary',
    description: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    month: this.currentMonth,
    academic_year: this.currentYear,
    status: 'Paid'
  };

  // Summary stats
  totalExpenses = signal(0);
  monthlyExpenses = signal(0);
  categoryBreakdown = signal<any[]>([]);

  ngOnInit() {
    this.loadExpenses();
    this.loadSummary();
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

  getCurrentMonth(): string {
    return new Date().toLocaleString('en-US', { month: 'long' });
  }

  loadExpenses() {
    this.loading.set(true);
    const params: any = { academic_year: this.currentYear };
    
    if (this.filterCategory) params.category = this.filterCategory;
    if (this.filterMonth) params.month = this.filterMonth;

    this.api.get('expenses', params).subscribe({
      next: (data) => {
        this.expenses.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading expenses:', err);
        this.loading.set(false);
      }
    });
  }

  loadSummary() {
    this.api.get('expenses/summary', { 
      academic_year: this.currentYear,
      month: this.currentMonth 
    }).subscribe({
      next: (data) => {
        this.monthlyExpenses.set(data.grand_total || 0);
        this.categoryBreakdown.set(data.by_category || []);
      },
      error: (err) => console.error('Error loading summary:', err)
    });

    // Get yearly total
    this.api.get('expenses/summary', { academic_year: this.currentYear }).subscribe({
      next: (data) => {
        this.totalExpenses.set(data.grand_total || 0);
      },
      error: (err) => console.error('Error loading yearly total:', err)
    });
  }

  get filtered() {
    let result = this.expenses();
    
    if (this.search) {
      const s = this.search.toLowerCase();
      result = result.filter(e => 
        e.description?.toLowerCase().includes(s) ||
        e.vendor_name?.toLowerCase().includes(s) ||
        e.category?.toLowerCase().includes(s)
      );
    }
    
    return result;
  }

  openAdd() {
    this.editMode = false;
    this.editId = null;
    this.newExpense = {
      category: 'Salary',
      description: '',
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      month: this.currentMonth,
      academic_year: this.currentYear,
      status: 'Paid'
    };
    this.showForm = true;
  }

  openEdit(expense: Expense) {
    this.editMode = true;
    this.editId = expense.id!;
    this.newExpense = { ...expense };
    this.showForm = true;
  }

  closeForm() {
    this.showForm = false;
    this.editMode = false;
    this.editId = null;
  }

  saveExpense() {
    if (!this.newExpense.description || !this.newExpense.amount || 
        !this.newExpense.month || !this.newExpense.academic_year) {
      alert('❌ Please fill in all required fields (Description, Amount, Month, Academic Year).');
      return;
    }

    this.saving.set(true);

    const apiCall = this.editMode
      ? this.api.put(`expenses/${this.editId}`, this.newExpense)
      : this.api.post('expenses', this.newExpense);

    apiCall.subscribe({
      next: () => {
        this.saving.set(false);
        const verb = this.editMode ? 'updated' : 'added';
        alert(`✅ Expense ${verb} successfully!`);
        this.closeForm();
        this.loadExpenses();
        this.loadSummary();
      },
      error: (err) => {
        this.saving.set(false);
        alert('❌ Failed to save expense: ' + (err.error?.error || err.message));
      }
    });
  }

  deleteExpense(id: number) {
    if (!confirm('Delete this expense?')) return;

    this.api.delete(`expenses/${id}`).subscribe({
      next: () => {
        alert('✅ Expense deleted.');
        this.loadExpenses();
        this.loadSummary();
      },
      error: (err) => {
        alert('❌ Failed to delete: ' + (err.error?.error || err.message));
      }
    });
  }

  getCategoryIcon(category: string): string {
    const icons: any = {
      'Salary': '💰',
      'Rent': '🏢',
      'Utilities': '⚡',
      'Supplies': '📦',
      'Maintenance': '🔧',
      'Marketing': '📢',
      'Food': '🍽️',
      'Transport': '🚗',
      'Insurance': '🛡️',
      'Other': '📝'
    };
    return icons[category] || '📝';
  }

  getCategoryColor(category: string): string {
    const colors: any = {
      'Salary': 'var(--sun)',
      'Rent': 'var(--sky)',
      'Utilities': 'var(--leaf)',
      'Supplies': 'var(--rose)',
      'Maintenance': '#ff9800',
      'Marketing': '#9c27b0',
      'Food': '#4caf50',
      'Transport': '#2196f3',
      'Insurance': '#00bcd4',
      'Other': '#607d8b'
    };
    return colors[category] || '#607d8b';
  }

  fmt(amount: number): string {
    return '₹' + (amount || 0).toLocaleString('en-IN');
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-IN');
  }
}
