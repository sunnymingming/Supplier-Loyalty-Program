import * as StellarSdk from "@stellar/stellar-sdk";
import dotenv from "dotenv";
import { getData, writeData } from "../lib/dataService";
import { server, config, getBuyerKeypair, getLoyaltyAsset } from "../lib/stellar";

dotenv.config();

const SUPPLIER_SEEDS: Record<string, { trustline: boolean; initialReward: string }> = {
  "1": { trustline: true, initialReward: "450" },
  "2": { trustline: true, initialReward: "280" },
  "3": { trustline: true, initialReward: "120" },
  "4": { trustline: true, initialReward: "310" },
  "5": { trustline: true, initialReward: "75" },
};

async function ensureTrustline(supplierSecret: string) {
  const supplierKeypair = StellarSdk.Keypair.fromSecret(supplierSecret);
  const asset = getLoyaltyAsset();
  const account = await server.loadAccount(supplierKeypair.publicKey());

  const hasTrustline = account.balances.some(
    (b: { asset_code?: string; asset_issuer?: string }) =>
      b.asset_code === asset.getCode() && b.asset_issuer === asset.getIssuer()
  );

  if (hasTrustline) {
    console.log(`  Trustline already exists for ${supplierKeypair.publicKey()}`);
    return;
  }

  const transaction = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(StellarSdk.Operation.changeTrust({ asset }))
    .setTimeout(180)
    .build();

  transaction.sign(supplierKeypair);
  await server.submitTransaction(transaction);
  console.log(`  Trustline created for ${supplierKeypair.publicKey()}`);
}

async function issueReward(supplierPublicKey: string, amount: string) {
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
  const result = await server.submitTransaction(transaction);
  console.log(`  Issued ${amount} SUPPLY → ${supplierPublicKey.slice(0, 8)}... (${result.hash})`);
}

async function seed() {
  console.log("Seeding Supplier Loyalty Program data...\n");

  const data = getData();
  const buyerKeypair = getBuyerKeypair();
  console.log(`Buyer issuer: ${buyerKeypair.publicKey()}\n`);

  for (const supplier of data.suppliers) {
    const id = supplier.id as string;
    const secret = process.env[`SUPPLIER_${id}_SECRET`];
    const publicKey = process.env[`SUPPLIER_${id}_PUBLIC`];
    const seedConfig = SUPPLIER_SEEDS[id];

    if (!secret || !publicKey) {
      console.log(`Skipping supplier ${id} (${supplier.name}): no credentials in .env`);
      console.log(`  Run 'npm run setup' to generate SUPPLIER_${id}_* keys.\n`);
      continue;
    }

    console.log(`Supplier ${id}: ${supplier.name}`);

    if (seedConfig?.trustline) {
      try {
        await ensureTrustline(secret);
      } catch (e) {
        console.error(`  Trustline failed:`, (e as Error).message);
      }
    }

    if (seedConfig?.initialReward) {
      try {
        const account = await server.loadAccount(publicKey);
        const existing = account.balances.find(
          (b: { asset_code?: string }) => b.asset_code === "SUPPLY"
        );
        if (existing && parseFloat(existing.balance) > 0) {
          console.log(`  Already holds ${existing.balance} SUPPLY, skipping issuance`);
        } else {
          await issueReward(publicKey, seedConfig.initialReward);
        }
      } catch (e) {
        console.error(`  Reward issuance failed:`, (e as Error).message);
      }
    }

    console.log("");
  }

  writeData(data);
  console.log("Seed complete. Sample data is in data.json; on-chain balances updated where possible.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
