// Guest quizzes: kept only for this browser session and expire after 6 hours.
export type LocalQuestion = {
  prompt: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
};

export type LocalQuiz = {
  id: string;
  title: string;
  description: string;
  timer_seconds: number;
  created_at: number;
  questions: LocalQuestion[];
};

const KEY = "quizmaker-guest-quizzes";
const SIX_HOURS = 6 * 60 * 60 * 1000;

export function getLocalQuizzes(): LocalQuiz[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as LocalQuiz[];
    const fresh = list.filter((q) => Date.now() - q.created_at < SIX_HOURS);
    if (fresh.length !== list.length) window.sessionStorage.setItem(KEY, JSON.stringify(fresh));
    return fresh;
  } catch {
    return [];
  }
}

export function saveLocalQuiz(quiz: Omit<LocalQuiz, "id" | "created_at">): LocalQuiz {
  const full: LocalQuiz = { ...quiz, id: crypto.randomUUID(), created_at: Date.now() };
  const list = [full, ...getLocalQuizzes()];
  window.sessionStorage.setItem(KEY, JSON.stringify(list));
  return full;
}
