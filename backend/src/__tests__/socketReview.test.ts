import { setupSocketHandlers } from '../socket/socketHandlers';
import { ServiceFactory } from '../services/ServiceFactory';
import { getAway, clearAwayReports } from '../services/awayTracker';

jest.mock('../services/ServiceFactory');

const sessionService = {
  getSessionByCodeOrThrow: jest.fn(),
  logEvent: jest.fn(),
  joinSession: jest.fn(),
  startNextRound: jest.fn(),
  endSession: jest.fn()
};
const teamService = { getExistingTeams: jest.fn(), getLeaderboard: jest.fn() };
const questionService = { getQuestionById: jest.fn(), startQuestion: jest.fn(), endQuestion: jest.fn() };
const answerService = { getAnswersForQuestion: jest.fn(), submitAnswer: jest.fn() };

(ServiceFactory as any).getInstance = jest.fn().mockReturnValue({
  createSessionService: jest.fn().mockReturnValue(sessionService),
  createTeamService: jest.fn().mockReturnValue(teamService),
  createQuestionService: jest.fn().mockReturnValue(questionService),
  createAnswerService: jest.fn().mockReturnValue(answerService)
});

type Handler = (data?: any) => Promise<void> | void;

function createSocket(data: Record<string, unknown> = {}) {
  const handlers: Record<string, Handler> = {};
  return {
    id: Math.random().toString(),
    data,
    connected: true,
    handlers,
    on: jest.fn((event: string, handler: Handler) => { handlers[event] = handler; }),
    emit: jest.fn(),
    join: jest.fn(),
    to: jest.fn().mockReturnValue({ emit: jest.fn() })
  };
}

describe('Socket review broadcasting', () => {
  const question = { id: 'q1', question_text: 'Wie?', correct_answer: 'Janus', points: 3 };
  let connect: (socket: any) => void;
  let roomSockets: ReturnType<typeof createSocket>[];
  let roomEmit: jest.Mock;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    roomEmit = jest.fn();
    const io = {
      engine: { on: jest.fn() },
      on: jest.fn((event: string, handler: (socket: any) => void) => { if (event === 'connection') connect = handler; }),
      in: jest.fn(() => ({ fetchSockets: jest.fn(async () => roomSockets) })),
      to: jest.fn(() => ({ emit: roomEmit }))
    };
    setupSocketHandlers(io as any);

    sessionService.getSessionByCodeOrThrow.mockResolvedValue({ id: 's1', code: 'ABC123' });
    questionService.getQuestionById.mockResolvedValue(question);
    answerService.getAnswersForQuestion.mockResolvedValue([
      { team_id: 't1', answer_text: 'Janus', is_correct: true, points_awarded: 3 },
      { team_id: 't2', answer_text: 'Jupiter', is_correct: false, points_awarded: 0 }
    ]);
  });

  afterEach(() => jest.useRealTimers());

  it('sends every team only its own answer and result, without points', async () => {
    const presenter = createSocket({ sessionCode: 'ABC123' });
    const team1 = createSocket({ sessionCode: 'ABC123', teamId: 't1' });
    const team2 = createSocket({ sessionCode: 'ABC123', teamId: 't2' });
    const team3 = createSocket({ sessionCode: 'ABC123', teamId: 't3' });
    roomSockets = [presenter, team1, team2, team3];
    connect(presenter);

    await presenter.handlers['presenter_action']({ sessionCode: 'ABC123', action: 'show_review', questionId: 'q1' });

    expect(team1.emit).toHaveBeenCalledWith('review_question', { question, teamAnswer: 'Janus', isCorrect: true });
    expect(team2.emit).toHaveBeenCalledWith('review_question', { question, teamAnswer: 'Jupiter', isCorrect: false });
    expect(team3.emit).toHaveBeenCalledWith('review_question', { question, teamAnswer: null, isCorrect: null });
    expect(presenter.emit).not.toHaveBeenCalledWith('review_question', expect.anything());
    expect(JSON.stringify(team1.emit.mock.calls)).not.toContain('points_awarded');
  });

  it('sends the active review to a team that rejoins, and stops after end_review', async () => {
    const presenter = createSocket({ sessionCode: 'ABC123' });
    roomSockets = [presenter];
    connect(presenter);
    await presenter.handlers['presenter_action']({ sessionCode: 'ABC123', action: 'show_review', questionId: 'q1' });

    const rejoining = createSocket();
    sessionService.joinSession.mockResolvedValue({
      team: { id: 't2' },
      session: { status: 'paused', current_question_id: null },
      isNewTeam: false
    });
    roomSockets = [presenter, rejoining];
    connect(rejoining);
    rejoining.data.teamId = 't2';
    await rejoining.handlers['join_session']({ sessionCode: 'ABC123', teamName: 'Team 2' });

    expect(rejoining.emit).toHaveBeenCalledWith('review_question', { question, teamAnswer: 'Jupiter', isCorrect: false });

    await presenter.handlers['presenter_action']({ sessionCode: 'ABC123', action: 'end_review' });
    expect(roomEmit).toHaveBeenCalledWith('review_ended');
    expect(sessionService.logEvent).toHaveBeenCalledTimes(1); // end_review is not logged

    rejoining.emit.mockClear();
    await rejoining.handlers['join_session']({ sessionCode: 'ABC123', teamName: 'Team 2' });
    expect(rejoining.emit).not.toHaveBeenCalledWith('review_question', expect.anything());
  });

  describe('away reports', () => {
    beforeEach(() => clearAwayReports());

    it('stores the report for the reporting team and tells only the presenter', async () => {
      const presenter = createSocket({ sessionCode: 'ABC123' });
      const team1 = createSocket({ sessionCode: 'ABC123', teamId: 't1' });
      const team2 = createSocket({ sessionCode: 'ABC123', teamId: 't2' });
      roomSockets = [presenter, team1, team2];
      connect(team1);

      // teamId in the payload is ignored: the socket's own team is used
      await team1.handlers['away_report']({ questionId: 'q1', teamId: 't2', awayMs: 15000.7, awayCount: 2, wakeLockActive: true });

      const away = { awayMs: 15001, awayCount: 2, wakeLockActive: true };
      expect(getAway('q1', 't1')).toEqual(away);
      expect(getAway('q1', 't2')).toBeUndefined();
      expect(presenter.emit).toHaveBeenCalledWith('team_away', { teamId: 't1', questionId: 'q1', away });
      expect(team2.emit).not.toHaveBeenCalledWith('team_away', expect.anything());
    });

    it('ignores reports from sockets that are not a team', async () => {
      const presenter = createSocket({ sessionCode: 'ABC123' });
      roomSockets = [presenter];
      connect(presenter);

      await presenter.handlers['away_report']({ questionId: 'q1', awayMs: 5000, awayCount: 1 });

      expect(getAway('q1', 'undefined')).toBeUndefined();
      expect(presenter.emit).not.toHaveBeenCalledWith('team_away', expect.anything());
    });
  });
});
