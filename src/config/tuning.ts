// Every adjustable number in one place: timers, sound fades, backups and quiz scheduling.

export const tuning = {
  dayTimerSeconds: 6 * 60,
  talkTimerSeconds: 2 * 60,
  soundFadeSeconds: 2,
  loopCrossfadeSeconds: 1.5,
  backupsToKeep: 30,
  backupReminderDays: 30,
  recentGamesForWarnings: 3,
  overusedWindowGames: 6,
  minimumGamesForWinRate: 3,
  quizBoxIntervalsDays: [0, 1, 3, 7, 16, 35],
  quizMissedRequeueAfter: 3,
  minSeats: 5,
  maxSeats: 20,
} as const;
