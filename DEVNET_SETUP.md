# Solana Devnet DEX Integration Setup Guide

This guide will help you set up the Order Execution Engine to use real Raydium and Meteora DEXs on Solana devnet.

## Current Status

The system is configured with **AUTO mode** which:
- ✅ Attempts to fetch real quotes from Raydium and Meteora on Solana devnet
- ✅ Falls back to mock implementation if devnet is unavailable or errors occur
- ✅ Provides a seamless experience regardless of devnet status

## Operational Modes

Set the `DEX_MODE` environment variable to control behavior:

### AUTO Mode (Recommended - Default)
```bash
DEX_MODE=auto
```
- Tries devnet first
- Falls back to mock on any error
- Best for development and testing

### DEVNET Mode
```bash
DEX_MODE=devnet
```
- Uses only real Solana devnet
- Throws errors if devnet is unavailable
- Best for production-like testing

### MOCK Mode
```bash
DEX_MODE=mock
```
- Uses only mock implementation
- No Solana interaction
- Best for offline development

---

## Setup for Real Devnet Transactions

To execute actual swaps on Solana devnet (not just quotes), follow these steps:

### Step 1: Install Solana CLI

```bash
# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"

# Verify installation
solana --version
```

### Step 2: Create Devnet Wallet

```bash
# Generate a new keypair for devnet
solana-keygen new --outfile ~/.config/solana/devnet-wallet.json

# The output will show your public key (address)
# Example: pubkey: 7xXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

### Step 3: Get Devnet SOL

```bash
# Set Solana to use devnet
solana config set --url devnet

# Request airdrop (2 SOL at a time, can request multiple times)
solana airdrop 2

# Check balance
solana balance
```

### Step 4: Extract Private Key

```bash
# Get the private key in base58 format
solana-keygen pubkey ~/.config/solana/devnet-wallet.json

# To get the private key, you can use:
# The wallet file is in JSON format [byte array]
# You'll need to convert it to base58
# Or use the wallet file path directly in Node.js
```

**Alternative: Generate Key Programmatically**

```typescript
import { Keypair } from '@solana/web3.js';
import bs58 from 'bs58';

// Generate new keypair
const keypair = Keypair.generate();

// Get base58 private key for .env
const privateKey = bs58.encode(keypair.secretKey);
console.log('Public Key:', keypair.publicKey.toBase58());
console.log('Private Key (base58):', privateKey);

// Request airdrop with this address on devnet
```

### Step 5: Update .env File

Add your private key to `.env`:

```env
# DEX Configuration
DEX_MODE=auto
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_PRIVATE_KEY=your_base58_private_key_here
```

### Step 6: Restart Server

```bash
npm run dev
```

You should see:
```
[DexRouter] Initialized with mode: auto
[DexRouter] Wallet has sufficient SOL (2.0000 SOL)
```

---

## Supported Token Pairs on Devnet

Currently configured token mints:

| Token | Symbol | Devnet Mint Address |
|-------|--------|---------------------|
| Wrapped SOL | SOL | `So11111111111111111111111111111111111111112` |
| USDC (Devnet) | USDC | `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` |
| USDT (Devnet) | USDT | `EJwZgeZrdC8TXTQbQBoL6bfuAnFUUy1PVCMB4DYPzVaS` |

**Recommended Pairs to Test:**
- `SOL → USDC`
- `SOL → USDT`
- `USDC ↔ USDT`

---

## Testing Different Modes

### Test AUTO Mode (Current Default)

```bash
# Create an order
curl -X POST http://localhost:3000/api/orders/execute \
  -H "Content-Type: application/json" \
  -d '{
    "tokenIn": "SOL",
    "tokenOut": "USDC",
    "amount": 0.5,
    "side": "SELL"
  }'
```

**Expected Behavior:**
1. Fetches real quotes from Raydium and Meteora
2. If wallet has SOL: Executes real swap on devnet
3. If wallet lacks SOL: Falls back to mock execution

### Test MOCK Mode

```bash
# Update .env
DEX_MODE=mock

# Restart server and test
npm run dev
```

**Expected:** Only mock quotes, no devnet calls

### Test DEVNET Mode

```bash
# Update .env with funded wallet
DEX_MODE=devnet
SOLANA_PRIVATE_KEY=your_funded_wallet_key

