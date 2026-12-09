import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

interface FeeStructure {
  id?: number;
  program: string;
  plan_type: string;
  amount: number;
  discount_percentage: number;
  academic_year: string;
  is_active: boolean;
}

interface ProgramFees {
  [key: string]: number | string;
  ageRange: string;
  mascot: string;
  termPeriod: string;
}

interface FeeInfoType {
  [program: string]: ProgramFees;
}

@Component({
  selector: 'app-fee-structure',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './fee-structure-2027.html',
  styleUrl: './fee-structure.scss'
})
export class FeeStructureComponent implements OnInit {
  private api = inject(ApiService);

  feeStructures = signal<FeeStructure[]>([]);
  loading = signal(true);
  saving = signal(false);
  
  programs = ['Little Explorers', 'Little Juniors', 'Little Seniors', 'DayCare'];
  planTypes = ['Admission Fee', 'Admission Kit', 'Term I Fee', 'Total Payment'];
  daycareTypes = ['Monthly Fee', 'Annual Fee'];
  currentYear = this.getCurrentAcademicYear();
  
  // 2027 Fee Structure Information
  feeInfo: FeeInfoType = {
    'Little Explorers': {
      'Admission Fee': 4500,
      'Admission Kit': 4500,
      'Term I Fee': 10900,
      'Total Payment': 19900,
      ageRange: '1.5 - 2.5 years',
      mascot: 'Mr. Benny (Blue)',
      termPeriod: 'January - April 2027'
    },
    'Little Juniors': {
      'Admission Fee': 4500,
      'Admission Kit': 4800,
      'Term I Fee': 11900,
      'Total Payment': 21200,
      ageRange: '2.5 - 4 years',
      mascot: 'Mr. Ruddy (Red)',
      termPeriod: 'January - April 2027'
    },
    'Little Seniors': {
      'Admission Fee': 4500,
      'Admission Kit': 4800,
      'Term I Fee': 11900,
      'Total Payment': 21200,
      ageRange: '4 - 6 years',
      mascot: 'Mr. Greenz (Green)',
      termPeriod: 'January - April 2027'
    },
    'DayCare': {
      'Monthly Fee': 2500,
      'Annual Fee': 27000,
      ageRange: '1.5 - 6 years',
      mascot: 'All Programs',
      termPeriod: 'Full Year (12:30 PM - 5:00 PM)'
    }
  };
  
  selectedProgram = 'Little Explorers';
  
  // Form data for each plan type
  planData: Record<string, { amount: number; discount: number }> = {
    'Admission Fee': { amount: 4500, discount: 0 },
    'Admission Kit': { amount: 4500, discount: 0 },
    'Term I Fee': { amount: 10900, discount: 0 },
    'Total Payment': { amount: 19900, discount: 0 },
    'Monthly Fee': { amount: 2500, discount: 0 },
    'Annual Fee': { amount: 27000, discount: 10 }
  };

  ngOnInit() {
    this.loadFeeStructures();
  }

  getCurrentAcademicYear(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0-indexed (0 = January)
    
    // If before April (month < 3), we're in the previous academic year
    if (month < 3) {
      return `${year - 1}-${year.toString().slice(2)}`;
    }
    return `${year}-${(year + 1).toString().slice(2)}`;
  }

  loadFeeStructures() {
    this.loading.set(true);
    this.api.getFeeStructures(this.currentYear).subscribe({
      next: (data) => {
        this.feeStructures.set(data);
        this.loadProgramData();
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading fee structures:', err);
        this.loading.set(false);
      }
    });
  }

  loadProgramData() {
    const structures = this.feeStructures().filter(
      f => f.program === this.selectedProgram && f.academic_year === this.currentYear
    );
    
    structures.forEach(s => {
      if (this.planData[s.plan_type]) {
        this.planData[s.plan_type] = {
          amount: s.amount,
          discount: s.discount_percentage
        };
      }
    });
  }

  selectProgram(program: string) {
    this.selectedProgram = program;
    this.loadProgramData();
    // Auto-load program-specific amounts
    const info = this.feeInfo[program];
    if (info) {
      if (program === 'DayCare') {
        const monthlyFee = info['Monthly Fee'];
        const annualFee = info['Annual Fee'];
        this.planData['Monthly Fee'] = { 
          amount: typeof monthlyFee === 'number' ? monthlyFee : 0, 
          discount: 0 
        };
        this.planData['Annual Fee'] = { 
          amount: typeof annualFee === 'number' ? annualFee : 0, 
          discount: 10 
        };
      } else {
        const admissionFee = info['Admission Fee'];
        const admissionKit = info['Admission Kit'];
        const term1Fee = info['Term I Fee'];
        const totalPayment = info['Total Payment'];
        
        this.planData['Admission Fee'] = { 
          amount: typeof admissionFee === 'number' ? admissionFee : 0, 
          discount: 0 
        };
        this.planData['Admission Kit'] = { 
          amount: typeof admissionKit === 'number' ? admissionKit : 0, 
          discount: 0 
        };
        this.planData['Term I Fee'] = { 
          amount: typeof term1Fee === 'number' ? term1Fee : 0, 
          discount: 0 
        };
        this.planData['Total Payment'] = { 
          amount: typeof totalPayment === 'number' ? totalPayment : 0, 
          discount: 0 
        };
      }
    }
  }

  get currentPlanTypes(): string[] {
    return this.selectedProgram === 'DayCare' ? this.daycareTypes : this.planTypes;
  }

  get programInfo(): ProgramFees | undefined {
    return this.feeInfo[this.selectedProgram];
  }

