import {
  TRAIN_COPY,
  trainActivityTiles,
  trainAreaCountText,
  trainDayAriaLabel,
  trainDaySetText,
  trainDaySummaryText,
  trainDayTitleText,
  trainSolvedText,
  trainStatTiles,
  trainWeekSummaryText,
} from '../train';
import type { TrainActivityDay, TrainActivityTotals, TrainTotals } from '../types/train';

describe('trainSolvedText', () => {
  it('words the solved count', () => {
    expect(trainSolvedText(3)).toBe('3 solved');
  });
});

describe('trainStatTiles', () => {
  it('words the totals the way the website card does', () => {
    const totals: TrainTotals = { doneCount: 36, solvedCount: 30, solvedPct: 83, accuracyPct: 72, timeSpent: 2700 };
    expect(trainStatTiles(totals)).toEqual({
      headline: { label: 'Accuracy', pct: 72, sub: 'lower with each extra try' },
      tiles: [
        { label: 'Puzzles', value: '36', sub: 'finished' },
        { label: 'Solved', value: '83%', sub: '30 of 36' },
        { label: 'Time', value: '45 mins' },
      ],
    });
  });

  it('shows a 0% accuracy figure and seconds', () => {
    const totals: TrainTotals = { doneCount: 2, solvedCount: 0, solvedPct: 0, accuracyPct: 0, timeSpent: 40 };
    const result = trainStatTiles(totals);
    expect(result.headline.pct).toBe(0);
    expect(result.tiles.map((tile) => tile.value)).toEqual(['2', '0%', '40 sec']);
  });
});

describe('trainAreaCountText', () => {
  it('words the week and all-time solved counts', () => {
    expect(trainAreaCountText({ solvedThisWeek: 13, solvedCount: 84 })).toBe('13 this week · 84 solved');
  });
});

describe('trainActivityTiles', () => {
  const totals: TrainActivityTotals = { doneCount: 232, solvedCount: 190, solvedPct: 82, accuracyPct: 76, daysTrained: 31, streakDays: 3 };

  it('gives the five tiles in order', () => {
    expect(trainActivityTiles(totals)).toEqual([
      { key: 'done', label: 'Puzzles done', value: '232' },
      { key: 'solved', label: 'Solved', value: '82%' },
      { key: 'accuracy', label: 'Accuracy', value: '76%' },
      { key: 'days', label: 'Days trained', value: '31' },
      { key: 'streak', label: 'Day streak', value: '3' },
    ]);
  });

  it('drops the solved tile when its percent is null', () => {
    expect(trainActivityTiles({ ...totals, solvedPct: null }).map((tile) => tile.key)).toEqual(['done', 'accuracy', 'days', 'streak']);
  });

  it('drops the accuracy tile when its percent is null', () => {
    expect(trainActivityTiles({ ...totals, accuracyPct: null }).map((tile) => tile.key)).toEqual(['done', 'solved', 'days', 'streak']);
  });

  it('keeps a 0 count and a 0 percent', () => {
    const zero: TrainActivityTotals = { doneCount: 0, solvedCount: 0, solvedPct: 0, accuracyPct: 0, daysTrained: 0, streakDays: 0 };
    expect(trainActivityTiles(zero).map((tile) => tile.value)).toEqual(['0', '0%', '0%', '0', '0']);
  });
});

describe('trainWeekSummaryText', () => {
  it('words the full week with its time', () => {
    expect(trainWeekSummaryText({ doneCount: 35, solvedCount: 30, daysTrained: 4, seconds: 2940 })).toBe('35 done · 30 solved · 4 days · 49 mins');
  });

  it('says "1 day" for one day', () => {
    expect(trainWeekSummaryText({ doneCount: 3, solvedCount: 2, daysTrained: 1, seconds: 360 })).toBe('3 done · 2 solved · 1 day · 6 mins');
  });

  it('gives the empty-week line with no day trained', () => {
    expect(trainWeekSummaryText({ doneCount: 0, solvedCount: 0, daysTrained: 0, seconds: 0 })).toBe('Each day of training fills in here.');
  });
});

