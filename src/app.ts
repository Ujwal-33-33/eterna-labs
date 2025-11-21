import fastify from 'fastify';
import websocket from '@fastify/websocket';
import fastifyStatic from '@fastify/static';
import path from 'path';
import orderRoutes from './routes/orders';

const app = fastify({ logger: true });

// CORS support
app.addHook('onRequest', async (request, reply) => {
    reply.header('Access-Control-Allow-Origin', '*');
    reply.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    reply.header('Access-Control-Allow-Headers', 'Content-Type');
});

app.options('*', async (request, reply) => {
    reply.send();
});

app.register(websocket);

// Serve static files
app.register(fastifyStatic, {
    root: path.join(__dirname, '..', 'public'),
    prefix: '/',
});

app.register(orderRoutes, { prefix: '/api/orders' });

app.get('/health', async () => {
    return { status: 'ok' };
});

export default app;
