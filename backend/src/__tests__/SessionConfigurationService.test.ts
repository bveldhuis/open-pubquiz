import { SessionConfigurationService } from '../services/SessionConfigurationService';
import { AppDataSource } from '../config/database';
import { Theme } from '../entities/Theme';
import { QuestionSet } from '../entities/QuestionSet';

jest.mock('../config/database', () => ({
  AppDataSource: {
    getRepository: jest.fn()
  }
}));

describe('SessionConfigurationService.getPresets', () => {
  const themeRepository = { find: jest.fn() };
  const questionSetRepository = { find: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    (AppDataSource.getRepository as jest.Mock).mockImplementation((entity: unknown) => {
      if (entity === Theme) return themeRepository;
      if (entity === QuestionSet) return questionSetRepository;
      return {};
    });
  });

  it('groups "<name> - Ronde <n>" themes into a preset with every question selected', async () => {
    themeRepository.find.mockResolvedValue([
      { id: 't2', name: 'Pubquiz 2026 - Ronde 2: Algemene kennis' },
      { id: 't1', name: 'Pubquiz 2026 - Ronde 1: Oud & Nieuw' },
      { id: 'x', name: 'Pubquiz 2025 - Open vragen' },
      { id: 'g', name: 'General Knowledge' }
    ]);
    questionSetRepository.find.mockResolvedValue([
      { theme_id: 't1', type: 'multiple_choice' },
      { theme_id: 't1', type: 'multiple_choice' },
      { theme_id: 't1', type: 'true_false' },
      { theme_id: 't2', type: 'image' }
    ]);

    const presets = await new SessionConfigurationService().getPresets();

    expect(presets).toEqual([
      {
        name: 'Pubquiz 2026',
        totalRounds: 2,
        roundConfigurations: [
          {
            roundNumber: 1,
            themeId: 't1',
            themeName: 'Pubquiz 2026 - Ronde 1: Oud & Nieuw',
            questionTypes: [
              { type: 'multiple_choice', enabled: true, questionCount: 2 },
              { type: 'true_false', enabled: true, questionCount: 1 }
            ]
          },
          {
            roundNumber: 2,
            themeId: 't2',
            themeName: 'Pubquiz 2026 - Ronde 2: Algemene kennis',
            questionTypes: [{ type: 'image', enabled: true, questionCount: 1 }]
          }
        ]
      }
    ]);
  });

  it('skips rounds without questions and renumbers the remaining rounds', async () => {
    themeRepository.find.mockResolvedValue([
      { id: 't1', name: 'Quiz - Ronde 1' },
      { id: 't2', name: 'Quiz - Ronde 2' },
      { id: 't3', name: 'Quiz - Ronde 3' }
    ]);
    questionSetRepository.find.mockResolvedValue([
      { theme_id: 't1', type: 'open_text' },
      { theme_id: 't3', type: 'numerical' }
    ]);

    const [preset] = await new SessionConfigurationService().getPresets();

    expect(preset.totalRounds).toBe(2);
    expect(preset.roundConfigurations.map(r => [r.roundNumber, r.themeId])).toEqual([[1, 't1'], [2, 't3']]);
  });

  it('returns no presets when no theme follows the naming convention', async () => {
    themeRepository.find.mockResolvedValue([{ id: 'g', name: 'General Knowledge' }]);

    expect(await new SessionConfigurationService().getPresets()).toEqual([]);
    expect(questionSetRepository.find).not.toHaveBeenCalled();
  });
});
