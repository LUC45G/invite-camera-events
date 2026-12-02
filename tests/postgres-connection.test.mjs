import assert from "node:assert/strict";
import test from "node:test";
import { createSql } from "../lib/postgres.ts";

test("PostgreSQL driver preserves dates, parameters and transaction rollback", {
  skip: !process.env.TEST_DATABASE_URL,
}, async () => {
  const sql = createSql(process.env.TEST_DATABASE_URL);
  try {
    await sql.begin(async (tx) => {
      await tx`CREATE TEMP TABLE driver_check (value text, at timestamptz) ON COMMIT DROP`;
      const value = "'); DROP TABLE driver_check; --";
      const [row] = await tx`INSERT INTO driver_check VALUES (${value}, ${"2027-11-05T23:00:00Z"}) RETURNING *`;
      assert.equal(row.value, value);
      assert.equal(row.at, "2027-11-05T23:00:00.000Z");
      await assert.rejects(tx.savepoint(async (savepoint) => {
        await savepoint`INSERT INTO driver_check VALUES ('rollback', now())`;
        throw new Error("rollback check");
      }), /rollback check/);
      const [count] = await tx`SELECT count(*)::int AS n FROM driver_check`;
      assert.equal(count.n, 1);
      const families = [{ number: 1, name: "Familia de prueba", max_photos: 24, token: "test-token" }];
      const jsonRows = await tx`SELECT * FROM jsonb_to_recordset(${sql.json(families)}::jsonb) AS f(number int, name text, max_photos int, token text)`;
      assert.deepEqual([...jsonRows], families);
    });
    const [, rows] = await sql.begin((tx) => [
      tx`SELECT pg_advisory_xact_lock(984312)`,
      tx`SELECT 42::int AS answer`,
    ]);
    assert.equal(rows[0].answer, 42);
  } finally {
    await sql.end();
  }
});
