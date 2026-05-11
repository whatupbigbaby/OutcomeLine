import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import type { Observable } from 'rxjs';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ValueTrakApi } from '../core/api.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  async function render(options: { loginResult?: Observable<unknown> } = {}) {
    const apiMock = {
      login: vi.fn(() => options.loginResult ?? of({ user: {}, token: 'demo-local-token' })),
    };
    const routerMock = {
      navigateByUrl: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: ValueTrakApi, useValue: apiMock },
        { provide: Router, useValue: routerMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    return { apiMock, fixture, routerMock };
  }

  it('presents OutcomeLine identity without legacy product branding', async () => {
    const { fixture } = await render();
    const root = fixture.nativeElement as HTMLElement;
    const text = root.textContent ?? '';
    const brandMark = root.querySelector<HTMLImageElement>('.brand-mark');

    expect(text).toContain('OutcomeLine');
    expect(text).toContain('Connect roadmap work to business value delivered over time.');
    expect(text).not.toContain('ValueTrak');
    expect(text).not.toContain('Incremental Value Tracker');
    expect(text).not.toMatch(/\bIV\b/);
    expect(brandMark?.getAttribute('src')).toBe('assets/branding/OutcomeLineLogo.png');
    expect(brandMark?.getAttribute('alt')).toBe('OutcomeLine');
  });

  it('submits the seeded demo credentials and keeps the existing success redirect', async () => {
    const { apiMock, fixture, routerMock } = await render();

    fixture.nativeElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(apiMock.login).toHaveBeenCalledWith('jane.value@company.com', 'demo-password');
    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/timeline');
  });

  it('keeps user-entered credentials in the same auth call', async () => {
    const { apiMock, fixture } = await render();
    const root = fixture.nativeElement as HTMLElement;
    const email = root.querySelector<HTMLInputElement>('#login-email');
    const password = root.querySelector<HTMLInputElement>('#login-password');

    email!.value = 'review.lead@example.com';
    email!.dispatchEvent(new Event('input'));
    password!.value = 'safe-demo-password';
    password!.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    root.querySelector('form')?.dispatchEvent(new Event('submit'));

    expect(apiMock.login).toHaveBeenCalledWith('review.lead@example.com', 'safe-demo-password');
  });

  it('uses calm credential guidance without exposing internal auth details', async () => {
    const { fixture, routerMock } = await render({
      loginResult: throwError(() => ({ status: 401, error: { message: 'invalid token' } })),
    });

    fixture.nativeElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const feedback = fixture.nativeElement.querySelector('#login-feedback') as HTMLElement;
    const text = fixture.nativeElement.textContent ?? '';

    expect(feedback.textContent).toContain(
      'We could not open the demo workspace. Use the seeded credentials and try again.',
    );
    expect(feedback.getAttribute('role')).toBe('alert');
    expect(feedback.getAttribute('aria-live')).toBe('assertive');
    expect(text).not.toContain('invalid token');
    expect(text).not.toContain('auth/login');
    expect(routerMock.navigateByUrl).not.toHaveBeenCalled();
  });

  it('uses business-safe availability copy without marking credentials invalid', async () => {
    const { fixture } = await render({
      loginResult: throwError(() => ({ status: 0, message: 'Http failure response' })),
    });

    fixture.nativeElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('#login-feedback')?.textContent).toContain(
      'OutcomeLine is not available right now. Try again in a moment.',
    );
    expect(root.textContent).not.toContain('Http failure response');
    expect(root.querySelector('#login-email')?.getAttribute('aria-invalid')).toBeNull();
    expect(root.querySelector('#login-password')?.getAttribute('aria-invalid')).toBeNull();
  });
});
