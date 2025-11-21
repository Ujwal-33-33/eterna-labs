import { Connection, Keypair, PublicKey, clusterApiUrl } from '@solana/web3.js';
import bs58 from 'bs58';
import dotenv from 'dotenv';

dotenv.config();

export const connection = new Connection(
    process.env.SOLANA_RPC_URL || clusterApiUrl('devnet'),
    'confirmed'
);

// Token mints on Solana devnet
export const DEVNET_TOKENS = {
    SOL: new PublicKey('So11111111111111111111111111111111111111112'),
    USDC: new PublicKey('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'),
    USDT: new PublicKey('EJwZgeZrdC8TXTQbQBoL6bfuAnFUUy1PVCMB4DYPzVaS'),
};

const TOKEN_DECIMALS: Record<string, number> = {
    SOL: 9,
    USDC: 6,
    USDT: 6,
    ETH: 9,
};

export function getWalletKeypair(): Keypair {
    const pk = process.env.SOLANA_PRIVATE_KEY;

    if (pk) {
        try {
            return Keypair.fromSecretKey(bs58.decode(pk));
        } catch (err) {
            console.warn('Invalid private key, using temp wallet');
        }
    }

    console.warn('No wallet configured - transactions will fail');
    return Keypair.generate();
}

export function getTokenMint(symbol: string): PublicKey | null {
    return DEVNET_TOKENS[symbol.toUpperCase() as keyof typeof DEVNET_TOKENS] || null;
}

export function getTokenDecimals(symbol: string): number {
    return TOKEN_DECIMALS[symbol.toUpperCase()] || 9;
}

export async function checkWalletBalance() {
    try {
        const balance = await connection.getBalance(getWalletKeypair().publicKey);
        const sol = balance / 1e9;

        return {
            balance: sol,
            hasSufficientFees: sol >= 0.01
        };
    } catch {
        return { balance: 0, hasSufficientFees: false };
    }
}
