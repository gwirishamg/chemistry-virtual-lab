const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';

function getToken(): string | null {
  return localStorage.getItem('chemlab_token');
}

async function request(path: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  register: (name: string, email: string, password: string) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  login: (email: string, password: string) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => request('/auth/me'),

  listExperiments: () => request('/experiments'),
  getExperiment: (slug: string) => request(`/experiments/${slug}`),
  startExperiment: (slug: string) => request(`/experiments/${slug}/start`, { method: 'POST' }),

  logAction: (attemptId: number, type: string, detail?: string) =>
    request(`/attempts/${attemptId}/action`, { method: 'POST', body: JSON.stringify({ type, detail }) }),
  logTrial: (attemptId: number, trial: { initialReading: number; finalReading: number; hadIndicator: boolean; overshot: boolean }) =>
    request(`/attempts/${attemptId}/trial`, { method: 'POST', body: JSON.stringify(trial) }),
  saveObservation: (attemptId: number, obs: any) =>
    request(`/attempts/${attemptId}/observation`, { method: 'POST', body: JSON.stringify(obs) }),
  completeAttempt: (attemptId: number) => request(`/attempts/${attemptId}/complete`, { method: 'POST' }),
  getAttempt: (attemptId: number) => request(`/attempts/${attemptId}`),

  teacherAttempts: () => request('/teacher/attempts'),
  teacherStudents: () => request('/teacher/students'),
};

export function saveToken(token: string) {
  localStorage.setItem('chemlab_token', token);
}
export function clearToken() {
  localStorage.removeItem('chemlab_token');
}
