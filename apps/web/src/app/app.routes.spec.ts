import { routes } from './app.routes';

describe('app routes', () => {
  it('exposes KPI Contribution Map as a governance-compatible route', () => {
    const shell = routes.find((route) => route.path === '');
    const childPaths = shell?.children?.map((route) => route.path) ?? [];

    expect(childPaths).toContain('kpi-mapping');
  });

  it('exposes a presentation Manufacturing Operating Review Pack route', () => {
    const shell = routes.find((route) => route.path === '');
    const route = shell?.children?.find(
      (candidate) => candidate.path === 'presentation/review-pack/:id',
    );

    expect(route).toBeTruthy();
    expect(route?.data).toEqual(expect.objectContaining({ presentation: true }));
  });

  it('splits reusable library patterns from value story inventory routes', () => {
    const shell = routes.find((route) => route.path === '');
    const libraryRoute = shell?.children?.find((candidate) => candidate.path === 'library');
    const valueStoriesRoute = shell?.children?.find(
      (candidate) => candidate.path === 'value-stories',
    );
    const legacyValueItemsRoute = shell?.children?.find(
      (candidate) => candidate.path === 'library/value-items',
    );

    expect(libraryRoute?.data).toEqual(expect.objectContaining({ mode: 'catalog' }));
    expect(valueStoriesRoute?.data).toEqual(expect.objectContaining({ mode: 'stories' }));
    expect(legacyValueItemsRoute?.data).toEqual(
      expect.objectContaining({ mode: 'stories', legacyAlias: true }),
    );
  });
});
