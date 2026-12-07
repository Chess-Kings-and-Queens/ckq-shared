import type { GameTimelineEvent, GameTimelineResult } from '../types/studentGames';

const event: GameTimelineEvent = {
  name: 'Spring Open 2026',
  count: 4,
  lastPlayedAt: '2026-03-04T16:00:00.000Z',
};

const withoutEvents: GameTimelineResult = { rows: [], total: 0, page: 1, limit: 20 };

describe('studentGames types', () => {
  it('a GameTimelineResult with events compiles', () => {
    const result: GameTimelineResult = { ...withoutEvents, events: [event] };
    expect(result.events?.[0].count).toBe(4);
  });

  it('a GameTimelineResult without events compiles', () => {
    expect(withoutEvents.events).toBeUndefined();
  });

  it('a GameTimelineEvent allows a null lastPlayedAt', () => {
    const undated: GameTimelineEvent = { name: 'Club night', count: 1, lastPlayedAt: null };
    expect(undated.lastPlayedAt).toBeNull();
  });

  it('rejects an event with no count', () => {
    // @ts-expect-error count is required
    const bad: GameTimelineEvent = { name: 'Club night', lastPlayedAt: null };
    expect(bad.name).toBe('Club night');
  });
});
