import { Component, computed, inject, signal } from '@angular/core';
import { ElementRef, ViewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ValueTrakApi } from '../core/api.service';
import { GlobalSearchComponent } from '../search/global-search.component';
import { ThemeService } from '../core/theme.service';
import { ViewportService } from '../core/viewport.service';
import type { UserSummary } from '@value-trak/types';

type NavItem = {
  href: string;
  label: string;
  description?: string;
  icon:
    | 'dashboard'
    | 'trend'
    | 'timeline'
    | 'outcome'
    | 'programs'
    | 'initiatives'
    | 'value'
    | 'book'
    | 'presentation'
    | 'settings';
  queryParams?: Record<string, string>;
  disabled?: boolean;
};

@Component({
  selector: 'ivt-shell',
  imports: [RouterLink, RouterOutlet, NgTemplateOutlet, GlobalSearchComponent],
  template: `
    <div
      class="app-shell"
      [class.compact-shell]="compactRoute()"
      [class.capture-shell]="captureRoute()"
      [class.nav-collapsed]="sidebarCollapsed()"
      [class.mobile-nav-open]="mobileNavOpen()"
    >
      @if (viewport.isSmallScreen() && mobileNavOpen()) {
        <div class="nav-overlay" (click)="closeMobileNav()"></div>
      }

      <aside
        class="nav-rail"
        [attr.aria-label]="
          sidebarCollapsed()
            ? 'Collapsed OutcomeLine navigation'
            : 'OutcomeLine value storytelling navigation'
        "
      >
        <div class="nav-rail-top">
          <a
            routerLink="/timeline"
            class="app-brand"
            title="OutcomeLine"
            aria-label="OutcomeLine home"
            (click)="closeMobileNav()"
          >
            <img
              class="app-brand-logo"
              src="assets/branding/OutcomeLineLogo.png"
              alt="OutcomeLine"
              width="44"
              height="44"
            />
            <span class="app-brand-copy">
              <strong>OutcomeLine</strong>
              <small>Business value delivered over time.</small>
            </span>
          </a>
          <button
            type="button"
            class="nav-menu-button"
            (click)="viewport.isSmallScreen() ? closeMobileNav() : toggleSidebar()"
            [attr.aria-label]="
              viewport.isSmallScreen()
                ? 'Close navigation'
                : sidebarCollapsed()
                  ? 'Expand navigation'
                  : 'Collapse navigation'
            "
            [title]="
              viewport.isSmallScreen()
                ? 'Close navigation'
                : sidebarCollapsed()
                  ? 'Expand navigation'
                  : 'Collapse navigation'
            "
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h16" />
            </svg>
          </button>
        </div>
        <div class="nav-story-hint" aria-label="OutcomeLine navigation guide">
          <span>Executive hierarchy</span>
          <p>Portfolio > Program > Initiative > Value Item > KPI / Metric.</p>
        </div>
        <nav>
          @for (item of mainNavItems(); track item.label) {
            @if (item.disabled) {
              <span class="nav-disabled" [attr.data-tooltip]="navTooltip(item)">
                <span class="nav-icon" aria-hidden="true">
                  <ng-container
                    [ngTemplateOutlet]="iconTemplate"
                    [ngTemplateOutletContext]="{ icon: item.icon }"
                  />
                </span>
                <span class="nav-label">{{ item.label }}</span>
              </span>
            } @else {
              <a
                [routerLink]="item.href"
                [queryParams]="item.queryParams"
                [class.active]="isNavActive(item)"
                [attr.data-tooltip]="
                  sidebarCollapsed() || viewport.isSmallScreen() ? navTooltip(item) : null
                "
                [title]="navTooltip(item)"
                (click)="closeMobileNav()"
              >
                <span class="nav-icon" aria-hidden="true">
                  <ng-container
                    [ngTemplateOutlet]="iconTemplate"
                    [ngTemplateOutletContext]="{ icon: item.icon }"
                  />
                </span>
                <span class="nav-label">{{ item.label }}</span>
              </a>
            }
          }

          <details class="backstage-nav" [attr.open]="isSupportNavActive() ? '' : null">
            <summary
              [class.active]="isSupportNavActive()"
              [attr.data-tooltip]="
                sidebarCollapsed() || viewport.isSmallScreen()
                  ? 'Backstage: Value Patterns, Metric Trends, Briefing Readiness, and Metric Links'
                  : null
              "
              title="Backstage: Value Patterns, Metric Trends, Briefing Readiness, and Metric Links"
            >
              <span class="nav-icon" aria-hidden="true">
                <ng-container
                  [ngTemplateOutlet]="iconTemplate"
                  [ngTemplateOutletContext]="{ icon: 'settings' }"
                />
              </span>
              <span class="nav-label">Backstage</span>
            </summary>
            <div class="backstage-nav-links" aria-label="Backstage value support routes">
              @for (item of supportNavItems(); track item.label) {
                <a
                  [routerLink]="item.href"
                  [queryParams]="item.queryParams"
                  [class.active]="isNavActive(item)"
                  [title]="navTooltip(item)"
                  (click)="closeMobileNav()"
                >
                  {{ item.label }}
                </a>
              }
            </div>
          </details>
        </nav>

        <div class="nav-footer">
          @let settings = settingsNavItem();
          <a
            [routerLink]="settings.href"
            [class.active]="isNavActive(settings)"
            [attr.data-tooltip]="
              sidebarCollapsed() || viewport.isSmallScreen() ? navTooltip(settings) : null
            "
            [title]="navTooltip(settings)"
            (click)="closeMobileNav()"
          >
            <span class="nav-icon" aria-hidden="true">
              <ng-container
                [ngTemplateOutlet]="iconTemplate"
                [ngTemplateOutletContext]="{ icon: settings.icon }"
              />
            </span>
            <span class="nav-label">{{ settings.label }}</span>
          </a>
        </div>
      </aside>

      <div class="workspace">
        <header class="command-bar">
          <div class="header-left">
            @if (viewport.isSmallScreen()) {
              <button
                type="button"
                class="mobile-nav-toggle"
                (click)="toggleMobileNav()"
                aria-label="Toggle navigation"
              >
                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                  <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
                </svg>
              </button>
            }
            <div>
              <p>Portfolio > Program > Initiative > Value Item > KPI / Metric</p>
              <div class="workspace-title-editor" [class.is-editing]="workspaceTitleEditing()">
                @if (workspaceTitleEditing()) {
                  <input
                    #workspaceTitleField
                    class="workspace-title-input"
                    type="text"
                    [value]="workspaceTitle()"
                    (input)="updateWorkspaceTitleFromInput($event)"
                    (blur)="finishWorkspaceTitleEdit()"
                    (keydown.enter)="finishWorkspaceTitleEdit()"
                    (keydown.escape)="cancelWorkspaceTitleEdit()"
                    aria-label="Workspace name"
                  />
                } @else {
                  <strong class="workspace-title-display">{{ workspaceTitle() }}</strong>
                  <button
                    type="button"
                    class="workspace-title-edit"
                    (click)="beginWorkspaceTitleEdit()"
                    aria-label="Edit workspace name"
                    data-tooltip="Edit workspace name"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 19h3.7L18.8 8.9l-3.7-3.7L5 15.3V19Z" />
                      <path d="M14.2 6.1 16.1 4.2c.8-.8 2-.8 2.8 0l.9.9c.8.8.8 2 0 2.8L17.9 9.8" />
                    </svg>
                  </button>
                }
              </div>
            </div>
          </div>
          <div class="command-actions">
            @if (!viewport.isMobile()) {
              @defer (on idle; on interaction(globalSearchPlaceholder)) {
                <ivt-global-search />
              } @placeholder {
                <button
                  #globalSearchPlaceholder
                  type="button"
                  class="global-search-placeholder"
                  aria-label="Load global search"
                  title="Search Programs, Initiatives, Value Items, KPI / Metrics"
                >
                  <span aria-hidden="true">Search</span>
                  <strong>Programs, Value Items, KPI / Metrics</strong>
                </button>
              }
            }
            <div class="quick-create-actions" aria-label="Quick actions">
              <a
                routerLink="/timeline"
                [queryParams]="{ quickCreate: 'value' }"
                class="quick-create-button value-create-button"
                data-tooltip="Capture a new business value proof point on the Timeline"
                aria-label="Capture Value Item"
                title="Capture Value Item"
                (click)="requestTimelineCreate('value', $event)"
              >
                <span class="value-item-glyph">8.0</span>
                <span class="quick-plus" aria-hidden="true"></span>
                <span class="quick-action-label">Capture Value Item</span>
              </a>
              <a
                routerLink="/timeline"
                [queryParams]="{ quickCreate: 'initiative' }"
                class="quick-create-button initiative-create-button"
                data-tooltip="Add a roadmap initiative on the Timeline"
                aria-label="Add Initiative"
                title="Add Initiative"
                (click)="requestTimelineCreate('initiative', $event)"
              >
                <span class="initiative-glyph"></span>
                <span class="quick-plus" aria-hidden="true"></span>
                <span class="quick-action-label">Add Initiative</span>
              </a>
              <a
                routerLink="/library"
                class="quick-create-button library-open-button"
                data-tooltip="Open the Value Library and use a reusable value pattern"
                aria-label="Use Value Pattern"
                title="Use Value Pattern"
              >
                <span class="value-item-glyph library-glyph">Lib</span>
                <span class="quick-action-label">Use Value Pattern</span>
              </a>
            </div>
            <a routerLink="/settings" class="profile-chip" title="Open settings">
              {{ user()?.displayName ?? 'Demo User' }}
            </a>
          </div>
        </header>
        <router-outlet />
      </div>
    </div>

    <ng-template #iconTemplate let-icon="icon">
      @switch (icon) {
        @case ('dashboard') {
          <svg viewBox="0 0 24 24">
            <path class="dashboard-bar" d="M3.5 20V13.5H7V20" />
            <path class="dashboard-bar" d="M9.2 20V9.5h3.6V20" />
            <path class="dashboard-bar" d="M15 20v-8.2h3.5V20" />
            <path class="dashboard-trend" d="M3.2 9.8 8.3 4.8 13.6 9.1 20.8 2.8" />
          </svg>
        }
        @case ('timeline') {
          <svg viewBox="0 0 24 24">
            <path class="gantt-pill" d="M5 7.5h10" />
            <path class="gantt-pill" d="M9 12h10" />
            <path class="gantt-pill" d="M4 16.5h13" />
          </svg>
        }
        @case ('trend') {
          <svg viewBox="0 0 24 24">
            <path d="M4 19V5" />
            <path d="M4 19h16" />
            <path d="M7.2 16v-3.2" />
            <path d="M11.1 16V9.5" />
            <path d="M15 16v-4.8" />
            <path d="M6.5 11.8 10.2 8.1l3.4 2.7 5.2-6.2" />
            <path d="M16.2 4.6h2.6v2.6" />
          </svg>
        }
        @case ('programs') {
          <svg viewBox="0 0 24 24">
            <path class="program-plus" d="M12 5.5v13" />
            <path class="program-plus" d="M5.5 12h13" />
          </svg>
        }
        @case ('outcome') {
          <svg viewBox="0 0 24 24">
            <path d="M4 12.5c2.6-5 6.4-7.5 11.4-7.5H20" />
            <path d="M16 3.5 20 5l-3.5 2.5" />
            <path d="M5 18h4" />
            <path d="M12 18h7" />
            <circle cx="9" cy="12" r="2" />
            <circle cx="16" cy="12" r="2" />
          </svg>
        }
        @case ('initiatives') {
          <svg viewBox="0 0 24 24">
            <path d="M8 6h12" />
            <path d="M8 12h9" />
            <path d="M8 18h12" />
            <circle cx="4.5" cy="6" r="1.4" />
            <circle cx="4.5" cy="12" r="1.4" />
            <circle cx="4.5" cy="18" r="1.4" />
          </svg>
        }
        @case ('value') {
          <svg viewBox="0 0 24 24">
            <path d="M8 4.5h8L20 10l-8 10L4 10l4-5.5Z" />
            <path d="M4 10h16" />
            <path d="M8 4.5 10 10 12 20 14 10 16 4.5" />
          </svg>
        }
        @case ('book') {
          <svg viewBox="0 0 24 24">
            <path d="M4.5 5.5c2.8-.8 5-.3 7.5 1.3v12c-2.5-1.6-4.7-2.1-7.5-1.3v-12Z" />
            <path d="M19.5 5.5c-2.8-.8-5-.3-7.5 1.3v12c2.5-1.6 4.7-2.1 7.5-1.3v-12Z" />
            <path d="M12 6.8v12" />
          </svg>
        }
        @case ('presentation') {
          <svg viewBox="0 0 24 24">
            <path d="M4 5h16v10H4V5Z" />
            <path d="M12 15v4" />
            <path d="M8 19h8" />
          </svg>
        }
        @case ('settings') {
          <svg viewBox="0 0 24 24">
            <path
              class="settings-gear-fill"
              d="M13.25 2.75 13.9 5.3a7.2 7.2 0 0 1 1.55.65l2.25-1.35 1.65 2.85-2 1.7a7.4 7.4 0 0 1 0 1.7l2 1.7-1.65 2.85-2.25-1.35a7.2 7.2 0 0 1-1.55.65l-.65 2.55h-3.3L9.3 15.2a7.2 7.2 0 0 1-1.55-.65L5.5 15.9l-1.65-2.85 2-1.7a7.4 7.4 0 0 1 0-1.7l-2-1.7L5.5 5.1l2.25 1.35A7.2 7.2 0 0 1 9.3 5.8l.65-2.55h3.3Z"
            />
            <circle cx="11.6" cy="10.5" r="3.05" class="settings-gear-hole" />
          </svg>
        }
        @case ('export') {
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
            <polyline points="16 6 12 2 8 6" />
            <line x1="12" y1="2" x2="12" y2="15" />
          </svg>
        }
      }
    </ng-template>
  `,
})
export class ShellComponent {
  private readonly api = inject(ValueTrakApi);
  private readonly router = inject(Router);
  private readonly theme = inject(ThemeService);
  protected readonly viewport = inject(ViewportService);

