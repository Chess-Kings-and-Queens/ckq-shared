import type {
  TrainActivity,
  TrainActivityDay,
  TrainActivityDaySet,
  TrainActivityQuery,
  TrainActivityTotals,
  TrainActivityWeek,
  TrainDailySetDay,
  TrainTotals,
} from '../types/train';

const daySet: TrainActivityDaySet = { id: 'mate-in-2', name: 'Checkmate in 2', doneCount: 3, solvedCount: 2 };

const day: TrainActivityDay = {
  date: '2026-12-18',
  dayLabel: 'Fri',
  dateLabel: 'Fri, Dec 18',
  isToday: true,
  isFuture: false,
  trained: true,
  doneCount: 3,
  solvedCount: 2,
  missedCount: 1,
  seconds: 360,
  dailySet: null,
  sets: [daySet],
};

const totals: TrainActivityTotals = {
  doneCount: 232,
  solvedCount: 190,
  solvedPct: 82,
  accuracyPct: 76,
  daysTrained: 31,
  streakDays: 3,
};

const week: TrainActivityWeek = {
  weekStart: '2026-12-14',
  label: 'This week',
  weekRange: 'Dec 14 – Dec 20, 2026',
  isCurrentWeek: true,
  doneCount: 29,
  solvedCount: 25,
  daysTrained: 4,
  seconds: 2940,
  barMax: 12,
  hasDailySet: false,
  previousWeekStart: '2026-12-07',
  nextWeekStart: null,
  selectedDate: '2026-12-18',
  days: [day],
};

describe('train types', () => {
  it('TrainActivity holds the totals and the week', () => {
    const activity: TrainActivity = { totals, week };
    expect(activity.week.days[0].sets[0].name).toBe('Checkmate in 2');
    expect(activity.totals.accuracyPct).toBe(76);
  });

  it('TrainDailySetDay holds a day of a daily set', () => {
    const dailySet: TrainDailySetDay = { done: 3, total: 5, solved: 2, tried: 3, complete: false };
    expect(dailySet.complete).toBe(false);
  });

  it('TrainActivityQuery takes the student and an optional week', () => {
    const current: TrainActivityQuery = { student: 's1' };
    const past: TrainActivityQuery = { student: 's1', weekStart: '2026-12-07' };
    expect(current.weekStart).toBeUndefined();
    expect(past.weekStart).toBe('2026-12-07');
  });

  it('TrainTotals has no first-try percent', () => {
    const trainTotals: TrainTotals = {
      doneCount: 2,
      solvedCount: 1,
      solvedPct: 50,
      accuracyPct: 50,
      timeSpent: 40,
      // @ts-expect-error `firstTryPct` is not part of TrainTotals
      firstTryPct: 50,
    };
    expect(trainTotals.accuracyPct).toBe(50);
  });

  it('TrainActivityDay counts are a number or null, never undefined', () => {
    const bad: TrainActivityDay = {
      ...day,
      // @ts-expect-error `doneCount` cannot be undefined
      doneCount: undefined,
    };
    expect(bad.date).toBe('2026-12-18');
  });
});
