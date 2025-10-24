import type { UserProfile } from './types';

type StoredUser = { id: string; name: string; password: string };

const USERS_KEY = 'mai-be:users';
const SESSION_KEY = 'mai-be:session';

/** 아이디 허용: 영문 소문자/숫자/._- 3~20자 */
export const ID_PATTERN = /^[a-z0-9._-]{3,20}$/;
/** 비밀번호 허용: 공백 없는 4~64자 */
export const PASSWORD_PATTERN = /^\S{4,64}$/;

export function sanitizeIdInput(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9._-]/g, '');
}
export function isValidId(s: string): boolean {
  return ID_PATTERN.test(s);
}

function readUsers(): StoredUser[] {
  const s = localStorage.getItem(USERS_KEY);
  if (!s) return [];
  try { return JSON.parse(s) as StoredUser[]; } catch { return []; }
}
function writeUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function registerUser(u: { id: string; password: string; name: string }): { ok: boolean; error?: string } {
  const id = sanitizeIdInput(u.id);
  const name = (u.name ?? '').trim();
  const pw = u.password ?? '';

  if (!id || !pw || !name) return { ok: false, error: '모든 항목을 입력하세요.' };
  if (!isValidId(id)) return { ok: false, error: '아이디는 영문 소문자/숫자/._- 3~20자여야 합니다.' };
  if (!PASSWORD_PATTERN.test(pw)) return { ok: false, error: '비밀번호는 공백 없는 4~64자여야 합니다.' };

  const users = readUsers();
  if (users.some(x => x.id === id)) return { ok: false, error: '이미 존재하는 아이디입니다.' };

  users.push({ id, password: pw, name });
  writeUsers(users);

  // ⚠ 회원가입 시 자동 로그인 금지: 세션 저장하지 않음
  return { ok: true };
}

export function loginUser(idRaw: string, password: string): { ok: boolean; user?: UserProfile; error?: string } {
  const id = sanitizeIdInput(idRaw);
  const users = readUsers();
  const hit = users.find(x => x.id === id && x.password === password);
  if (!hit) return { ok: false, error: '아이디 또는 비밀번호가 올바르지 않습니다.' };
  localStorage.setItem(SESSION_KEY, JSON.stringify({ id: hit.id }));
  return { ok: true, user: { id: hit.id, name: hit.name } };
}

export function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
}

export function currentUser(): UserProfile | null {
  const s = localStorage.getItem(SESSION_KEY);
  if (!s) return null;
  try {
    const { id } = JSON.parse(s) as { id: string };
    const users = readUsers();
    const hit = users.find(x => x.id === id);
    return hit ? { id: hit.id, name: hit.name } : null;
  } catch { return null; }
}