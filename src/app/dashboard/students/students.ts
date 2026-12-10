import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth';
import { PermissionService } from '../../core/services/permission.service';
import { DatepickerComponent } from '../../shared/datepicker/Datepicker.component';

interface PaymentItem {
  name: string;
  amount: number;
  paid: boolean;
  required: boolean;
}

interface DaycareOption {
  type: 'monthly' | 'yearly' | 'none';
  amount: number;
  paid: boolean;
}

@Component({
  selector: 'app-students',
  standalone: true,
  imports: [CommonModule, FormsModule, DatepickerComponent],
  templateUrl: './students.html',
  styleUrl: './students.scss'
})
export class StudentsComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private permissionService = inject(PermissionService);

  students  = signal<any[]>([]);
  loading   = signal(true);
  saving = signal(false);
  showForm  = false;
  showReceipt = signal(false);
  receiptData: any = null;
  editMode  = false;
  editId: number | null = null;
  search    = '';
  filterPrg = '';

  // Check permissions
  get isOwner() { return this.auth.getUserRole() === 'owner'; }
  get canEdit() { return this.isOwner || this.permissionService.canEditStudents(); }
  get canView() { return this.isOwner || this.permissionService.canViewStudents(); }

  // New admission form data
  studentData = {
    name: '',
    parentName: '',
    age: '',
    address: '',
    phone: '',
    emergencyPhone: '',
    program: '',
    year: '2027',
    term: 'Term 1 (JAN - APRIL)',
  };

  // Programs with fees
  programs = [
    { 
      name: 'Little Explorers', 
      fees: { admission: 4500, kit: 4500, term: 10900 },
      ageRange: '1.5 - 2.5 years'
    },
    { 
      name: 'Little Juniors', 
      fees: { admission: 4500, kit: 4800, term: 11900 },
      ageRange: '2.5 - 4 years'
    },
    { 
      name: 'Little Seniors', 
      fees: { admission: 4500, kit: 4800, term: 11900 },
      ageRange: '4 - 6 years'
    }
  ];

  // Payment tracking
  payments: PaymentItem[] = [
    { name: 'Admission Fee', amount: 0, paid: false, required: true },
    { name: 'Admission Kit', amount: 0, paid: false, required: true },
    { name: 'Term 1 Fee', amount: 0, paid: false, required: true }
  ];

  // Daycare options
  daycare: DaycareOption = {
    type: 'none',
    amount: 0,
    paid: false
  };

  daycareOptions = [
    { value: 'none', label: 'No Daycare', amount: 0 },
    { value: 'monthly', label: 'Daycare Monthly (₹2,500)', amount: 2500 },
    { value: 'yearly', label: 'Daycare Yearly (₹27,000 - Save ₹3,000)', amount: 27000 }
  ];

  programColors: Record<string, string> = {
    'Little Explorers': '#f093fb',  // Pink/Purple
    'Little Juniors':   '#4facfe',  // Blue
    'Little Seniors':   '#43e97b',  // Green
    'DayCare':          '#fa709a',  // Orange/Pink
  };

  ngOnInit() { this.loadStudents(); }

  loadStudents() {
    this.loading.set(true);
    this.api.getStudents().subscribe({
      next: data => {
        const mapped = data.map(s => ({
          id:         s.id,
          name:       s.name,
          program:    s.program || '',
          dob:        s.dob || '',
          parentName: s.parent_name || '',
          phone:      s.phone || '',
          emergencyPhone: s.emergency_phone || '',
          address:    s.address || '',
          age:        s.age || (s.dob ? this.calcAge(s.dob) : '—'),
          feePlan:    s.fee_plan || 'Total Payment',
          feeStatus:  s.fee_status || 'Pending',
          academicYear: s.academic_year || '2027',
          term: s.term || 'Term 1 (JAN - APRIL)',
          admissionFeePaid: s.admission_fee_paid || false,
          kitFeePaid: s.kit_fee_paid || false,
          termFeePaid: s.term_fee_paid || false,
          daycareType: s.daycare_type || 'none',
          daycarePaid: s.daycare_paid || false,
          totalFees: s.total_fees || 0,
          totalPaid: s.total_paid || 0,
          remaining: s.remaining || 0,
          joinDate:   s.join_date
            ? new Date(s.join_date).toLocaleDateString('en-IN')
            : new Date(s.created_at).toLocaleDateString('en-IN'),
          avatar:     s.name?.charAt(0)?.toUpperCase() || '?'
        }));
        this.students.set(mapped);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  calcAge(dob: string): string {
    const birth  = new Date(dob);
    const today  = new Date();
    const months = (today.getFullYear() - birth.getFullYear()) * 12
      + (today.getMonth() - birth.getMonth());
    if (months < 12) return `${months}m`;
    return `${Math.floor(months / 12)}y ${months % 12}m`;
  }

  get filtered() {
    return this.students().filter(s => {
      const matchSearch = !this.search ||
        s.name?.toLowerCase().includes(this.search.toLowerCase()) ||
        s.parentName?.toLowerCase().includes(this.search.toLowerCase());
      const matchPrg = !this.filterPrg || s.program === this.filterPrg;
      return matchSearch && matchPrg;
    });
  }

  feeClass(status: string): string {
    switch (status) {
      case 'Paid':    return 'badge-green';
      case 'Partial': return 'badge-yellow';
      case 'Overdue': return 'badge-red';
      default:        return 'badge-gray';
    }
  }

  get selectedProgram() {
    return this.programs.find(p => p.name === this.studentData.program);
  }

  get totalFees(): number {
    const playscoolTotal = this.payments.reduce((sum, p) => sum + p.amount, 0);
    const daycareTotal = this.daycare.type !== 'none' ? this.daycare.amount : 0;
    return playscoolTotal + daycareTotal;
  }

  get totalPaid(): number {
    const playscoolPaid = this.payments
      .filter(p => p.paid)
      .reduce((sum, p) => sum + p.amount, 0);
    const daycarePaid = this.daycare.paid ? this.daycare.amount : 0;
    return playscoolPaid + daycarePaid;
  }

  get totalRemaining(): number {
    return this.totalFees - this.totalPaid;
  }

  get allRequiredPaid(): boolean {
    return this.payments.every(p => !p.required || p.paid);
  }

  onProgramChange() {
    const program = this.selectedProgram;
    if (program) {
      this.payments[0].amount = program.fees.admission;
      this.payments[1].amount = program.fees.kit;
      this.payments[2].amount = program.fees.term;
    }
  }

  onDaycareChange() {
    const selected = this.daycareOptions.find(d => d.value === this.daycare.type);
    if (selected) {
      this.daycare.amount = selected.amount;
      this.daycare.paid = false;
    }
  }

  openAdd() {
    this.editMode  = false;
    this.editId    = null;
    this.resetAdmissionForm();
    this.showForm  = true;
  }

  openEdit(s: any) {
    this.editMode  = true;
    this.editId    = s.id;
    // Load student data into form
    this.studentData = {
      name: s.name,
      parentName: s.parentName,
      age: s.age,
      address: s.address,
      phone: s.phone,
      emergencyPhone: s.emergencyPhone,
      program: s.program,
      year: s.academicYear || '2027',
      term: s.term || 'Term 1 (JAN - APRIL)'
    };
    
    // Load payment data
    if (s.program) {
      const prog = this.programs.find(p => p.name === s.program);
      if (prog) {
        this.payments[0].amount = prog.fees.admission;
        this.payments[0].paid = s.admissionFeePaid;
        this.payments[1].amount = prog.fees.kit;
        this.payments[1].paid = s.kitFeePaid;
        this.payments[2].amount = prog.fees.term;
        this.payments[2].paid = s.termFeePaid;
      }
    }
    
    this.daycare.type = s.daycareType || 'none';
    this.daycare.paid = s.daycarePaid;
    this.onDaycareChange();
    
    this.showForm = true;
  }

  closeForm() { 
    this.showForm = false; 
    this.resetAdmissionForm();
  }

  resetAdmissionForm() {
    this.studentData = {
      name: '',
      parentName: '',
      age: '',
      address: '',
      phone: '',
      emergencyPhone: '',
      program: '',
      year: '2027',
      term: 'Term 1 (JAN - APRIL)',
    };
    this.payments.forEach(p => p.paid = false);
    this.daycare = { type: 'none', amount: 0, paid: false };
  }

  validateForm(): boolean {
    if (!this.studentData.name.trim()) {
      alert('❌ Student name is required');
      return false;
    }

    if (!this.studentData.parentName.trim()) {
      alert('❌ Parent name is required');
      return false;
    }

    if (!this.studentData.age.trim()) {
      alert('❌ Student age is required');
      return false;
    }

    if (!this.studentData.phone.trim()) {
      alert('❌ Parent phone number is required');
      return false;
    }

    if (!this.studentData.emergencyPhone.trim()) {
      alert('❌ Emergency phone number is required');
      return false;
    }

    if (!this.studentData.program) {
      alert('❌ Please select a program');
      return false;
    }

    // Validate phone numbers
    const phoneRegex = /^[6-9]\d{9}$/;
    const cleanPhone = this.studentData.phone.replace(/[\s\-\(\)]/g, '');
    const cleanEmergency = this.studentData.emergencyPhone.replace(/[\s\-\(\)]/g, '');

    if (!phoneRegex.test(cleanPhone)) {
      alert('❌ Invalid phone number. Please enter a 10-digit number starting with 6-9');
      return false;
    }

    if (!phoneRegex.test(cleanEmergency)) {
      alert('❌ Invalid emergency phone number. Please enter a 10-digit number starting with 6-9');
      return false;
    }

    if (cleanPhone === cleanEmergency) {
      alert('⚠️ Warning: Phone number and emergency number are the same');
    }

    return true;
  }

  async saveStudent() {
    if (!this.validateForm()) return;

    this.saving.set(true);

    // Calculate DOB from age
    const ageMatch = this.studentData.age.match(/(\d+\.?\d*)/);
    const ageYears = ageMatch ? parseFloat(ageMatch[1]) : 2;
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - Math.floor(ageYears));
    
    // Determine fee plan
    let feePlan = 'Term I Fee';
    if (this.daycare.type === 'monthly') {
      feePlan = 'Playschool + Daycare Monthly';
    } else if (this.daycare.type === 'yearly') {
      feePlan = 'Playschool + Daycare Annual';
    } else if (this.allRequiredPaid) {
      feePlan = 'Total Payment';
    }

    const payload = {
      name: this.studentData.name.trim(),
      parent_name: this.studentData.parentName.trim(),
      phone: this.studentData.phone.trim(),
      emergency_phone: this.studentData.emergencyPhone.trim(),
      age: this.studentData.age,
      address: this.studentData.address.trim(),
      program: this.studentData.program,
      dob: dob.toISOString().split('T')[0],
      fee_plan: feePlan,
      academic_year: this.studentData.year,
      term: this.studentData.term,
      admission_fee_paid: this.payments[0].paid,
      kit_fee_paid: this.payments[1].paid,
      term_fee_paid: this.payments[2].paid,
      daycare_type: this.daycare.type,
      daycare_paid: this.daycare.paid,
      total_fees: this.totalFees,
      total_paid: this.totalPaid,
      remaining: this.totalRemaining
    };

    const req = this.editId
      ? this.api.updateStudent(this.editId, payload)
      : this.api.createStudent(payload);

    req.subscribe({
      next: (response: any) => {
        this.saving.set(false);
        if (!this.editId) {
          // Show receipt for new admission
          this.receiptData = {
            ...payload,
            admissionDate: new Date().toLocaleDateString('en-IN'),
            id: response.data?.student?.id || response.data?.id || 'NEW'
          };
          this.showReceipt.set(true);
        } else {
          this.closeForm();
          this.loadStudents();
          alert('✅ Student updated successfully!');
        }
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Save error:', err);
        alert('❌ Failed to save: ' + (err.error?.message || err.message));
      }
    });
  }

  printReceipt() {
    window.print();
  }

  closeReceipt() {
    this.showReceipt.set(false);
    this.showForm = false;
    this.resetAdmissionForm();
    this.loadStudents();
  }

  deleteStudent(id: number) {
    if (!confirm('Delete this student? This cannot be undone.')) return;
    this.api.deleteStudent(id).subscribe({
      next: () => this.loadStudents(),
      error: () => alert('Failed to delete student.')
    });
  }
}