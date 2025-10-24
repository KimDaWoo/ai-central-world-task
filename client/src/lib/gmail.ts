import type { EmailDraft } from './types';

declare global { interface Window { google?: any } }

/** GIS 로더 */
export async function loadGisScript(): Promise<void> {
  if (document.getElementById('gis')) return;
  await new Promise<void>((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true; s.defer = true; s.id = 'gis';
    s.onload = () => res(); s.onerror = () => rej(new Error('GIS load failed'));
    document.head.appendChild(s);
  });
}

/** OAuth 토큰 발급 (gmail.send) */
export async function getGmailToken(): Promise<{ accessToken: string; expiresAt: number }> {
  await loadGisScript();
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;
  if (!clientId) throw new Error('VITE_GOOGLE_CLIENT_ID is missing');

  return new Promise((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/gmail.send',
      callback: (resp: any) => {
        if (resp?.access_token) {
          resolve({ accessToken: resp.access_token, expiresAt: Date.now() + 55 * 60 * 1000 });
        } else reject(new Error('No access token'));
      }
    });
    client.requestAccessToken();
  });
}

/* ========== MIME 빌더 유틸 ========== */

/** ASCII 범위 여부 */
function isAscii(s: string) {
  return /^[\x00-\x7F]*$/.test(s);
}
/** 헤더 주입 방지 */
function sanitizeHeaderValue(s: string) {
  return s.replace(/(\r|\n)/g, ' ');
}
/** UTF-8 → base64 */
function utf8ToBase64(str: string) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
/** RFC 2047 Encoded-Word (UTF-8, Base64) */
function encodeWordUtf8B(str: string) {
  return `=?UTF-8?B?${utf8ToBase64(str)}?=`;
}
/** "Subject: ..." 같이 이름: 값 형태의 헤더 인코딩 */
function headerLine(name: string, value: string) {
  const safe = sanitizeHeaderValue(value);
  return `${name}: ${isAscii(safe) ? safe : encodeWordUtf8B(safe)}`;
}
/** 표시명 인코딩 (From 등) */
function encodeDisplayName(name: string) {
  const safe = sanitizeHeaderValue(name);
  return isAscii(safe) ? safe : encodeWordUtf8B(safe);
}
/** \n → \r\n 정규화 */
function normalizeCRLF(text: string) {
  return text.replace(/\r?\n/g, '\r\n');
}
/** 태그가 없으면 \n을 <br>로 바꾼 간단 HTML로 변환 */
function ensureHtml(htmlOrPlain: string) {
  const hasTag = /<\/?[a-z][\s\S]*>/i.test(htmlOrPlain);
  if (hasTag) return htmlOrPlain;
  const escaped = htmlOrPlain
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped.replace(/\r?\n/g, '<br>');
}

/** base64url 인코딩 */
function toBase64Url(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** RFC 2822 원문 생성 + base64url */
function buildMime(d: EmailDraft, from?: { name?: string; email?: string }) {
  const lines: string[] = [];

  if (from?.email) {
    const name = from.name ? encodeDisplayName(from.name) + ' ' : '';
    lines.push(`From: ${name ? `${name}<${from.email}>` : from.email}`);
  }

  if (!d.to?.length) throw new Error('At least one recipient required (To)');
  lines.push(`To: ${d.to.join(', ')}`);
  if (d.cc?.length) lines.push(`Cc: ${d.cc.join(', ')}`);
  if (d.bcc?.length) lines.push(`Bcc: ${d.bcc.join(', ')}`);

  lines.push(headerLine('Subject', d.subject));
  lines.push('MIME-Version: 1.0');

  let body = '';
  if (d.html) {
    lines.push('Content-Type: text/html; charset=UTF-8');
    lines.push('Content-Transfer-Encoding: 8bit');
    body = ensureHtml(d.html);
  } else {
    lines.push('Content-Type: text/plain; charset=UTF-8');
    lines.push('Content-Transfer-Encoding: 8bit');
    body = normalizeCRLF(d.text ?? '');
  }

  const raw = lines.join('\r\n') + '\r\n\r\n' + body;
  return toBase64Url(new TextEncoder().encode(raw));
}

/** Gmail API 전송 */
export async function sendWithGmail(
  token: string,
  draft: EmailDraft,
  from?: { name?: string; email?: string }
) {
  const raw = buildMime(draft, from);
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw })
  });
  if (!res.ok) throw new Error(`Gmail send failed: ${res.status} ${await res.text()}`);
  return res.json();
}