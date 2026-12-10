import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../environments/environment';

const noCache = new HttpHeaders({
  'Cache-Control': 'no-cache',
  'Pragma': 'no-cache'
});

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http   = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  // ── Students
  getStudents()            { return this.http.get<any[]>(`${this.apiUrl}/students`, { headers: noCache }); }
  getStudent(id: number)   { return this.http.get<any>(`${this.apiUrl}/students/${id}`, { headers: noCache }); }
  createStudent(data: any) { return this.http.post<any>(`${this.apiUrl}/students`, data); }
  updateStudent(id: number, data: any) { return this.http.put<any>(`${this.apiUrl}/students/${id}`, data); }
  deleteStudent(id: number){ return this.http.delete<any>(`${this.apiUrl}/students/${id}`); }

  // ── Attendance
  getAttendance(date?: string, program?: string) {
    let url = `${this.apiUrl}/attendance`;
    const params: string[] = [];
    if (date)    params.push(`date=${date}`);
    if (program) params.push(`program=${program}`);
    if (params.length) url += '?' + params.join('&');
    return this.http.get<any[]>(url, { headers: noCache });
  }
  saveAttendance(date: string, records: any[]) {
    return this.http.post<any>(`${this.apiUrl}/attendance`, { date, records });
  }
  // Staff attendance (owner only)
  getStaffAttendance(date: string) {
    return this.http.get<any[]>(`${this.apiUrl}/teachers/attendance?date=${date}`, { headers: noCache });
  }
  saveStaffAttendance(date: string, records: { teacher_id: number; status: string }[]) {
    return this.http.post<any>(`${this.apiUrl}/teachers/attendance`, { date, records });
  }
  getStaffAttendanceSummary(month?: string) {
    return this.http.get<{ month: string; rows: any[] }>(
      `${this.apiUrl}/teachers/attendance/summary${month ? '?month=' + month : ''}`, { headers: noCache });
  }

  // ── Fees
  getFees()               { return this.http.get<any[]>(`${this.apiUrl}/fees`, { headers: noCache }); }
  /** Raise a new bill: { student_id, item: 'term' | 'daycare-monthly' | 'daycare-yearly' | 'other', amount?, month?, due_date? } */
  createFee(data: any)    { return this.http.post<any>(`${this.apiUrl}/fees`, data); }
  deleteFee(id: number)   { return this.http.delete<any>(`${this.apiUrl}/fees/${id}`); }
  collectFee(fee_id: number, amount: number, extra: { method?: string; receipt_number?: string; notes?: string } = {}) {
    return this.http.post<any>(`${this.apiUrl}/fees/collect`, { fee_id, amount, ...extra });
  }
  getFeePayments(feeId: number) { return this.http.get<any[]>(`${this.apiUrl}/fees/${feeId}/payments`, { headers: noCache }); }
  /** Prices in use right now: { academic_year, programs: { [name]: { admission, kit, term } }, daycare: { monthly, yearly } } */
  getPriceList() { return this.http.get<any>(`${this.apiUrl}/fee-structures/price-list`, { headers: noCache }); }

  // ── Teachers
  getTeachers()            { return this.http.get<any[]>(`${this.apiUrl}/teachers`, { headers: noCache }); }
  createTeacher(data: any) { return this.http.post<any>(`${this.apiUrl}/teachers`, data); }
  updateTeacher(id: number, data: any) { return this.http.put<any>(`${this.apiUrl}/teachers/${id}`, data); }
  emailReceipt(paymentId: number) { return this.http.post<any>(`${this.apiUrl}/fees/payments/${paymentId}/email`, {}); }
  updateSalary(id: number, salary_month: string) {
    return this.http.put<any>(`${this.apiUrl}/teachers/${id}/salary`, { salary_month });
  }
  getTermReport(termId?: number) { return this.http.get<any>(`${this.apiUrl}/attendance/term-report`, { headers: noCache, params: termId ? { term_id: termId } : {} }); }
  getStaffReport(from: string, to: string) { return this.http.get<any>(`${this.apiUrl}/teachers/attendance/report`, { headers: noCache, params: { from, to } }); }
  getPromotions(fromTermId?: number) { return this.http.get<any>(`${this.apiUrl}/promotions`, { headers: noCache, params: fromTermId ? { from_term_id: fromTermId } : {} }); }
  promoteStudents(body: any) { return this.http.post<any>(`${this.apiUrl}/promotions`, body); }
  getAdmissionQuote(startDate?: string) { return this.http.get<any>(`${this.apiUrl}/students/admission-quote`, { headers: noCache, params: startDate ? { start_date: startDate } : {} }); }
  getCalendar(year?: string) { return this.http.get<any>(`${this.apiUrl}/calendar`, { headers: noCache, params: year ? { year } : {} }); }
  updateTerm(id: number, body: { start_date: string; end_date: string }) { return this.http.put<any>(`${this.apiUrl}/calendar/terms/${id}`, body); }
  addAcademicYear(academic_year: string) { return this.http.post<any>(`${this.apiUrl}/calendar/years`, { academic_year }); }
  addHoliday(body: { date: string; reason: string }) { return this.http.post<any>(`${this.apiUrl}/calendar/holidays`, body); }
  removeHoliday(id: number) { return this.http.delete<any>(`${this.apiUrl}/calendar/holidays/${id}`); }
  getOwners()              { return this.http.get<any[]>(`${this.apiUrl}/owners`, { headers: noCache }); }
  addOwner(body: { name: string; email: string }) { return this.http.post<any>(`${this.apiUrl}/owners`, body); }
  removeOwner(id: number)  { return this.http.delete<any>(`${this.apiUrl}/owners/${id}`); }
  deleteTeacher(id: number){ return this.http.delete<any>(`${this.apiUrl}/teachers/${id}`); }

  // ── Enquiries
  getEnquiries()           { return this.http.get<any[]>(`${this.apiUrl}/enquiries`, { headers: noCache }); }
  createEnquiry(data: any) { return this.http.post<any>(`${this.apiUrl}/enquiries`, data); }
  /** Public website form — no login needed. */
  submitPublicEnquiry(data: any) { return this.http.post<any>(`${this.apiUrl}/enquiries/public`, data); }
  updateEnquiryStatus(id: number, status: string) {
    return this.http.patch<any>(`${this.apiUrl}/enquiries/${id}/status`, { status });
  }
  deleteEnquiry(id: number){ return this.http.delete<any>(`${this.apiUrl}/enquiries/${id}`); }

  // ── Events
  getEvents()              { return this.http.get<any[]>(`${this.apiUrl}/events`, { headers: noCache }); }
  createEvent(data: any)   { return this.http.post<any>(`${this.apiUrl}/events`, data); }
  deleteEvent(id: number)  { return this.http.delete<any>(`${this.apiUrl}/events/${id}`); }

  // ── Fee Structures
  getFeeStructures(year?: string) { 
    const url = year ? `${this.apiUrl}/fee-structures?year=${year}` : `${this.apiUrl}/fee-structures`;
    return this.http.get<any[]>(url, { headers: noCache }); 
  }
  saveFeeStructures(data: any[]) { return this.http.post<any>(`${this.apiUrl}/fee-structures/bulk`, data); }
  updateFeeStructure(id: number, data: any) { return this.http.put<any>(`${this.apiUrl}/fee-structures/${id}`, data); }
  deleteFeeStructure(id: number) { return this.http.delete<any>(`${this.apiUrl}/fee-structures/${id}`); }

  // ── Generic CRUD methods for new features
  get(endpoint: string, params?: any) {
    let url = `${this.apiUrl}/${endpoint}`;
    if (params) {
      const queryParams = new URLSearchParams(params).toString();
      if (queryParams) url += `?${queryParams}`;
    }
    return this.http.get<any>(url, { headers: noCache });
  }

  post(endpoint: string, data: any) {
    return this.http.post<any>(`${this.apiUrl}/${endpoint}`, data);
  }

  put(endpoint: string, data: any) {
    return this.http.put<any>(`${this.apiUrl}/${endpoint}`, data);
  }

  delete(endpoint: string) {
    return this.http.delete<any>(`${this.apiUrl}/${endpoint}`);
  }

  patch(endpoint: string, data: any) {
    return this.http.patch<any>(`${this.apiUrl}/${endpoint}`, data);
  }
}