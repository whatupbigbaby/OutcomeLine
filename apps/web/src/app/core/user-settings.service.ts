import { Injectable, signal, effect } from '@angular/core';

export interface UserSettings {
  timeline: {
    defaultZoom: 'year' | 'quarter' | 'month';
    showWeekends: boolean;
    compactLabels: boolean;
  };
  scorecard: {
    defaultWindow: '90' | '180' | '365';
    showCurrency: boolean;
  };
  notifications: {
    riskAlerts: boolean;
    milestoneEmails: boolean;
  };
}

@Injectable({
  providedIn: 'root'
})
export class UserSettingsService {
  readonly settings = signal<UserSettings>(this.loadSettings());

  constructor() {
    effect(() => {
      localStorage.setItem('ivt.userSettings', JSON.stringify(this.settings()));
    });
  }

  updateSettings(patch: Partial<UserSettings>) {
    this.settings.update(current => ({
      ...current,
      ...patch
    }));
  }

  updateTimeline(patch: Partial<UserSettings['timeline']>) {
    this.settings.update(current => ({
      ...current,
      timeline: { ...current.timeline, ...patch }
    }));
  }

  updateScorecard(patch: Partial<UserSettings['scorecard']>) {
    this.settings.update(current => ({
      ...current,
      scorecard: { ...current.scorecard, ...patch }
    }));
  }

  updateNotifications(patch: Partial<UserSettings['notifications']>) {
    this.settings.update(current => ({
      ...current,
      notifications: { ...current.notifications, ...patch }
    }));
  }

  private loadSettings(): UserSettings {
    const stored = localStorage.getItem('ivt.userSettings');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        // Fallback to defaults
      }
    }
    return {
      timeline: {
        defaultZoom: 'year',
        showWeekends: false,
        compactLabels: false
      },
      scorecard: {
        defaultWindow: '180',
        showCurrency: true
      },
      notifications: {
        riskAlerts: true,
        milestoneEmails: false
      }
    };
  }
}
