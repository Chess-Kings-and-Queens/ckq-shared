import type {
  AdvancementReadiness,
  NextSession,
  PortalMakeupClass,
  PortalStudent,
  ProgressCardDisplay,
  ProgressCardGate,
  ProgressCardViewer,
  StreakResponse,
  StudentClass,
  StudentClassNext,
  SubscriptionCalculation,
} from '../types/student';

describe('SubscriptionCalculation', () => {
  test('is importable and assignable from a backend-shaped literal', () => {
    const calc: SubscriptionCalculation = { originalAmount: 120, finalAmount: 108, sessionCount: 4 };
    expect(calc.finalAmount).toBe(108);
    expect(calc.sessionCount).toBe(4);
  });
});

describe('PortalMakeupClass', () => {
  test('is assignable from a backend-shaped literal with every field', () => {
    const makeup: PortalMakeupClass = {
      sessionId: 'session-1',
      scheduleId: 'schedule-1',
      date: '2026-11-12',
      startsAt: '2026-11-12T22:00:00.000Z',
      endsAt: '2026-11-12T23:00:00.000Z',
      label: 'Thursday',
      timeLabel: '5:00 PM – 6:00 PM ET',
      isToday: false,
      levelName: 'Level 1',
      coachName: 'Alex Coach',
      locationName: 'Online',
      isOnline: true,
      classLink: null,
      forLabel: 'Sun, Nov 8',
      forDate: '2026-11-08',
      forScheduleId: 'schedule-1',
    };
    expect(makeup.forDate).toBe('2026-11-08');
    expect(makeup.forScheduleId).toBe('schedule-1');
    expect(makeup.classLink).toBeNull();
    expect(makeup.forLabel).toBe('Sun, Nov 8');
  });
  test('the covered-class fields are empty strings when its record is gone', () => {
    const makeup: PortalMakeupClass = {
      sessionId: 'session-2',
      scheduleId: 'schedule-2',
      date: '2026-11-13',
      startsAt: '2026-11-13T22:00:00.000Z',
      endsAt: '2026-11-13T23:00:00.000Z',
      label: 'Friday',
      timeLabel: '5:00 PM – 6:00 PM ET',
      isToday: false,
      levelName: 'Level 1',
      coachName: '',
      locationName: 'Online',
      isOnline: true,
      classLink: null,
      forLabel: '',
      forDate: '',
      forScheduleId: '',
    };
    expect(makeup.forDate).toBe('');
    expect(makeup.forScheduleId).toBe('');
  });
});

describe('PortalStudent.makeupClasses', () => {
  const base: Omit<PortalStudent, 'makeupClasses' | 'nextSession' | 'classes'> = {
    _id: 'student-1',
    firstName: 'Sam',
    lastName: 'Student',
    trialClass: null,
    activeSubscription: null,
    activeGroupClassRegistration: null,
    premiumSchedules: null,
    nextTrialClass: null,
    previousClasses: [],
    isAcademyEligible: false,
    isMember: false,
    membershipEndDate: null,
    upcomingTournaments: [],
    upcomingCamps: [],
    upcomingAfterschool: [],
    activePrivateClassEnrollments: [],
    nextScheduleId: null,
    classWeek: { label: 'Nov 9 – Nov 15', days: [] },
  };

  test('a literal without makeupClasses does not compile; with makeupClasses: [] it does', () => {
    // @ts-expect-error makeupClasses is required on PortalStudent
    const missing: PortalStudent = { ...base, nextSession: null, classes: [] };
    // @ts-expect-error nextSession is required on PortalStudent
    const noNext: PortalStudent = { ...base, makeupClasses: [], classes: [] };
    const present: PortalStudent = { ...base, makeupClasses: [], nextSession: null, classes: [] };
    expect(missing).toBeDefined();
    expect(noNext).toBeDefined();
    expect(present.makeupClasses).toEqual([]);
    expect(present.nextSession).toBeNull();
  });

  test('nextSession accepts a NextSession literal', () => {
    const next: NextSession = {
      kind: 'makeup',
      sessionId: 'session-1',
      scheduleId: 'schedule-1',
      date: '2026-11-12',
      startsAt: '2026-11-12T22:00:00.000Z',
      endsAt: '2026-11-12T23:00:00.000Z',
      isToday: false,
      label: 'Thursday',
      timeLabel: '5:00 PM – 6:00 PM ET',
      levelName: 'Level 1',
      coachName: 'Alex Coach',
      locationName: 'Online',
      isOnline: true,
      classLink: null,
      forLabel: 'Sun, Nov 8',
    };
    const student: PortalStudent = { ...base, makeupClasses: [], nextSession: next, classes: [] };
    expect(student.nextSession?.kind).toBe('makeup');
    expect(student.nextSession?.forLabel).toBe('Sun, Nov 8');
  });
  test.each(['regular', 'makeup', 'trial'] as const)('a NextSession of kind %s is assignable', (kind) => {
    const next: NextSession = {
      kind,
      sessionId: `session-${kind}`,
      scheduleId: 'schedule-1',
      date: '2026-11-12',
      startsAt: '2026-11-12T22:00:00.000Z',
      endsAt: '2026-11-12T23:00:00.000Z',
      isToday: false,
      label: 'Thursday',
      timeLabel: '5:00 PM – 6:00 PM ET',
      levelName: 'Level 1',
      coachName: 'Alex Coach',
      locationName: 'Online',
      isOnline: true,
      classLink: null,
      forLabel: kind === 'makeup' ? 'Sun, Nov 8' : '',
    };
    expect(next.kind).toBe(kind);
  });
});

