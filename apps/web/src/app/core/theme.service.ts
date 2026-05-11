import { Injectable, signal, effect } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  readonly darkMode = signal(this.loadInitialState());

  constructor() {
    // Apply class to body whenever the signal changes
    effect(() => {
      if (this.darkMode()) {
        document.body.classList.add('dark-mode');
      } else {
        document.body.classList.remove('dark-mode');
      }
      localStorage.setItem('ivt.darkMode', String(this.darkMode()));
    });
  }

  toggleDarkMode() {
    this.darkMode.set(!this.darkMode());
  }

  private loadInitialState(): boolean {
    const stored = localStorage.getItem('ivt.darkMode');
    if (stored !== null) {
      return stored === 'true';
    }
    // Respect system preference if no user preference is stored
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
}
