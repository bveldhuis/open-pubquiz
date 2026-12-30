import { Question } from './question.model';

/** Sent to one team while the presenter reviews a question: its own answer and whether it was right. */
export interface ReviewQuestionEvent {
  question: Question;
  teamAnswer: string | null;
  isCorrect: boolean | null;
}
