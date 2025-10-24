# Mai‑BE — AI 메일 전송 서비스 (Local MVP)

> **한눈에**: Mai‑BE는 “프롬프트 → 이메일 초안 → 전송”까지의 흐름을 **클라이언트 중심(UI)** 으로 검증하기 위한 로컬 MVP입니다.  
> **DB 없이** 브라우저 `localStorage`만으로 회원/세션을 관리하고, **Gmail API**로 실제 메일을 전송합니다. **프롬프트 메일**은 로컬 BFF(Express)가 **OpenAI API**를 호출해 안전하게 초안을 생성합니다.

---

## ✨ 핵심 기능

- **로그인/회원가입(로컬 저장)**: 아이디/비밀번호 기반 · 아이디 규칙(영문 소문자/숫자/._- · 3~20자) · 비밀번호 규칙(공백 없음 4~64자) · 가입 후 로그인 화면 복귀(아이디 자동 채움)
- **Gmail 연동**: 브라우저에서 Google Identity Services(GIS)로 OAuth 토큰 발급(`gmail.send`) → Gmail API `users.messages.send` 호출
- **전송 모드 2종**
  - *그냥 보내기*: 수신자/제목/본문 입력 → 미리보기 → 전송
  - *프롬프트로 보내기*: 프롬프트/톤/길이/언어 → **서버**가 초안(JSON) 생성 → 미리보기 → 전송
- **미리보기/안전장치**: 수신자(To)·제목·본문 최종 확인(형식 `text`/`html` 전환 가능), 제목 한글 깨짐 방지를 위한 **RFC 2047** 인코딩, 줄바꿈/HTML 처리
- **UX 보강**: `react-hot-toast` 알림, 비밀번호 보기/숨기기, Enter 제출, 입력 검증, **다크/라이트 테마 토글**

> ⚠️ **보안/제한**: 본 저장소는 학습/시연 용도입니다. 계정/토큰/키는 로컬에서만 사용하세요. 실제 배포 시 서버 인증/세션/암호화 저장, OAuth 검증, 속도/비용/보안 통제가 필요합니다.

---

## 🧱 아키텍처 (로컬 테스트용)

```
[React + TS (Vite)]
   ├─ GIS OAuth → access_token (gmail.send)
   ├─ Gmail API: users.messages.send (브라우저에서 직접 호출)
   └─ /api/draft-from-prompt → [Express BFF] ─ OpenAI API → 이메일 초안(JSON)

[상태]
- 사용자/세션: localStorage (아이디/이름만)
- 서버(BFF): 상태 없음(LLM 프록시 및 출력 검증만)
```

---

## 📁 폴더 구조

```
mai-be/
├─ package.json               # 루트 워크스페이스 + 동시 실행 스크립트
├─ README.md
├─ client/
│  ├─ package.json
│  ├─ tsconfig.json
│  ├─ vite.config.ts
│  ├─ .env                    # VITE_GOOGLE_CLIENT_ID=...
│  └─ src/
│     ├─ main.tsx
│     ├─ app/App.tsx          # 홈(로그인 중심) + 토스트 + 테마 토글
│     ├─ styles.css           # 다크/라이트 테마( CSS 변수 )
│     ├─ lib/                 # gmail.ts(전송), storage.ts(로컬 계정), types.ts
│     ├─ state/useSession.ts
│     └─ components/
│        ├─ Auth/LoginForm.tsx / SignUpForm.tsx
│        ├─ Gmail/ConnectGmailButton.tsx
│        ├─ Compose/PlainComposeForm.tsx / PromptComposeForm.tsx
│        └─ Preview/SendPreview.tsx
└─ server/
   ├─ package.json
   ├─ tsconfig.json
   ├─ .env                    # OPENAI_API_KEY=..., PORT=8787
   └─ src/
      ├─ index.ts             # Express 부팅 + CORS + JSON
      └─ routes/llm.ts        # /api/draft-from-prompt (gpt-4o-mini; JSON 출력 강제)
```

---

## 🔧 요구 사항

- **Node.js ≥ 18**, **npm ≥ 8**
- **Gmail 전송에 사용할 Google 계정**
- **Google Cloud Console 접근권한**(Gmail API 활성화 + OAuth 클라이언트 ID 발급)
- **OpenAI API 키**(서버 .env에 보관)

---

## 🚀 빠른 시작

### 1) 저장소 클론
```bash
git clone <이 저장소 주소> mai-be
cd mai-be
```

### 2) 환경 변수 파일 작성
- `client/.env`
  ```ini
  VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_OAUTH_WEB_CLIENT_ID
  ```
- `server/.env`
  ```ini
  OPENAI_API_KEY=sk-xxx
  PORT=8787
  ```

> **TIP**: 실수로 커밋되지 않도록 `.gitignore`에 `client/.env`, `server/.env`가 포함되어 있는지 확인하세요.

### 3) 의존성 설치
```bash
npm run install-all
```

### 4) 개발 서버 실행
```bash
npm run dev
```
- Client: http://localhost:5173  
- Server(BFF): http://localhost:8787/api/health

