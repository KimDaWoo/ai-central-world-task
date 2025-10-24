import { useState } from 'react';
import { sendWithGmail } from '../../lib/gmail';
import type { EmailDraft, UserProfile } from '../../lib/types';
import { SendPreview } from '../Preview/SendPreview';
import toast from 'react-hot-toast';

type Props = { token: string; profile: UserProfile };

export function PlainComposeForm({ token, profile }: Props) {
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [bodyFormat, setBodyFormat] = useState<'text'|'html'>('text');

  const [showPreview, setShowPreview] = useState(false);
  const [draft, setDraft] = useState<EmailDraft>({ to: [], subject: '' });

  function openPreview() {
    const recipients = to.split(',').map(s => s.trim()).filter(Boolean);
    const content = bodyFormat === 'html' ? { html: body } : { text: body };
    const draftNow: EmailDraft = { to: recipients, subject, ...content };
    setDraft(draftNow);
    setShowPreview(true);
  }

  async function confirmSend() {
    await toast.promise(
      sendWithGmail(token, draft, { name: profile.name }),
      { loading: '전송 중…', success: '전송 완료!', error: '전송 실패' }
    );
    setShowPreview(false);
  }

  const toValid = to.trim().length > 0;

  return (
    <div className="card">
      <h3>그냥 메일 보내기</h3>

      <label>받는사람(To, 쉼표로 구분) <span className="small">*필수</span></label>
      <input value={to} onChange={e=>setTo(e.target.value)} placeholder="user1@example.com, user2@example.com" />

      <label>제목 <span className="small">*필수</span></label>
      <input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="메일 제목" />

      <div className="row">
        <div style={{width:200}}>
          <label>본문 형식</label>
          <select value={bodyFormat} onChange={e=>setBodyFormat(e.target.value as 'text'|'html')}>
            <option value="text">일반 텍스트</option>
            <option value="html">HTML</option>
          </select>
        </div>
      </div>

      <label>본문</label>
      <textarea
        rows={10}
        value={body}
        onChange={e=>setBody(e.target.value)}
        placeholder={bodyFormat==='text' ? '줄바꿈 그대로 전송됩니다' : 'HTML 태그를 사용할 수 있습니다. (태그가 없으면 줄바꿈을 <br>로 변환)'}
      />

      <div className="row" style={{marginTop:12}}>
        <button onClick={openPreview} disabled={!token || !toValid || !subject}>미리보기 → 전송</button>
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