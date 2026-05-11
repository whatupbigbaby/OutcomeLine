import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import type { ExecutiveProgramCardVm } from '../core/executive-briefing-view-model';
import { ProgramValueCardComponent } from './program-value-card.component';

const briefing: ExecutiveProgramCardVm = {
  programId: 'program-flow',
  programName: 'Production Completion Readiness',
  businessAreaName: 'Manufacturing Operations',
  valueStory: 'Leaders can see completion blockers before aircraft release.',
  recentValueItemCount: 2,
  upcomingValueItemCount: 1,
  topMetricLabel: 'Aged completion blockers',
  initiativeCount: 3,
  statusLabel: 'On track',
  statusTone: 'on-track',
  statusReason: 'Recent and upcoming value are visible.',
  whyItMatters: 'Protects aircraft release by exposing completion blockers before final review.',
  topActiveInitiativeName: 'Release Readiness',
  recentValueStory: 'Inspection escape prevention (May 2026)',
  nextValueStory: 'Kit readiness checkpoint (Jun 2026)',
};

describe('ProgramValueCardComponent', () => {
  it('renders the executive Program card from a simple briefing model', async () => {
    await TestBed.configureTestingModule({
      imports: [ProgramValueCardComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProgramValueCardComponent);
    fixture.componentInstance.program = {
      id: 'program-flow',
      name: 'Production Completion Readiness',
      sponsorName: 'VP Manufacturing',
    };
    fixture.componentInstance.briefing = briefing;
    fixture.componentInstance.readinessTone = 'ready';
    fixture.componentInstance.accentColor = '#0f8f84';
    fixture.componentInstance.highlightedProgramName = [
      { text: 'Production', match: true },
      { text: ' Completion Readiness', match: false },
    ];
    fixture.componentInstance.highlightedValueStory = [
      { text: briefing.valueStory, match: false },
    ];
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const link = root.querySelector('a.program-card-link') as HTMLAnchorElement;

    expect(root.querySelector('.program-value-card')?.classList.contains('executive-card')).toBe(
      true,
    );
    expect(root.querySelector('.executive-card-eyebrow')?.textContent).toContain(
      'Program / Manufacturing Operations',
    );
    expect(root.querySelector('.executive-card-business-value')?.textContent).toContain(
      'completion blockers',
    );
    expect(root.querySelector('.executive-card-consequence')?.textContent).toContain(
      'Protects aircraft release',
    );
    expect(root.querySelector('.executive-card-status')?.textContent).toContain('On track');
    expect(normalizedText(root.querySelector('h2'))).toContain('Production Completion Readiness');
    expect(root.querySelector('mark')?.textContent).toBe('Production');
    expect(root.textContent).toContain('Manufacturing Operations');
    expect(root.textContent).toContain('Recent value delivered');
    expect(root.textContent).toContain('Next expected value');
    expect(root.textContent).toContain('Why it matters');
    expect(root.textContent).toContain('Release Readiness');
    expect(root.textContent).toContain('Inspection escape prevention');
    expect(root.textContent).toContain('Kit readiness checkpoint');
    expect(root.textContent).toContain('Primary KPI / Metric');
    expect(root.textContent).toContain('Aged completion blockers');
    expect(root.textContent).toContain('Roadmap contribution context');
    expect(root.textContent).toContain('source-owned metric read');
    expect(root.textContent).toContain('VP Manufacturing');
    expect(root.textContent).toContain('Open Program Detail');
    expect(root.textContent).not.toContain('Leadership attention');
    expect(link.getAttribute('href')).toContain('/programs/program-flow');
    expect(root.textContent).not.toContain('EvidenceSignal');
    expect(root.textContent).not.toContain('ContributionClaim');
  });

  it('keeps missing metric copy explicit on the Program card', async () => {
    await TestBed.configureTestingModule({
      imports: [ProgramValueCardComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProgramValueCardComponent);
    fixture.componentInstance.program = {
      id: 'program-flow',
      name: 'Production Completion Readiness',
      sponsorName: 'VP Manufacturing',
    };
    fixture.componentInstance.briefing = {
      ...briefing,
      topMetricLabel: 'KPI / Metric link pending',
      statusLabel: 'Missing value link',
      statusTone: 'missing',
    };
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('KPI / Metric link pending');
    expect(root.textContent).toContain(
      'KPI / Metric relationship needs a source-owned link before briefing.',
    );
  });
});

function normalizedText(element: Element | null) {
  return String(element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}
