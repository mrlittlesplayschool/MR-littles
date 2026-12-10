import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LoginBase } from '../login-shared/login-base';

@Component({
  selector: 'app-owner-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: '../login-shared/login.html',
  styleUrl: '../login-shared/login.scss'
})
export class OwnerLoginComponent extends LoginBase {
  mode: 'owner' | 'teacher' = 'owner';
  googleEnabled = false;
  googleReady = () => false;
  protected signIn(email: string, password: string) { return this.auth.loginOwner(email, password); }
}
