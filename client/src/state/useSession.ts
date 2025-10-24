import { useEffect, useState } from 'react';
import type { UserProfile } from '../lib/types';
import { currentUser, loginUser, logoutUser, registerUser } from '../lib/storage';

export function useSession() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [gmailToken, setGmailToken] = useState<string>('');
  const [gmailExpiresAt, setGmailExpiresAt] = useState<number>(0);
  const gmailValid = gmailToken && Date.now() < gmailExpiresAt - 30_000;

  useEffect(() => { setUser(currentUser()); }, []);

  // 회원가입 시 자동 로그인 금지: user 상태를 설정하지 않음
  function signUp(u: { id: string; password: string; name: string }): { ok: boolean; error?: string } {
    const r = registerUser(u);
    return r;
  }

  function login(id: string, password: string) {
    const r = loginUser(id, password);
    if (r.ok && r.user) setUser(r.user);
    return r;
  }

  function logout() {
    logoutUser(); setUser(null); setGmailToken(''); setGmailExpiresAt(0);
  }
  function setGmailAuth(token: string, expiresAt: number) { setGmailToken(token); setGmailExpiresAt(expiresAt); }

  return { user, signUp, login, logout, gmailToken, gmailValid, setGmailAuth };
}