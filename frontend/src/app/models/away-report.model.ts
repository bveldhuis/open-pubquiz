/** How long a team's quiz page was hidden while a question was open and not yet answered. */
export interface AwayReport {
  awayMs: number;
  awayCount: number;
  /** False when the phone could not keep its screen on, so a locked screen may explain the gap. */
  wakeLockActive: boolean;
}