  calculateEffectiveMonthly(planType: string): number {
    // For 2027 structure, show monthly equivalent
    const data = this.planData[planType];
    if (!data.amount) return 0;
    
    if (planType === 'Monthly Fee') return data.amount;
    if (planType === 'Annual Fee') return Math.round(data.amount / 12);
    if (planType === 'Term I Fee') return Math.round(data.amount / 4); // 4 months (Jan-Apr)
    if (planType === 'Total Payment') {
      // Total payment covers admission + kit + term
      return Math.round(data.amount / 4); // Roughly 4 months
    }
    
    return 0;
  }

  calculateSavings(planType: string): number {
    if (planType === 'Annual Fee' && this.selectedProgram === 'DayCare') {
      const monthlyAnnual = this.planData['Monthly Fee'].amount * 12;
      return monthlyAnnual - this.planData['Annual Fee'].amount;
    }
    return 0;
  }

  saveFeeStructure() {
    // Validate that at least one amount is entered
    const planTypesToCheck = this.selectedProgram === 'DayCare' ? this.daycareTypes : this.planTypes;
    const hasData = planTypesToCheck.some(planType => this.planData[planType]?.amount > 0);
    
    if (!hasData) {
      alert('❌ Please enter at least one fee amount before saving.');
      return;
    }
    
    this.saving.set(true);
    
    const structures: FeeStructure[] = planTypesToCheck.map(planType => ({
      program: this.selectedProgram,
      plan_type: planType,
      amount: Number(this.planData[planType]?.amount) || 0,
      discount_percentage: Number(this.planData[planType]?.discount) || 0,
      academic_year: this.currentYear,
      is_active: true
    }));

    console.log('=== SAVING FEE STRUCTURES (2027 Model) ===');
    console.log('Program:', this.selectedProgram);
    console.log('Academic Year:', this.currentYear);
    console.log('Structures:', JSON.stringify(structures, null, 2));

    this.api.saveFeeStructures(structures).subscribe({
      next: (response) => {
        console.log('=== SAVE SUCCESS ===');
        console.log('Response:', response);
        this.saving.set(false);
        alert(`✅ Fee structure saved for ${this.selectedProgram} (${this.currentYear})!\n\nStructure: 2027 Model with ${planTypesToCheck.length} fee types.`);
        this.loadFeeStructures();
      },
      error: (err) => {
        console.error('=== SAVE ERROR ===');
        console.error('Full error:', err);
        this.saving.set(false);
        
        let errorMsg = 'Failed to save fee structure.';
        if (err?.error?.error) errorMsg = err.error.error;
        else if (err?.error?.message) errorMsg = err.error.message;
        else if (err?.message) errorMsg = err.message;
        
        if (err.status === 0) {
          alert('❌ Cannot connect to server!\n\nPlease check:\n1. Backend is running\n2. Internet connection\n3. CORS settings');
        } else {
          alert(`❌ Error: ${errorMsg}\n\nStatus: ${err.status || 'Unknown'}\n\nCheck console for details.`);
        }
      }
    });
  }

  copyFromProgram(sourceProgram: string) {
    const structures = this.feeStructures().filter(
      f => f.program === sourceProgram && f.academic_year === this.currentYear
    );
    
    structures.forEach(s => {
      if (this.planData[s.plan_type]) {
        this.planData[s.plan_type] = {
          amount: s.amount,
          discount: s.discount_percentage
        };
      }
    });
  }

  fmt(amount: number): string {
    return '₹' + (amount || 0).toLocaleString('en-IN');
  }

  getIcon(planType: string): string {
    const icons: Record<string, string> = {
      'Admission Fee': '🎓',
      'Admission Kit': '🎒',
      'Term I Fee': '📅',
      'Total Payment': '💎',
      'Monthly Fee': '📆',
      'Annual Fee': '🏆'
    };
    return icons[planType] || '📋';
  }

  getIconBackground(planType: string): string {
    const backgrounds: Record<string, string> = {
      'Admission Fee': 'rgba(26, 143, 209, 0.15)',
      'Admission Kit': 'rgba(232, 130, 12, 0.15)',
      'Term I Fee': 'rgba(224, 70, 124, 0.15)',
      'Total Payment': 'rgba(34, 160, 90, 0.15)',
      'Monthly Fee': 'rgba(26, 143, 209, 0.15)',
      'Annual Fee': 'rgba(34, 160, 90, 0.15)'
    };
    return backgrounds[planType] || 'rgba(148, 163, 184, 0.15)';
  }

  getDescription(planType: string): string {
    const descriptions: Record<string, string> = {
      'Admission Fee': 'One-time fee for all programs',
      'Admission Kit': 'Uniforms + Bag + ID + Materials',
      'Term I Fee': 'January - April 2027',
      'Total Payment': 'Complete package (all inclusive)',
      'Monthly Fee': 'Pay per month',
      'Annual Fee': 'Full year advance (10% discount)'
    };
    return descriptions[planType] || '';
  }

  getProgramAmount(planType: string): number {
    const info = this.feeInfo[this.selectedProgram];
    if (!info) return 0;
    const value = info[planType];
    return typeof value === 'number' ? value : 0;
  }

  getPaymentDue(planType: string): string {
    if (planType === 'Monthly Fee') return 'Every month';
    if (planType === 'Annual Fee') return 'At the time of admission (yearly)';
    return 'At the time of admission';
  }

  getNotes(planType: string): string {
    if (planType === 'Admission Fee') return 'One-time, 1.5-6 years';
    if (planType === 'Admission Kit') return 'Opening offer till April 2028';
    if (planType === 'Term I Fee') return '4 months (Jan-Apr)';
    if (planType === 'Total Payment') return 'Best value - all inclusive';
    if (planType === 'Monthly Fee') return 'Flexible payment';
    if (planType === 'Annual Fee') return 'Save ₹3,000 (10% discount)';
    return '';
  }
}
