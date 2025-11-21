-- Create extension for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop table if exists (for clean re-initialization)
DROP TABLE IF EXISTS orders;

-- Create orders table
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type VARCHAR(50) NOT NULL,
    side VARCHAR(10) NOT NULL,
    amount NUMERIC(20, 8) NOT NULL,
    "tokenIn" VARCHAR(100) NOT NULL,
    "tokenOut" VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL,
    "txHash" VARCHAR(255),
    error TEXT,
    logs JSONB DEFAULT '[]'::jsonb,
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index on status for faster queries
CREATE INDEX idx_orders_status ON orders(status);

-- Create index on createdAt for ordering
CREATE INDEX idx_orders_created_at ON orders("createdAt" DESC);

-- Create a trigger to automatically update updatedAt
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
