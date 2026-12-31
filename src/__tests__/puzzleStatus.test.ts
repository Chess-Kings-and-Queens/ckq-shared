import type { QuestionChoice } from '../index';
import { arrowAnswerTitle, attemptsLeftText, choiceAnswerTitle, choicePickedText, clickFoundText, clickMissingText, PUZZLE_STATUS } from '../puzzleStatus';

const CHOICES: QuestionChoice[] = [
  { id: 'a', text: 'Knight', fen: null },
  { id: 'b', text: '', fen: null },
  { id: 'c', text: 'Rook', fen: null },
];

describe('PUZZLE_STATUS', () => {
  it('holds the literal copy the views show', () => {
    expect(PUZZLE_STATUS.saveFailed).toEqual({ title: "Couldn't save your answer.", text: 'Check your connection and try again.' });
    expect(PUZZLE_STATUS.loadFailed).toEqual({ title: "Couldn't load this puzzle.", text: 'Check your connection and try again.' });
    expect(PUZZLE_STATUS.checking).toBe('Checking…');
    expect(PUZZLE_STATUS.retry).toBe('Not quite. Try again!');
    expect(PUZZLE_STATUS.correct).toBe('Correct!');
    expect(PUZZLE_STATUS.allFound).toBe('All found!');
    expect(PUZZLE_STATUS.timeUp).toBe("Time's up.");
    expect(PUZZLE_STATUS.tapAnswer).toEqual({ title: 'Tap an answer', text: 'Then press Check.' });
    expect(PUZZLE_STATUS.explanation).toBe('Explanation');
    expect(PUZZLE_STATUS.answer).toBe('Answer');
  });
});

describe('attemptsLeftText', () => {
  it('is singular for one and plural otherwise', () => {
    expect(attemptsLeftText(1)).toBe('1 attempt left.');
    expect(attemptsLeftText(2)).toBe('2 attempts left.');
  });
});

describe('click texts', () => {
  it('writes the found count and the missing squares', () => {
    expect(clickFoundText(1, 3)).toBe('Found 1 of 3');
    expect(clickMissingText(['a1', 'b2'])).toBe('The squares were a1, b2.');
  });
});

describe('choicePickedText', () => {
  it('names the picked letter', () => {
    expect(choicePickedText('b')).toEqual({ title: 'Answer B picked', text: 'Press Check when you are sure.' });
  });
});

describe('choiceAnswerTitle', () => {
  it('adds the text of a single answer', () => {
    expect(choiceAnswerTitle(['a'], CHOICES)).toBe('The answer is A · Knight');
  });

  it('omits the text when it is empty', () => {
    expect(choiceAnswerTitle(['b'], CHOICES)).toBe('The answer is B');
  });

  it('lists several answers without text', () => {
    expect(choiceAnswerTitle(['a', 'c'], CHOICES)).toBe('The answer is A, C');
  });
});

describe('arrowAnswerTitle', () => {
  it('uses the from-to label of a move', () => {
    expect(arrowAnswerTitle({ from: 'd4', to: 'c6' })).toBe('The move was d4–c6.');
  });

  it('falls back to from + to when there is no label', () => {
    expect(arrowAnswerTitle({ from: 'x', to: 'y' })).toBe('The move was xy.');
  });
});
