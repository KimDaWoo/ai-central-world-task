import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../state/useSession';
import { LoginForm } from '../components/Auth/LoginForm';
import { SignUpForm } from '../components/Auth/SignUpForm';
import { ConnectGmailButton } from '../components/Gmail/ConnectGmailButton';
import { PlainComposeForm } from '../components/Compose/PlainComposeForm';
import { PromptComposeForm } from '../components/Compose/PromptComposeForm';
import toast, { Toaster } from 'react-hot-toast';

function getInitialTheme(): 'dark'|'light' {
  const saved = localStorage.getItem('mai-be:theme');
  if (saved === 'dark' || saved === 'light') return saved;
  if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function App() {
  const { user, signUp, login, logout, gmailToken, gmailValid, setGmailAuth } = useSession();
  const [mode, setMode] = useState<'plain'|'prompt'>('prompt');
  const [authView, setAuthView] = useState<'login'|'register'>('login');
  const [prefillId, setPrefillId] = useState<string>('');
  const [theme, setTheme] = useState<'dark'|'light'>(getInitialTheme());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mai-be:theme', theme);
  }, [theme]);

  const ThemeButton = useMemo(() => (
    <button className="ghost" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} aria-label="테마 토글">
      {theme === 'dark' ? '☀️ 라이트' : '🌙 다크'}
    </button>
  ), [theme]);

  // 비로그인(홈)
  if (!user) {
    return (
      <div className="container">
        <Toaster position="top-right" toastOptions={{ style: { background: 'var(--card-bg)', color: 'var(--text)', border:'1px solid var(--border)' } }} />
        <div className="row" style={{justifyContent:'space-between', alignItems:'center'}}>
          <h1 style={{margin:0}}>Mai‑BE <span className="badge">Local MVP</span></h1>
          {ThemeButton}
        </div>
        <p className="small">AI 메일 전송 서비스 · 프롬프트 기반 또는 일반 작성으로 Gmail 전송</p>

        {authView === 'login' ? (
          <>
            <LoginForm
              prefillId={prefillId}
              onLogin={(id, pw) => {
                const r = login(id, pw);
                if (r.ok) toast.success('로그인 완료!');
                else toast.error(r.error ?? '로그인 실패');
              }}
            />
            <div className="card center">
              <span className="small">회원이 아니신가요?</span>{' '}
              <button className="link" onClick={() => setAuthView('register')}>회원가입 바로가기</button>
            </div>
          </>
        ) : (
          <>
            <SignUpForm
              onSubmit={(u) => {
                const r = signUp(u);
                if (r.ok) {
                  toast.success('회원가입 완료! 로그인 해주세요.');
                  setPrefillId(u.id);
                  setAuthView('login'); // 가입 후 로그인 화면으로 전환
                } else toast.error(r.error ?? '회원가입 실패');
              }}
              onBackToLogin={() => setAuthView('login')}
            />
            <div className="card center">
              <span className="small">이미 계정이 있으신가요?</span>{' '}
              <button className="link" onClick={() => setAuthView('login')}>로그인 바로가기</button>
            </div>
          </>
        )}

        <div className="card">
          <p className="small">※ 테스트용: 계정 정보는 이 브라우저의 <strong>localStorage</strong>에만 저장됩니다.</p>
        </div>
      </div>
    );
  }

  // 로그인 후 메인
  return (
    <div className="container">
      <Toaster position="top-right" toastOptions={{ style: { background: 'var(--card-bg)', color: 'var(--text)', border:'1px solid var(--border)' } }} />
      <div className="row" style={{justifyContent:'space-between', alignItems:'center'}}>
        <h1 style={{margin:0}}>Mai‑BE <span className="badge">Local MVP</span></h1>
        {ThemeButton}
      </div>
      <p className="small">AI 메일 전송 서비스 · 프롬프트 기반 또는 일반 작성으로 Gmail 전송</p>

      <div className="card">
        <div className="row" style={{alignItems:'center', justifyContent:'space-between'}}>
          <div>
            <strong>{user.name}</strong> <span className="small">(@{user.id})</span>
          </div>
          <div className="row" style={{alignItems:'center'}}>
            <ConnectGmailButton onToken={(t, exp)=> setGmailAuth(t, exp)} />
            <button className="ghost" onClick={() => { logout(); toast('로그아웃되었습니다.'); }}>로그아웃</button>
          </div>
        </div>
        <div className="small" style={{marginTop:8}}>
          Gmail 권한 상태: {gmailValid ? '✅ 사용 가능' : '❌ 미연결 또는 만료'} (스코프: gmail.send)
        </div>
      </div>

      <div className="card">
        <div className="row" style={{alignItems:'center', justifyContent:'space-between'}}>
          <h3 style={{margin:0}}>전송 모드</h3>
          <div className="row">
            <button className={mode==='plain'?'':'ghost'} onClick={()=>setMode('plain')}>그냥 보내기</button>
            <button className={mode==='prompt'?'':'ghost'} onClick={()=>setMode('prompt')}>프롬프트로 보내기</button>
          </div>
        </div>
      </div>

      {mode === 'plain' && gmailValid && <PlainComposeForm token={gmailToken} profile={user} />}
      {mode === 'prompt' && gmailValid && <PromptComposeForm token={gmailToken} profile={user} />}

      {!gmailValid && (
        <div className="card">
          <p>⬆️ 먼저 <strong>Gmail 연결</strong>을 눌러 권한을 부여하세요.</p>
        </div>
      )}
    </div>
  );
}