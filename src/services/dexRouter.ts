import { raydiumDEX } from './dex/raydium';
import { meteoraDEX } from './dex/meteora';
import { checkWalletBalance } from '../config/solana';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export enum RouterMode {
    DEVNET = 'devnet',
    MOCK = 'mock',
    AUTO = 'auto'
}

interface Quote {
    dex: string;
    price: number;
    fee: number;
    poolAddress?: string;
}

class MockDexRouter {
    private basePrice = 100;

    async getBestQuote(tokenIn: string, tokenOut: string, amount: number): Promise<Quote> {
        const [raydium, meteora] = await Promise.all([
            this.getQuote('Raydium (Mock)', 0.98, 0.04, 0.003),
            this.getQuote('Meteora (Mock)', 0.97, 0.05, 0.002)
        ]);

        console.log(`[Mock] Quotes - ${raydium.dex}: ${raydium.price}, ${meteora.dex}: ${meteora.price}`);
        return raydium.price > meteora.price ? raydium : meteora;
    }

    private async getQuote(dex: string, min: number, range: number, fee: number): Promise<Quote> {
        await delay(200);
        return {
            dex,
            price: this.basePrice * (min + Math.random() * range),
            fee
        };
    }

    async executeSwap(dex: string, orderId: string): Promise<{ txHash: string; executedPrice: number }> {
        await delay(2000 + Math.random() * 1000);
        return {
            txHash: `mock_tx_${Math.random().toString(36).slice(2, 8)}`,
            executedPrice: this.basePrice * (0.99 + Math.random() * 0.02)
        };
    }
}

export class DexRouter {
    private mode: RouterMode;
    private mockRouter = new MockDexRouter();

    constructor() {
        this.mode = this.parseMode(process.env.DEX_MODE || 'auto');
        console.log(`[DexRouter] Mode: ${this.mode}`);

        if (this.mode !== RouterMode.MOCK) {
            this.checkDevnet();
        }
    }

    private parseMode(mode: string): RouterMode {
        return RouterMode[mode.toUpperCase() as keyof typeof RouterMode] || RouterMode.AUTO;
    }

    private async checkDevnet() {
        const { balance, hasSufficientFees } = await checkWalletBalance();
        if (!hasSufficientFees) {
            console.warn(`[DexRouter] Low balance: ${balance.toFixed(4)} SOL`);
        }
    }

    async getBestQuote(tokenIn: string, tokenOut: string, amount: number): Promise<Quote> {
        if (this.mode === RouterMode.MOCK) {
            return this.mockRouter.getBestQuote(tokenIn, tokenOut, amount);
        }

        try {
            return await this.getDevnetQuote(tokenIn, tokenOut, amount);
        } catch (err: any) {
            console.error(`[DexRouter] Devnet failed: ${err.message}`);

            if (this.mode === RouterMode.AUTO) {
                console.log('[DexRouter] Fallback to mock');
                return this.mockRouter.getBestQuote(tokenIn, tokenOut, amount);
            }
            throw err;
        }
    }

    private async getDevnetQuote(tokenIn: string, tokenOut: string, amount: number): Promise<Quote> {
        const [raydium, meteora] = await Promise.all([
            raydiumDEX.getQuote(tokenIn, tokenOut, amount).catch(() => null),
            meteoraDEX.getQuote(tokenIn, tokenOut, amount).catch(() => null)
        ]);

        if (!raydium && !meteora) {
            throw new Error('All DEXs failed');
        }

        if (!raydium) return meteora!;
        if (!meteora) return raydium!;

        console.log(`[Devnet] Raydium: ${raydium.price}, Meteora: ${meteora.price}`);
        return raydium.price > meteora.price ? raydium : meteora;
    }

    async executeSwap(
        dex: string,
        orderId: string,
        quote?: Quote,
        tokenIn?: string,
        tokenOut?: string,
        amount?: number
    ): Promise<{ txHash: string; executedPrice: number }> {
        if (this.mode === RouterMode.MOCK) {
            return this.mockRouter.executeSwap(dex, orderId);
        }

        try {
            const dexName = dex.toLowerCase();
            if (dexName.includes('raydium')) {
                return await raydiumDEX.executeSwap(tokenIn!, tokenOut!, amount!, quote!, orderId);
            } else if (dexName.includes('meteora')) {
                return await meteoraDEX.executeSwap(tokenIn!, tokenOut!, amount!, quote!, orderId);
            }
            throw new Error(`Unknown DEX: ${dex}`);
        } catch (err: any) {
            console.error(`[DexRouter] Swap failed: ${err.message}`);

            if (this.mode === RouterMode.AUTO) {
                console.log('[DexRouter] Fallback to mock');
                return this.mockRouter.executeSwap(dex, orderId);
            }
            throw err;
        }
    }

    getMode = () => this.mode;
}

export const dexRouter = new DexRouter();
