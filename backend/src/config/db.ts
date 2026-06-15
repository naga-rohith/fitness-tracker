import { Pool, types } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

/**
 * --------------------------------------------------------------------
 *  PG type-parser overrides
 * --------------------------------------------------------------------
 * By default `node-postgres` converts every `DATE` column into a JS
 * `Date` object pinned to the server's local midnight. When that Date
 * is JSON-serialised it becomes a UTC ISO string — which shifts the
 * value by the local UTC offset (e.g. a `2004-09-18` row gets sent to
 * the client as `2004-09-17T18:30:00.000Z` from an IST server).
 *
 * For columns that represent calendar dates (not instants) we want the
 * raw `YYYY-MM-DD` string Postgres gave us. OID 1082 = DATE.
 */
types.setTypeParser(1082, (val: string) => val);

// Initialize the PostgreSQL connection pool
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false // Strictly required for Neon.tech connections
    }
});

// A quick test to ensure it connects when the server starts
pool.on('connect', () => {
    console.log('Successfully connected to Neon PostgreSQL Database');
});

// Catch any idle connection errors
pool.on('error', (err) => {
    console.error('Unexpected database error:', err);
    process.exit(-1);
});

export default pool;