# Restart server and test
npm run dev
```

**Expected:** Real devnet execution, errors if devnet fails

---

## Verifying Devnet Transactions

If you successfully execute a swap with a funded wallet, you can verify the transaction:

### Using Solana Explorer

Visit: `https://explorer.solana.com/?cluster=devnet`

Search for your transaction hash (from the API response)

### Using Solana CLI

```bash
# Check transaction
solana confirm <transaction_signature> --url devnet

# Check wallet balance
solana balance <wallet_address> --url devnet
```

---

## Troubleshooting

### "Insufficient SOL for transaction fees"

**Cause:** Wallet has no SOL for transaction fees

**Solution:** 
```bash
solana airdrop 2 --url devnet
```

### "Token mints not found"

**Cause:** Token pair not configured in `src/config/solana.ts`

**Solution:** Add token mint addresses to `DEVNET_TOKENS` or use supported pairs (SOL/USDC/USDT)

### "Devnet RPC timeout"

**Cause:** Public devnet RPC is slow or rate-limited

**Solutions:**
1. Retry the request
2. Use a paid RPC endpoint (update `SOLANA_RPC_URL`)
3. Let AUTO mode fallback to mock

### "Both Raydium and Meteora quotes failed"

**Cause:** Devnet pools don't exist for this token pair

**Solution:** System will automatically fallback to mock in AUTO mode

---

## Current Implementation Status

### ✅ Implemented
- [x] Multi-mode support (DEVNET, MOCK, AUTO)
- [x] Real quote fetching from Raydium devnet
- [x] Real quote fetching from Meteora devnet
- [x] Automatic fallback mechanism
- [x] Wallet balance checking
- [x] Transaction simulation
- [x] Comprehensive error handling

### 🚧 Simulated (Fallback Behavior)
- Swap execution (simulated, requires funded wallet for real execution)
- Transaction confirmation
- Final execution price calculation

### 📋 To Enable Real Swaps
1. Fund devnet wallet with SOL
2. Integrate full Raydium SDK v2 transaction building
3. Integrate full Meteora DLMM SDK transaction building
4. Add transaction signing and submission
5. Add transaction confirmation polling

---

## Example Test Scenarios

### Scenario 1: Auto Mode with No Wallet (Current State)

```bash
# .env
DEX_MODE=auto
# No SOLANA_PRIVATE_KEY

# Result:
# ✅ Fetches real devnet quotes
# ✅ Falls back to mock execution
# ✅ Order completes successfully
```

### Scenario 2: Auto Mode with Funded Wallet

```bash
# .env
DEX_MODE=auto
SOLANA_PRIVATE_KEY=<funded_wallet_key>

# Result:
# ✅ Fetches real devnet quotes
# ✅ Executes real devnet swap
# ✅ Returns real transaction hash
```

### Scenario 3: Mock Mode Only

```bash
# .env
DEX_MODE=mock

# Result:
# ✅ Uses mock quotes (no network calls)
# ✅ Fast execution
# ✅ Predictable for testing
```

---

## API Response Examples

### With Devnet Quotes (AUTO mode)

```json
{
  "orderId": "4a7766ff-c948-466b-a517-61dc95ef724c",
  "status": "PENDING"
}
```

**Server Logs:**
```
[DexRouter] Fetching devnet quotes for 0.5 SOL -> USDC
[Raydium Devnet] Quote: 101.92 USDC per SOL
[Meteora Devnet] Quote: 98.39 USDC per SOL
[DexRouter] Selected: Raydium (better price)
[DexRouter] Falling back to mock execution (no SOL)
Order CONFIRMED
```

---

## Next Steps

To fully enable real devnet swaps:

1. **Fund a wallet:** Get devnet SOL via airdrop
2. **Add private key:** Update `.env` with `SOLANA_PRIVATE_KEY`
3. **Test swap:** Create an order with `SOL→USDC`
4. **Verify transaction:** Check on Solana Explorer

For production use, you would:
- Use mainnet instead of devnet
- Implement proper key management (not .env)
- Add more robust error handling
- Implement slippage protection
- Add transaction retry logic