### 5) 첫 사용 흐름
1. **홈**(로그인 화면) → *회원가입 바로가기*에서 **아이디/비밀번호/이름** 등록 → 완료 후 **로그인 화면으로 복귀**
2. **로그인**(방금 만든 아이디/비밀번호)
3. 상단에서 **Gmail 연결** 클릭 → Google 동의 진행(스코프: `gmail.send`)
4. **전송 모드 선택**
   - *그냥 보내기*: To/제목/본문 작성 → **미리보기** → 전송
   - *프롬프트로 보내기*: 프롬프트/톤/길이/언어 설정 → **초안 생성** → 미리보기(수정 가능) → 전송
5. 화면 우측 상단의 **테마 토글**(🌙/☀️)로 다크/라이트 테마 전환

---

## 🧭 Gmail OAuth & API 설정 요약

1. Google Cloud Console에서 새 프로젝트 생성 → **Gmail API 사용 설정**
2. **OAuth consent screen**: User type **External**(Testing), 테스트 사용자에 사용할 Gmail 주소 추가
3. **Credentials → Create credentials → OAuth client ID**  
   Type: **Web application**  
   Authorized **JavaScript origins**: `http://localhost:5173` (필요 시 `http://127.0.0.1:5173`도 추가)  
   Authorized **redirect URIs**: *(Token UX 사용 시 비워도 됨)*
4. 발급된 **클라이언트 ID**를 `client/.env`의 `VITE_GOOGLE_CLIENT_ID`에 입력

> 문제 발생 시 아래 *Troubleshooting*을 참고하세요.

---

## 🧪 동작 원리 (상세)

- **전송(Plain/Prompt 공통)**: Gmail API는 `raw` 필드에 **RFC 2822** 메시지를 **base64url**로 넣어 전송합니다. 제목은 **RFC 2047**로 인코딩되어 한글이 깨지지 않도록 처리합니다. 본문은 `text/plain`(CRLF) 또는 `text/html`을 선택할 수 있습니다.
- **프롬프트 초안 생성**: 서버(BFF)가 `gpt-4o-mini` 모델을 JSON 출력 포맷으로 호출 → `to/subject/text/html/tone` 구조를 검증 후 FE로 반환 → 사용자가 최종 수신자/본문을 확인하고 전송합니다.
- **보안**: OpenAI API 키는 **서버 .env**에만 존재하고, 브라우저로 노출되지 않습니다. Gmail 토큰은 브라우저 메모리에만 존재하며 만료 시 재동의가 필요합니다.

---

## 🧰 NPM 스크립트

루트(`package.json`)
```jsonc
{
  "scripts": {
    "install-all": "npm install -ws",
    "dev": "npx concurrently -c auto -n server,client \"npm --workspace server run dev\" \"npm --workspace client run dev\"",
    "build": "npm run build -w client && npm run build -w server"
  }
}
```
- Windows에서 `concurrently` 인식 오류가 나면 먼저 `npm run install-all` 을 실행하세요. 그래도 문제가 있으면 `npm --workspace server run dev` / `npm --workspace client run dev` 로 **두 터미널에서 각각** 실행해도 됩니다.

---

## 🧯 Troubleshooting

- **OAuth 400 `redirect_uri_mismatch`**  
  JavaScript Origins에 `http://localhost:5173` 가 정확히 등록되어 있는지 확인하세요(스킴/호스트/포트 정확히 일치). Token UX(`initTokenClient`)를 사용하는 경우 Redirect URI는 비워도 됩니다.
- **`concurrently` 를 찾을 수 없음**  
  루트에서 `npm run install-all` 후 다시 실행하세요. 또는 각각 `npm --workspace server run dev`, `npm --workspace client run dev` 실행.
- **제목이 `Ã…`처럼 깨짐 / 본문 줄바꿈 문제**  
  본 프로젝트는 제목에 **RFC 2047** 인코딩, 본문 `text/plain`은 CRLF 정규화, `html`은 `<br>` 자동 변환을 적용합니다. 그래도 이상하면 “보낸 메일 → 원본 보기”로 메시지 원문을 확인해 주세요.
- **401/403 전송 실패**  
  Gmail 토큰 만료/스코프 부족일 수 있습니다. 우측 상단 **Gmail 연결**로 재인증하세요. 또한 Gmail 계정의 **일일 발송 제한**에 걸릴 수 있습니다.
- **CORS/네트워크 오류**  
  브라우저 콘솔의 네트워크 탭에서 요청/응답을 확인하세요. 서버가 `http://localhost:8787` 에서 정상 기동 중인지, `client/vite.config.ts` 프록시가 `/api` 로 설정되어 있는지 확인합니다.

---

## 🔐 보안/개인정보 주의

- 아이디/비밀번호/이름은 **브라우저 `localStorage`** 에 저장됩니다(로컬 데모 전용).
- OpenAI API 키는 **서버 .env**에만 저장하세요. 코드를 커밋하기 전에 `.gitignore` 를 확인하세요.
- 실제 배포 시에는 **서버 측 인증/세션/암호화** 및 **OAuth 검증**(Google) 요건을 충족해야 합니다.

---

## 🗺️ 로드맵(제안)

- 첨부파일(멀티파트) 지원
- 대체 메일 전송사(SendGrid/Mailgun/Resend) 인터페이스
- 템플릿/자동완성/최근 수신자 저장(IndexedDB)
- 멀티 계정(Gmail/Outlook) / 스레드 회신
- 접근성(ARIA) 강화, 모바일 최적화

---

## 📜 라이선스

연구·교육 목적의 예제 코드입니다. 실제 서비스 배포 전에는 보안/법적 요건을 반드시 점검하세요.