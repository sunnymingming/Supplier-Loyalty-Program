import type { Request, Response } from "express";
import { server, ASSET_CODE } from "../lib/stellar";
import { getData } from "../lib/dataService";
import dotenv from "dotenv";

dotenv.config();

const HORIZON_TIMEOUT_MS = 4000;

async function withTimeout<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), HORIZON_TIMEOUT_MS)),
  ]);
}

async function fetchLiveBalance(publicKey: string): Promise<string | null> {
  if (!publicKey) return null;
  try {
    const account = await server.loadAccount(publicKey);
    const supplyBalance = account.balances.find(
      (b: { asset_code?: string }) => b.asset_code === ASSET_CODE
    );
    if (!supplyBalance || parseFloat(supplyBalance.balance) <= 0) {
      return null;
    }
    return supplyBalance.balance;
  } catch {
    return null;
  }
}

function findSupplierByAddress(address: string) {
  const data = getData();
  const match = data.suppliers.find((s: { id: string }) => {
    const envKey = process.env[`SUPPLIER_${s.id}_PUBLIC`];
    return envKey === address;
  });

  if (!match) return null;

  const { balance: _seedBalance, ...profile } = match as Record<string, unknown>;
  return profile;
}

export const getSupplierProfile = async (req: Request, res: Response) => {
  try {
    const address = (req.query.address as string) || "";
    if (!address) {
      res.status(400).json({ error: "Address is required" });
      return;
    }

    const profile = findSupplierByAddress(address);
    const liveBalance = await withTimeout(fetchLiveBalance(address), null);

    res.json({
      linked: profile !== null,
      profile,
      liveBalance,
    });
  } catch (error) {
    console.error("Error fetching supplier profile:", error);
    res.status(500).json({ error: "Failed to fetch supplier profile" });
  }
};

export const getSuppliers = async (req: Request, res: Response) => {
  try {
    const data = getData();
    const baseSuppliers = data.suppliers;

    const enrichedSuppliers = await Promise.all(
      baseSuppliers.map(async (s: Record<string, unknown>) => {
        const { balance: seedBalance, ...supplier } = s;
        const publicKey = (process.env[`SUPPLIER_${s.id}_PUBLIC`] as string) || "";
        const fallbackBalance = (seedBalance as string) || "0";

        const liveBalance = publicKey
          ? await withTimeout(fetchLiveBalance(publicKey), null)
          : null;

        return {
          ...supplier,
          publicKey,
          balance: liveBalance ?? fallbackBalance,
        };
      })
    );

    res.json(enrichedSuppliers);
  } catch (error) {
    console.error("Error fetching suppliers:", error);
    res.status(500).json({ error: "Failed to fetch suppliers" });
  }
};
