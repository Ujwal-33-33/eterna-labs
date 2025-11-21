// Shared type definitions

export interface Quote {
    dex: string;
    price: number;
    fee: number;
    poolAddress?: string;
}

export interface SwapResult {
    txHash: string;
    executedPrice: number;
}

export interface Order {
    id: string;
    type: string;
    side: string;
    amount: number;
    tokenIn: string;
    tokenOut: string;
    status: string;
    txHash: string | null;
    error: string | null;
    logs: any[] | null;
    createdAt: Date;
    updatedAt: Date;
}
