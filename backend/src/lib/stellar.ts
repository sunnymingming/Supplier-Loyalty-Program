import * as StellarSdk from "@stellar/stellar-sdk";
import dotenv from "dotenv";

dotenv.config();

const NETWORK = process.env.STELLAR_NETWORK || "testnet";

export const config = {
  testnet: {
    horizonUrl: "https://horizon-testnet.stellar.org",
    rpcUrl: "https://soroban-testnet.stellar.org",
    networkPassphrase: StellarSdk.Networks.TESTNET,
    friendbotUrl: "https://friendbot.stellar.org",
  },
  public: {
    horizonUrl: "https://horizon.stellar.org",
    rpcUrl: process.env.STELLAR_RPC_URL || "",
    networkPassphrase: StellarSdk.Networks.PUBLIC,
    friendbotUrl: null,
  },
}[NETWORK]!;

export const server = new StellarSdk.Horizon.Server(config.horizonUrl);

export const ASSET_CODE = "SUPPLY";
export const BUYER_SECRET = process.env.BUYER_SECRET || "";

export const getBuyerKeypair = () => {
  if (!BUYER_SECRET) throw new Error("BUYER_SECRET not set in environment");
  return StellarSdk.Keypair.fromSecret(BUYER_SECRET);
};

export const getLoyaltyAsset = () => {
  return new StellarSdk.Asset(ASSET_CODE, getBuyerKeypair().publicKey());
};

