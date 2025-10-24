import { Router } from 'express';
import { z } from 'zod';

export const llmRouter = Router();

const PromptSchema = z.object({
  prompt: z.string().min(3),
  options: z.object({
    tone: z.enum(['formal', 'casual', 'friendly', 'urgent']).optional(),
    length: z.enum(['short','medium','long']).optional(),
    language: z.enum(['ko','en']).optional()
  }).optional(),
  userProfile: z.object({
    id: z.string().min(1),
    name: z.string().min(1)
  })
});

type EmailDraft = {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  text?: string;
  html?: string;
  tone?: 'formal'|'casual'|'friendly'|'urgent';
};

llmRouter.post('/draft-from-prompt', async (req, res) => {
  const parsed = PromptSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payload', details: parsed.error.flatten() });
  }
  const { prompt, options, userProfile } = parsed.data;

  const system = [
    'You are an assistant that drafts professional emails.',
    'Return ONLY a JSON object with fields:',
    '{ "to": string[], "cc": string[], "bcc": string[], "subject": string, "text": string, "html": string, "tone": "formal|casual|friendly|urgent" }',
    'Do not invent recipients; if recipients are unclear, return an empty list for "to".',
    'The "html" should be clean HTML without external images or styles. Keep it readable with <p> and <ul>.',
    'Language must follow options.language; tone must follow options.tone if given.'
  ].join(' ');

  const user = [
    `PROFILE: name=${userProfile.name}, id=@${userProfile.id}`,
    `PROMPT:\n${prompt}`,
    `OPTIONS:\n${JSON.stringify(options ?? {})}`
  ].join('\n\n');

  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'OPENAI_API_KEY missing' });

    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        temperature: 0.3,
        response_format: { type: 'json_object' }
      })
    });

    if (!r.ok) {
      const t = await r.text();
      return res.status(500).json({ error: 'OpenAI request failed', details: t });
    }
    const data = await r.json();
    const raw = data?.choices?.[0]?.message?.content;
    const json = JSON.parse(raw);

    const draft: EmailDraft = {
      to: Array.isArray(json.to) ? json.to : [],
      cc: Array.isArray(json.cc) ? json.cc : undefined,
      bcc: Array.isArray(json.bcc) ? json.bcc : undefined,
      subject: String(json.subject ?? ''),
      text: typeof json.text === 'string' ? json.text : undefined,
      html: typeof json.html === 'string' ? json.html : undefined,
      tone: ['formal','casual','friendly','urgent'].includes(json.tone) ? json.tone : undefined
    };
    if (!draft.subject) return res.status(400).json({ error: 'LLM output missing subject' });

    return res.json({ draft });
  } catch (e: any) {
    return res.status(500).json({ error: 'Server error', message: e?.message ?? String(e) });
  }
});
