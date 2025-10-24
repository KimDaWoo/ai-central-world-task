import { useEffect, useState } from 'react';
import { sanitizeIdInput, PASSWORD_PATTERN } from '../../lib/storage';

type Props = {
  prefillId?: string;
  onLogin: (id: string, password: string) => void;
};

export function LoginForm({ prefillId, onLogin }: Props) {
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (prefillId && !id) setId(prefillId);
  }, [prefillId]);

  function submit() {
    if (!id || !pw) return;
    if (!PASSWORD_PATTERN.test(pw)) return;
    setBusy(true);
    try { onLogin(id, pw); } finally { setBusy(false); }
  }

  return (
    <div className="card">
      <h3>로그인</h3>
      <form className="stack" onSubmit={(e)=>{ e.preventDefault(); submit(); }}>
        <div>
          <label>아이디 <span className="small">(영문 소문자/숫자/._-)</span></label>
          <input
            value={id}
            onChange={e=>setId(sanitizeIdInput(e.target.value))}
            placeholder="아이디"
            autoFocus
          />
        </div>
        <div>
          <label>비밀번호</label>
          <div className="row" style={{gap:8}}>
            <input
              type={showPw ? 'text':'password'}
              value={pw}
              onChange={e=>setPw(e.target.value.replace(/\s+/g, ''))}
              placeholder="비밀번호"
            />
            <button type="button" className="ghost" onClick={()=>setShowPw(v=>!v)} style={{whiteSpace:'nowrap'}}>
              {showPw ? '숨기기' : '보기'}
            </button>
          </div>
          <div className="small" style={{marginTop:4}}>공백 없이 4~64자</div>
        </div>
        <div className="row" style={{marginTop:12}}>
          <button type="submit" disabled={!id || !PASSWORD_PATTERN.test(pw) || busy}>{busy ? '확인 중…' : '로그인'}</button>
        </div>
      </form>
    </div>
  );
}