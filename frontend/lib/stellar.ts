import * as StellarSdk from "@stellar/stellar-sdk";

export const NETWORK_PASSPHRASE = StellarSdk.Networks.TESTNET;
export const HORIZON_URL = "https://horizon-testnet.stellar.org";
export const ASSET_CODE = "SUPPLY";

export const server = new StellarSdk.Horizon.Server(HORIZON_URL);

export const getAsset = (issuer: string) => {
  return new StellarSdk.Asset(ASSET_CODE, issuer);
};

export const fetchBalances = async (publicKey: string) => {
  try {
    const account = await server.loadAccount(publicKey);
    return account.balances;
  } catch (error) {
    console.error("Error fetching balances:", error);
    return [];
  }
};

export interface SupplyTransaction {
  id: string;
  type: "RECEIVED" | "SENT";
  amount: string;
  counterparty: string;
  date: string;
  hash: string;
}

export const fetchSupplyTransactions = async (
  publicKey: string,
  limit = 10
): Promise<SupplyTransaction[]> => {
  try {
    const payments = await server
      .payments()
      .forAccount(publicKey)
      .order("desc")
      .limit(50)
      .call();

    return payments.records
      .filter(
        (p) =>
          p.type === "payment" &&
          "asset_code" in p &&
          p.asset_code === ASSET_CODE
      )
      .slice(0, limit)
      .map((p) => {
        const payment = p as StellarSdk.Horizon.ServerApi.PaymentOperationRecord;
        const received = payment.to === publicKey;
        return {
          id: payment.id,
          type: received ? "RECEIVED" : "SENT",
          amount: payment.amount,
          counterparty: received ? payment.from : payment.to,
          date: new Date(payment.created_at).toLocaleDateString(),
          hash: payment.transaction_hash,
        };
      });
  } catch (error) {
    console.error("Error fetching transactions:", error);
    return [];
  }
};
