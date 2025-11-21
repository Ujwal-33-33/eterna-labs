import { test } from 'node:test';
import assert from 'node:assert';
import app from '../src/app';
import { PrismaClient } from '@prisma/client';

const prismaClient = new PrismaClient();

test('Order Execution Flow', async (t) => {
    // Start app
    await app.ready();

    // Mock request
    const response = await app.inject({
        method: 'POST',
        url: '/api/orders/execute',
        payload: {
            tokenIn: 'SOL',
            tokenOut: 'USDC',
            amount: 1.5,
            side: 'SELL'
        }
    });

    assert.strictEqual(response.statusCode, 200);
    const { orderId, status } = response.json();
    assert.ok(orderId);
    assert.strictEqual(status, 'PENDING');

    // Verify DB creation
    const order = await prismaClient.order.findUnique({ where: { id: orderId } });
    assert.ok(order);
    assert.strictEqual(order.status, 'PENDING');

    // Note: We can't easily test the async queue processing in this unit test without waiting
    // or mocking the queue. For integration, we might just check the initial state.

    await app.close();
});
