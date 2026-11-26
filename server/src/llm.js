import Anthropic from '@anthropic-ai/sdk';
import { cleanModelOutput } from './safety.js';

const SYSTEM_PROMPT = (schemaText) => `You are an expert MySQL query writer. Convert the user's question into ONE MySQL SELECT query.

DATABASE SCHEMA:
${schemaText}

RULES:
- Output ONLY the raw SQL query. No explanation, no markdown, no code fences, no comments.
- Only SELECT (or WITH ... SELECT). Never write INSERT, UPDATE, DELETE, DROP, ALTER or anything that changes data.
- Use only tables and columns that exist in the schema above.
- Use proper JOINs through the foreign keys. Use table aliases for readability.
- Prefer explicit column names over SELECT * when the question asks for specific things.
- For "top N" or "highest/lowest" questions use ORDER BY with LIMIT.
- If the question cannot be answered from this schema, output exactly: CANNOT_ANSWER: <short reason>`;

let anthropicClient = null;
function getAnthropic() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is missing. Add it to server/.env');
  }
  if (!anthropicClient) anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return anthropicClient;
}

async function callAnthropic(system, userText) {
  const client = getAnthropic();
  const res = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
    max_tokens: 600,
    temperature: 0,
    system,
    messages: [{ role: 'user', content: userText }],
  });
  return res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
}

async function callGemini(system, userText) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is missing. Add it to server/.env');
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: userText }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 2048 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
}

async function callLLM(system, userText) {
  const provider = (process.env.LLM_PROVIDER || 'anthropic').toLowerCase();
  const raw = provider === 'gemini' ? await callGemini(system, userText) : await callAnthropic(system, userText);
  return cleanModelOutput(raw);
}

export async function generateSql(question, schemaText) {
  return callLLM(SYSTEM_PROMPT(schemaText), `Question: ${question}`);
}

export async function fixSql(question, schemaText, badSql, errorMessage) {
  const prompt = `Question: ${question}

Your previous query:
${badSql}

It failed with this error:
${errorMessage}

Write a corrected query. Output ONLY the SQL.`;
  return callLLM(SYSTEM_PROMPT(schemaText), prompt);
}
