import { ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { UiService } from '../../core/services/ui.service';
import { todayISO } from '../../core/school';
import { DateField } from '../../shared/date-field/date-field';
import { NotifyResultComponent, NotifyResult } from '../../shared/notify-result/notify-result';
import { studentCode } from '../../shared/student-id';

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
  selector: 'app-student-admission',
  standalone: true,
  imports: [NotifyResultComponent, DateField, CommonModule, FormsModule],
  templateUrl: './student-admission.html',
  styleUrl: './student-admission.scss'
})
export class StudentAdmissionComponent implements OnInit {
  /** Date-of-birth calendar opens around a typical playschool age (3 years ago). */
  readonly dobOpenAt = (() => { const d = new Date(); return `${d.getFullYear() - 3}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; })();
  private api = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  private ui = inject(UiService);
  private route = inject(ActivatedRoute);
  /** Set when this admission was started from an enquiry (marked Converted after saving). */
  private enquiryId: number | null = null;

  /** Prices come from the Fee Structure page (the numbers below are only the fallback). */
  /** Year and term from the school calendar (running term, or the next one in a break). */
  calYear = '';
  calTerm = '';
  private loadTerm() {
    const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    this.api.getCalendar().subscribe({
      next: r => {
        const t = r.current;
        if (!t) return;
        const s = new Date(t.start_date + 'T00:00:00'), e = new Date(t.end_date + 'T00:00:00');
        const sy = s.getFullYear() !== e.getFullYear() ? ' ' + s.getFullYear() : '';
        this.calYear = t.academic_year;
        this.calTerm = `${t.name} (${MON[s.getMonth()]}${sy} – ${MON[e.getMonth()]} ${e.getFullYear()})`;
        if (!this.studentData.year) { this.studentData.year = this.calYear; this.studentData.term = this.calTerm; }
        this.cdr.markForCheck();
      },
      error: () => {},
    });
  }

  ngOnInit() {
    this.loadTerm();
    this.loadQuote();
    const q = this.route.snapshot.queryParamMap;
    if (q.get('enquiry')) {
      this.enquiryId = Number(q.get('enquiry')) || null;
      const child = (q.get('child') || '').trim().split(/\s+/).filter(Boolean);
      this.studentData.firstName = child.shift() || '';
      this.studentData.lastName = child.join(' ');
      this.studentData.parentName = q.get('parent') || '';
      this.studentData.phone = q.get('phone') || '';
      if (q.get('program')) this.selectProgram(q.get('program')!);
    }
    this.api.getPriceList().subscribe({
      next: p => {
        for (const prog of this.programs) {
          const live = p.programs?.[prog.name];
          if (live) prog.fees = { admission: +live.admission, kit: +live.kit, term: +live.term };
        }
        const m = +p.daycare?.monthly, y = +p.daycare?.yearly;
        if (m && y) {
          this.daycareOptions = [
            { value: 'none', label: 'No Daycare', amount: 0 },
            { value: 'monthly', label: `Daycare Monthly (₹${m.toLocaleString('en-IN')})`, amount: m },
            { value: 'yearly', label: `Daycare Yearly (₹${y.toLocaleString('en-IN')})`, amount: y },
          ];
        }
        this.onProgramChange();
        if (this.daycare.type !== 'none') this.onDaycareChange();
        this.cdr.markForCheck();   // zoneless app: redraw after the async update
      },
      error: () => this.ui.toast('Showing the built-in prices — could not load the latest fee structure.', 'info')
    });
  }

  // Student Details
  studentData = {
    firstName: '',
    lastName: '',
    parentName: '',
    dob: '',
    address: '',
    phone: '',
    emergencyPhone: '',
    parentEmail: '',
    program: '',
    year: '',
    term: '',
    startDate: todayISO(),
  };

  /** Email result + WhatsApp link for the receipt, shown after admission. */
  receiptNotify = signal<NotifyResult | null>(null);
  readonly studentCode = studentCode;

  calculatedAge = '';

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

  saving = signal(false);
  showReceipt = signal(false);
  receiptData: any = null;
  
  // Today's date for DOB max value
  get today(): string {
    return todayISO();
  }

  get selectedProgram() {
    return this.programs.find(p => p.name === this.studentData.program);
  }

  onProgramChange() {
    const program = this.selectedProgram;
    if (program) {
      this.payments[0].amount = program.fees.admission;
      this.payments[1].amount = program.fees.kit;
      const q = this.quote?.programs?.[program.name];
      this.payments[2].amount = q ? q.amount : program.fees.term;
    }
  }

  /** Term fee per class for a child joining today (pro-rated by working days if the term has started). */
  quote: any = null;
  packageFor(prog: any) { return prog.fees.admission + prog.fees.kit + (this.quote?.programs?.[prog.name]?.amount ?? prog.fees.term); }
  get termQuote() { return this.quote?.programs?.[this.studentData.program] || null; }
  quoteError = '';
  private quoteSeq = 0;
  /** Works out the term and term fee for the chosen start date (the server has the calendar). */
  private loadQuote() {
    const seq = ++this.quoteSeq;
    this.api.getAdmissionQuote(this.studentData.startDate).subscribe({
      next: q => {
        if (seq !== this.quoteSeq) return;          // an older answer arriving late
        this.quote = q; this.quoteError = '';
        if (q?.term?.name) this.payments[2].name = `${q.term.name} Fee`;
        if (q?.term) { this.studentData.year = q.term.academic_year; this.studentData.term = q.label; }
        this.onProgramChange();
        this.cdr.markForCheck();
      },
      error: err => {
        if (seq !== this.quoteSeq) return;
        this.quote = null;
        this.quoteError = err?.error?.error || 'Could not work out the term for that date.';
        this.onProgramChange();
        this.cdr.markForCheck();
      },
    });
  }

  onStartChange(d: string) {
    if (!d || d === this.studentData.startDate) return;
    this.studentData.startDate = d;
    this.loadQuote();
  }

  niceDate(iso: string, withDay = true) {
    if (!iso) return '';
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { ...(withDay ? { weekday: 'short' } : {}), day: 'numeric', month: 'short', year: 'numeric' } as any);
  }
  /** Day the child is actually counted from (the term's first day if they start before it opens). */
  get countedFrom(): string { return this.termQuote?.from || this.quote?.term?.start_date || this.studentData.startDate; }

  onDaycareChange() {
    const selected = this.daycareOptions.find(d => d.value === this.daycare.type);
    if (selected) {
      this.daycare.amount = selected.amount;
      this.daycare.paid = false; // Reset payment status
    }
  }

  // Calculate age from DOB
  onDobChange() {
    if (!this.studentData.dob) {
      this.calculatedAge = '';
      return;
    }

    const birthDate = new Date(this.studentData.dob);
    const today = new Date();
    
    let years = today.getFullYear() - birthDate.getFullYear();
    let months = today.getMonth() - birthDate.getMonth();
    
    if (months < 0) {
      years--;
      months += 12;
    }
    
    // Adjust if birth day hasn't occurred yet this month
    if (today.getDate() < birthDate.getDate()) {
      months--;
      if (months < 0) {
        years--;
        months += 12;
      }
    }
    
    if (years > 0 && months > 0) {
      this.calculatedAge = `${years} years ${months} months`;
    } else if (years > 0) {
      this.calculatedAge = `${years} years`;
    } else {
      this.calculatedAge = `${months} months`;
    }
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

  // ── View helpers for the redesigned page ──
  selectProgram(name: string) {
    this.studentData.program = name;
    this.onProgramChange();
  }

  selectDaycare(value: string) {
    this.daycare.type = value as DaycareOption['type'];
    this.onDaycareChange();
  }

  /** "Kavin S" — first name + last name / initial. */
  get fullName(): string {
    return [this.studentData.firstName, this.studentData.lastName].map(s => (s || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ');
  }

  get initials(): string {
    const f = this.studentData.firstName.trim(), l = this.studentData.lastName.trim();
    return f ? (f[0] + (l[0] ?? '')).toUpperCase() : '?';
  }

  get paidPercent(): number {
    return this.totalFees ? Math.round((this.totalPaid / this.totalFees) * 100) : 0;
  }

  get daycareLabel(): string {
    return this.daycare.type === 'monthly' ? 'Daycare (Monthly)'
         : this.daycare.type === 'yearly' ? 'Daycare (Yearly)' : '';
  }

  get childStepDone(): boolean {
    return !!(this.studentData.firstName.trim() && this.studentData.dob && this.studentData.program);
  }

  get parentStepDone(): boolean {
    return !!(this.studentData.parentName.trim() && this.studentData.phone.trim()
              && this.studentData.emergencyPhone.trim() && this.studentData.parentEmail.trim());
  }

  get feeStepDone(): boolean {
    return !!this.studentData.program && this.totalPaid > 0;
  }

  async validateForm(): Promise<boolean> {
    // Required fields
    if (!this.studentData.firstName.trim()) {
      this.ui.error('Enter the child’s first name');
      return false;
    }

    if (!this.studentData.parentName.trim()) {
      this.ui.error('Parent name is required');
      return false;
    }

    if (!this.studentData.dob) {
      this.ui.error('Student date of birth is required');
      return false;
    }

    if (!this.studentData.phone.trim()) {
      this.ui.error('Parent phone number is required');
      return false;
    }

    const email = this.studentData.parentEmail.trim();
    if (!email) {
      this.ui.error('Parent email is required');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) {
      this.ui.error('That parent email address doesn\'t look right');
      return false;
    }

    if (!this.studentData.emergencyPhone.trim()) {
      this.ui.error('Emergency phone number is required');
      return false;
    }

    if (!this.studentData.program) {
      this.ui.error('Please select a program');
      return false;
    }

    // Validate phone numbers
    const phoneRegex = /^[6-9]\d{9}$/;
    const cleanPhone = this.studentData.phone.replace(/[\s\-\(\)]/g, '');
    const cleanEmergency = this.studentData.emergencyPhone.replace(/[\s\-\(\)]/g, '');

    if (!phoneRegex.test(cleanPhone)) {
      this.ui.error('Invalid phone number. Please enter a 10-digit number starting with 6-9');
      return false;
    }

    if (!phoneRegex.test(cleanEmergency)) {
      this.ui.error('Invalid emergency phone number. Please enter a 10-digit number starting with 6-9');
      return false;
    }

    if (cleanPhone === cleanEmergency) {
      this.ui.error('Warning: Phone number and emergency number are the same');
    }

    // Anything left unpaid? Ask once, in the page's own dialog.
    if (this.totalRemaining > 0) {
      const anyPaid = this.payments.some(p => p.paid) || this.daycare.paid;
      const ok = await this.ui.confirm({
        title: anyPaid ? `Save with ₹${this.totalRemaining.toLocaleString('en-IN')} still due?` : 'Save without any payment?',
        message: 'The balance will show on the Fees page, where you can collect it later. ' +
                 'Admission fee, kit and term fee should be cleared within 1 month.',
        confirmLabel: 'Save admission',
      });
      if (!ok) return false;
    }

    return true;
  }

  async saveAdmission() {
    if (!(await this.validateForm())) return;

    this.saving.set(true);

    // One admission bill covers the package (+ daycare if chosen); the API prices it.
    const feePlan = 'Total Payment';

    // Prepare student payload
    const studentPayload = {
      name: this.fullName,
      first_name: this.studentData.firstName.replace(/\s+/g, ' ').trim(),
      last_name: this.studentData.lastName.replace(/\s+/g, ' ').trim(),
      parent_name: this.studentData.parentName.trim(),
      phone: this.studentData.phone.trim(),
      emergency_phone: this.studentData.emergencyPhone.trim(),
      parent_email: this.studentData.parentEmail.trim(),
      age: this.calculatedAge, // Send calculated age
      dob: this.studentData.dob,
      address: this.studentData.address.trim(),
      program: this.studentData.program,
      fee_plan: feePlan,
      academic_year: this.studentData.year,
      term: this.studentData.term,
      start_date: this.studentData.startDate,
      // Payment details
      admission_fee_paid: this.payments[0].paid,
      kit_fee_paid: this.payments[1].paid,
      term_fee_paid: this.payments[2].paid,
      daycare_type: this.daycare.type,
      daycare_paid: this.daycare.paid,
      total_fees: this.totalFees,
      total_paid: this.totalPaid,
      remaining: this.totalRemaining
    };

    this.api.createStudent(studentPayload).subscribe({
      next: (response: any) => {
        this.saving.set(false);
        this.receiptNotify.set(response.notify || null);
        this.receiptData = {
          ...studentPayload,
          startLabel: this.niceDate(this.countedFrom, false),
          admissionDate: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
          dueDate: new Date(Date.now() + 30 * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
          dobLabel: studentPayload.dob
            ? new Date(studentPayload.dob + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
          id: response.data?.student?.id || 'NEW'
        };
        this.showReceipt.set(true);
        if (this.enquiryId) {
          this.api.updateEnquiryStatus(this.enquiryId, 'Converted').subscribe({ error: () => {} });
          this.enquiryId = null;
        }
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Admission error:', err);
        this.ui.errorFrom(err, 'Could not save the admission.');
      }
    });
  }

  printReceipt() {
    window.print();
  }

  closeReceipt() {
    this.showReceipt.set(false);
    this.receiptNotify.set(null);
    this.resetForm();
  }

  resetForm() {
    this.studentData = {
      firstName: '',
    lastName: '',
      parentName: '',
      dob: '',
      address: '',
      phone: '',
      emergencyPhone: '',
      parentEmail: '',
      program: '',
      year: this.calYear,
      term: this.calTerm,
      startDate: todayISO(),
    };
    this.loadQuote();
    this.calculatedAge = '';
    this.payments.forEach(p => p.paid = false);
    this.daycare = { type: 'none', amount: 0, paid: false };
  }
}
