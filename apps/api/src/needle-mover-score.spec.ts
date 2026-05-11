import {
  clampNeedleMoverScore,
  adjustNeedleMoverScoreFromKey,
  formatNeedleMoverScore,
  interpolateNeedleMoverColor,
  needleMoverAngleToScore,
  needleMoverBandLabel,
  needleMoverScoreToAngle,
  roundNeedleMoverScore,
} from './common/needle-mover-score';

describe('Needle Mover Score helpers', () => {
  it('clamps and rounds values to the 0.0-10.0 score range', () => {
    expect(clampNeedleMoverScore(-2)).toBe(0);
    expect(clampNeedleMoverScore(12)).toBe(10);
    expect(roundNeedleMoverScore(4.56)).toBe(4.6);
    expect(formatNeedleMoverScore(6.94)).toBe('6.9');
    expect(formatNeedleMoverScore(10)).toBe('10.0');
  });

  it('maps score values to the required half-circle angles', () => {
    expect(needleMoverScoreToAngle(0)).toBe(-180);
    expect(needleMoverScoreToAngle(5)).toBe(-90);
    expect(needleMoverScoreToAngle(10)).toBe(0);
  });

  it('maps pointer angles back to one-decimal scores', () => {
    expect(needleMoverAngleToScore(-180)).toBe(0);
    expect(needleMoverAngleToScore(-90)).toBe(5);
    expect(needleMoverAngleToScore(0)).toBe(10);
    expect(needleMoverAngleToScore(-99)).toBe(4.5);
  });

  it('applies keyboard slider adjustments', () => {
    expect(adjustNeedleMoverScoreFromKey(4.5, 'ArrowRight')).toBe(4.6);
    expect(adjustNeedleMoverScoreFromKey(4.5, 'ArrowUp', true)).toBe(5);
    expect(adjustNeedleMoverScoreFromKey(4.5, 'ArrowLeft')).toBe(4.4);
    expect(adjustNeedleMoverScoreFromKey(4.5, 'ArrowDown', true)).toBe(4);
    expect(adjustNeedleMoverScoreFromKey(4.5, 'Home')).toBe(0);
    expect(adjustNeedleMoverScoreFromKey(4.5, 'End')).toBe(10);
  });

  it('returns executive-friendly bands and continuous gradient colors', () => {
    expect(needleMoverBandLabel(2.4)).toBe('Low impact');
    expect(needleMoverBandLabel(2.5)).toBe('Emerging impact');
    expect(needleMoverBandLabel(6.9)).toBe('Solid impact');
    expect(needleMoverBandLabel(9)).toBe('Needle mover');
    expect(interpolateNeedleMoverColor(0)).toBe('#64748B');
    expect(interpolateNeedleMoverColor(10)).toBe('#F59E0B');
    expect(interpolateNeedleMoverColor(3.7)).not.toBe(interpolateNeedleMoverColor(3.8));
  });
});
