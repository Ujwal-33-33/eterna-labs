import { Queue, Worker, Job } from 'bullmq';
import { redisConnection } from '../config/redis';
import { dexRouter } from './dexRouter';
import { webSocketService } from './websocket';
import db from '../config/db';

export const orderQueue = new Queue('order-execution', { connection: redisConnection });

const worker = new Worker(
    'order-execution',
    async (job: Job) => {
        const { orderId, tokenIn, tokenOut, amount } = job.data;

        try {
            // 1. Pending -> Routing
            await updateStatus(orderId, 'ROUTING');
            const bestQuote = await dexRouter.getBestQuote(tokenIn, tokenOut, amount);
            await updateStatus(orderId, 'ROUTING_COMPLETE', { quote: bestQuote });

            // 2. Routing -> Building
            await updateStatus(orderId, 'BUILDING');
            // Simulate building transaction
            await new Promise(r => setTimeout(r, 500));

            // 3. Building -> Submitted
            await updateStatus(orderId, 'SUBMITTED');

            // 4. Submitted -> Confirmed
            const result = await dexRouter.executeSwap(
                bestQuote.dex,
                orderId,
                bestQuote,
                tokenIn,
                tokenOut,
                amount
            );
            await updateStatus(orderId, 'CONFIRMED', result);

            return result;
        } catch (error: any) {
            await updateStatus(orderId, 'FAILED', { error: error.message });
            throw error;
        }
    },
    {
        connection: redisConnection,
        concurrency: 10, // Process up to 10 concurrent orders
        limiter: {
            max: 100, // Maximum 100 jobs
            duration: 60000 // Per 60 seconds (100 orders/minute)
        },
        settings: {
            backoffStrategy: async (attemptsMade: number) => {
                // Exponential backoff: 2^attemptsMade * 1000ms
                return Math.pow(2, attemptsMade) * 1000;
            }
        }
    }
);

async function updateStatus(orderId: string, status: string, data?: any) {
    console.log(`Order ${orderId}: ${status}`, data || '');

    // Update DB
    const order = await db.findOrderById(orderId);
    const currentLogs = (order?.logs as any[]) || [];
    const newLog = { status, timestamp: new Date(), data };

    await db.updateOrder(orderId, {
        status,
        ...(status === 'CONFIRMED' ? { txHash: data.txHash } : {}),
        ...(status === 'FAILED' ? { error: data.error } : {}),
        logs: [...currentLogs, newLog]
    });

    // Notify WebSocket
    webSocketService.notifyOrderStatus(orderId, status, data);
}
