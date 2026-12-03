// Quick check: does a Groq call work? Run with: npm run test-groq
import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const completion = await groq.chat.completions.create({
  model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
  reasoning_effort: 'low',
  max_completion_tokens: 200,
  messages: [{ role: 'user', content: 'Say hello in one short sentence.' }],
});
console.log(completion.choices?.[0]?.message?.content);