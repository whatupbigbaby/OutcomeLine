import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { ThemeService } from '../core/theme.service';
import { SettingsComponent } from './settings.component';

describe('SettingsComponent', () => {
  async function render() {
    const darkMode = signal(false);
    const themeMock = {
      darkMode,
      toggleDarkMode: vi.fn(() => darkMode.set(!darkMode())),
    };

    await TestBed.configureTestingModule({
      imports: [SettingsComponent],
      providers: [{ provide: ThemeService, useValue: themeMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    return { fixture, themeMock };
  }

  it('only exposes settings with observable route support as controls', async () => {
    const { fixture, themeMock } = await render();
    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';

    expect(text).toContain('Workspace Review Defaults');
    expect(text).toContain('Preference Effect Audit');
    expect(text).toContain('Only preferences with current route support are exposed as controls.');
    expect(text).toContain('Finance-reviewed forecast context');
    expect(text).toContain('Driven by evidence and finance-validation data');

    expect(host.querySelectorAll('.theme-toggle-switch')).toHaveLength(1);
    expect(host.querySelectorAll('select')).toHaveLength(0);

    const toggle = host.querySelector<HTMLButtonElement>('.theme-toggle-switch');
    expect(toggle?.getAttribute('aria-pressed')).toBe('false');
    toggle?.click();
    fixture.detectChanges();
    expect(themeMock.toggleDarkMode).toHaveBeenCalledTimes(1);
    expect(toggle?.getAttribute('aria-pressed')).toBe('true');
  });

  it('guards against broad-admin placeholders and unsafe finance copy', async () => {
    const { fixture } = await render();
    const text = fixture.nativeElement.textContent ?? '';

    for (const forbidden of [
      'Application Settings',
      'Show Financials',
      'currency-based KPIs',
      'Team Access',
      'API Tokens',
      'Integrations',
      'SSO',
      'RBAC',
      'realized ROI',
      'financial baselines',
    ]) {
      expect(text).not.toContain(forbidden);
    }
  });
});