describe('PortalStudent.classes', () => {
  const base: Omit<PortalStudent, 'classes'> = {
    _id: 'student-1',
    firstName: 'Sam',
    lastName: 'Student',
    trialClass: null,
    activeSubscription: null,
    activeGroupClassRegistration: null,
    premiumSchedules: null,
    nextTrialClass: null,
    previousClasses: [],
    isAcademyEligible: false,
    isMember: false,
    membershipEndDate: null,
    upcomingTournaments: [],
    upcomingCamps: [],
    upcomingAfterschool: [],
    activePrivateClassEnrollments: [],
    nextScheduleId: null,
    classWeek: { label: 'Nov 9 – Nov 15', days: [] },
    makeupClasses: [],
    nextSession: null,
  };

  const makeNext = (kind: StudentClassNext['kind']): StudentClassNext => ({
    kind,
    sessionId: `session-${kind}`,
    date: '2026-11-24',
    startsAt: '2026-11-24T22:00:00.000Z',
    endsAt: '2026-11-24T23:00:00.000Z',
    isToday: false,
    label: 'Tue',
    timeLabel: '5:00 PM – 6:00 PM ET',
    dateLabel: 'Tue, Nov 24 · 5:00 PM ET',
    coachName: 'Alex Coach',
    locationName: 'Online',
    isOnline: true,
    classLink: kind === 'private' ? null : 'https://zoom.example/j/1',
  });

  const makeClass = (kind: StudentClass['kind'], next: StudentClassNext | null): StudentClass => ({
    id: `${kind}-1`,
    kind,
    title: kind === 'private' ? 'Private Class' : 'Pawn 1',
    scheduleLabel: kind === 'trial' ? '' : 'Tuesdays · 5:00 PM – 6:00 PM ET',
    coachName: 'Alex Coach',
    locationName: 'Online',
    isOnline: true,
    isPremium: false,
    premiumType: null,
    startedAt: kind === 'group' ? '2026-11-15T12:00:00.000Z' : null,
    next,
    isNext: next !== null,
  });

  test.each(['group', 'private', 'trial'] as const)('a StudentClass of kind %s is assignable', (kind) => {
    const row = makeClass(kind, makeNext(kind === 'group' ? 'regular' : kind));
    expect(row.kind).toBe(kind);
  });

  test.each(['regular', 'makeup', 'trial', 'private'] as const)('a StudentClassNext of kind %s is assignable', (kind) => {
    const next = makeNext(kind);
    expect(next.kind).toBe(kind);
  });

  test('a StudentClass with next: null is assignable', () => {
    const row = makeClass('group', null);
    expect(row.next).toBeNull();
    expect(row.isNext).toBe(false);
  });

  test('a PortalStudent carries classes and a case reads next.dateLabel', () => {
    const student: PortalStudent = { ...base, classes: [makeClass('private', makeNext('private'))] };
    expect(student.classes[0].next?.dateLabel).toBe('Tue, Nov 24 · 5:00 PM ET');
  });

  test('a PortalStudent literal without classes does not compile', () => {
    // @ts-expect-error classes is required on PortalStudent
    const missing: PortalStudent = { ...base };
    expect(missing).toBeDefined();
  });
});

