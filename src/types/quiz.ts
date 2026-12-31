export type QuizDifficulty = 'rookie' | 'fan' | 'expert';

export interface LoreQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: QuizDifficulty;
}

export interface PersonalityOption {
  label: string;
  resultId: string;
}

export interface PersonalityQuestion {
  id: string;
  prompt: string;
  options: PersonalityOption[];
}

export interface PersonalityResult {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  traits: string[];
}

export interface UniverseQuizData {
  slug: string;
  loreTitle: string;
  loreSubtitle: string;
  timePerQuestionSeconds: number;
  loreQuestions: LoreQuestion[];
  personalityTitle: string;
  personalitySubtitle: string;
  personalityResults: PersonalityResult[];
  personalityQuestions: PersonalityQuestion[];
}
