import {
  JUDGE_VERDICTS,
  CREDITED_VERDICTS,
  isCreditedVerdict,
  JUDGE_VERDICT_MESSAGES,
  SOLVING_VERDICTS,
  isSolvingVerdict,
  attemptsAllowedFor,
} from '../engineJudge';

describe('JUDGE_VERDICTS / CREDITED_VERDICTS', () => {
  test('JUDGE_VERDICTS has the six names in order', () => {
    expect([...JUDGE_VERDICTS]).toEqual(['exact', 'better', 'equivalent', 'acceptable', 'wrong', 'illegal']);
  });

  test('CREDITED_VERDICTS is the four credited names', () => {
    expect([...CREDITED_VERDICTS]).toEqual(['exact', 'better', 'equivalent', 'acceptable']);
  });
});

describe('isCreditedVerdict', () => {
  test.each(['exact', 'better', 'equivalent', 'acceptable'])('%s is credited', (verdict) => {
    expect(isCreditedVerdict(verdict)).toBe(true);
  });

  test.each(['wrong', 'illegal', 'foo', '', null, undefined])('%p is not credited', (verdict) => {
    expect(isCreditedVerdict(verdict)).toBe(false);
  });
});

describe('SOLVING_VERDICTS / isSolvingVerdict', () => {
  test('SOLVING_VERDICTS is exact, better and equivalent, frozen', () => {
    expect([...SOLVING_VERDICTS]).toEqual(['exact', 'better', 'equivalent']);
    expect(Object.isFrozen(SOLVING_VERDICTS)).toBe(true);
  });

  test.each(['exact', 'better', 'equivalent'])('%s solves', (verdict) => {
    expect(isSolvingVerdict(verdict)).toBe(true);
  });

  test.each(['acceptable', 'wrong', 'illegal', '', null, undefined])('%p does not solve', (verdict) => {
    expect(isSolvingVerdict(verdict)).toBe(false);
  });
});

describe('attemptsAllowedFor', () => {
  test('no acceptable attempt: the maximum', () => {
    expect(attemptsAllowedFor([], 3)).toBe(3);
    expect(attemptsAllowedFor(['wrong', null, 'wrong'], 3)).toBe(3);
  });

  test('an acceptable last attempt adds one', () => {
    expect(attemptsAllowedFor(['wrong', 'wrong', 'acceptable'], 3)).toBe(4);
  });

  test('an acceptable first attempt adds nothing', () => {
    expect(attemptsAllowedFor(['acceptable', 'wrong', 'wrong'], 3)).toBe(3);
  });

  test('with one attempt, an acceptable one gives a second', () => {
    expect(attemptsAllowedFor(['acceptable'], 1)).toBe(2);
  });

  test('a second extra attempt is never given', () => {
    expect(attemptsAllowedFor(['wrong', 'wrong', 'acceptable', 'acceptable'], 3)).toBe(4);
    expect(attemptsAllowedFor(['acceptable', 'acceptable'], 1)).toBe(2);
  });
});

describe('JUDGE_VERDICT_MESSAGES', () => {
  test('has the liveboard wording for better, equivalent and acceptable', () => {
    expect(JUDGE_VERDICT_MESSAGES.better).toBe('Even better than the given solution!');
    expect(JUDGE_VERDICT_MESSAGES.equivalent).toBe('Alternate solution, equally good!');
    expect(JUDGE_VERDICT_MESSAGES.acceptable).toBe('Acceptable, but you can find better');
  });

  test('exact has no message (it is the answer)', () => {
    expect(JUDGE_VERDICT_MESSAGES.exact).toBeUndefined();
  });
});

describe('judge constants are frozen at runtime (D23)', () => {
  test('JUDGE_VERDICTS is frozen', () => {
    expect(Object.isFrozen(JUDGE_VERDICTS)).toBe(true);
  });

  test('CREDITED_VERDICTS is frozen', () => {
    expect(Object.isFrozen(CREDITED_VERDICTS)).toBe(true);
  });

  test('JUDGE_VERDICT_MESSAGES is frozen', () => {
    expect(Object.isFrozen(JUDGE_VERDICT_MESSAGES)).toBe(true);
  });
});
