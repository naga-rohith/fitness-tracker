import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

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