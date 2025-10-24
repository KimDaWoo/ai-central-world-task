import { useMemo, useState } from 'react';
import { sanitizeIdInput, isValidId, PASSWORD_PATTERN } from '../../lib/storage';

type Props = {
  onSubmit: (u: { id: string; password: string; name: string }) => void;
  onBackToLogin: () => void;
};

export function SignUpForm({ onSubmit, onBackToLogin }: Props) {
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [name, setName] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);

  const idValid = useMemo(() => isValidId(id), [id]);
  const pwValid = useMemo(() => PASSWORD_PATTERN.test(pw), [pw]);

  function submit() {
    if (!idValid || !pwValid || !name.trim()) return;
    setBusy(true);
    try { onSubmit({ id, password: pw, name: name.trim() }); } finally { setBusy(false); }
  }

  return (
    <div className="card">
      <h3>회원가입 (로컬 저장)</h3>
      <form className="stack" onSubmit={(e)=>{ e.preventDefault(); submit(); }}>
        <div>
          <label>아이디 <span className="small">(영문 소문자/숫자/._- · 3~20자)</span></label>
          <input
            value={id}
            onChange={e=>setId(sanitizeIdInput(e.target.value))}
            placeholder="아이디"
            autoFocus
          />
          <div className="small" style={{marginTop:4}}>
            {id ? (idValid ? <span className="ok">사용 가능한 형식입니다.</span> : <span className="err">형식이 올바르지 않습니다.</span>) : '예: mai-be_user'}
          </div>
        </div>

        <div>
          <label>비밀번호 <span className="small">(공백 없이 4~64자)</span></label>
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
          <div className="small" style={{marginTop:4}}>
            {pw ? (pwValid ? <span className="ok">사용 가능한 비밀번호입니다.</span> : <span className="err">조건을 확인하세요.</span>) : '•'}
          </div>
        </div>

        <div>
          <label>이름</label>
          <input value={name} onChange={e=>setName(e.target.value)} placeholder="홍길동" />
        </div>

        <div className="row" style={{marginTop:12, justifyContent:'space-between'}}>
          <button type="button" className="ghost" onClick={onBackToLogin}>← 로그인으로 돌아가기</button>
          <button type="submit" disabled={!idValid || !pwValid || !name.trim() || busy}>{busy ? '처리 중…' : '가입 완료'}</button>
        </div>
      </form>
      <p className="small muted" style={{marginTop:8}}>※ 테스트용: 계정은 이 브라우저의 localStorage에만 저장됩니다.</p>
    </div>
  );
}