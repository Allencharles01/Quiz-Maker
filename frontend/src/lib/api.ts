/**
 * API client for the QuizMaker Express backend (MongoDB Atlas).
 * All data fetching uses this instead of Supabase.
 */

const API_BASE = "http://localhost:5000/api";

// ─── Auth ────────────────────────────────────────────────────────────────────

export type AuthUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "user" | "admin";
};

export type AuthResult = {
  token: string;
  user: AuthUser;
};

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("quizmaker_token");
}

export function saveToken(token: string) {
  localStorage.setItem("quizmaker_token", token);
}

export function clearToken() {
  localStorage.removeItem("quizmaker_token");
  localStorage.removeItem("quizmaker_user");
}

export function getSavedUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("quizmaker_user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function saveUser(user: AuthUser) {
  localStorage.setItem("quizmaker_user", JSON.stringify(user));
}

async function authFetch(path: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message ?? "Request failed");
  return json;
}

export async function apiLogin(email: string, password: string): Promise<AuthResult> {
  return authFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function apiSignup(
  firstName: string,
  lastName: string,
  email: string,
  password: string,
): Promise<AuthResult> {
  return authFetch("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ firstName, lastName, email, password }),
  });
}

// ─── Quizzes ─────────────────────────────────────────────────────────────────

export type ApiQuestion = {
  _id?: string;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: string;
};

export type ApiQuiz = {
  _id: string;
  ownerId?: string;
  title: string;
  description?: string;
  timerSeconds: number;
  isPublic: boolean;
  topic?: string;
  questions: ApiQuestion[];
  createdAt: string;
};

export async function fetchPublicQuizzes(): Promise<ApiQuiz[]> {
  return authFetch("/quizzes");
}

export async function fetchMyQuizzes(): Promise<ApiQuiz[]> {
  return authFetch("/quizzes/mine");
}

export async function fetchQuiz(id: string): Promise<ApiQuiz> {
  return authFetch(`/quizzes/${id}`);
}

export async function createQuiz(
  data: Omit<ApiQuiz, "_id" | "createdAt">,
): Promise<ApiQuiz> {
  return authFetch("/quizzes", { method: "POST", body: JSON.stringify(data) });
}

export async function deleteQuiz(id: string): Promise<void> {
  return authFetch(`/quizzes/${id}`, { method: "DELETE" });
}

export type ApiRoom = {
  _id: string;
  id?: string; // fallback if needed
  pin: string;
  quizId: ApiQuiz | string;
  hostId: string;
  maxPlayers: number;
  isActive: boolean;
  players: {
    _id?: string;
    name: string;
    score: number;
    correctCount: number;
    incorrectCount: number;
  }[];
  createdAt: string;
};

export async function joinRoom(pin: string, name: string) {
  return authFetch("/rooms/join", { method: "POST", body: JSON.stringify({ pin, name }) });
}

export async function createRoom(quizId: string, pin?: string, maxPlayers?: number) {
  return authFetch("/rooms", { method: "POST", body: JSON.stringify({ quizId, pin, maxPlayers }) });
}

export async function fetchRoomByPin(pin: string): Promise<ApiRoom> {
  return authFetch(`/rooms/${pin}`);
}

export async function submitRoomScore(
  pin: string,
  data: { name: string; score: number; correctCount: number; incorrectCount: number },
): Promise<{ message: string; room: ApiRoom }> {
  return authFetch(`/rooms/${pin}/submit`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function fetchMyRooms(): Promise<ApiRoom[]> {
  return authFetch("/rooms/mine");
}

export type ApiUserStats = {
  quizCount: number;
  questionCount: number;
  playerCount: number;
  correct: number;
  incorrect: number;
  ranking: {
    name: string;
    score: number;
  }[];
};

export async function fetchUserStats(): Promise<ApiUserStats> {
  return authFetch("/users/stats");
}
