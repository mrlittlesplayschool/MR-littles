import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LoginBase } from '../login-shared/login-base';

@Component({
  selector: 'app-teacher-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: '../login-shared/login.html',
  styleUrl: '../login-shared/login.scss'
})
export class TeacherLoginComponent extends LoginBase {
  mode: 'owner' | 'teacher' = 'teacher';
  protected signIn(email: string, password: string) { return this.auth.loginTeacher(email, password); }
}
