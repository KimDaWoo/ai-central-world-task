import { useState } from 'react';
import { getGmailToken } from '../../lib/gmail';
import toast from 'react-hot-toast';

type Props = { onToken: (token: string, expiresAt: number) => void };

export function ConnectGmailButton({ onToken }: Props) {
  const [busy, setBusy] = useState(false);

  async function connect() {
    setBusy(true);
    try {
      await toast.promise(
        (async () => {
          const { accessToken, expiresAt } = await getGmailToken();
          onToken(accessToken, expiresAt);
        })(),
        { loading: 'Gmail 연결 중…', success: 'Gmail 연결 완료!', error: 'Gmail 연결 실패' }
      );
    } finally { setBusy(false); }
  }

  return (
    <button onClick={connect} disabled={busy}>
      {busy ? '연결 중…' : 'Gmail 연결'}
    </button>
  );
}