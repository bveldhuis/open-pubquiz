import { Team } from './team.model';
import { SequenceAnswer } from './sequence-answer.model';
import { AwayReport } from './away-report.model';

export interface Answer {
  id: string;
  question_id: string;
  team_id: string;
  answer_text: string;
  is_correct?: boolean;
  points_awarded: number;
  submitted_at: string;
  team?: Team;
  sequenceAnswers?: SequenceAnswer[];
  away?: AwayReport | null;
}