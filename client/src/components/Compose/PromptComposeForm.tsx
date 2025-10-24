import { useState } from 'react';
import type { EmailDraft, PromptInput, UserProfile } from '../../lib/types';
import { SendPreview } from '../Preview/SendPreview';
import { sendWithGmail } from '../../lib/gmail';
import toast from 'react-hot-toast';

type Props = { token: string; profile: UserProfile };

const toneKoToEn: Record<'정중한'|'담백한'|'친근한'|'긴급', 'formal'|'casual'|'friendly'|'urgent'> = {
  '정중한': 'formal', '담백한': 'casual', '친근한': 'friendly', '긴급': 'urgent'
};

function parseEmails(s: string) {
  return s.split(',').map(v => v.trim()).filter(Boolean);
}

export function PromptComposeForm({ token, profile }: Props) {
  const [toInput, setToInput] = useState('');
  const [prompt, setPrompt] = useState('');
  const [toneKo, setToneKo] = useState<''|'정중한'|'담백한'|'친근한'|'긴급'>('');
  const [length, setLength] = useState<'short'|'medium'|'long'>('medium');
  const [language, setLanguage] = useState<'ko'|'en'>('ko');

  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<EmailDraft>({ to: [], subject: '' });
  const [showPreview, setShowPreview] = useState(false);

  async function generateDraft() {
    setLoading(true);
    try {
      const options: PromptInput['options'] = {
        tone: toneKo ? toneKoToEn[toneKo] : undefined,
        length,
        language
      };
      const payload = { prompt, options, userProfile: profile };

      await toast.promise(
        (async () => {
          const res = await fetch('/api/draft-from-prompt', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!res.ok) throw new Error(await res.text());
          const data = await res.json() as { draft: EmailDraft };
          const to = parseEmails(toInput);
          const d: EmailDraft = { ...data.draft, to }; // 사용자 입력 To 강제
          setDraft(d);
          setShowPreview(true);
        })(),
        { loading: '초안 생성 중…', success: '초안 생성 완료!', error: '초안 생성 실패' }
      );
    } finally { setLoading(false); }
  }

  async function confirmSend() {
    if (!draft.to?.length) { toast.error('받는사람(To)을 입력하세요.'); return; }
    await toast.promise(
      sendWithGmail(token, draft, { name: profile.name }),
      { loading: '전송 중…', success: '전송 완료!', error: '전송 실패' }
    );
    setShowPreview(false);
  }

  const toValid = toInput.trim().length > 0;

  return (
    <div className="card">
      <h3>프롬프트로 메일 보내기 <span className="badge">Mai-BE</span></h3>

      <label>받는사람(To, 쉼표로 구분) <span className="small">*필수</span></label>
      <input value={toInput} onChange={e=>setToInput(e.target.value)} placeholder="user@example.com" />

      <label>프롬프트</label>
      <textarea
        rows={8}
        value={prompt}
        onChange={e=>setPrompt(e.target.value)}
        placeholder={`예) 협력 제안 메일 작성. 일정 제안(다음주 목/금), 정중하고 간결하게.`}
      />

      <div className="row">
        <div style={{flex:1}}>
          <label>톤</label>
          <select value={toneKo} onChange={e=>setToneKo(e.target.value as any)}>
            <option value="">(자동)</option>
            <option value="정중한">정중한</option>
            <option value="담백한">담백한</option>
            <option value="친근한">친근한</option>
            <option value="긴급">긴급</option>
          </select>
        </div>
        <div style={{flex:1}}>
          <label>길이</label>
          <select value={length} onChange={e=>setLength(e.target.value as any)}>
            <option value="short">짧게</option>
            <option value="medium">보통</option>
            <option value="long">길게</option>
          </select>
        </div>
        <div style={{flex:1}}>
          <label>언어</label>
          <select value={language} onChange={e=>setLanguage(e.target.value as any)}>
            <option value="ko">한국어</option>
            <option value="en">English</option>
          </select>
        </div>
      </div>

      <div className="row" style={{marginTop:12}}>
        <button onClick={generateDraft} disabled={loading || !prompt || !token || !toValid}>
          {loading ? '생성 중…' : '초안 생성 → 미리보기'}
        </button>
      </div>

      {showPreview &&
        <SendPreview
          draft={draft}
          setDraft={setDraft}
          onCancel={()=>setShowPreview(false)}
          onConfirm={confirmSend}
        />
      }
    </div>
  );
}