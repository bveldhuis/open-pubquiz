export interface QuizPresetRound {
  roundNumber: number;
  themeId: string;
  themeName: string;
  questionTypes: {
    type: string;
    enabled: boolean;
    questionCount: number;
  }[];
}

export interface QuizPreset {
  name: string;
  totalRounds: number;
  roundConfigurations: QuizPresetRound[];
}
