import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../core/theme.service';

@Component({
  selector: 'ivt-settings',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main class="page">
      <header class="page-heading">
        <div>
          <p class="eyebrow">Workspace preferences</p>
          <h1>Workspace Review Defaults</h1>
          <p class="lede">
            Tune local review and display preferences for OutcomeLine value-story surfaces.
            These settings are local review defaults, not a system-of-record or enterprise administration surface.
          </p>
        </div>
      </header>

      <div class="settings-layout">
        <section class="settings-content">
          <div class="settings-section">
            <header>
              <h3>Workspace Appearance</h3>
              <p>This preference applies immediately to the local OutcomeLine workspace.</p>
            </header>
            <div class="settings-grid">
              <div class="setting-row">
                <div class="setting-meta">
                  <strong>Dark workspace mode</strong>
                  <p>Use a darker interface for local OutcomeLine review work.</p>
                </div>
                <button 
                  type="button" 
                  class="theme-toggle-switch" 
                  [class.active]="theme.darkMode()"
                  [attr.aria-pressed]="theme.darkMode()"
                  aria-label="Toggle dark workspace mode"
                  (click)="theme.toggleDarkMode()"
                >
                  <span class="switch-knob"></span>
                </button>
              </div>
            </div>
          </div>

          <div class="settings-section">
            <header>
              <h3>Preference Effect Audit</h3>
              <p>Only preferences with current route support are exposed as controls.</p>
            </header>
            <ul class="audit-list">
              <li>
                <strong>Timeline review scale</strong>
                <span>Not configurable here yet; Timeline uses route and saved-review state.</span>
              </li>
              <li>
                <strong>Weekend grid days</strong>
                <span>Not configurable here yet; no workspace weekend preference is consumed by Timeline.</span>
              </li>
              <li>
                <strong>Forecast review horizon</strong>
                <span>Not configurable here yet; review scope stays controlled by route context and data projections.</span>
              </li>
              <li>
                <strong>Finance-reviewed forecast context</strong>
                <span>Driven by evidence and finance-validation data, not by a local display toggle.</span>
              </li>
              <li>
                <strong>Review-attention highlighting</strong>
                <span>Driven by evidence, validation, confidence, and sponsor-attention signals on each value story.</span>
              </li>
            </ul>
          </div>
        </section>

        <aside class="settings-sidebar">
          <div class="profile-card">
            <div class="profile-avatar">DU</div>
            <div class="profile-info">
              <h4>Demo User</h4>
              <p>Portfolio Strategy Lead</p>
              <span>Aerospace Systems Division</span>
            </div>
          </div>
          <div class="settings-notes" aria-label="Settings scope">
            <strong>Review workspace scope</strong>
            <p>
              Dark workspace mode is saved for this browser. Other review defaults are shown only
              after the target route has observable support.
            </p>
          </div>
        </aside>
      </div>
    </main>
  `,
  styles: [`
    .settings-layout {
      display: grid;
      grid-template-columns: 1fr 280px;
      gap: 3rem;
      align-items: start;
    }
    .settings-section {
      margin-bottom: 3.5rem;
    }
    .settings-section header {
      margin-bottom: 1.5rem;
    }
    .settings-section h3 {
      font-size: 1.25rem;
      margin: 0 0 0.25rem;
    }
    .settings-section header p {
      color: var(--muted);
      font-size: 0.9rem;
    }
    .settings-grid {
      display: grid;
      gap: 1rem;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 1.25rem;
    }
    .setting-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 2rem;
      padding: 0.75rem 0;
    }
    .setting-row:not(:last-child) {
      border-bottom: 1px solid var(--line);
      padding-bottom: 1.25rem;
      margin-bottom: 0.5rem;
    }
    .setting-meta strong {
      display: block;
      font-size: 0.95rem;
      margin-bottom: 0.15rem;
    }
    .setting-meta p {
      font-size: 0.85rem;
      color: var(--muted);
      margin: 0;
      max-width: 44rem;
    }
    .audit-list {
      display: grid;
      gap: 0.85rem;
      margin: 0;
      padding: 1.25rem;
      list-style: none;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 8px;
    }
    .audit-list li {
      display: grid;
      gap: 0.25rem;
      padding-bottom: 0.85rem;
      border-bottom: 1px solid var(--line);
    }
    .audit-list li:last-child {
      padding-bottom: 0;
      border-bottom: 0;
    }
    .audit-list strong {
      font-size: 0.9rem;
    }
    .audit-list span {
      color: var(--muted);
      font-size: 0.84rem;
      line-height: 1.45;
    }

    /* Premium Switch Controls */
    .theme-toggle-switch {
      position: relative;
      width: 48px;
      height: 26px;
      padding: 0;
      border: 1.5px solid var(--line);
      border-radius: 999px;
      background: var(--surface-2);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      cursor: pointer;
      outline: none;
    }
    .theme-toggle-switch:hover {
      border-color: var(--muted);
    }
    .theme-toggle-switch.active {
      background: var(--primary);
      border-color: var(--primary-strong);
    }
    .switch-knob {
      position: absolute;
      top: 1.5px;
      left: 1.5px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .theme-toggle-switch.active .switch-knob {
      transform: translateX(22px);
    }
    :host-context(body.dark-mode) .theme-toggle-switch {
      background: #3d4642;
    }
    :host-context(body.dark-mode) .theme-toggle-switch.active {
      background: var(--primary);
    }
    :host-context(body.dark-mode) .switch-knob {
      background: #e1e9e6;
    }

    /* Profile Sidebar */
    .profile-card {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 1.75rem;
      text-align: center;
      margin-bottom: 1.5rem;
      box-shadow: var(--shadow-sm);
      transition: transform 0.3s ease;
    }
    .profile-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow);
    }
    .profile-avatar {
      width: 72px;
      height: 72px;
      background: var(--primary);
      color: white;
      border-radius: 20px;
      display: grid;
      place-items: center;
      font-size: 1.75rem;
      font-weight: 800;
      margin: 0 auto 1.25rem;
      box-shadow: 0 4px 12px color-mix(in srgb, var(--primary) 25%, transparent);
    }
    .profile-info h4 { margin: 0 0 0.35rem; font-size: 1.15rem; letter-spacing: -0.01em; }
    .profile-info p { margin: 0 0 0.25rem; font-size: 0.9rem; color: var(--muted); }
    .profile-info span { font-size: 0.75rem; color: var(--primary); font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; }

    .settings-notes {
      background: var(--surface);
      border-color: var(--line);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 1.25rem;
      color: var(--text);
      box-shadow: var(--shadow-sm);
    }
    .settings-notes strong {
      display: block;
      font-size: 0.9rem;
      margin-bottom: 0.45rem;
    }
    .settings-notes p {
      margin: 0;
      color: var(--muted);
      font-size: 0.83rem;
      line-height: 1.55;
    }
    :host-context(body.dark-mode) .settings-grid,
    :host-context(body.dark-mode) .audit-list,
    :host-context(body.dark-mode) .profile-card,
    :host-context(body.dark-mode) .settings-notes {
      background: linear-gradient(180deg, color-mix(in srgb, var(--surface) 94%, white 2%), var(--surface));
      border-color: var(--line);
      color: var(--text);
      box-shadow: 0 16px 42px rgb(0 0 0 / 0.22);
    }

    @media (max-width: 1024px) {
      .settings-layout {
        grid-template-columns: 1fr;
      }
      .settings-sidebar {
        order: -1;
      }
    }
  `]
})
export class SettingsComponent {
  protected readonly theme = inject(ThemeService);
}
