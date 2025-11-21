import { test } from 'node:test';
import assert from 'node:assert';
import app from '../src/app';

test('API - Health Check', async () => {
    await app.ready();

    const response = await app.inject({
        method: 'GET',
        url: '/health'
    });

    assert.strictEqual(response.statusCode, 200);
    const body = response.json();
    assert.strictEqual(body.status, 'ok');

    await app.close();
});

test('API - Execute Order - Missing Fields', async () => {
    await app.ready();

    const response = await app.inject({
        method: 'POST',
        url: '/api/orders/execute',
        payload: {
            tokenIn: 'SOL'
            // Missing other required fields
        }
    });

    assert.strictEqual(response.statusCode, 400);
    const body = response.json();
    assert.ok(body.error);

    await app.close();
});

test('API - Execute Order - Success', async () => {
    await app.ready();

    const response = await app.inject({
        method: 'POST',
        url: '/api/orders/execute',
        payload: {
            tokenIn: 'SOL',
            tokenOut: 'USDC',
            amount: 2.5,
            side: 'BUY'
        }
    });

    assert.strictEqual(response.statusCode, 200);
    const body = response.json();
    assert.ok(body.orderId);
    assert.strictEqual(body.status, 'PENDING');

    await app.close();
});
