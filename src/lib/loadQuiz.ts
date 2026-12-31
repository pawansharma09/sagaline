import type { UniverseQuizData } from '../types/quiz';

const quizModules = import.meta.glob<{ default: UniverseQuizData }>(
  '../data/quizzes/*.json'
);

const quizCache = new Map<string, UniverseQuizData>();

export function hasUniverseQuiz(slug: string): boolean {
  const key = `../data/quizzes/${slug.toLowerCase()}.json`;
  return key in quizModules;
}

export async function loadUniverseQuiz(
  slug: string
): Promise<UniverseQuizData | null> {
  const normalized = slug.toLowerCase();
  const cached = quizCache.get(normalized);
  if (cached) return cached;

  const key = `../data/quizzes/${normalized}.json`;
  const loader = quizModules[key];
  if (!loader) return null;

  const mod = await loader();
  const data = mod.default;
  quizCache.set(normalized, data);
  return data;
}
