import { Routes } from '@angular/router';
import { ShellComponent } from './shell/shell.component';

const executiveScorecard = () =>
  import('./executive-scorecard/executive-scorecard.component').then(
    (module) => module.ExecutiveScorecardComponent,
  );

const timeline = () =>
  import('./timeline/timeline.component').then((module) => module.TimelineComponent);

const presentationTimeline = () =>
  import('./presentation/presentation.component').then((module) => module.PresentationComponent);

const benefits = () =>
  import('./benefits/benefits.component').then((module) => module.BenefitsComponent);

const benefitTrends = () =>
  import('./benefits/benefit-trends.component').then((module) => module.BenefitTrendsComponent);

const valueLibrary = () =>
  import('./library/value-library.component').then((module) => module.ValueLibraryComponent);

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login.component').then((module) => module.LoginComponent),
  },
  { path: 'presentation', pathMatch: 'full', redirectTo: 'presentation/timeline' },
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'timeline' },
      {
        path: 'capture/timeline',
        loadComponent: presentationTimeline,
        data: { mode: 'timeline', capture: true },
      },
      { path: 'capture/dashboard', loadComponent: executiveScorecard, data: { capture: true } },
      { path: 'capture/benefits/trends', loadComponent: benefitTrends, data: { capture: true } },
      { path: 'capture/benefits', loadComponent: benefits, data: { capture: true } },
      {
        path: 'presentation/timeline',
        loadComponent: presentationTimeline,
        data: { mode: 'timeline' },
      },
      {
        path: 'presentation/dashboard',
        loadComponent: executiveScorecard,
        data: { presentation: true },
      },
      {
        path: 'presentation/benefits/trends',
        loadComponent: benefitTrends,
        data: { presentation: true },
      },
      {
        path: 'presentation/benefits',
        loadComponent: benefits,
        data: { presentation: true },
      },
      {
        path: 'presentation/review-pack/:id',
        loadComponent: () =>
          import('./review-pack/review-pack.component').then(
            (module) => module.ReviewPackComponent,
          ),
        data: { presentation: true },
      },
      { path: 'dashboard', loadComponent: executiveScorecard },
      { path: 'dashboard/executive', loadComponent: executiveScorecard },
      { path: 'executive-scorecard', loadComponent: executiveScorecard },
      {
        path: 'benefits/trends',
        loadComponent: benefitTrends,
      },
      {
        path: 'benefits',
        loadComponent: benefits,
      },
      { path: 'timeline', loadComponent: timeline },
      {
        path: 'outcome-mapping',
        loadComponent: () =>
          import('./outcome-mapping/outcome-mapping.component').then(
            (module) => module.OutcomeMappingComponent,
          ),
      },
      {
        path: 'kpi-mapping',
        loadComponent: () =>
          import('./kpi-mapping/kpi-contribution-map.component').then(
            (module) => module.KpiContributionMapComponent,
          ),
      },
      {
        path: 'programs',
        loadComponent: () =>
          import('./programs/program-gallery.component').then(
            (module) => module.ProgramGalleryComponent,
          ),
      },
      {
        path: 'programs/:programId',
        loadComponent: () =>
          import('./programs/program-detail.component').then(
            (module) => module.ProgramDetailComponent,
          ),
      },
      {
        path: 'review-pack/:id',
        loadComponent: () =>
          import('./review-pack/review-pack.component').then(
            (module) => module.ReviewPackComponent,
          ),
      },
      {
        path: 'initiatives',
        loadComponent: () =>
          import('./initiatives/initiatives.component').then(
            (module) => module.InitiativesComponent,
          ),
      },
      {
        path: 'library',
        loadComponent: valueLibrary,
        data: { mode: 'catalog' },
      },
      {
        path: 'library/value-items',
        loadComponent: valueLibrary,
        data: { mode: 'stories', legacyAlias: true },
      },
      {
        path: 'value-stories',
        loadComponent: valueLibrary,
        data: { mode: 'stories' },
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./settings/settings.component').then((module) => module.SettingsComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'timeline' },
];
