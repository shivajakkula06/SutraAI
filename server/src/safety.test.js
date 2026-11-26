import assert from 'node:assert/strict';
import { validateSql } from './safety.js';

const ok = (sql) => assert.equal(validateSql(sql).ok, true, `should allow: ${sql}`);
const bad = (sql) => assert.equal(validateSql(sql).ok, false, `should block: ${sql}`);

ok('SELECT * FROM students');
ok('select name from students where city = \'Update Street\'');
ok('SELECT d.dept_name, COUNT(*) FROM students s JOIN departments d ON s.dept_id = d.dept_id GROUP BY d.dept_name;');
ok('WITH t AS (SELECT 1 AS x) SELECT * FROM t');
ok('```sql\nSELECT 1\n```');

bad('DROP TABLE students');
bad('DELETE FROM students');
bad('UPDATE students SET cgpa = 10');
bad('INSERT INTO students (name) VALUES (\'x\')');
bad('SELECT 1; DROP TABLE students');
bad('SELECT * FROM students -- comment');
bad('SELECT * FROM students /* hi */');
bad('SELECT SLEEP(10)');
bad('SELECT * FROM students INTO OUTFILE \'/tmp/x\'');
bad('SELECT LOAD_FILE(\'/etc/passwd\')');
bad('');
bad('SHOW TABLES');
assert.match(validateSql('SELECT * FROM students').sql, /LIMIT 200$/);
assert.doesNotMatch(validateSql('SELECT * FROM students LIMIT 5').sql, /LIMIT 200/);

console.log('safety.js: all tests passed');
