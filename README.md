# Supplier Loyalty Program on Stellar

This is a full-stack project demonstrating a loyalty program where buyers reward suppliers with Stellar Classic Assets.

## Features
- **Buyer Dashboard:** Monitor supplier performance and issue `SUPPLY` loyalty tokens.
- **Supplier Dashboard:** Connect via Freighter wallet, enable rewards (trustline), and redeem tokens for priority status.
- **Stellar Integration:** Uses Classic Assets for efficient, built-in token management.

## Prerequisites
- Node.js (v20+)
- Freighter Wallet extension installed in your browser.

## Getting Started

### 1. Setup Backend
```bash
cd backend
npm install
npm run setup   # Generates and funds Testnet accounts, creates .env
npm run dev     # Starts server on http://localhost:3002
npm run seed    # Creates trustlines and issues sample SUPPLY tokens
```

### 2. Setup Frontend
```bash
cd frontend
npm install
npm run dev     # Starts Next.js on http://localhost:3000
```

## How to Test
1.  **Open the App:** Go to `http://localhost:3000`.
2.  **Buyer View:** 
    - Click "I am a Buyer".
    - You will see 5 suppliers with performance metrics and token balances.
    - Click **Load Data** to refresh supplier and analytics data.
    - Click "Reward 10 SUPPLY". This will fail if the supplier hasn't enabled rewards yet.
3.  **Supplier View:**
    - Go back to home and click "I am a Supplier".
    - Connect your Freighter wallet.
    - Click "Enable Rewards" (signs a ChangeTrust transaction).
    - Now the Buyer can send you rewards.
4.  **Redemption:**
    - Once you have enough `SUPPLY` tokens, click "Redeem for Priority".

## Project Structure
- `backend/`: Express server with Stellar logic.
- `frontend/`: Next.js app with Tailwind and Freighter integration.
- `Stellar Assets`: The `SUPPLY` asset is issued by the Buyer account generated in the setup script.
