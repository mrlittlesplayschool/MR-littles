import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, OnDestroy, signal, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth';
import { PermissionService } from '../../core/services/permission.service';
import { DatepickerComponent } from '../../shared/datepicker/Datepicker.component';

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule,DatepickerComponent],
  templateUrl: './attendance.html',
  styleUrl: './attendance.scss'
})
export class AttendanceComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private permissionService = inject(PermissionService);
  private cdr = inject(ChangeDetectorRef);

  // students array with status + avatar built in — matches HTML exactly
  allStudents: any[] = []; // Store all students
  students: any[] = [];     // Filtered students for display
  loading   = signal(true);
  saved     = false;
  saveTimeout: any = null; // For auto-hiding saved state

  selectedDate    = new Date().toISOString().split('T')[0];
  selectedProgram = 'All';
  programs        = ['All', 'Little Explorers', 'Little Juniors', 'Little Seniors', 'DayCare'];

  // Check permissions
  get isOwner() { return this.auth.getUserRole() === 'owner'; }
  get canEdit() { return this.isOwner || this.permissionService.canEditAttendance(); }
  get canView() { return this.isOwner || this.permissionService.canViewAttendance(); }

  ngOnInit() { 
    // Start with 'All' tab selected
    this.selectedProgram = 'All';
    this.loadData(); 
  }

  loadData() {
    this.loading.set(true);
    this.api.getStudents().subscribe({
      next: allStudents => {
        // Build student list with avatar and default status
        const mapped = allStudents.map(s => ({
          ...s,
          avatar: s.name?.charAt(0)?.toUpperCase() || '?',
          status: ''
        }));

        // Load existing attendance for selected date
        this.api.getAttendance(this.selectedDate).subscribe({
          next: records => {
            records.forEach(r => {
              const found = mapped.find(s => s.id === r.student_id);
              if (found) found.status = r.status;
            });
            this.allStudents = mapped; // Store all students
            this.applyFilter(); // Apply current filter
            this.loading.set(false);
          },
          error: () => {
            this.allStudents = mapped; // Store all students
            this.applyFilter(); // Apply current filter
            this.loading.set(false);
          }
        });
      },
      error: () => this.loading.set(false)
    });
  }

  applyFilter() {
    if (this.selectedProgram === 'All') {
      this.students = [...this.allStudents];
    } else {
      this.students = this.allStudents.filter(s => s.program === this.selectedProgram);
    }
    console.log(`Filtered to ${this.selectedProgram}: ${this.students.length} students`);
  }

  onDateChange() { 
    console.log('Date changed to:', this.selectedDate);
    this.saved = false; // Reset saved state when date changes
    this.loadData(); 
  }

  // Called when program tab clicked
  selectProgram(p: string) {
    this.selectedProgram = p;
    this.applyFilter(); // Just filter, don't reload
  }

  setStatus(studentId: number, status: string) {
    // Update status in both allStudents and filtered students
    const student = this.allStudents.find(st => st.id === studentId);
    if (student) {
      student.status = status;
    }
    // Also update in filtered list for immediate UI update
    const filteredStudent = this.students.find(st => st.id === studentId);
    if (filteredStudent) {
      filteredStudent.status = status;
    }
    // Trigger change detection
    this.cdr.markForCheck();
  }

  markAll(status: string) {
    // Mark all currently visible students
    this.students.forEach(s => {
      s.status = status;
      // Also update in allStudents
      const student = this.allStudents.find(st => st.id === s.id);
      if (student) {
        student.status = status;
      }
    });
    // Trigger change detection
    this.cdr.markForCheck();
  }

  statusColor(status: string): string {
    switch (status) {
      case 'present': return '#2ecc71';
      case 'absent':  return '#e74c3c';
      case 'late':    return '#f39c12';
      default:        return '#94a3b8';
    }
  }

  saveAttendance() {
    // Only save students who have a status marked (present, absent, or late)
    const studentsToSave = this.allStudents.filter(s => s.status && s.status.trim() !== '');
    
    if (studentsToSave.length === 0) {
      alert('Please mark attendance for at least one student before saving.');
      return;
    }

    const records = studentsToSave.map(s => ({
      student_id: s.id,
      status: s.status,
      remark: ''
    }));

    console.log('Saving attendance for date:', this.selectedDate);
    console.log('Records to save:', records);

    this.api.saveAttendance(this.selectedDate, records).subscribe({
      next: (response) => {
        console.log('✅ API Response received:', response);
        
        // Clear any existing timeout
        if (this.saveTimeout) {
          clearTimeout(this.saveTimeout);
        }
        
        // Set saved state to true
        this.saved = true;
        console.log('✅ Setting saved = true');
        
        // Force Angular to detect the change
        this.cdr.detectChanges();
        console.log('✅ Change detection triggered');
        
        console.log('✅ Attendance saved successfully for', records.length, 'students on', this.selectedDate);
        
        // Reset saved state after 3 seconds
        this.saveTimeout = setTimeout(() => {
          this.saved = false;
          this.cdr.detectChanges(); // Trigger change detection when resetting too
          this.saveTimeout = null;
          console.log('⏰ Saved state reset after 3 seconds');
        }, 3000);
      },
      error: err => {
        console.error('❌ Save attendance error:', err);
        const errorMsg = err?.error?.error || err?.error?.message || 'Failed to save attendance. Please try again.';
        alert(errorMsg);
        this.saved = false; // Ensure button returns to normal state on error
        this.cdr.detectChanges(); // Trigger change detection on error too
      }
    });
  }

  get presentCount() { return this.students.filter(s => s.status === 'present').length; }
  get absentCount()  { return this.students.filter(s => s.status === 'absent').length; }
  get lateCount()    { return this.students.filter(s => s.status === 'late').length; }

  ngOnDestroy() {
    // Clean up timeout when component is destroyed
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
  }
}