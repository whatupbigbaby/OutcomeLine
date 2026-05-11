import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ValueTrakApi } from '../core/api.service';

@Component({
  selector: 'ivt-login',
  imports: [FormsModule],
  template: `
    <main class="login-shell">
      <section class="login-visual">
        <div class="brand-row header-brand">
          <img
            class="brand-mark"
            src="assets/branding/OutcomeLineLogo.png"
            alt="OutcomeLine"
            width="50"
            height="50"
          />
          <div>
            <strong>OutcomeLine</strong>
            <span>Demo workspace</span>
          </div>
        </div>

        <div class="login-visual-scene" aria-hidden="true">
          <div class="hero-card">
            <span>Executive operating review</span>
            <strong>See what the roadmap is delivering, what value is coming next, and what proof supports the story.</strong>
            <div class="hero-roadmap">
              <i></i>
              <i></i>
              <b></b>
            </div>
          </div>
          <div class="hero-proof-card">
            <span>Proof posture</span>
            <strong>On track</strong>
          </div>
        </div>

        <form
          (ngSubmit)="login()"
          class="login-form header-login-card"
          [attr.aria-busy]="loading() ? 'true' : null"
        >
          <div class="login-card-title">
            <strong>Demo access</strong>
            <span>Seeded OutcomeLine workspace</span>
          </div>
          <p id="login-demo-note" class="login-demo-note">Use the seeded demo credentials to open the sample value-story workspace.</p>
          <div class="login-field">
            <label for="login-email">
              Email
            </label>
            <input
              id="login-email"
              name="email"
              [(ngModel)]="email"
              autocomplete="email"
              [attr.aria-describedby]="loginDescribedBy()"
              [attr.aria-invalid]="credentialError() ? 'true' : null"
            />
          </div>
          <div class="login-field">
            <label for="login-password">
              Password
            </label>
            <input
              id="login-password"
              name="password"
              [(ngModel)]="password"
              type="password"
              autocomplete="current-password"
              [attr.aria-describedby]="loginDescribedBy()"
              [attr.aria-invalid]="credentialError() ? 'true' : null"
            />
          </div>
          <button
            type="submit"
            class="primary-action"
            [attr.aria-describedby]="loginDescribedBy()"
            [disabled]="loading()"
          >
            {{ loading() ? 'Opening workspace' : 'Open demo workspace' }}
          </button>
          @if (error() || loading()) {
            <p
              id="login-feedback"
              class="form-message"
              [class.form-error]="error()"
              [class.form-status]="!error()"
              [attr.role]="error() ? 'alert' : 'status'"
              [attr.aria-live]="error() ? 'assertive' : 'polite'"
            >
              {{ error() || 'Opening the demo workspace.' }}
            </p>
          }
        </form>

        <div class="login-caption">
          <span class="eyebrow">OutcomeLine</span>
          <strong>Connect roadmap work to business value delivered over time.</strong>
          <p>Open a seeded workspace for roadmap reviews, evidence, and board-ready value stories.</p>
        </div>
      </section>

      <section class="login-panel">
        <p class="eyebrow">OutcomeLine roadmap + business value</p>
        <h1>Review what the roadmap delivers over time, and the evidence behind each value story.</h1>

        <div class="login-proof">
          <span class="tag-chip evidence-chip">Roadmap value evidence</span>
          <span class="tag-chip benefit-chip">Benefit readiness</span>
          <span class="tag-chip review-chip">Executive review story</span>
        </div>

        <div class="story-frame" aria-label="Example value story">
          <div class="story-frame-header">
            <span>Example value story</span>
            <strong>Supplier shortage review</strong>
          </div>
          <div class="story-flow">
            <article class="story-step timeline-step">
              <span class="step-number">01</span>
              <p>Roadmap value moment</p>
              <strong>Supplier delay watchlist</strong>
              <div class="mini-timeline">
                <span>ERP</span>
                <i></i>
                <i></i>
                <i></i>
                <b></b>
              </div>
            </article>

            <article class="story-step benefit-step">
              <span class="step-number">02</span>
              <p>Business value signals</p>
              <strong>Aircraft impact triage</strong>
              <div class="benefit-list">
                <span>Supplier slips detected earlier</span>
                <span>Shortage priorities aligned</span>
                <span>Supplier recovery visible</span>
              </div>
            </article>

            <article class="story-step outcome-step">
              <span class="step-number">03</span>
              <p>Outcome evidence</p>
              <strong>Shortage evidence</strong>
              <div class="outcome-list">
                <span><b>Shortage warning days</b></span>
                <span><b>Material readiness</b></span>
                <span><b>Supplier delivery signal</b></span>
              </div>
            </article>

            <article class="story-step dashboard-step">
              <span class="step-number">04</span>
              <p>Briefing-ready value</p>
              <strong>Supplier shortage risk reduced</strong>
              <div class="value-evidence">
                <span>Evidence</span>
                <b>2.6 days earlier</b>
              </div>
              <div class="dashboard-glyph">
                <div class="dashboard-pie">
                  <i></i>
                </div>
                <div class="dashboard-timeline">
                  <span></span>
                  <i></i>
                  <i></i>
                  <i></i>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </main>
  `,
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly api = inject(ValueTrakApi);
  private readonly router = inject(Router);

  protected readonly email = 'jane.value@company.com';
  protected readonly password = 'demo-password';
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly credentialError = signal(false);

  login() {
    this.loading.set(true);
    this.error.set('');
    this.credentialError.set(false);
    this.api.login(this.email, this.password).subscribe({
      next: () => this.router.navigateByUrl('/timeline'),
      error: (error: unknown) => {
        const status = this.loginErrorStatus(error);
        this.loading.set(false);
        this.credentialError.set(status !== 0);
        this.error.set(this.loginErrorMessage(status));
      },
    });
  }

  private loginErrorMessage(status: number | undefined) {
    if (status === 0) {
      return 'OutcomeLine is not available right now. Try again in a moment.';
    }

    return 'We could not open the demo workspace. Use the seeded credentials and try again.';
  }

  private loginErrorStatus(error: unknown) {
    return typeof error === 'object' && error !== null && 'status' in error
      ? Number((error as { status?: unknown }).status)
      : undefined;
  }

  protected loginDescribedBy() {
    return this.error() || this.loading() ? 'login-demo-note login-feedback' : 'login-demo-note';
  }
}
