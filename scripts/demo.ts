import WebSocket from 'ws';
import axios from 'axios';

const API_URL = 'http://localhost:3000';
const WS_URL = 'ws://localhost:3000';

async function submitOrder(i: number) {
    try {
        console.log(`[Order ${i}] Submitting...`);
        const res = await axios.post(`${API_URL}/api/orders/execute`, {
            tokenIn: 'SOL',
            tokenOut: 'USDC',
            amount: 1 + Math.random(),
            side: 'SELL'
        });

        const { orderId } = res.data;
        console.log(`[Order ${i}] Created: ${orderId}`);

        const ws = new WebSocket(`${WS_URL}/api/orders/ws?orderId=${orderId}`);

        ws.on('open', () => {
            console.log(`[Order ${i}] WS Connected`);
        });

        ws.on('message', (data) => {
            const msg = JSON.parse(data.toString());
            console.log(`[Order ${i}] Update: ${msg.status} ${msg.data ? JSON.stringify(msg.data) : ''}`);

            if (msg.status === 'CONFIRMED' || msg.status === 'FAILED') {
                ws.close();
            }
        });

        ws.on('error', (err) => {
            console.error(`[Order ${i}] WS Error:`, err.message);
        });

    } catch (err: any) {
        console.error(`[Order ${i}] Failed to submit:`, err.message);
    }
}

async function main() {
    console.log('Starting Demo - Submitting 5 concurrent orders...');

    // Wait for server to be ready
    await new Promise(r => setTimeout(r, 1000));

    const orders = [];
    for (let i = 1; i <= 5; i++) {
        orders.push(submitOrder(i));
    }

    await Promise.all(orders);
}

main();
