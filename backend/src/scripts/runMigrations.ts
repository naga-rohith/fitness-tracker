import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import pool from '../config/db';

dotenv.config();

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', 'migrations');

const ensureTable = async (): Promise<void> => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
            filename text PRIMARY KEY,
            applied_at timestamp with time zone DEFAULT NOW()
        );
    `);
};

const getApplied = async (): Promise<Set<string>> => {
    const r = await pool.query<{ filename: string }>(
        `SELECT filename FROM schema_migrations;`,
    );
    return new Set(r.rows.map((row) => row.filename));
};

const main = async (): Promise<void> => {
    console.log(`[migrations] Running from: ${MIGRATIONS_DIR}`);

    if (!fs.existsSync(MIGRATIONS_DIR)) {
        console.log('[migrations] Directory not found, nothing to do.');
        return;
    }

    await ensureTable();
    const applied = await getApplied();

    const files = fs
        .readdirSync(MIGRATIONS_DIR)
        .filter((f) => f.endsWith('.sql'))
        .sort();

    if (files.length === 0) {
        console.log('[migrations] No migration files found.');
        return;
    }

    let appliedCount = 0;
    for (const file of files) {
        if (applied.has(file)) {
            console.log(`[migrations] - ${file} already applied`);
            continue;
        }
        const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf-8');
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            await client.query(sql);
            await client.query(
                `INSERT INTO schema_migrations (filename) VALUES ($1);`,
                [file],
            );
            await client.query('COMMIT');
            console.log(`[migrations] + applied ${file}`);
            appliedCount++;
        } catch (err) {
            await client.query('ROLLBACK');
            console.error(`[migrations] X failed ${file}:`, err);
            throw err;
        } finally {
            client.release();
        }
    }

    console.log(`[migrations] Done. Applied ${appliedCount} new migration(s).`);
};

main()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error('[migrations] Fatal:', err);
        process.exit(1);
    });