  protected readonly user = signal<UserSummary | null>(null);
  protected readonly workspaceTitle = signal(this.initialWorkspaceTitle());
  protected readonly workspaceTitleEditing = signal(false);
  private workspaceTitleBeforeEdit = this.workspaceTitle();
  protected readonly currentUrl = signal(this.router.url);
  protected readonly sidebarCollapsed = signal(this.initialSidebarState());
  protected readonly mobileNavOpen = signal(false);

  protected readonly compactRoute = computed(() => this.isTimelineHeavyRoute(this.currentUrl()));
  protected readonly captureRoute = computed(
    () =>
      this.currentUrl().startsWith('/capture') ||
      this.currentUrl().startsWith('/presentation') ||
      this.currentUrl().includes('presentation=true') ||
      this.currentUrl().includes('programBrief=capture') ||
      this.currentUrl().includes('programBrief=true'),
  );
  protected readonly navItems: NavItem[] = [
    {
      href: '/dashboard',
      label: 'Portfolio',
      description: 'Recent and upcoming incremental value across the portfolio',
      icon: 'dashboard',
    },
    {
      href: '/programs',
      label: 'Programs',
      description: 'Program value drivers',
      icon: 'programs',
    },
    {
      href: '/timeline',
      label: 'Timeline',
      description: 'Programs, initiatives, and value items over time',
      icon: 'timeline',
    },
    {
      href: '/initiatives',
      label: 'Initiatives',
      description: 'Workstreams and the value they drive',
      icon: 'initiatives',
    },
    {
      href: '/value-stories',
      label: 'Value Items',
      description: 'Incremental proof points by program and initiative',
      icon: 'book',
    },
    {
      href: '/benefits',
      label: 'Metrics',
      description: 'Business outcomes influenced by roadmap value',
      icon: 'outcome',
    },
    {
      href: '/presentation/timeline',
      label: 'Presentation',
      description: 'Clean executive artifacts for the value story',
      icon: 'presentation',
    },
    {
      href: '/library',
      label: 'Value Patterns',
      description: 'Reusable business-value patterns for contributors',
      icon: 'value',
    },
    {
      href: '/benefits/trends',
      label: 'Metric Trends',
      description: 'Forecast versus actual benefit movement',
      icon: 'trend',
    },
    {
      href: '/outcome-mapping',
      label: 'Briefing Readiness',
      description: 'Missing value links before executive review',
      icon: 'outcome',
    },
    {
      href: '/kpi-mapping',
      label: 'Metric Links',
      description: 'Roadmap contribution paths to operational KPIs',
      icon: 'outcome',
    },
    {
      href: '/settings',
      label: 'Workspace',
      description: 'Local review preferences',
      icon: 'settings',
    },
  ];

