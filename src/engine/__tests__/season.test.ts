import { describe, expect, it } from 'vitest';
import { shiftDailyKey } from '../dailyOrder';
import { getGreetingYear, getSeason, getTetStage, getTetYear, isFireworksNight } from '../season';

describe('season calendar', () => {
  it('steps through Noel and the four Tết 2027 stages on the right days', () => {
    const stages: [string, number][] = [
      ['20261228', 0], ['20261229', 1], ['20270111', 1], ['20270112', 2], ['20270129', 2],
      ['20270130', 3], ['20270204', 3], ['20270205', 4], ['20270220', 4], ['20270221', 0],
    ];
    for (const [key, stage] of stages) expect([key, getTetStage(key)]).toEqual([key, stage]);

    expect(getSeason('20261130')).toBe('none');
    expect(getSeason('20261201')).toBe('christmas');
    expect(getSeason('20261227')).toBe('christmas');
    expect(getSeason('20261228')).toBe('none');
    expect(getSeason('20261229')).toBe('tet');
    expect(getSeason('20270221')).toBe('none');
    expect(getTetYear('20261231')).toBe(2027);
    expect(getTetYear('20270221')).toBeNull();
  });

  it('keeps working for the next years, with Noel first when the two overlap', () => {
    // Tết 2028 is 26/1, so its window would open on 18/12/2027, still Noel.
    expect(getSeason('20271218')).toBe('christmas');
    expect(getTetStage('20271218')).toBe(0);
    expect(getSeason('20271228')).toBe('tet');
    expect(getTetYear('20271228')).toBe(2028);
    expect(getTetStage('20280126')).toBe(4);
    expect(getTetStage('20290213')).toBe(4);
    // Never goes back a stage within one season.
    let last = 0;
    for (let k = '20261229'; k <= '20270220'; k = shiftDailyKey(k, 1)) {
      expect(getTetStage(k)).toBeGreaterThanOrEqual(last);
      last = getTetStage(k);
    }
  });

  it('lights fireworks at New Year and giao thừa, and wishes the coming year', () => {
    const nights: string[] = [];
    for (let k = '20261220'; k <= '20270301'; k = shiftDailyKey(k, 1)) if (isFireworksNight(k)) nights.push(k);
    expect(nights).toEqual(['20261231', '20270101', '20270205', '20270206', '20270207']);
    expect(getGreetingYear('20261229')).toBe(2027);
    expect(getGreetingYear('20270206')).toBe(2027);
    expect(getGreetingYear('20271130')).toBe(2027);
  });
});
