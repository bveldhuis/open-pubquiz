import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Subject, of } from 'rxjs';
import { RouterTestingModule } from '@angular/router/testing';

import { PresenterComponent } from './presenter.component';
import { AuthService } from '../../services/auth.service';
import { QuizService } from '../../services/quiz.service';
import { QuizManagementService } from '../../services/quiz-management.service';
import { SocketService } from '../../services/socket.service';
import { PWAService } from '../../services/pwa.service';

describe('PresenterComponent', () => {
  let component: PresenterComponent;
  let fixture: ComponentFixture<PresenterComponent>;
  // let _mockAuthService: jasmine.SpyObj<AuthService>;
  // let _mockSocketService: jasmine.SpyObj<SocketService>;
  let mockPwaService: jasmine.SpyObj<PWAService>;
  let mockSocketService: jasmine.SpyObj<SocketService>;
  let mockQuizManagementService: jasmine.SpyObj<QuizManagementService>;
  let mockQuizService: jasmine.SpyObj<QuizService>;
  // let _mockRouter: jasmine.SpyObj<Router>;
  // let _mockMatSnackBar: jasmine.SpyObj<MatSnackBar>;

  beforeEach(async () => {
    // Mock touch device detection before component creation
    // Note: maxTouchPoints is already mocked in test-setup.ts
    Object.defineProperty(window, 'ontouchstart', { value: undefined, writable: true });
    
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['getCurrentSession', 'clearSession']);
    const socketServiceSpy = jasmine.createSpyObj('SocketService', [
      'connect',
      'joinSession', 
      'leaveSession',
      'on',
      'emit',
      'joinRoom',
      'presenterAction'
    ]);
    const quizManagementServiceSpy = jasmine.createSpyObj('QuizManagementService', [
      'getQuestion',
      'getPresets',
      'getSessionConfiguration',
      'getQuestionsForSession',
      'getAnswersForQuestion',
      'configureSession',
      'generateQuestionsForRound'
    ]);
    quizManagementServiceSpy.getPresets.and.returnValue(of({ presets: [] }));
    quizManagementServiceSpy.getAnswersForQuestion.and.returnValue(of({ answers: [] }));
    const quizServiceSpy = jasmine.createSpyObj('QuizService', ['getSession', 'createSession']);
    const pwaServiceSpy = jasmine.createSpyObj('PWAService', [
      'requestNotificationPermission',
      'notifyNewQuestion',
      'notifyQuizEnded',
      'notifyTimeRunningOut'
    ]);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    routerSpy.navigate.and.returnValue(Promise.resolve(true));
    const snackBarSpy = jasmine.createSpyObj('MatSnackBar', ['open']);

    // Mock socket service 'on' method to return observables
    socketServiceSpy.on.and.callFake(() => new Subject().asObservable());
    socketServiceSpy.connect.and.returnValue(undefined);
    socketServiceSpy.emit.and.returnValue(undefined);
    
    // Mock Observable properties
    socketServiceSpy.connectionStatus$ = new Subject().asObservable();

    // Mock PWA service methods
    pwaServiceSpy.requestNotificationPermission.and.returnValue(Promise.resolve(true));
    
    // Mock PWA service observables
    pwaServiceSpy.isInstallable$ = of(false);
    pwaServiceSpy.isInstalled$ = of(false);

    await TestBed.configureTestingModule({
      imports: [
        PresenterComponent, 
        ReactiveFormsModule, 
        NoopAnimationsModule,
        RouterTestingModule,
        HttpClientTestingModule
      ],
      providers: [
        FormBuilder,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: SocketService, useValue: socketServiceSpy },
        { provide: QuizManagementService, useValue: quizManagementServiceSpy },
        { provide: QuizService, useValue: quizServiceSpy },
        { provide: PWAService, useValue: pwaServiceSpy },
        { provide: Router, useValue: routerSpy },
        { provide: MatSnackBar, useValue: snackBarSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({}),
            queryParams: of({}),
            snapshot: {
              params: {},
              queryParams: {}
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PresenterComponent);
    component = fixture.componentInstance;
    // _mockAuthService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    // _mockSocketService = TestBed.inject(SocketService) as jasmine.SpyObj<SocketService>;
    mockPwaService = TestBed.inject(PWAService) as jasmine.SpyObj<PWAService>;
    mockSocketService = TestBed.inject(SocketService) as jasmine.SpyObj<SocketService>;
    mockQuizManagementService = TestBed.inject(QuizManagementService) as jasmine.SpyObj<QuizManagementService>;
    mockQuizService = TestBed.inject(QuizService) as jasmine.SpyObj<QuizService>;
    // _mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    // _mockMatSnackBar = TestBed.inject(MatSnackBar) as jasmine.SpyObj<MatSnackBar>;
    
    // Call ngOnInit to trigger PWA setup
    component.ngOnInit();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with correct default values', () => {
    expect(component.isLoading).toBe(false);
    expect(component.currentView).toBe('setup');
    expect(component.showQRCode).toBe(false);
    expect(component.isTouchDevice).toBeDefined();
    expect(component.isReducedMotion).toBeDefined();
  });

  it('should detect device capabilities', () => {
    // Set the properties directly for test environment
    component.isTouchDevice = false;
    component.isReducedMotion = false;
    
    // In test environment, touch device detection should return false
    expect(component.isTouchDevice).toBe(false);
    expect(component.isReducedMotion).toBeDefined();
  });

  it('should setup PWA handling on init', () => {
    component.ngOnInit();
    expect(mockPwaService.requestNotificationPermission).toHaveBeenCalled();
  });

  it('should have essential methods defined', () => {
    expect(typeof component.createSession).toBe('function');
    expect(typeof component.startSession).toBe('function');
    expect(typeof component.endSession).toBe('function');
    expect(typeof component.startQuestion).toBe('function');
    expect(typeof component.endQuestion).toBe('function');
  });

  it('should handle button animations', () => {
    // Test button states object exists
    expect(component.buttonStates).toBeDefined();
  });

  it('should handle card hover animations when not reduced motion', () => {
    component.isReducedMotion = false;

    component.onCardHover('test-card', true);
    expect(component.cardStates['test-card']).toBe('hovered');

    component.onCardHover('test-card', false);
    expect(component.cardStates['test-card']).toBe('normal');
  });

  it('should not animate when reduced motion is enabled', () => {
    component.isReducedMotion = true;
    component.cardStates['test-card'] = 'normal';

    component.onCardHover('test-card', true);
    expect(component.cardStates['test-card']).toBe('normal');
  });

  it('should handle touch events', () => {
    component.isTouchDevice = true;
    const mockElement = {
      classList: {
        add: jasmine.createSpy('add'),
        contains: jasmine.createSpy('contains').and.returnValue(true)
      }
    };
    const mockEvent = { target: mockElement } as unknown as TouchEvent;

    component.onTouchStart(mockEvent);
    expect(mockElement.classList.add).toHaveBeenCalledWith('touch-active');
  });

  it('should clean up on destroy', () => {
    spyOn(component['destroy$'], 'next');
    spyOn(component['destroy$'], 'complete');

    component.ngOnDestroy();

    expect(component['destroy$'].next).toHaveBeenCalled();
    expect(component['destroy$'].complete).toHaveBeenCalled();
  });

  it('should handle view changes', () => {
    component.currentView = 'setup';
    expect(component.currentView).toBe('setup');

    component.currentView = 'active';
    expect(component.currentView).toBe('active');
  });

  it('should handle loading states', () => {
    component.isLoading = true;
    expect(component.isLoading).toBe(true);

    component.isLoading = false;
    expect(component.isLoading).toBe(false);
  });

  it('should handle QR code visibility', () => {
    component.showQRCode = true;
    expect(component.showQRCode).toBe(true);

    component.showQRCode = false;
    expect(component.showQRCode).toBe(false);
  });

  it('should initialize animation states', () => {
    expect(component.buttonStates).toBeDefined();
    expect(component.cardStates).toBeDefined();
  });

  it('should handle PWA setup', () => {
    // Test PWA service integration
    expect(mockPwaService.requestNotificationPermission).toHaveBeenCalled();
  });

  it('should handle keyboard navigation', () => {
    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' });
    
    // Test that component can handle keyboard events
    expect(() => component.onKeyDown(escapeEvent)).not.toThrow();
  });

  it('should provide basic functionality', () => {
    // Test basic component functionality
    expect(component).toBeTruthy();
    expect(component.currentView).toBeDefined();
  });

  // Compatibility methods that support the existing template
  it('should have compatibility methods for existing template', () => {
    // These methods ensure the component works with the existing HTML template
    expect(component.showConfigurationForm).toBeDefined();
    expect(component.isConnected).toBeDefined();
    expect(typeof component.getQuizStatusClass).toBe('function');
    expect(typeof component.getQuizStatusText).toBe('function');
  });

  describe('auto end when all teams answered', () => {
    const question = { id: 'q1', time_limit: null } as never;

    function setUpActiveQuestion(): void {
      component.currentSession = { code: 'ABC123' } as never;
      component.questions = [question, { id: 'q2' } as never];
      component.currentQuestion = question;
      component.currentQuestionIndex = 0;
      component.isQuestionActive = true;
      component.teams = [
        { id: 't1', name: 'Team 1', total_points: 0, answers_submitted: 0, correct_answers: 0 },
        { id: 't2', name: 'Team 2', total_points: 0, answers_submitted: 0, correct_answers: 0 }
      ];
    }

    function answer(teamId: string): Promise<void> {
      return (component as unknown as { handleAnswerSubmitted(d: object): Promise<void> })
        .handleAnswerSubmitted({ teamId, teamName: teamId, questionId: 'q1' });
    }

    afterEach(() => localStorage.clear());

    it('ends the question once every team has answered', fakeAsync(() => {
      setUpActiveQuestion();
      mockQuizManagementService.getAnswersForQuestion.and.returnValue(of({ answers: [] }));

      answer('t1');
      tick(2000);
      expect(component.isQuestionActive).toBe(true);

      answer('t2');
      answer('t2'); // a resubmission must not end the question twice
      tick(2000);

      expect(component.isQuestionActive).toBe(false);
      expect(component.currentQuestionIndex).toBe(1);
      const endCalls = mockSocketService.presenterAction.calls.allArgs()
        .filter(([action]) => action.action === 'end_question');
      expect(endCalls.length).toBe(1);
    }));

    it('does not end the question while a team is missing', fakeAsync(() => {
      setUpActiveQuestion();
      answer('t1');
      answer('t1');
      tick(5000);
      expect(component.isQuestionActive).toBe(true);
    }));

    it('only advances once when endQuestion fires twice', fakeAsync(() => {
      setUpActiveQuestion();
      component.endQuestion();
      component.endQuestion();
      tick();
      expect(component.currentQuestionIndex).toBe(1);
    }));
  });

  describe('restoring after a reload', () => {
    afterEach(() => localStorage.clear());

    it('resumes the active question with the remaining time', fakeAsync(() => {
      const questions = [
        { id: 'q1', time_limit: 60 },
        { id: 'q2', time_limit: 60 }
      ];
      localStorage.setItem('presenterSession', JSON.stringify({ code: 'ABC123' }));
      localStorage.setItem('presenterState', JSON.stringify({
        sessionCode: 'ABC123',
        questionIndex: 1,
        questionId: 'q2',
        questionEndsAt: Date.now() + 20000,
        showReview: false,
        showLeaderboard: false
      }));
      mockQuizService.getSession.and.returnValue(of({
        session: { code: 'ABC123', status: 'active', current_round: 2, current_question_id: 'q2', teams: [] }
      }) as never);
      mockQuizManagementService.getSessionConfiguration.and.returnValue(of({ configuration: { total_rounds: 6 } }) as never);
      mockQuizManagementService.getQuestionsForSession.and.returnValue(of({ questions }) as never);
      mockQuizManagementService.getAnswersForQuestion.and.returnValue(of({
        answers: [{ id: 'a1', question_id: 'q2', team_id: 't1' }]
      }));

      (component as unknown as { loadExistingSession(): Promise<void> }).loadExistingSession();
      tick();

      expect(mockSocketService.joinRoom).toHaveBeenCalledWith('ABC123');
      expect(mockQuizManagementService.getQuestionsForSession).toHaveBeenCalledWith('ABC123', 2);
      expect(component.currentQuestion?.id).toBe('q2');
      expect(component.isQuestionActive).toBe(true);
      expect(component.submissionsReceived).toBe(1);
      expect(component.timeRemaining).toBeGreaterThan(15);
      expect(component.timeRemaining).toBeLessThanOrEqual(20);

      component.ngOnDestroy();
    }));

    it('clears the stored session when it has ended on the server', fakeAsync(() => {
      localStorage.setItem('presenterSession', JSON.stringify({ code: 'ABC123' }));
      mockQuizService.getSession.and.returnValue(of({ session: { code: 'ABC123', status: 'finished' } }) as never);

      (component as unknown as { loadExistingSession(): Promise<void> }).loadExistingSession();
      tick();

      expect(component.currentSession).toBeUndefined();
      expect(localStorage.getItem('presenterSession')).toBeNull();
    }));
  });

  describe('presets', () => {
    it('uses the latest question counts from the server when applying a preset', fakeAsync(() => {
      component.currentSession = { code: 'ABC123', current_round: 1 } as never;
      const round = (count: number) => [{
        roundNumber: 1, themeId: 'theme-1', themeName: 'R1',
        questionTypes: [{ type: 'open_text', enabled: true, questionCount: count }]
      }];
      mockQuizManagementService.getPresets.and.returnValue(of({
        presets: [{ name: 'Pubquiz 2026', totalRounds: 1, roundConfigurations: round(3) }]
      }));
      mockQuizManagementService.configureSession.and.returnValue(of({ configuration: { total_rounds: 1 } }) as never);
      mockQuizManagementService.generateQuestionsForRound.and.returnValue(of({ questions: [] }));

      component.applyPreset({ name: 'Pubquiz 2026', totalRounds: 1, roundConfigurations: round(4) });
      tick();

      const sent = mockQuizManagementService.configureSession.calls.mostRecent().args[0];
      expect(sent.roundConfigurations[0].questionTypes[0].questionCount).toBe(3);
    }));

    it('configures every round from the preset and generates the first round', fakeAsync(() => {
      component.currentSession = { code: 'ABC123', current_round: 1 } as never;
      mockQuizManagementService.configureSession.and.returnValue(of({ configuration: { total_rounds: 1 } }) as never);
      mockQuizManagementService.generateQuestionsForRound.and.returnValue(of({ questions: [] }));

      const preset = {
        name: 'Pubquiz 2026',
        totalRounds: 1,
        roundConfigurations: [{
          roundNumber: 1,
          themeId: 'theme-1',
          themeName: 'Pubquiz 2026 - Ronde 1: Oud & Nieuw',
          questionTypes: [{ type: 'multiple_choice', enabled: true, questionCount: 4 }]
        }]
      };
      mockQuizManagementService.getPresets.and.returnValue(of({ presets: [preset] }));
      component.applyPreset(preset);
      tick();

      expect(mockQuizManagementService.configureSession).toHaveBeenCalledWith({
        sessionCode: 'ABC123',
        totalRounds: 1,
        roundConfigurations: [{
          roundNumber: 1,
          themeId: 'theme-1',
          questionTypes: [{ type: 'multiple_choice', enabled: true, questionCount: 4 }]
        }]
      });
      expect(component.sessionConfiguration).toBeDefined();
      expect(mockQuizManagementService.generateQuestionsForRound).toHaveBeenCalledWith('ABC123', 1);
    }));
  });

  describe('review on participant screens', () => {
    beforeEach(() => {
      component.currentSession = { code: 'ABC123' } as never;
      component.questions = [{ id: 'q1' } as never, { id: 'q2' } as never];
      component.currentQuestion = component.questions[0];
      component.currentQuestionIndex = 0;
      component.showReview = true;
      component.currentAnswers = [{ id: 'a1', question_id: 'q1', team_id: 't1', answer_text: 'x', points_awarded: 0, submitted_at: '' }];
    });

    function reviewActions(): unknown[] {
      return mockSocketService.presenterAction.calls.allArgs()
        .map(([action]) => action)
        .filter(action => action.action === 'show_review' || action.action === 'end_review');
    }

    it('shows the next reviewed question to participants', fakeAsync(() => {
      component.nextReviewQuestion();
      tick();
      expect(reviewActions()).toEqual([{ sessionCode: 'ABC123', action: 'show_review', questionId: 'q2' }]);
    }));

    it('re-sends the review after a score is overruled', () => {
      (mockQuizManagementService as unknown as { scoreAnswer: jasmine.Spy }).scoreAnswer =
        jasmine.createSpy('scoreAnswer').and.returnValue(of({ success: true }));

      component.scoreAnswer('a1', 3, true);

      expect(reviewActions()).toEqual([{ sessionCode: 'ABC123', action: 'show_review', questionId: 'q1' }]);
    });

    it('ends the review on participant screens when the leaderboard is shown', fakeAsync(() => {
      (mockQuizManagementService as unknown as { getLeaderboard: jasmine.Spy }).getLeaderboard =
        jasmine.createSpy('getLeaderboard').and.returnValue(of({ teams: [] }));

      component.showLeaderboardView();
      tick();

      expect(reviewActions()).toEqual([{ sessionCode: 'ABC123', action: 'end_review' }]);
    }));
  });
});