  protected readonly mainNavItems = computed(() =>
    this.navItems.filter((i) => !this.isSupportNavItem(i) && i.href !== '/settings'),
  );
  protected readonly supportNavItems = computed(() =>
    this.navItems.filter((i) => this.isSupportNavItem(i)),
  );
  protected readonly settingsNavItem = computed(
    () => this.navItems.find((i) => i.href === '/settings')!,
  );

  @ViewChild('workspaceTitleField') private workspaceTitleField?: ElementRef<HTMLInputElement>;

  constructor() {
    this.api.me().subscribe((user) => this.user.set(user));
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        const url = event.urlAfterRedirects;
        this.currentUrl.set(url);

        if (this.isTimelineHeavyRoute(url) && !this.hasStoredSidebarState()) {
          this.sidebarCollapsed.set(true);
        }
      });
  }

  toggleSidebar() {
    const next = !this.sidebarCollapsed();
    this.sidebarCollapsed.set(next);
    sessionStorage.setItem('ivt.navCollapsed', String(next));
  }

  toggleMobileNav() {
    this.mobileNavOpen.update((v) => !v);
  }

  closeMobileNav() {
    this.mobileNavOpen.set(false);
  }

  beginWorkspaceTitleEdit() {
    this.workspaceTitleBeforeEdit = this.workspaceTitle();
    this.workspaceTitleEditing.set(true);
    setTimeout(() => {
      const field = this.workspaceTitleField?.nativeElement;
      field?.focus();
      field?.select();
    });
  }

  finishWorkspaceTitleEdit() {
    this.restoreWorkspaceTitleIfEmpty();
    this.workspaceTitleEditing.set(false);
  }

  cancelWorkspaceTitleEdit() {
    this.workspaceTitle.set(this.workspaceTitleBeforeEdit);
    this.workspaceTitleEditing.set(false);
  }

  updateWorkspaceTitleFromInput(event: Event) {
    this.updateWorkspaceTitle((event.target as HTMLInputElement | null)?.value ?? '');
  }

  requestTimelineCreate(type: 'value' | 'initiative', event: MouseEvent) {
    if (this.currentUrl().startsWith('/timeline')) {
      event.preventDefault();
      window.dispatchEvent(new CustomEvent('ivt.timelineCreate', { detail: type }));
    }
  }

  navTooltip(item: NavItem) {
    return item.description ? `${item.label}: ${item.description}` : item.label;
  }

  updateWorkspaceTitle(value: string) {
    this.workspaceTitle.set(value);
    if (value.trim()) {
      localStorage.setItem('ivt.workspaceTitle', value.trim());
    }
  }

  restoreWorkspaceTitleIfEmpty() {
    if (!this.workspaceTitle().trim()) {
      this.workspaceTitle.set(this.initialWorkspaceTitle());
    }
  }

  isNavActive(item: NavItem) {
    const url = this.currentUrl();
    if (item.queryParams?.['focus']) {
      return url.startsWith(item.href) && url.includes(`focus=${item.queryParams['focus']}`);
    }
    if (item.href === '/initiatives') {
      return url.startsWith('/initiatives') && !url.includes('focus=programs');
    }
    if (item.href === '/library') {
      return (url === '/library' || url.startsWith('/library?')) && !url.includes('focus=settings');
    }
    if (item.href === '/value-stories') {
      return url.startsWith('/value-stories') || url.startsWith('/library/value-items');
    }
    if (item.href === '/benefits') {
      return url.startsWith('/benefits') && !url.startsWith('/benefits/trends');
    }
    if (item.href === '/presentation/timeline') {
      return url.startsWith('/presentation');
    }
    return item.href === '/dashboard'
      ? url.startsWith('/dashboard') || url.startsWith('/executive-scorecard')
      : url.startsWith(item.href);
  }

  isSupportNavActive() {
    return this.supportNavItems().some((item) => this.isNavActive(item));
  }

  private initialSidebarState() {
    const stored = sessionStorage.getItem('ivt.navCollapsed');
    if (stored) {
      return stored === 'true';
    }
    return this.isTimelineHeavyRoute(this.router.url);
  }

  private initialWorkspaceTitle() {
    return localStorage.getItem('ivt.workspaceTitle') || 'FY26 roadmap value story';
  }

  private hasStoredSidebarState() {
    return sessionStorage.getItem('ivt.navCollapsed') !== null;
  }

  private isTimelineHeavyRoute(url: string) {
    return (
      url.startsWith('/timeline') || url.startsWith('/presentation') || url.startsWith('/capture')
    );
  }

  private isSupportNavItem(item: NavItem) {
    return ['/library', '/benefits/trends', '/outcome-mapping', '/kpi-mapping'].includes(item.href);
  }
}
