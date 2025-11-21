import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function initDatabase() {
    try {
        const sqlPath = path.join(__dirname, 'init.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        console.log('Initializing database...');
        await pool.query(sql);
        console.log('✓ Database initialized successfully!');

        await pool.end();
        process.exit(0);
    } catch (error: any) {
        console.error('✗ Error initializing database:', error.message);
        await pool.end();
        process.exit(1);
    }
}

initDatabase();
