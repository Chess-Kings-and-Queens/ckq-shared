import { TRAIN_COPY, trainSolvedText, trainStatTiles } from '../train';
import type { TrainTotals } from '../types/train';

describe('trainSolvedText', () => {
  it('words the solved count', () => {
    expect(trainSolvedText(3)).toBe('3 solved');
  });
});

describe('trainStatTiles', () => {
  it('words the totals the way the website card does', () => {
    const totals: TrainTotals = { doneCount: 36, solvedCount: 30, firstTryPct: 72, timeSpent: 2700 };
    expect(trainStatTiles(totals)).toEqual({
      headline: { label: 'First try', pct: 72, sub: 'right on the first try' },
      tiles: [
        { label: 'Puzzles', value: '36', sub: 'finished' },
        { label: 'Solved', value: '30', sub: 'right in the end' },
        { label: 'Time', value: '45 mins' },
      ],
    });
  });

  it('shows a 0% first-try figure and seconds', () => {
    const totals: TrainTotals = { doneCount: 2, solvedCount: 0, firstTryPct: 0, timeSpent: 40 };
    const result = trainStatTiles(totals);
    expect(result.headline.pct).toBe(0);
    expect(result.tiles.map((t) => t.value)).toEqual(['2', '0', '40 sec']);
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
