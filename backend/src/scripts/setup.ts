import * as StellarSdk from "@stellar/stellar-sdk";
import fs from "fs";

async function setup() {
  console.log("Setting up Testnet accounts...");

  const accounts: { name: string; keypair: StellarSdk.Keypair }[] = [
    { name: "BUYER", keypair: StellarSdk.Keypair.random() },
    { name: "SUPPLIER_1", keypair: StellarSdk.Keypair.random() },
    { name: "SUPPLIER_2", keypair: StellarSdk.Keypair.random() },
    { name: "SUPPLIER_3", keypair: StellarSdk.Keypair.random() },
    { name: "SUPPLIER_4", keypair: StellarSdk.Keypair.random() },
    { name: "SUPPLIER_5", keypair: StellarSdk.Keypair.random() },
  ];

  const envLines: string[] = ["STELLAR_NETWORK=testnet", "PORT=3002"];

  for (const account of accounts) {
    console.log(`Funding ${account.name}: ${account.keypair.publicKey()}`);
    try {
      const response = await fetch(
        `https://friendbot.stellar.org?addr=${account.keypair.publicKey()}`
      );
      if (!response.ok) {
        throw new Error(`Friendbot returned ${response.status}`);
      }
      console.log(`Successfully funded ${account.name}`);
      envLines.push(`${account.name}_SECRET=${account.keypair.secret()}`);
      envLines.push(`${account.name}_PUBLIC=${account.keypair.publicKey()}`);
    } catch (e) {
      console.error(`Failed to fund ${account.name}:`, e);
    }
  }

  const envPath = "./.env";
  fs.writeFileSync(envPath, envLines.join("\n"));
  console.log(`\nAccount details saved to ${envPath}`);
  console.log("Next: run 'npm run seed' to create trustlines and issue sample SUPPLY tokens.");
}

setup().catch(console.error);
