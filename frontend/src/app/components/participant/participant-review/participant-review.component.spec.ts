import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ParticipantReviewComponent } from './participant-review.component';
import { ReviewQuestionEvent } from '../../../models/review-question-event.model';
import { Question } from '../../../models/question.model';

describe('ParticipantReviewComponent', () => {
  let fixture: ComponentFixture<ParticipantReviewComponent>;

  function render(question: Partial<Question>, teamAnswer: string | null, isCorrect: boolean | null): HTMLElement {
    fixture.componentRef.setInput('review', {
      question: { id: 'q1', question_text: 'Question?', points: 3, ...question } as Question,
      teamAnswer,
      isCorrect
    } satisfies ReviewQuestionEvent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ParticipantReviewComponent] }).compileComponents();
    fixture = TestBed.createComponent(ParticipantReviewComponent);
  });

  it('marks the correct option and the team answer for multiple choice, without points', () => {
    const el = render(
      { type: 'multiple_choice', options: ['Julius', 'Janus', 'Jupiter'], correct_answer: 'Janus' },
      'Jupiter',
      false
    );

    expect(el.querySelector('.result')?.textContent).toContain('Incorrect');
    expect(el.querySelector('.option.correct')?.textContent).toContain('Janus');
    expect(el.querySelector('.option.wrong')?.textContent).toContain('Jupiter');
    expect(el.querySelector('.option.wrong')?.textContent).toContain('Your answer');
    expect(el.textContent).not.toMatch(/point/i);
  });

  it('shows the correct and own answer for open questions', () => {
    const el = render({ type: 'open_text', correct_answer: 'Kwik' }, 'kwik', true);

    expect(el.querySelector('.result')?.textContent).toContain('Correct!');
    expect(el.querySelector('.correct-answer')?.textContent).toContain('Kwik');
    expect(el.querySelector('.team-answer')?.textContent).toContain('kwik');
  });

  it('shows the numerical answer with its tolerance', () => {
    const el = render({ type: 'numerical', numerical_answer: 10, numerical_tolerance: 2 }, '9', true);
    expect(el.querySelector('.correct-answer')?.textContent).toContain('10 (± 2)');
  });

  it('shows both orders for sequence questions', () => {
    const el = render({ type: 'sequence', sequence_items: ['A', 'B', 'C'] }, 'B|A|C', false);

    const [correct, own] = Array.from(el.querySelectorAll('ol')).map(ol => ol.textContent?.replace(/\s+/g, ''));
    expect(correct).toBe('ABC');
    expect(own).toBe('BAC');
  });

  it('distinguishes unanswered and not yet scored answers', () => {
    expect(render({ type: 'open_text', correct_answer: 'X' }, null, null).querySelector('.result')?.textContent)
      .toContain('No answer submitted');
    expect(render({ type: 'open_text', correct_answer: 'X' }, 'Y', null).querySelector('.result')?.textContent)
      .toContain('Being reviewed');
  });

  it('shows True/False instead of the raw value', () => {
    const el = render({ type: 'true_false', correct_answer: 'true' }, 'false', false);
    expect(el.querySelector('.correct-answer')?.textContent).toContain('True');
    expect(el.querySelector('.team-answer')?.textContent).toContain('False');
  });
});
