import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { getSchema, schemaToText, runReadOnly } from './db.js';
import { generateSql, fixSql } from './llm.js';
import { validateSql } from './safety.js';
import { initHistory, addHistory, listHistory, clearHistory } from './history.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/schema', async (_req, res) => {
  try {
    res.json(await getSchema());
  } catch (err) {
    res.status(500).json({ error: `Could not read database schema: ${err.message}` });
  }
});
app.post('/api/query', async (req, res) => {
  const question = String(req.body?.question || '').trim();
  if (!question) return res.status(400).json({ error: 'Please type a question.' });
  if (question.length > 500) return res.status(400).json({ error: 'Question is too long (max 500 characters).' });

  let sql = '';
  try {
    const schemaText = schemaToText(await getSchema());

    sql = await generateSql(question, schemaText);

    if (/^CANNOT_ANSWER/i.test(sql)) {
      const reason = sql.replace(/^CANNOT_ANSWER:?\s*/i, '') || 'The question does not match this database.';
      await addHistory({ question, sql: '', rowCount: 0, success: false, error: reason });
      return res.status(422).json({ error: reason });
    }

    let retried = false;

    for (let attempt = 1; attempt <= 2; attempt++) {
      const check = validateSql(sql);
      if (!check.ok) {
        await addHistory({ question, sql, rowCount: 0, success: false, error: check.reason });
        return res.status(400).json({ error: check.reason, sql });
      }
      sql = check.sql;

      try {
        const { columns, rows } = await runReadOnly(sql);
        await addHistory({ question, sql, rowCount: rows.length, success: true });
        return res.json({ sql, columns, rows, rowCount: rows.length, retried });
      } catch (dbErr) {
        if (attempt === 2) throw dbErr;
        retried = true;
        sql = await fixSql(question, schemaText, sql, dbErr.sqlMessage || dbErr.message);
      }
    }
  } catch (err) {
    const message = err.sqlMessage || err.message || 'Something went wrong.';
    await addHistory({ question, sql, rowCount: 0, success: false, error: message }).catch(() => {});
    res.status(500).json({ error: message, sql });
  }
});

app.get('/api/history', async (_req, res) => {
  try {
    res.json(await listHistory());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/history', async (_req, res) => {
  try {
    await clearHistory();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
await initHistory();
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
