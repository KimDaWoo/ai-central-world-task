export type UserProfile = {
    id: string;   // 로그인 아이디
    name: string; // 고객 이름
  };
  
  export type EmailDraft = {
    to: string[];
    cc?: string[];
    bcc?: string[];
    subject: string;
    text?: string;   // text/plain
    html?: string;   // text/html
    tone?: 'formal' | 'casual' | 'friendly' | 'urgent';
  };
  
  export type PromptInput = {
    prompt: string;
    options?: { tone?: EmailDraft['tone']; length?: 'short'|'medium'|'long'; language?: 'ko'|'en' };
  };
  
  export type DraftFromPromptResponse = { draft: EmailDraft; rationale?: string };