const trainedDay: TrainActivityDay = {
  date: '2026-12-14',
  dayLabel: 'Mon',
  dateLabel: 'Mon, Dec 14',
  isToday: false,
  isFuture: false,
  trained: true,
  doneCount: 10,
  solvedCount: 8,
  missedCount: 2,
  seconds: 840,
  dailySet: null,
  sets: [],
};
const idleDay: TrainActivityDay = { ...trainedDay, trained: false, doneCount: 0, solvedCount: 0, missedCount: 0, seconds: 0 };
const futureDay: TrainActivityDay = { ...idleDay, isFuture: true, doneCount: null, solvedCount: null, missedCount: null, seconds: null };

describe('trainDayTitleText', () => {
  it('prefixes today', () => {
    expect(trainDayTitleText({ isToday: true, dateLabel: 'Fri, Dec 18' })).toBe('Today · Fri, Dec 18');
  });

  it('is the date label on another day', () => {
    expect(trainDayTitleText({ isToday: false, dateLabel: 'Mon, Dec 14' })).toBe('Mon, Dec 14');
  });
});

describe('trainDaySummaryText', () => {
  it('words a future day', () => {
    expect(trainDaySummaryText(futureDay, 'student')).toBe('Still to come.');
  });

  it('words a day with no training', () => {
    expect(trainDaySummaryText(idleDay, 'student')).toBe('No training this day.');
  });

  it('words an empty today for the student', () => {
    expect(trainDaySummaryText({ ...idleDay, isToday: true }, 'student')).toBe('Nothing yet today. Your first puzzle starts the chart.');
  });

  it('words an empty today for another viewer', () => {
    expect(trainDaySummaryText({ ...idleDay, isToday: true }, 'other')).toBe('No training yet today.');
  });

  it('words a trained day', () => {
    expect(trainDaySummaryText(trainedDay, 'student')).toBe('10 done · 8 solved · 14 mins');
  });
});

describe('trainDaySetText', () => {
  it('words a set row', () => {
    expect(trainDaySetText({ doneCount: 6, solvedCount: 5 })).toBe('6 done · 5 solved');
  });
});

describe('trainDayAriaLabel', () => {
  it('speaks a future day', () => {
    expect(trainDayAriaLabel(futureDay)).toBe('Mon, Dec 14: still to come');
  });

  it('speaks a day with no training', () => {
    expect(trainDayAriaLabel(idleDay)).toBe('Mon, Dec 14: no training');
  });

  it('speaks a trained day', () => {
    expect(trainDayAriaLabel(trainedDay)).toBe('Mon, Dec 14: 10 done, 8 solved');
  });
});

describe('TRAIN_COPY', () => {
  it('holds the literal texts', () => {
    expect(TRAIN_COPY.title).toBe('Train');
    expect(TRAIN_COPY.lead).toBe('Areas to work on as long as you like. Not homework.');
    expect(TRAIN_COPY.workLog).toBe('Counts toward your Work Log and streak');
    expect(TRAIN_COPY.areasHeading).toBe('Training areas');
    expect(TRAIN_COPY.areasLead).toBe("Work on these any time, as long as you like. New areas show up here as they're added for your level.");
    expect(TRAIN_COPY.historyHeading).toBe('Your training');
    expect(TRAIN_COPY.historyTitle).toBe('Training history');
    expect(TRAIN_COPY.allSets).toBe('All');
    expect(TRAIN_COPY.seeHistory).toBe('See history');
    expect(TRAIN_COPY.go).toBe('Train →');
    expect(TRAIN_COPY.empty).toEqual({ title: 'No training here yet', body: 'Training for your level will show up here when it is ready.' });
    expect(TRAIN_COPY.toMissions).toBe('Go to Missions');
    expect(TRAIN_COPY.toHomework).toBe('Go to Homework');
    expect(TRAIN_COPY.historyEmpty).toEqual({ title: 'No training yet', body: 'Puzzles finished in Train show up here.' });
    expect(TRAIN_COPY.allSolved).toBe('You solved every puzzle here.');
    expect(TRAIN_COPY.loadFailed).toBe('Could not load this training puzzle.');
    expect(TRAIN_COPY.back).toBe('Back to Train');
    expect(TRAIN_COPY.resultGone).toBe('This puzzle is no longer available.');
  });
});
