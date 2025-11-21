# Order Execution Engine

A high-performance backend order execution engine that processes **Market Orders** with DEX routing between Raydium and Meteora, featuring real-time WebSocket status updates and concurrent order processing.

## 🎯 Features

- **Market Order Execution**: Immediate execution at the best available price
- **Smart DEX Routing**: Automatically compares Raydium and Meteora prices and routes to the best venue
- **Real-time WebSocket Updates**: Live status streaming through order lifecycle (PENDING → ROUTING → BUILDING → SUBMITTED → CONFIRMED)
- **Concurrent Processing**: Handles up to 10 concurrent orders with BullMQ queue system
- **Retry Logic**: Exponential backoff with up to 3 retry attempts for failed orders
- **Rate Limiting**: Processes up to 100 orders/minute
- **Persistent Storage**: PostgreSQL for order history and audit trails

## 🏗️ Architecture

### Tech Stack
- **Runtime**: Node.js + TypeScript
- **API Framework**: Fastify (with WebSocket support)
- **Queue System**: BullMQ + Redis
- **Database**: PostgreSQL with Prisma ORM
- **Testing**: Node.js native test runner

### System Components

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │ POST /api/orders/execute
       ↓
┌─────────────────────────────┐
│   Fastify API Server        │
│  - Order Validation         │
│  - Order Creation in DB     │
└──────┬──────────────────────┘
       │
       │ Add to Queue
       ↓
┌──────────────────────────────┐
│   BullMQ Worker              │
│  - Concurrency: 10           │
│  - Rate: 100/min             │
│  - Retry: 3 attempts         │
└──────┬───────────────────────┘
       │
       ↓
┌──────────────────────────────┐
│   Mock DEX Router            │
│  - Query Raydium             │
│  - Query Meteora             │
│  - Select Best Price         │
│  - Execute Swap              │
└──────┬───────────────────────┘
       │
       │ Status Updates
       ↓
┌──────────────────────────────┐
│   WebSocket Service          │
│  - Real-time notifications   │
└──────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v18+)
- Docker & Docker Compose (for Redis & PostgreSQL)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd eternal_labs
```

2. **Install dependencies**
```bash
npm install
```

3. **Start infrastructure services**
```bash
docker compose up -d
```

4. **Setup database**
```bash
npm run db:push
npm run db:generate
```

5. **Start the server**
```bash
npm run dev
```

The server will be running at `http://localhost:3000`

## 📡 API Usage

### Submit an Order

**Endpoint**: `POST /api/orders/execute`

**Request Body**:
```json
{
  "tokenIn": "SOL",
  "tokenOut": "USDC",
  "amount": 1.5,
  "side": "SELL"
}
```

**Response**:
```json
{
  "orderId": "uuid-here",
  "status": "PENDING"
}
```

### WebSocket Connection

Connect to: `ws://localhost:3000/api/orders/ws?orderId=<ORDER_ID>`

**Status Updates**:
```javascript
// ROUTING
{ "orderId": "...", "status": "ROUTING" }

// ROUTING_COMPLETE
{ "orderId": "...", "status": "ROUTING_COMPLETE", "quote": { "dex": "Raydium", "price": 102.5, "fee": 0.003 } }

// BUILDING
{ "orderId": "...", "status": "BUILDING" }

// SUBMITTED
{ "orderId": "...", "status": "SUBMITTED" }

// CONFIRMED
{ "orderId": "...", "status": "CONFIRMED", "txHash": "tx_abc123", "executedPrice": 102.3 }

// FAILED (if error occurs)
{ "orderId": "...", "status": "FAILED", "error": "error message" }
```

## 🧪 Testing

Run all tests:
```bash
npm test
```

Tests are organized into:
- `tests/order.test.ts` - Integration tests for order flow
- `tests/api.test.ts` - API endpoint tests
- `tests/dexRouter.test.ts` - DEX router logic tests
- `tests/queue.test.ts` - Queue behavior tests

Total: **10+ unit and integration tests**

### Postman Collection

Import `postman_collection.json` into Postman or Insomnia for quick API testing.

## 🎬 Demo

Run the demo script to simulate 5 concurrent orders:
```bash
npm run demo
```

This will:
1. Submit 5 orders simultaneously
2. Connect to WebSocket for each order
3. Display real-time status updates
4. Show DEX routing decisions in console

## 🤔 Design Decisions

### Why Market Orders?

I chose **Market Orders** for this implementation because they provide:
- **Simplicity**: Immediate execution without waiting for price conditions
- **Speed**: Fastest order type to demonstrate the full execution pipeline
- **Focus**: Allows emphasis on routing logic and real-time updates

### Extensibility to Other Order Types

**Limit Orders**: 
- Add a `targetPrice` field to the order model
- Implement a price monitoring service using a cron job or separate worker that polls prices
- When target price is met, move order to the execution queue

**Sniper Orders**:
- Listen to on-chain events for new pool creation or token launches (using Solana WebSocket subscriptions)
- Trigger order execution immediately upon event detection
- Implement slippage protection for volatile launch conditions

### Mock Implementation

I chose the **Mock Implementation** approach to:
- Focus on architecture and clean code design
-Demonstrate proper error handling and retry logic
- Avoid devnet setup complexity and network dependencies
- Enable deterministic testing

The mock DEX router simulates:
- Network latency (200ms for quotes, 2-3s for execution)
- Price variance between DEXs (~2-5%)
- Realistic execution flow

## 📦 Project Structure

```
eternal_labs/
├── src/
│   ├── app.ts                 # Fastify app setup
│   ├── server.ts              # Entry point
│   ├── config/
│   │   └── redis.ts           # Redis connection
│   ├── routes/
│   │   └── orders.ts          # Order API routes
│   └── services/
│       ├── dexRouter.ts       # Mock DEX router
│       ├── queue.ts           # BullMQ worker & queue
│       └── websocket.ts       # WebSocket handler
├── tests/
│   ├── order.test.ts
│   ├── api.test.ts
│   ├── dexRouter.test.ts
│   └── queue.test.ts
├── scripts/
│   └── demo.ts                # Demo script
├── prisma/
│   └── schema.prisma          # Database schema
├── docker-compose.yml         # Redis & PostgreSQL
├── postman_collection.json    # API collection
└── README.md
```

## 🔧 Configuration

Environment variables (`.env`):
```env
PORT=3000
DATABASE_URL="postgresql://user:password@localhost:5432/order_engine?schema=public"
REDIS_HOST="localhost"
REDIS_PORT=6379
```

## 📊 Performance

- **Concurrency**: 10 concurrent orders
- **Throughput**: 100 orders/minute
- **Retry Strategy**: Exponential backoff (1s, 2s, 4s)
- **Max Retries**: 3 attempts

## 🚢 Deployment

The application is ready for deployment to platforms like:
- **Render** (recommended for Node.js apps)
- **Railway**
- **Heroku**
- **DigitalOcean App Platform**

Make sure to:
1. Set environment variables for production database and Redis
2. Run database migrations
3. Configure CORS if needed for frontend integration

## 📝 License

ISC

## 🤝 Contributing

Contributions welcome! Please feel free to submit a Pull Request.

---

**Built with** ❤️ **for Eternal Labs**

