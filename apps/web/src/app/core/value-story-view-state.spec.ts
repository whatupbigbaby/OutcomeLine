import { convertToParamMap } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { parseValueStoryViewState, serializeValueStoryViewState } from './value-story-view-state';

describe('value story view state', () => {
  it('round-trips optional source focus ids without changing timeline filters', () => {
    const parsed = parseValueStoryViewState(
      convertToParamMap({
        preset: 'value_focus',
        programIds: 'program-1',
        initiativeIds: 'initiative-1,initiative-2',
        valueItemIds: 'value-2,value-1',
        evidenceSignalIds: 'evidence-1',
      }),
      'full',
    );

    expect(parsed).toMatchObject({
      preset: 'value_focus',
      programIds: 'program-1',
      initiativeIds: 'initiative-1,initiative-2',
      valueItemIds: 'value-2,value-1',
      evidenceSignalIds: 'evidence-1',
    });
    expect(serializeValueStoryViewState(parsed)).toMatchObject({
      programIds: 'program-1',
      initiativeIds: 'initiative-1,initiative-2',
      valueItemIds: 'value-2,value-1',
      evidenceSignalIds: 'evidence-1',
    });
  });
});
