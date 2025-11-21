import { test } from 'node:test';
import assert from 'node:assert';
import { orderQueue } from '../src/services/queue';

test('Queue - Add Job', async () => {
    const job = await orderQueue.add('test-job', {
        orderId: 'test-123',
        tokenIn: 'SOL',
        tokenOut: 'USDC',
        amount: 1.0
    }, {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 1000
        }
    });

    assert.ok(job);
    assert.ok(job.id);
    assert.strictEqual(job.data.orderId, 'test-123');
});

test('Queue - Job Retry Configuration', async () => {
    const job = await orderQueue.add('retry-test', {
        orderId: 'retry-123',
        tokenIn: 'SOL',
        tokenOut: 'USDC',
        amount: 1.0
    }, {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 1000
        }
    });

    assert.strictEqual(job.opts.attempts, 3);
    assert.strictEqual(job.opts.backoff?.type, 'exponential');
});
