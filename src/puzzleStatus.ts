import type { QuestionChoice } from './types/homework';
import { choiceLetter, fromToLabel } from './puzzleQuestions';

/** The status copy the question puzzle views show (website2.0 and ckq-mobile), one owner. A `text` is the second line. */
export const PUZZLE_STATUS = {
  saveFailed: { title: "Couldn't save your answer.", text: 'Check your connection and try again.' },
  loadFailed: { title: "Couldn't load this puzzle.", text: 'Check your connection and try again.' },
  checking: 'Checking…',
  retry: 'Not quite. Try again!',
  correct: 'Correct!',
  allFound: 'All found!',
  timeUp: "Time's up.",
  tapAnswer: { title: 'Tap an answer', text: 'Then press Check.' },
  explanation: 'Explanation',
  answer: 'Answer',
} as const;

/** "1 attempt left." / "2 attempts left." */
export const attemptsLeftText = (n: number): string => `${n} attempt${n === 1 ? '' : 's'} left.`;

/** "Found 1 of 3" */
export const clickFoundText = (found: number, total: number): string => `Found ${found} of ${total}`;

/** "The squares were a1, b2." */
export const clickMissingText = (squares: string[]): string => `The squares were ${squares.join(', ')}.`;

/** The status of a picked, not yet checked, choice. */
export const choicePickedText = (choiceId: string): { title: string; text: string } => ({
  title: `Answer ${choiceLetter(choiceId)} picked`,
  text: 'Press Check when you are sure.',
});

/** "The answer is A · <text>": the text only when exactly one choice is right and its text is not empty. */
export const choiceAnswerTitle = (choiceIds: string[], choices: QuestionChoice[]): string => {
  const letters = choiceIds.map(choiceLetter).join(', ');
  const only = choiceIds.length === 1 ? choices.find((c) => c.id === choiceIds[0]) : undefined;
  return `The answer is ${letters}${only && only.text !== '' ? ` · ${only.text}` : ''}`;
};

/** "The move was d4–c6." (the raw from+to when it is not a from-to move). */
export const arrowAnswerTitle = (move: { from: string; to: string }): string =>
  `The move was ${fromToLabel(move.from + move.to) ?? move.from + move.to}.`;
