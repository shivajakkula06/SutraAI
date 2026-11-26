const MAX_ROWS = 200;
function stripLiteralsAndComments(sql) {
  return sql
    .replace(/'(?:[^'\\]|\\.|'')*'/g, "''")
    .replace(/"(?:[^"\\]|\\.|"")*"/g, '""')
    .replace(/`[^`]*`/g, '``');
}

const BLOCKED_KEYWORDS = [
  'insert', 'update', 'delete', 'drop', 'alter', 'truncate', 'create', 'replace',
  'rename', 'grant', 'revoke', 'call', 'execute', 'exec', 'prepare', 'deallocate',
  'set', 'use', 'lock', 'unlock', 'handler', 'load', 'outfile', 'dumpfile',
  'sleep', 'benchmark', 'get_lock', 'release_lock', 'load_file', 'shutdown', 'kill',
];

export function cleanModelOutput(text) {
  let sql = String(text || '').trim();
  sql = sql.replace(/^```(?:sql)?\s*/i, '').replace(/```\s*$/i, '').trim();
  return sql;
}

export function validateSql(rawSql) {
  let sql = cleanModelOutput(rawSql);

  if (!sql) return { ok: false, reason: 'Empty query.' };

  sql = sql.replace(/;\s*$/, '').trim();

  const probe = stripLiteralsAndComments(sql);

  if (/--|\/\*|#/.test(probe)) {
    return { ok: false, reason: 'Comments are not allowed in generated SQL.' };
  }
  if (probe.includes(';')) {
    return { ok: false, reason: 'Multiple statements are not allowed.' };
  }
  if (!/^\s*(select|with)\b/i.test(probe)) {
    return { ok: false, reason: 'Only SELECT queries are allowed.' };
  }

  for (const word of BLOCKED_KEYWORDS) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(probe)) {
      return { ok: false, reason: `Blocked keyword in query: ${word.toUpperCase()}` };
    }
  }

  if (!/\blimit\s+\d+/i.test(probe)) {
    sql = `${sql}\nLIMIT ${MAX_ROWS}`;
  }

  return { ok: true, sql };
}
