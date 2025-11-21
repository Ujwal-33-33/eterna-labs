import { test } from 'node:test';
import assert from 'node:assert';
import { MockDexRouter } from '../src/services/dexRouter';

const router = new MockDexRouter();

test('DEX Router - Raydium Quote', async () => {
    const quote = await router.getRaydiumQuote('SOL', 'USDC', 1.0);

    assert.ok(quote);
    assert.strictEqual(quote.dex, 'Raydium');
    assert.ok(quote.price > 0);
    assert.strictEqual(quote.fee, 0.003);
});

test('DEX Router - Meteora Quote', async () => {
    const quote = await router.getMeteoraQuote('SOL', 'USDC', 1.0);

    assert.ok(quote);
    assert.strictEqual(quote.dex, 'Meteora');
    assert.ok(quote.price > 0);
    assert.strictEqual(quote.fee, 0.002);
});

test('DEX Router - Best Quote Selection', async () => {
    const bestQuote = await router.getBestQuote('SOL', 'USDC', 1.0);

    assert.ok(bestQuote);
    assert.ok(['Raydium', 'Meteora'].includes(bestQuote.dex));
    assert.ok(bestQuote.price > 0);
});

test('DEX Router - Execute Swap', async () => {
    const result = await router.executeSwap('Raydium', 'test-order-123');

    assert.ok(result.txHash);
    assert.ok(result.executedPrice > 0);
    assert.ok(result.txHash.startsWith('tx_'));
});
