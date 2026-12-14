import { describe, expect, it } from 'vitest';
import {
  COURTYARD_TARGET_POPULATION,
  INTERIOR_TARGET_POPULATION,
  selectVisibleBots,
} from '../hybridBots';

describe('selectVisibleBots', () => {
  const sampleBots = ['bot-1', 'bot-2', 'bot-3', 'bot-4'];

  it('keeps all bots up to target population when no remote players are present', () => {
    expect(selectVisibleBots(sampleBots, 0, INTERIOR_TARGET_POPULATION)).toEqual([
      'bot-1',
      'bot-2',
      'bot-3',
      'bot-4',
    ]);
    expect(selectVisibleBots(sampleBots, 0, COURTYARD_TARGET_POPULATION)).toEqual([
      'bot-1',
      'bot-2',
      'bot-3',
    ]);
  });

  it('progressively hides bots as real remote players join the area', () => {
    expect(selectVisibleBots(sampleBots, 1, INTERIOR_TARGET_POPULATION)).toEqual([
      'bot-1',
      'bot-2',
      'bot-3',
    ]);
    expect(selectVisibleBots(sampleBots, 2, INTERIOR_TARGET_POPULATION)).toEqual([
      'bot-1',
      'bot-2',
    ]);
    expect(selectVisibleBots(sampleBots, 2, COURTYARD_TARGET_POPULATION)).toEqual([
      'bot-1',
    ]);
  });

  it('hides all bots once remote players meet or exceed target population', () => {
    expect(selectVisibleBots(sampleBots, 4, INTERIOR_TARGET_POPULATION)).toEqual([]);
    expect(selectVisibleBots(sampleBots, 8, INTERIOR_TARGET_POPULATION)).toEqual([]);
  });
});

