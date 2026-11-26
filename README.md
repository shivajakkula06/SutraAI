# Text2SQL: Natural Language to SQL Converter

A MERN-stack app where you ask a question in plain English and get a MySQL query plus its results.

**Stack:** React (Vite) · Node + Express · MySQL (query execution) · MongoDB (query history) · Claude API (or Gemini)

## How it works

```
Question -> read DB schema -> LLM writes SQL -> safety check -> run on MySQL (read-only) -> show SQL + table
                                                     |
                                       query fails? send the error back to the LLM, retry once
```

## Features

- Schema-aware prompting: tables, columns, primary keys and foreign keys are read from `information_schema` and sent to the LLM
- Safety layer: only a single `SELECT` / `WITH` is allowed; DML/DDL keywords, comments, multiple statements, `SLEEP`, `INTO OUTFILE` are blocked
- Queries run inside `START TRANSACTION READ ONLY` with a 10 s timeout and are always rolled back
- Automatic `LIMIT 200` if the model forgets one
- Self-correction: if MySQL rejects the query, the error goes back to the LLM for one retry
- Query history in MongoDB (falls back to memory if Mongo isn't running)
- Demo database mixing college, employee and e-commerce tables, so joins across domains are possible

## Setup

### 1. Database

```bash
cd server
mysql -u root -p < schema.sql
```

### 2. Backend

```bash
cd server
npm install
cp .env.example .env      # on Windows: copy .env.example .env
```

Edit `.env`:
- `DB_PASSWORD`: your MySQL password
- `ANTHROPIC_API_KEY`: from https://console.anthropic.com
  - No paid key? Set `LLM_PROVIDER=gemini` and add a free `GEMINI_API_KEY` from https://aistudio.google.com
- `MONGO_URI`: leave as is if MongoDB is running locally, or clear it to skip MongoDB

```bash
npm test      # runs the safety-layer tests
npm start     # http://localhost:5000
```

### 3. Frontend

```bash
cd client
npm install
npm run dev   # http://localhost:5173
```

Open http://localhost:5173 and try:
- "Show all students from Hyderabad with CGPA above 8"
- "Which department has the highest average salary?"
- "Top 3 customers by total order value"

## Project structure

```
text2sql/
├── server/
│   ├── schema.sql            demo database (DDL + data)
│   ├── .env.example
│   └── src/
│       ├── index.js          Express routes, query pipeline
│       ├── db.js             MySQL pool, schema reader, read-only runner
│       ├── llm.js            prompt + Claude/Gemini calls + error-fix retry
│       ├── safety.js         SQL validator (SELECT only)
│       ├── safety.test.js    tests for the validator
│       └── history.js        MongoDB / in-memory history
└── client/
    └── src/
        ├── App.jsx           UI: question box, SQL, results, schema, history
        └── styles.css
```

## API

| Method | Route          | What it does                                 |
|--------|----------------|----------------------------------------------|
| POST   | /api/query     | `{ question }` -> `{ sql, columns, rows }`   |
| GET    | /api/schema    | tables, columns, foreign keys                |
| GET    | /api/history   | last 20 questions                            |
| DELETE | /api/history   | clear history                                |

## Viva talking points

- Why a safety layer even though the LLM is told to only write SELECT: prompts are not security. The validator and read-only transaction are the real guards.
- Why `information_schema`: the schema is injected dynamically, so the app works on any MySQL database, not just the demo.
- Why one retry on errors: LLMs make small mistakes (wrong column, bad alias). Feeding the DB error back fixes most of them.
- Ideas to extend: SQL editing before run, plain-English explanation of the query, CSV upload, charts, a dedicated read-only MySQL user.

## Production note

For a real deployment, also create a MySQL user with only `SELECT` privileges and use it in `.env`, instead of `root`.


| Setting | Value                              |
| ------- | ---------------------------------- |
| Method  | GET                                |
| URL     | `http://localhost:5000/api/health` |
{
  "ok": true
}

//
| Setting | Value                              |
| ------- | ---------------------------------- |
| Method  | GET                                |
| URL     | `http://localhost:5000/api/schema` |

Body → raw → JSON:

{
  "question": "Show all students"
}


//
| Setting | Value                               |
| ------- | ----------------------------------- |
| Method  | GET                                 |
| URL     | `http://localhost:5000/api/history` |

//
