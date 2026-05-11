import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type {
  GenerateValueSuggestionsRequest,
  RepairAction,
  ValueSuggestion,
} from '@value-trak/types';
import {
  businessArea,
  program,
  valueSuggestion,
} from '../testing/value-trak-test-fixtures';
import {
  DEFAULT_API_BASE_URL,
  resolveApiBaseUrl,
  VALUE_TRAK_API_BASE_URL,
} from './api-config';
import { ValueTrakApi } from './api.service';

describe('API base URL config', () => {
  it('uses the local demo base URL when no config is supplied', () => {
    expect(resolveApiBaseUrl({ environmentApiBaseUrl: '' })).toBe(DEFAULT_API_BASE_URL);
  });

  it('prefers a runtime override and removes trailing slashes', () => {
    expect(
      resolveApiBaseUrl({
        runtimeApiBaseUrl: 'https://demo.outcomeline.example/api/v1/',
        environmentApiBaseUrl: DEFAULT_API_BASE_URL,
      }),
    ).toBe('https://demo.outcomeline.example/api/v1');
  });
});

describe('ValueTrakApi', () => {
  let api: ValueTrakApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ValueTrakApi,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(ValueTrakApi);
    http = TestBed.inject(HttpTestingController);
  });

  it('posts demo login credentials to the existing auth endpoint and unwraps the envelope', () => {
    let authResult: unknown;

    api.login('jane.value@company.com', 'demo-password').subscribe((result) => {
      authResult = result;
    });

    const request = http.expectOne(`${DEFAULT_API_BASE_URL}/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: 'jane.value@company.com',
      password: 'demo-password',
    });
    request.flush({
      data: {
        user: {
          id: 'user-demo',
          email: 'jane.value@company.com',
          name: 'Jane Value',
          role: 'Operations Review Lead',
        },
        token: 'demo-local-token',
      },
      meta: {},
      errors: [],
    });
    http.verify();

    expect(authResult).toEqual({
      user: {
        id: 'user-demo',
        email: 'jane.value@company.com',
        name: 'Jane Value',
        role: 'Operations Review Lead',
      },
      token: 'demo-local-token',
    });
  });

  it('posts value suggestion requests with shared outcome context and unwraps the API envelope', () => {
    const payload: GenerateValueSuggestionsRequest = {
      technicalInputSummary: 'Added a supplier shortage warning workspace.',
      title: 'Supplier shortage warning',
      description: 'Supply teams see high-risk shortages earlier.',
      programName: program.name,
      programObjective: program.objective,
      programBusinessAreaName: businessArea.name,
      parentOutcomeNames: ['Schedule Adherence'],
    };
    let suggestions: ValueSuggestion[] | undefined;

    api.suggestions(payload).subscribe((result) => {
      suggestions = result;
    });

    const request = http.expectOne(`${DEFAULT_API_BASE_URL}/suggestions/value-items`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush({
      data: {
        suggestions: [valueSuggestion],
      },
      meta: {},
      errors: [],
    });
    http.verify();

    expect(suggestions).toEqual([valueSuggestion]);
  });

  it('uses persisted governance repair endpoints and narrow claim review patches', () => {
    const action: RepairAction = {
      id: 'repair-action-material',
      scopeType: 'contribution_claim',
      scopeId: 'claim-material',
      issueType: 'missing_evidence',
      title: 'Evidence needed',
      description: 'Material readiness proof needs source evidence.',
      recommendedNextStep: 'Attach readiness evidence.',
      status: 'assigned',
      priority: 'high',
      ownerName: 'Supply readiness lead',
      createdAt: '2026-05-03T12:00:00.000Z',
      updatedAt: '2026-05-03T12:00:00.000Z',
      auditEvents: [],
      valueItemId: 'value-material',
      contributionClaimId: 'claim-material',
    };
    let actions: RepairAction[] | undefined;
    let created: RepairAction | undefined;
    let updated: RepairAction | undefined;
    let reviewed: RepairAction | undefined;
    let resolved: RepairAction | undefined;
    let reopened: RepairAction | undefined;

    api.repairActions({ includeResolved: 'true' }).subscribe((result) => {
      actions = result;
    });
    const listRequest = http.expectOne(
      `${DEFAULT_API_BASE_URL}/repair-actions?includeResolved=true`,
    );
    expect(listRequest.request.method).toBe('GET');
    listRequest.flush({ data: [action], meta: {}, errors: [] });

    api.createRepairAction({
      scopeType: 'value_item',
      scopeId: 'value-material',
      issueType: 'missing_evidence',
      title: 'Evidence needed',
      description: 'Material readiness proof needs source evidence.',
      recommendedNextStep: 'Attach readiness evidence.',
      ownerName: 'Supply readiness lead',
    }).subscribe((result) => {
      created = result;
    });
    const createRequest = http.expectOne(`${DEFAULT_API_BASE_URL}/repair-actions`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual({
      scopeType: 'value_item',
      scopeId: 'value-material',
      issueType: 'missing_evidence',
      title: 'Evidence needed',
      description: 'Material readiness proof needs source evidence.',
      recommendedNextStep: 'Attach readiness evidence.',
      ownerName: 'Supply readiness lead',
    });
    createRequest.flush({ data: action, meta: {}, errors: [] });

    api.updateRepairAction(action.id, {
      ownerName: 'Operations review owner',
      status: 'assigned',
      note: 'Assigned owner.',
    }).subscribe((result) => {
      updated = result;
    });
    const updateRequest = http.expectOne(
      `${DEFAULT_API_BASE_URL}/repair-actions/repair-action-material`,
    );
    expect(updateRequest.request.method).toBe('PATCH');
    expect(updateRequest.request.body).toEqual({
      ownerName: 'Operations review owner',
      status: 'assigned',
      note: 'Assigned owner.',
    });
    updateRequest.flush({
      data: { ...action, ownerName: 'Operations review owner' },
      meta: {},
      errors: [],
    });

    api.recordRepairActionReview(action.id, {
      note: 'Review recorded.',
      status: 'in_review',
    }).subscribe((result) => {
      reviewed = result;
    });
    const reviewRequest = http.expectOne(
      `${DEFAULT_API_BASE_URL}/repair-actions/repair-action-material/reviews`,
    );
    expect(reviewRequest.request.method).toBe('POST');
    expect(reviewRequest.request.body).toEqual({
      note: 'Review recorded.',
      status: 'in_review',
    });
    reviewRequest.flush({
      data: {
        ...action,
        status: 'in_review',
        auditEvents: [
          {
            id: 'repair-audit-review',
            actionId: action.id,
            eventType: 'review_recorded',
            note: 'Review recorded.',
            createdAt: '2026-05-03T12:00:00.000Z',
          },
        ],
      },
      meta: {},
      errors: [],
    });

    api.updateRepairAction(action.id, {
      status: 'resolved',
      note: 'Resolved with source-backed evidence.',
    }).subscribe((result) => {
      resolved = result;
    });
    const resolveRequest = http.expectOne(
      `${DEFAULT_API_BASE_URL}/repair-actions/repair-action-material`,
    );
    expect(resolveRequest.request.method).toBe('PATCH');
    expect(resolveRequest.request.body).toEqual({
      status: 'resolved',
      note: 'Resolved with source-backed evidence.',
    });
    resolveRequest.flush({
      data: {
        ...action,
        status: 'resolved',
        resolvedAt: '2026-05-04T12:00:00.000Z',
      },
      meta: {},
      errors: [],
    });

    api.updateRepairAction(action.id, {
      status: 'reopened',
      note: 'Reopened for evidence review.',
    }).subscribe((result) => {
      reopened = result;
    });
    const reopenRequest = http.expectOne(
      `${DEFAULT_API_BASE_URL}/repair-actions/repair-action-material`,
    );
    expect(reopenRequest.request.method).toBe('PATCH');
    expect(reopenRequest.request.body).toEqual({
      status: 'reopened',
      note: 'Reopened for evidence review.',
    });
    reopenRequest.flush({
      data: {
        ...action,
        status: 'reopened',
        reopenedAt: '2026-05-04T12:30:00.000Z',
      },
      meta: {},
      errors: [],
    });

    api.patchContributionClaimReview('value-material', 'claim-material', {
      status: 'in_progress',
      reviewNotes: 'Review recorded.',
      repairActionId: action.id,
    }).subscribe();
    const claimRequest = http.expectOne(
      `${DEFAULT_API_BASE_URL}/value-items/value-material/contribution-claims/claim-material/review`,
    );
    expect(claimRequest.request.method).toBe('PATCH');
    expect(claimRequest.request.body).toEqual({
      status: 'in_progress',
      reviewNotes: 'Review recorded.',
      repairActionId: action.id,
    });
    claimRequest.flush({ data: {}, meta: {}, errors: [] });
    http.verify();

    expect(actions).toEqual([action]);
    expect(created).toEqual(action);
    expect(updated?.ownerName).toBe('Operations review owner');
    expect(reviewed?.status).toBe('in_review');
    expect(reviewed?.auditEvents.at(-1)?.note).toBe('Review recorded.');
    expect(resolved?.resolvedAt).toBe('2026-05-04T12:00:00.000Z');
    expect(reopened?.status).toBe('reopened');
    expect(reopened?.reopenedAt).toBe('2026-05-04T12:30:00.000Z');
  });

  it('uses an injected API base URL override for deployed shells', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ValueTrakApi,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: VALUE_TRAK_API_BASE_URL,
          useValue: 'https://api.outcomeline.example/api/v1/',
        },
      ],
    });
    const configuredApi = TestBed.inject(ValueTrakApi);
    const configuredHttp = TestBed.inject(HttpTestingController);
    let user: unknown;

    configuredApi.me().subscribe((result) => {
      user = result;
    });

    const request = configuredHttp.expectOne('https://api.outcomeline.example/api/v1/auth/me');
    expect(request.request.method).toBe('GET');
    request.flush({
      data: {
        id: 'user-demo',
        email: 'review.lead@example.com',
        name: 'Review Lead',
        role: 'Operations Review Lead',
      },
      meta: {},
      errors: [],
    });
    configuredHttp.verify();

    expect(user).toEqual({
      id: 'user-demo',
      email: 'review.lead@example.com',
      name: 'Review Lead',
      role: 'Operations Review Lead',
    });
  });
});
