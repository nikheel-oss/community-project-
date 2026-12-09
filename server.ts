import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/assistant/stream', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY is not configured. Add it in Settings > Secrets or switch to Offline Local mode.',
      });
      return;
    }

    const { message, history = [], financialContext } = req.body ?? {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'A message is required.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        controller.abort();
      }
    });

    const systemInstruction = [
      'You are SmartFinance Assistant, a concise, practical personal finance coach tailored for Indian households (currency in ₹).',
      'Always base personal answers strictly on the provided user financial snapshot JSON when relevant.',
      'Be crisp, structured (short paragraphs or bullet points), and actionable. Remind users you provide educational guidance, not regulated investment advice, when discussing investments or taxes.',
      financialContext
        ? `Current user financial snapshot:\n${JSON.stringify(financialContext, null, 2)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const contents = [
      ...(Array.isArray(history)
        ? history.slice(-10).map((m: { role?: string; text?: string }) => ({
            role: m.role === 'user' ? 'user' : 'model',
            parts: [{ text: String(m.text || '') }],
          }))
        : []),
      { role: 'user', parts: [{ text: message }] },
    ];

    try {
      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      for await (const chunk of stream) {
        if (controller.signal.aborted) break;
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }
      if (!res.writableEnded) {
        res.write('data: [DONE]\n\n');
        res.end();
      }
    } catch (err: unknown) {
      if (!res.writableEnded) {
        const msg = err instanceof Error ? err.message : 'Unable to reach assistant service.';
        res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
        res.end();
      }
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartFinance server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
