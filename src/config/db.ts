import { Pool, QueryResult } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 20, // Maximum number of clients in the pool
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

pool.on('error', (err: Error) => {
    console.error('Unexpected error on idle client', err);
    process.exit(-1);
});

export interface Order {
    id: string;
    type: string;
    side: string;
    amount: number;
    tokenIn: string;
    tokenOut: string;
    status: string;
    txHash: string | null;
    error: string | null;
    logs: any[] | null;
    createdAt: Date;
    updatedAt: Date;
}

export const db = {
    query: (text: string, params?: any[]): Promise<QueryResult> => {
        return pool.query(text, params);
    },

    async createOrder(data: {
        type: string;
        side: string;
        amount: number;
        tokenIn: string;
        tokenOut: string;
        status: string;
        logs?: any[];
    }): Promise<Order> {
        const result = await pool.query(
            `INSERT INTO orders (type, side, amount, "tokenIn", "tokenOut", status, logs)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [data.type, data.side, data.amount, data.tokenIn, data.tokenOut, data.status, JSON.stringify(data.logs || [])]
        );
        return result.rows[0];
    },

    async findOrderById(id: string): Promise<Order | null> {
        const result = await pool.query(
            'SELECT * FROM orders WHERE id = $1',
            [id]
        );
        return result.rows[0] || null;
    },

    async updateOrder(id: string, data: {
        status?: string;
        txHash?: string;
        error?: string;
        logs?: any[];
    }): Promise<Order> {
        const updates: string[] = [];
        const values: any[] = [];
        let paramIndex = 1;

        if (data.status !== undefined) {
            updates.push(`status = $${paramIndex++}`);
            values.push(data.status);
        }
        if (data.txHash !== undefined) {
            updates.push(`"txHash" = $${paramIndex++}`);
            values.push(data.txHash);
        }
        if (data.error !== undefined) {
            updates.push(`error = $${paramIndex++}`);
            values.push(data.error);
        }
        if (data.logs !== undefined) {
            updates.push(`logs = $${paramIndex++}`);
            values.push(JSON.stringify(data.logs));
        }

        updates.push(`"updatedAt" = NOW()`);
        values.push(id);

        const result = await pool.query(
            `UPDATE orders SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
            values
        );
        return result.rows[0];
    },

    async appendLog(id: string, log: any): Promise<void> {
        await pool.query(
            `UPDATE orders 
             SET logs = COALESCE(logs, '[]'::jsonb) || $1::jsonb,
                 "updatedAt" = NOW()
             WHERE id = $2`,
            [JSON.stringify(log), id]
        );
    },

    async close(): Promise<void> {
        await pool.end();
    }
};

export default db;
