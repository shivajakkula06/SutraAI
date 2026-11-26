import { useEffect, useState } from "react";

const EXAMPLES = [
  "Show all students from Hyderabad with CGPA above 8",
  "Average marks per course, highest first",
  "Which department has the highest average salary?",
  "Top 3 customers by total order value",
  "List employees and their managers",
  "Products that are out of stock",
];

async function api(path, options) {
  const API_URL = "https://sutraai-backend.onrender.com";

  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.sql = data.sql;
    throw err;
  }
  return data;
}

function ResultTable({ columns, rows }) {
  if (!rows.length)
    return <p className="muted">Query ran fine but returned no rows.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c}>
                  {row[c] === null ? (
                    <span className="null">NULL</span>
                  ) : (
                    String(row[c])
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [schema, setSchema] = useState(null);
  const [schemaError, setSchemaError] = useState("");
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState(false);

  const loadHistory = () =>
    api("/api/history")
      .then(setHistory)
      .catch(() => {});

  useEffect(() => {
    api("/api/schema")
      .then(setSchema)
      .catch((e) => setSchemaError(e.message));
    loadHistory();
  }, []);

  async function ask(q = question) {
    const text = q.trim();
    if (!text || loading) return;
    setQuestion(text);
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api("/api/query", {
        method: "POST",
        body: JSON.stringify({ question: text }),
      });
      setResult(data);
    } catch (e) {
      setError({ message: e.message, sql: e.sql });
    } finally {
      setLoading(false);
      loadHistory();
    }
  }

  async function clearHistory() {
    await api("/api/history", { method: "DELETE" }).catch(() => {});
    loadHistory();
  }

  function copySql(sql) {
    navigator.clipboard?.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="layout">
      <aside className="side">
        <div className="brand">
          <span className="brand-mark">SQL</span>
          <div>
            <h1>SutraAI</h1>
            <p className="muted small">
              The thread between your question and your data.
            </p>
          </div>
        </div>

        <h2>Database schema</h2>
        {schemaError && <p className="error-text small">{schemaError}</p>}
        {!schema && !schemaError && (
          <p className="muted small">Loading schema...</p>
        )}
        {schema &&
          Object.entries(schema.tables).map(([table, cols]) => (
            <details key={table} className="tbl">
              <summary>{table}</summary>
              <ul>
                {cols.map((c) => (
                  <li key={c.name}>
                    <span className={c.key === "PRI" ? "pk" : ""}>
                      {c.name}
                    </span>
                    <em>{c.type}</em>
                  </li>
                ))}
              </ul>
            </details>
          ))}
      </aside>

      <main className="main">
        <section className="ask">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask();
              }
            }}
            placeholder="e.g. Which students scored above 90 in DBMS?"
            rows={2}
            maxLength={500}
          />
          <button onClick={() => ask()} disabled={loading || !question.trim()}>
            {loading ? "Thinking..." : "Run"}
          </button>
        </section>

        <div className="chips">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              className="chip"
              onClick={() => ask(ex)}
              disabled={loading}
            >
              {ex}
            </button>
          ))}
        </div>

        {error && (
          <section className="card error">
            <strong>Could not complete that</strong>
            <p>{error.message}</p>
            {error.sql && <pre className="sql">{error.sql}</pre>}
          </section>
        )}

        {result && (
          <>
            <section className="card">
              <div className="card-head">
                <strong>Generated SQL</strong>
                <button className="ghost" onClick={() => copySql(result.sql)}>
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="sql">{result.sql}</pre>
              {result.retried && (
                <p className="muted small">
                  First attempt failed, so the query was auto-corrected and
                  re-run.
                </p>
              )}
            </section>

            <section className="card">
              <div className="card-head">
                <strong>Results</strong>
                <span className="muted small">
                  {result.rowCount} row{result.rowCount === 1 ? "" : "s"}
                </span>
              </div>
              <ResultTable columns={result.columns} rows={result.rows} />
            </section>
          </>
        )}
      </main>

      <aside className="side right">
        <div className="card-head">
          <h2>History</h2>
          {history.length > 0 && (
            <button className="ghost" onClick={clearHistory}>
              Clear
            </button>
          )}
        </div>
        {history.length === 0 && (
          <p className="muted small">Your questions will show up here.</p>
        )}
        <ul className="history">
          {history.map((h) => (
            <li key={h._id} onClick={() => ask(h.question)} title="Run again">
              <span className={h.success ? "dot ok" : "dot bad"} />
              <span>{h.question}</span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
