import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ReviewQuestionEvent } from '../../../models/review-question-event.model';

type ReviewResult = 'correct' | 'incorrect' | 'pending' | 'unanswered';

@Component({
  selector: 'app-participant-review',
  standalone: true,
  imports: [MatIconModule],
  templateUrl: './participant-review.component.html',
  styleUrl: './participant-review.component.scss'
})
export class ParticipantReviewComponent {
  @Input({ required: true }) review!: ReviewQuestionEvent;

  get result(): ReviewResult {
    if (this.review.teamAnswer === null) return 'unanswered';
    if (this.review.isCorrect === null) return 'pending';
    return this.review.isCorrect ? 'correct' : 'incorrect';
  }

  get hasOptions(): boolean {
    return this.review.question.type === 'multiple_choice' && !!this.review.question.options?.length;
  }

  get isSequence(): boolean {
    return this.review.question.type === 'sequence';
  }

  /** Sequence answers are stored as "a|b|c". */
  get teamSequence(): string[] {
    return this.review.teamAnswer ? this.review.teamAnswer.split('|') : [];
  }

  get correctAnswerText(): string {
    const q = this.review.question;
    switch (q.type) {
      case 'true_false':
        return this.formatTrueFalse(q.correct_answer);
      case 'numerical':
        if (q.numerical_answer === undefined || q.numerical_answer === null) return '';
        return q.numerical_tolerance
          ? `${this.formatNumber(q.numerical_answer)} (± ${this.formatNumber(q.numerical_tolerance)})`
          : this.formatNumber(q.numerical_answer);
      default:
        return q.correct_answer ?? '';
    }
  }

  get teamAnswerText(): string {
    const answer = this.review.teamAnswer ?? '';
    return this.review.question.type === 'true_false' ? this.formatTrueFalse(answer) : answer;
  }

  isCorrectOption(option: string): boolean {
    return this.same(option, this.review.question.correct_answer);
  }

  isChosenOption(option: string): boolean {
    return this.same(option, this.review.teamAnswer);
  }

  private same(a?: string | null, b?: string | null): boolean {
    return !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  }

  private formatTrueFalse(value?: string | null): string {
    if (value?.toLowerCase() === 'true') return 'True';
    if (value?.toLowerCase() === 'false') return 'False';
    return value ?? '';
  }

  private formatNumber(value: number | string): string {
    return Number(value).toLocaleString();
  }
}
