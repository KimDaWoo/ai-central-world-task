import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { llmRouter } from './routes/llm.js';

const app = express();
const PORT = Number(process.env.PORT || 8787);

// CORS: 로컬 Vite 클라이언트 허용
app.use(cors({ origin: ['http://localhost:5173'], credentials: false }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'Mai-BE', time: new Date().toISOString() }));
app.use('/api', llmRouter);

app.listen(PORT, () => {
  console.log(`[Mai-BE] Server listening on http://localhost:${PORT}`);
});