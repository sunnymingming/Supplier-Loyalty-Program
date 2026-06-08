import type { Request, Response } from "express";
import * as StellarSdk from "@stellar/stellar-sdk";
import { server, config, getBuyerKeypair, getLoyaltyAsset, ASSET_CODE } from "../lib/stellar";

async function hasSupplyTrustline(publicKey: string): Promise<boolean> {
  const buyerKeypair = getBuyerKeypair();
  const account = await server.loadAccount(publicKey);
  return account.balances.some(
    (b: { asset_code?: string; asset_issuer?: string }) =>
      b.asset_code === ASSET_CODE && b.asset_issuer === buyerKeypair.publicKey()
  );
}

async function issueSupplyPayment(supplierPublicKey: string, amount: string) {
  const buyerKeypair = getBuyerKeypair();
  const asset = getLoyaltyAsset();
  const account = await server.loadAccount(buyerKeypair.publicKey());

  const transaction = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(
      StellarSdk.Operation.payment({
        destination: supplierPublicKey,
        asset,
        amount,
      })
    )
    .setTimeout(180)
    .build();

  transaction.sign(buyerKeypair);
  return server.submitTransaction(transaction);
}

export const prepareRewardTx = async (req: Request, res: Response) => {
  const { supplierPublicKey, amount } = req.body;

  try {
    const response = await issueSupplyPayment(supplierPublicKey, amount.toString());
    res.json({ success: true, hash: response.hash });
  } catch (error: any) {
    console.error("Reward failed:", error);
    const stellarMessage =
      error?.response?.data?.extras?.result_codes?.operations?.[0] ||
      error?.response?.data?.detail ||
      error?.message;
    res.status(500).json({ error: stellarMessage || "Reward failed" });
  }
};

export const issueWelcomeReward = async (req: Request, res: Response) => {
  const { supplierPublicKey } = req.body;
  const WELCOME_AMOUNT = "10";

  try {
    if (!supplierPublicKey) {
      res.status(400).json({ error: "supplierPublicKey is required" });
      return;
    }

    const trustlineReady = await hasSupplyTrustline(supplierPublicKey);
    if (!trustlineReady) {
      res.status(400).json({ error: "Enable rewards (trustline) before claiming the welcome bonus" });
      return;
    }

    const account = await server.loadAccount(supplierPublicKey);
    const existing = account.balances.find(
      (b: { asset_code?: string }) => b.asset_code === ASSET_CODE
    );
    if (existing && parseFloat(existing.balance) > 0) {
      res.json({
        success: true,
        alreadyIssued: true,
        balance: existing.balance,
        message: "Welcome bonus already received",
      });
      return;
    }

    const response = await issueSupplyPayment(supplierPublicKey, WELCOME_AMOUNT);
    res.json({
      success: true,
      hash: response.hash,
      amount: WELCOME_AMOUNT,
      message: `Welcome bonus of ${WELCOME_AMOUNT} SUPPLY issued`,
    });
  } catch (error: any) {
    console.error("Welcome reward failed:", error);
    const stellarMessage =
      error?.response?.data?.extras?.result_codes?.operations?.[0] ||
      error?.response?.data?.detail ||
      error?.message;
    res.status(500).json({ error: stellarMessage || "Welcome reward failed" });
  }
};

export const prepareRedeemTx = async (req: Request, res: Response) => {
  const { supplierPublicKey, amount } = req.body;

  try {
    const buyerKeypair = getBuyerKeypair();
    const asset = getLoyaltyAsset();

    // Prepare transaction for Supplier to sign
    const account = await server.loadAccount(supplierPublicKey);
    const transaction = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: config.networkPassphrase,
    })
      .addOperation(
        StellarSdk.Operation.payment({
          destination: buyerKeypair.publicKey(),
          asset: asset,
          amount: amount.toString(),
        })
      )
      .setTimeout(180)
      .build();

    res.json({ xdr: transaction.toXDR() });
  } catch (error: any) {
    console.error("Redeem preparation failed:", error);
    res.status(500).json({ error: error.message || "Redeem preparation failed" });
  }
};

export const prepareTrustlineTx = async (req: Request, res: Response) => {
  const { supplierPublicKey } = req.body;

  try {
    const asset = getLoyaltyAsset();
    const account = await server.loadAccount(supplierPublicKey);
    
    const transaction = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: config.networkPassphrase,
    })
      .addOperation(
        StellarSdk.Operation.changeTrust({
          asset: asset,
        })
      )
      .setTimeout(180)
      .build();

    res.json({ xdr: transaction.toXDR() });
  } catch (error: any) {
    console.error("Trustline preparation failed:", error);
    res.status(500).json({ error: error.message || "Trustline preparation failed" });
  }
};
