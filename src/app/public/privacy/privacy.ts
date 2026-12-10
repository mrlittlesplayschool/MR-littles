import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** /privacy — plain-language privacy policy (also required by Google sign-in). */
@Component({
  selector: 'app-privacy',
  standalone: true,
  imports: [RouterLink],
  template: `
  <main class="privacy">
    <div class="wrap">
      <span class="eyebrow">MR.Littles Playschool</span>
      <h1>Privacy Policy</h1>
      <p class="updated">Last updated: 10 December 2026</p>

      <p>MR.Littles Playschool (“we”, “the school”) respects your privacy. This page explains what
        information we collect through mrlittles.in and our school dashboard, and how we use it.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Enquiries:</b> the name, phone number, child’s details and message you send us through the website.</li>
        <li><b>Admissions:</b> the child’s name, date of birth and class, and the parent’s name, mobile numbers, email and address.</li>
        <li><b>Fees:</b> the bills raised and payments received, so we can give you receipts.</li>
        <li><b>Staff:</b> the name, mobile, email and salary details of our teachers and care takers.</li>
      </ul>

      <h2>Sign in with Google</h2>
      <p>Teachers can sign in to the staff dashboard with their Google account. We receive only their
        <b>name and email address</b> from Google, and use it only to check that the email belongs to a teacher the
        school has added. We do not read their emails, contacts, files or anything else in their Google account,
        and we do not post anything on their behalf.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To run the school: admissions, attendance, fees, receipts and staff salaries.</li>
        <li>To send you messages about your child, such as admission confirmations and payment receipts, by email or WhatsApp.</li>
        <li>To reply to your enquiries.</li>
      </ul>

      <h2>Who can see it</h2>
      <p>Only the school owner and the staff the owner allows. We <b>never sell</b> your information or share it for advertising.
        We use trusted services to run the site: our hosting and database providers, Brevo to send emails, and Google for sign-in.
        They process data only to provide those services.</p>

      <h2>How long we keep it</h2>
      <p>We keep records for as long as your child is with us and as long as needed for school accounts afterwards.
        You can ask us to correct or delete your information at any time.</p>

      <h2>Contact us</h2>
      <p>Questions or requests about your information:
        <a href="mailto:mrlittlesplayschool@gmail.com">mrlittlesplayschool&#64;gmail.com</a>.</p>

      <a class="back" routerLink="/">← Back to home</a>
    </div>
  </main>`,
  styles: [`
    .privacy { padding: 120px 20px 72px; background: #fffaf3; }
    .wrap { max-width: 760px; margin: 0 auto; color: #3d4150; line-height: 1.7; font-size: 1rem; }
    .eyebrow { font-size: .78rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #e8820c; }
    h1 { margin: 6px 0 2px; font-size: clamp(1.8rem, 4vw, 2.5rem); color: #1a1c24; }
    .updated { margin: 0 0 24px; color: #8a8f9c; font-size: .9rem; }
    h2 { margin: 28px 0 8px; font-size: 1.2rem; color: #1a1c24; }
    ul { padding-left: 20px; margin: 0; }
    li { margin: 4px 0; }
    a { color: #e8820c; }
    .back { display: inline-block; margin-top: 32px; font-weight: 600; text-decoration: none; }
  `]
})
export class PrivacyComponent {}
