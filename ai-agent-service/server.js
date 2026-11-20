import express from 'express';
import cors from 'cors';
import Groq from 'groq-sdk';
import { toolDefinitions, runTool } from './tools.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
const MAX_TOOL_ROUNDS = 3;

app.get('/api/ai/health', (_req, res) => res.json({ status: 'ok' }));

// Simple call, no tools. Use this first to prove Groq works.
// POST /api/ai/ask   body: { "question": "Say hello" }
app.post('/api/ai/ask', async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (question.length < 2 || question.length > 500) {
    return res.status(400).json({ error: 'Enter a question (2-500 characters).' });
  }
  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({ error: 'The Groq API key is missing on the server.' });
  }
  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const completion = await groq.chat.completions.create({
      model: MODEL,
      reasoning_effort: 'low',
      max_completion_tokens: 512,
      messages: [
        { role: 'system', content: 'You are a paper-trading assistant. Be brief. This is practice money, not financial advice.' },
        { role: 'user', content: question },
      ],
    });
    res.json({ answer: completion.choices?.[0]?.message?.content ?? '' });
  } catch (err) {
    console.error('Groq error:', err.message);
    res.status(err.status === 429 ? 429 : 502).json({
      error: err.status === 429 ? 'Request limit reached. Try again later.' : 'Unable to contact the AI service.',
    });
  }
});

// Agent call with tools: the model may fetch quotes or the user's data before answering.
// POST /api/ai/chat   header: Authorization: Bearer <token>   body: { "question": "..." }
app.post('/api/ai/chat', async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (question.length < 2 || question.length > 500) {
    return res.status(400).json({ error: 'Enter a question (2-500 characters).' });
  }
  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({ error: 'The Groq API key is missing on the server.' });
  }
  const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const messages = [
    {
      role: 'system',
      content:
        'You are a paper-trading assistant. Use the tools to get live prices and the user\'s data. ' +
        'Only state numbers that come from tool results. If a tool fails or data is missing, say so. ' +
        'Be brief. This is practice money, not financial advice.',
    },
    { role: 'user', content: question },
  ];

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const completion = await groq.chat.completions.create({
        model: MODEL,
        reasoning_effort: 'low',
        max_completion_tokens: 1024,
        tools: toolDefinitions,
        messages,
      });
      const msg = completion.choices?.[0]?.message;
      if (!msg) return res.status(502).json({ error: 'No AI response was returned.' });

      if (!msg.tool_calls?.length) {
        return res.json({ answer: msg.content ?? '' });
      }

      messages.push(msg);
      for (const call of msg.tool_calls) {
        let args = {};
        try { args = JSON.parse(call.function.arguments || '{}'); } catch { /* bad JSON from model */ }
        const result = await runTool(call.function.name, args, token);
        messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result).slice(0, 8000) });
      }
    }
    res.status(502).json({ error: 'The AI used too many tool calls. Try a simpler question.' });
  } catch (err) {
    console.error('Agent error:', err.message);
    res.status(err.status === 429 ? 429 : 502).json({
      error: err.status === 429 ? 'Request limit reached. Try again later.' : 'Unable to contact the AI service.',
    });
  }
});

const port = process.env.PORT || 3003;
app.listen(port, () => console.log(`AI Agent Service on http://localhost:${port}`));