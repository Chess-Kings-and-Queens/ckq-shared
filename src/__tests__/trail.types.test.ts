import type { TrailConfig, TrailSeason, TrailSummary, TrailSummaryLine } from '../types/trail';

describe('TrailSummaryLine', () => {
  test('is assignable from a backend-shaped literal', () => {
    const line: TrailSummaryLine = {
      text: 'Trail · Base Camp · 120 pts · #3 of 14',
      link: { label: 'See the trail', href: '/portal/trail' },
    };
    expect(line.link.href).toBe('/portal/trail');
  });
});

describe('TrailSummary.line', () => {
  const season: TrailSeason = {
    season: 'fall',
    year: 2026,
    label: 'Fall 2026',
    startDate: '2026-09-01',
    endDate: '2026-12-31',
    daysLeft: 26,
  };
  const config: TrailConfig = {
    summit: 1000,
    checkpoints: [{ key: 'base', name: 'Base Camp', fraction: 0, points: 0 }],
    rules: {
      summitPoints: 1000,
      attendancePerClass: 10,
      homeworkPerPositionMax: 2,
      missionSolved: 5,
      otbTournament: 20,
      otbTournamentsPerMonthMax: 2,
      otbRatingGainBonus: 10,
      onlineTournamentPlayed: 10,
      onlineTournamentsPerMonthMax: 4,
      onlineTournamentWinBonus: 5,
      onlineWinMinPlayers: 4,
      workbookPerPositionMax: 2,
      quizPointsPerSessionMax: 10,
      homeworkPerMonthMax: 100,
      categoryMaxPct: 40,
      practicePerHour: 5,
      practicePerWeekMax: 20,
      categoryMax: 400,
    },
  };
  const base: Omit<TrailSummary, 'line'> = { season, cohort: null, config, me: null, neighbours: [] };

  test('line may be null', () => {
    const summary: TrailSummary = { ...base, line: null };
    expect(summary.line).toBeNull();
  });

  test('a literal without line does not compile', () => {
    // @ts-expect-error line is required on TrailSummary
    const summary: TrailSummary = { ...base };
    expect(summary).toBeDefined();
  });
});
