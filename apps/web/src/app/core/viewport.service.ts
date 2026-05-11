import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ViewportService {
  private readonly observer = inject(BreakpointObserver);

  // Breakpoints align with modern enterprise standards
  // Mobile: < 768px
  // Tablet: 768px - 1024px
  // Desktop: > 1024px
  
  readonly isMobile = toSignal(
    this.observer.observe([Breakpoints.Handset, '(max-width: 767px)']).pipe(map((result) => result.matches)),
    { initialValue: false }
  );

  readonly isTablet = toSignal(
    this.observer.observe(['(min-width: 768px) and (max-width: 1024px)']).pipe(map((result) => result.matches)),
    { initialValue: false }
  );

  readonly isDesktop = toSignal(
    this.observer.observe(['(min-width: 1025px)']).pipe(map((result) => result.matches)),
    { initialValue: true }
  );

  readonly isSmallScreen = toSignal(
    this.observer.observe(['(max-width: 1024px)']).pipe(map((result) => result.matches)),
    { initialValue: false }
  );
}