describe('ProgressCardDisplay', () => {
  const makeCard = (viewer: ProgressCardViewer, withStep: boolean): ProgressCardDisplay => ({
    viewer,
    eyebrow: 'Pawn 1',
    headline: viewer === 'student' ? 'You are 3 steps from Pawn 2' : 'Sam is 3 steps from Pawn 2',
    score: { value: '62', target: '/ 80', ariaLabel: 'Level Up Score 62 of 80' },
    ready: false,
    path: {
      levels: [
        { id: 'l0', name: 'Pawn 0', state: 'done' },
        { id: 'l1', name: 'Pawn 1', state: 'current' },
        { id: 'l2', name: 'Pawn 2', state: 'ahead' },
      ],
      pathFillPct: 40,
      ariaLabel: 'Level 2 of 3',
    },
    gatesTitle: '0 of 1 gate met',
    gates: [{ key: 'missions', label: 'Missions', valueText: '4 of 10', met: false, barPct: 40 }],
    nextStep: withStep
      ? {
          kind: 'mission',
          metricKey: 'missions',
          title: viewer === 'student' ? 'Your next step' : 'How you can help',
          text: 'Win 2 more missions',
          action: viewer === 'student' ? { label: 'Start a mission', href: '/portal/missions' } : null,
        }
      : null,
  });

  test.each(['student', 'parent', 'staff'] as const)('a card for the %s viewer is assignable', (viewer) => {
    const card = makeCard(viewer, true);
    expect(card.viewer).toBe(viewer);
    expect(card.nextStep?.action === null).toBe(viewer !== 'student');
  });

  test('nextStep may be null', () => {
    expect(makeCard('student', false).nextStep).toBeNull();
  });

  test('a gate without barPct and a viewer of coach do not compile', () => {
    // @ts-expect-error barPct is required on a gate
    const gate: ProgressCardGate = { key: 'missions', label: 'Missions', valueText: '4 of 10', met: false };
    // @ts-expect-error 'coach' is not a ProgressCardViewer
    const viewer: ProgressCardViewer = 'coach';
    expect(gate).toBeDefined();
    expect(viewer).toBe('coach');
  });
});

describe('AdvancementReadiness.card', () => {
  const base: Omit<AdvancementReadiness, 'card'> = {
    criteria: {
      attendance: { attended: 1, total: 2, pct: 50, threshold: 80, met: false, applicable: true },
      hwCoverage: { completed: 1, total: 2, pct: 50, threshold: 80, met: false, applicable: true },
      hwScore: { avg: null, threshold: 70, met: null, applicable: true },
      missions: { succeeded: 1, total: 2, pct: 50, threshold: 80, met: false, applicable: true },
      uscf: { currentRating: null, goal: null, pct: null, met: null, applicable: false },
      wbCompletion: { completed: 0, total: 0, pct: 0, met: null, required: false },
      wbScore: { avg: null, threshold: 70, met: null, required: false },
    },
    metCount: 0,
    totalRequirements: 4,
    progressPct: 0,
    isReadyToAdvance: false,
    levelUpScore: null,
  };

  test('card may be null', () => {
    const readiness: AdvancementReadiness = { ...base, card: null };
    expect(readiness.card).toBeNull();
  });

  test('a literal without card does not compile', () => {
    // @ts-expect-error card is required on AdvancementReadiness
    const readiness: AdvancementReadiness = { ...base };
    expect(readiness).toBeDefined();
  });
});

describe('StreakResponse', () => {
  test('uscfRating is a number or null', () => {
    const rated: StreakResponse = { currentStreak: 3, uscfRating: 812 };
    const unrated: StreakResponse = { currentStreak: 0, uscfRating: null };
    expect(rated.uscfRating).toBe(812);
    expect(unrated.uscfRating).toBeNull();
  });

  test('a literal without uscfRating does not compile', () => {
    // @ts-expect-error uscfRating is required on StreakResponse
    const streak: StreakResponse = { currentStreak: 1 };
    expect(streak).toBeDefined();
  });
});
