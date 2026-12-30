/**
 * How long a team's quiz page was hidden (another app, tab or a locked screen) while a question
 * was open and the team had not answered yet. Kept in memory: it is a hint for the presenter
 * during the review, never used for scoring, and does not need to survive a backend restart.
 */
export interface AwayReport {
  awayMs: number;
  awayCount: number;
  /** False when the phone could not keep its screen on, so a locked screen may explain the gap. */
  wakeLockActive: boolean;
}

const MAX_TRACKED_QUESTIONS = 500;

const reports = new Map<string, Map<string, AwayReport>>();

export function recordAway(questionId: string, teamId: string, report: AwayReport): AwayReport {
  if (!reports.has(questionId) && reports.size >= MAX_TRACKED_QUESTIONS) {
    const oldest = reports.keys().next().value;
    if (oldest !== undefined) reports.delete(oldest);
  }

  const perTeam = reports.get(questionId) ?? new Map<string, AwayReport>();
  const sanitized: AwayReport = {
    awayMs: Math.max(0, Math.round(Number(report.awayMs) || 0)),
    awayCount: Math.max(0, Math.round(Number(report.awayCount) || 0)),
    wakeLockActive: report.wakeLockActive === true
  };
  perTeam.set(teamId, sanitized);
  reports.set(questionId, perTeam);
  return sanitized;
}

export function getAway(questionId: string, teamId: string): AwayReport | undefined {
  return reports.get(questionId)?.get(teamId);
}

export function clearAwayReports(): void {
  reports.clear();
}
