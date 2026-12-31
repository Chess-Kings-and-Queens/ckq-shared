import * as shared from '../index';

/** Every runtime export this release added; a missing re-export in the barrel fails here. */
const NEW_RUNTIME_EXPORTS = [
  // puzzleLines.ts / types/homework.ts
  'expandOpponentVariations',
  'puzzleLineProgress',
  'groupLinesByGame',
  'PUZZLE_TYPES',
  'PUZZLE_TYPE_RULES',
  'puzzleTypeRules',
  'PUZZLE_TYPE_STUDENT_NOTES',
  'puzzleTypeStudentNote',
  'BRANCH_INTRO_HOLD_MS',
  'BRANCH_INTRO_SETTLE_MS',
  // moveTree.ts
  'treeToPgn',
  'subtreePgn',
  'addVariation',
  'hasAnnotations',
  'clearNodeAnnotations',
  'clearAllAnnotations',
  'nagSymbol',
  'nagKind',
  'formatGameClock',
  'formatNodeEval',
  // types/liveboard.ts
  'QUIZ_VERDICTS',
  'QUIZ_MOVE_RESULT_STATUSES',
  // gameOutcome.ts
  'TOURNAMENT_RESULT_REASONS',
  'resultStringOf',
  'outcomeOf',
  // types/tournamentResults.ts
  'TIEBREAK_ORDER',
  // tournamentResultLabels.ts
  'formatClockSeconds',
  // decodeJwt.ts
  'decodeJwtPayload',
  'ADMIN_ROLES',
  'STAFF_ROLES',
  'isAdminRole',
  'isStaffRole',
  // names.ts
  'fullName',
  'shortName',
  'initials',
  // labels.ts
  'premiumLabels',
  'planOptionLabel',
  'selectOpenPlan',
  'ACTIVITY_EVENT_SYMBOL',
  'activityEventSymbol',
  'UNLIMITED_TIME_CONTROL_SECONDS',
  'missionTimeLabel',
  // missionAppend.ts
  'classifyAppendError',
  // types/homework.ts
  'HOMEWORK_CONFLICT_CODES',
  'homeworkConflictCode',
  // uciInfoParser.ts
  'parseUciInfoRaw',
  'parseBestmove',
  // boardEditor.ts
  'squareToFileRank',
  // dates.ts
  'DEFAULT_TIMEZONE',
  'formatDateOnly',
  'formatDateTime',
  'formatMonthYear',
  'isDatePastUTC',
  'formatDateOnlyET',
  'toFormDateET',
  'toFormDateInTz',
  'toFormDateUTC',
  'isDatePastET',
  'formatTimeInTZ',
  'formatClockTime',
  'stepDateStr',
  // onlineTournamentWindow.ts
  'computeFireTime',
  'DEFAULT_JOIN_WINDOW_MINUTES',
  'joinWindowOpensAt',
  // engineJudge.ts
  'JUDGE_VERDICTS',
  'CREDITED_VERDICTS',
  'isCreditedVerdict',
  'JUDGE_VERDICT_MESSAGES',
  'SOLVING_VERDICTS',
  'isSolvingVerdict',
  'attemptsAllowedFor',
  // attemptScoring.ts
  'ATTEMPT_PERCENT_SLOTS',
  'DEFAULT_ATTEMPT_SCORING',
  'attemptScoringError',
  'resolveAttemptScoring',
  'attemptPercent',
  'creditOfVerdict',
  'scoreLineAttempts',
  'scoreAnswerAttempts',
  'pointsOf',
  // quizEvaluator.ts
  'firstDeviation',
  // puzzleAttemptReducer.ts
  'JUDGED_ADVANCE_MS',
  'RETRY_RESET_DELAY_MS',
  // homeworkSession.ts
  'positionAdvance',
  // noticeBody.ts
  'parseNoticeBody',
  'parseNoticeInline',
  // workLogDisplay.ts
  'formatHoursMinutes',
  'WORK_LOG_STATUS_HEADLINES',
  'WORK_LOG_QUICK_HOURS',
  'WORK_LOG_ACTIVITY_COLORS',
  'WORK_LOG_OTHER_COLOR',
  'WORK_LOG_SYNCED_COLOR',
  'workLogActivityColor',
  'formatUpdatedAgo',
  // liveboardProgram.ts
  'LIVEBOARD_PROGRAM_ID',
  'isLiveboardProgram',
  // countdown.ts
  'countdownParts',
  // homeworkUtils.ts
  'scoreTone',
  // chessUtils.ts
  'normalisePgnForReading',
  // pgnCheck.ts
  'checkPgn',
  'checkPgnText',
  'firstBlockingMessage',
  'repairPgnTags',
  'repairPgnText',
  'splitRatingFromName',
  'PGN_ISSUE_CODES',
  'PGN_ISSUE_MESSAGES',
  'acceptPgn',
  'acceptPgnText',
  // pgnStart.ts / fen.ts / chessUtils.ts (pgn-start-position-single-source-plan)
  'pgnStartPosition',
  'pgnStartFen',
  'repairPgnStartFen',
  'repairPgnTextStartFens',
  'PUZZLE_START_ERROR_MESSAGE',
  'canonicalStartFen',
  'pgnTagBlock',
  'rewriteStartTags',
  'withoutStartTags',
  // notationEdit.ts
  'NOTATION_EDITS',
  'NOTATION_EDIT_LABELS',
  'isMainLineNode',
  'notationEditsFor',
  'applyNotationEdit',
  'moveSymbolName',
  'commentMenuLabel',
  'moveCommentTitle',
  'CLEAR_MOVE_ANNOTATIONS_LABEL',
  'moveCommentCount',
  // types/privateClass.ts
  'PRIVATE_CLASS_CONTRACT_TYPE_LABELS',
  // weeklyReportDisplay.ts
  'privateAttendanceDisplay',
  'privateSessionDetail',
  'privateSessionTitle',
  'groupAttendanceDisplay',
  'homeworkDisplay',
  'workLogSourceLabel',
  // types/homework.ts / boardEditor.ts / puzzleQuestions.ts / moveTree.ts (question kinds)
  'MATERIAL_KINDS',
  'NAME_MOVE_PIECES',
  'BOARD_FILES',
  'BOARD_RANKS',
  'CHOICE_IDS',
  'PIECE_NAMES',
  'validateQuestions',
  'isQuestionAnswer',
  'gradeQuestionAnswer',
  'questionReveal',
  'studentQuestion',
  'nameMoveLabel',
  'choiceLetter',
  'fromToLabel',
  'clicksLabel',
  'pgnPuzzleText',
  'oneMoveAnswer',
  'movesMatchOneMove',
  'validatePuzzleMaterial',
  'pickStep',
  'namingStep',
  'gradeNamingPick',
  'squaresLeft',
  'clickSummary',
  'pgnPositionPuzzle',
  'PICK_STEPS',
  // liveboardMoveAck.ts
  'classifyMoveAck',
  'isGoneMoveAckError',
  'MOVE_ACK_GONE_ERRORS',
  // puzzleOutcome.ts
  'answerOutcomeOf',
  'pickOutcomeOf',
  'boardOutcomeOf',
  'nextPuzzleLabel',
  // puzzleStatus.ts
  'PUZZLE_STATUS',
  'attemptsLeftText',
  'clickFoundText',
  'clickMissingText',
  'choicePickedText',
  'choiceAnswerTitle',
  'arrowAnswerTitle',
  // dates.ts
  'clockMinutes',
  'clockTime',
  'minutesBetweenClockTimes',
  // gameReview.ts
  'PREPARING_REFRESH_MS',
  'gameMomentEyebrow',
  'gameReviewTacticalCount',
  'gameReviewIntro',
  'STRATEGIC_REVIEW_INTRO',
  'gameReviewStartRound',
  'gameReviewRoundOffset',
  'gameReviewBoardTarget',
  'gameReviewSummaryText',
  'GAME_REVIEW_COPY',
  'gameReviewButton',
  // positionReview.ts
  'reviewedIndices',
  'reviewStartContext',
  'reviewAttemptText',
  'reviewCounterText',
  'reviewPickText',
  'reviewNamedLabel',
  'REVIEW_COPY',
  // train.ts
  'TRAIN_COPY',
  'trainSolvedText',
  'trainStatTiles',
  // libraryGame.ts
  'EMPTY_GAME_DETAILS',
  'detailsFromPgnHeader',
  'newGameDetails',
  'buildLibraryPgn',
  'detailsPayload',
  'ADD_GAME_COPY',
  'GAME_RESULT_OPTIONS',
  'GAME_DETAIL_FIELDS',
] as const;

describe('package root exports (v0.36.0)', () => {
  test.each(NEW_RUNTIME_EXPORTS)('%s is exported from the barrel', (name) => {
    expect((shared as Record<string, unknown>)[name]).toBeDefined();
  });
});
