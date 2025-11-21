import { FastifyInstance } from 'fastify';
import db from '../config/db';
import { orderQueue } from '../services/queue';
import { webSocketService } from '../services/websocket';

export default async function orderRoutes(fastify: FastifyInstance) {
    fastify.post('/execute', async (request, reply) => {
        const { tokenIn, tokenOut, amount, side } = request.body as any;

        if (!tokenIn || !tokenOut || !amount || !side) {
            return reply.status(400).send({ error: 'Missing required fields' });
        }

        const order = await db.createOrder({
            type: 'MARKET',
            side,
            amount,
            tokenIn,
            tokenOut,
            status: 'PENDING',
            logs: []
        });

        await orderQueue.add('execute-order', {
            orderId: order.id,
            tokenIn,
            tokenOut,
            amount
        }, {
            attempts: 3, // Maximum 3 retry attempts
            backoff: {
                type: 'exponential',
                delay: 1000 // Start with 1 second
            }
        });

        return { orderId: order.id, status: 'PENDING' };
    });

    fastify.get('/ws', { websocket: true }, (connection: any, req) => {
        const { orderId } = req.query as any;

        if (orderId) {
            webSocketService.addClient(orderId, connection);
            console.log(`Client connected for order ${orderId}`);
        } else {
            connection.close();
        }
    });
}
