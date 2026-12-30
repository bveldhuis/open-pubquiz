import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { AnswerReviewComponent } from './answer-review.component';
import { Answer } from '../../models/answer.model';
import { Question } from '../../models/question.model';

describe('AnswerReviewComponent away warning', () => {
  let fixture: ComponentFixture<AnswerReviewComponent>;

  const answer = (away: Answer['away']): Answer => ({
    id: 'a1', question_id: 'q1', team_id: 't1', answer_text: 'Kwik', is_correct: true,
    points_awarded: 5, submitted_at: '', team: { name: 'Team 1' } as Answer['team'], away
  });

  function render(answers: Answer[]): HTMLElement {
    fixture.componentRef.setInput('question', { id: 'q1', type: 'open_text', question_text: '?', correct_answer: 'Kwik', points: 5 } as Question);
    fixture.componentRef.setInput('answers', answers);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AnswerReviewComponent, NoopAnimationsModule] }).compileComponents();
    fixture = TestBed.createComponent(AnswerReviewComponent);
  });

  it('shows how long and how often a team left the quiz, without touching the points', () => {
    const el = render([answer({ awayMs: 18400, awayCount: 2, wakeLockActive: true })]);
    const warning = el.querySelector('.away-warning');

    expect(warning?.textContent).toContain('Left the quiz 18s (2×)');
    expect(warning?.classList).toContain('serious');
    expect(el.textContent).toContain('5 / 5 pts');
  });

  it('marks short absences less strongly and explains a possibly locked screen', () => {
    const el = render([answer({ awayMs: 3000, awayCount: 1, wakeLockActive: false })]);
    const warning = el.querySelector('.away-warning');

    expect(warning?.classList).not.toContain('serious');
    expect(warning?.getAttribute('title')).toContain('screen may simply have turned off');
  });

  it('shows nothing when the team stayed on the quiz page', () => {
    expect(render([answer(null)]).querySelector('.away-warning')).toBeNull();
  });
});
