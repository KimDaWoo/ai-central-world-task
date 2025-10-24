import { useEffect, useState } from 'react';
import type { EmailDraft } from '../../lib/types';

type Props = {
  draft: EmailDraft;
  setDraft: (d: EmailDraft)=>void;
  onCancel: ()=>void;
  onConfirm: ()=>Promise<void>;
};

export function SendPreview({ draft, setDraft, onCancel, onConfirm }: Props) {
  const initialFormat: 'html' | 'text' = draft.html ? 'html' : 'text';
  const [format, setFormat] = useState<'html'|'text'>(initialFormat);

  useEffect(() => {
    setFormat(draft.html ? 'html' : 'text');
  }, [draft.html, draft.text]);

  function handleFormatChange(next: 'html'|'text') {
    if (next === format) return;
    if (next === 'html') {
      const text = draft.text ?? '';
      const html = text ? text.replace(/\r?\n/g, '<br>') : (draft.html ?? '');
      setDraft({ ...draft, html, text: undefined });
    } else {
      const html = draft.html ?? '';
      const text = html
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .trim();
      setDraft({ ...draft, text, html: undefined });
    }
    setFormat(next);
  }

  return (
    <div className="modal">
      <div className="modal-content">
        <h3>전송 전 최종 확인</h3>

        <div className="stack">
          <div>
            <label>받는사람(To)</label>
            <input
              value={draft.to.join(', ')}
              onChange={e =>
                setDraft({
                  ...draft,
                  to: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                })
              }
            />
          </div>

          <div>
            <label>제목</label>
            <input
              value={draft.subject}
              onChange={e => setDraft({ ...draft, subject: e.target.value })}
            />
          </div>

          <div style={{maxWidth:240}}>
            <label>본문 형식</label>
            <select value={format} onChange={e => handleFormatChange(e.target.value as 'html'|'text')}>
              <option value="text">일반 텍스트</option>
              <option value="html">HTML</option>
            </select>
          </div>

          <div>
            <label>본문</label>
            {format === 'html' ? (
              <textarea
                rows={12}
                value={draft.html ?? ''}
                onChange={e => setDraft({ ...draft, html: e.target.value, text: undefined })}
              />
            ) : (
              <textarea
                rows={12}
                value={draft.text ?? ''}
                onChange={e => setDraft({ ...draft, text: e.target.value, html: undefined })}
              />
            )}
          </div>
        </div>

        <div className="row" style={{justifyContent:'flex-end', marginTop:12}}>
          <button className="ghost" onClick={onCancel}>취소</button>
          <button onClick={onConfirm}>전송</button>
        </div>
      </div>
    </div>
  );
}