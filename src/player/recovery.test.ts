import { describe, expect, it } from 'vitest';
import { isRefusal, networkRetryDelay, RestartBudget, SourceRounds, StallWatch } from './recovery';

describe('networkRetryDelay', () => {
  it('backs off, then gives up', () => {
    expect(networkRetryDelay(0)).toBe(1000);
    expect(networkRetryDelay(3)).toBe(8000);
    expect(networkRetryDelay(6)).toBe(15_000);
    expect(networkRetryDelay(7)).toBeNull();
  });

  it('gives up sooner on a server that refuses', () => {
    expect(networkRetryDelay(1, true)).toBe(2000);
    expect(networkRetryDelay(2, true)).toBeNull();
  });
});

describe('isRefusal', () => {
  it.each([
    [401, true],
    [403, true],
    [429, true],
    [404, false],
    [503, false],
    [0, false],
    [undefined, false],
  ])('HTTP %s → %s', (status, expected) => {
    expect(isRefusal(status)).toBe(expected);
  });
});

describe('SourceRounds', () => {
  const MINUTE = 60_000;

  it('tries what is only down in every round, for as long as it takes', () => {
    const rounds = new SourceRounds(['a', 'b']);
    for (let round = 0; round < 100; round += 1) expect(rounds.next()).toBe(15_000);
    expect(rounds.mayTry('a')).toBe(true);
  });

  it('tries a source that refuses three more times, further apart, and then never', () => {
    const rounds = new SourceRounds(['a']);
    const waits = [];
    for (let round = 0; round < 4; round += 1) {
      expect(rounds.mayTry('a')).toBe(true);
      rounds.refuse('a');
      expect(rounds.mayTry('a')).toBe(false);
      waits.push(rounds.next());
    }
    expect(waits).toEqual([MINUTE, 5 * MINUTE, 15 * MINUTE, null]);
    expect(rounds.mayTry('a')).toBe(false);
  });

  it('leaves a source that refused out of the rounds of one that is only down', () => {
    const rounds = new SourceRounds(['refuses', 'down']);
    rounds.refuse('refuses');
    const tried = [];
    for (let round = 0; round < 4; round += 1) {
      expect(rounds.next()).toBe(15_000);
      tried.push(rounds.mayTry('refuses'));
    }
    expect(tried).toEqual([false, false, false, true]);
  });

  it('forgets the refusals of a source that plays', () => {
    const rounds = new SourceRounds(['a']);
    rounds.refuse('a');
    rounds.next();
    rounds.refuse('a');
    rounds.accept('a');
    expect(rounds.mayTry('a')).toBe(true);
    rounds.refuse('a');
    expect(rounds.next()).toBe(MINUTE);
  });

  it('has nothing to try in a channel without links', () => {
    expect(new SourceRounds([]).next()).toBeNull();
  });
});

describe('StallWatch', () => {
  it('reports video that stops moving, once per period', () => {
    const watch = new StallWatch(10_000);
    expect(watch.isStalled(0, 5, true)).toBe(false);
    expect(watch.isStalled(9_000, 5, true)).toBe(false);
    expect(watch.isStalled(10_000, 5, true)).toBe(true);
    expect(watch.isStalled(12_000, 5, true)).toBe(false);
    expect(watch.isStalled(20_000, 5, true)).toBe(true);
  });

  it('ignores moving and paused video', () => {
    const watch = new StallWatch(10_000);
    expect(watch.isStalled(0, 1, true)).toBe(false);
    expect(watch.isStalled(11_000, 2, true)).toBe(false);
    expect(watch.isStalled(30_000, 2, false)).toBe(false);
    expect(watch.isStalled(35_000, 2, true)).toBe(false);
  });
});

describe('RestartBudget', () => {
  it('allows a few restarts in a window and forgets old ones', () => {
    const budget = new RestartBudget(2, 60_000);
    expect(budget.take(0)).toBe(true);
    expect(budget.take(1_000)).toBe(true);
    expect(budget.take(2_000)).toBe(false);
    expect(budget.take(200_000)).toBe(true);
  });
});
