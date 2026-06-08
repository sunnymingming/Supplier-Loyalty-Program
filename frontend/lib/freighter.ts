type FreighterApi = {
  isConnected: () => Promise<{ isConnected: boolean; error?: { message?: string } }>;
  isAllowed: () => Promise<{ isAllowed: boolean; error?: { message?: string } }>;
  requestAccess: () => Promise<{ address: string; error?: { message?: string } }>;
  getAddress: () => Promise<{ address: string; error?: { message?: string } }>;
  signTransaction: (
    xdr: string,
    opts?: { networkPassphrase?: string; address?: string }
  ) => Promise<{ signedTxXdr: string; error?: { message?: string } }>;
};

let cached: FreighterApi | null = null;

export async function getFreighter(): Promise<FreighterApi> {
  if (typeof window === "undefined") {
    throw new Error("Freighter is only available in the browser");
  }

  if (!cached) {
    const mod = await import("@stellar/freighter-api");
    cached = (mod.default ?? mod) as FreighterApi;
  }

  return cached;
}

export function freighterErrorMessage(error: unknown): string {
  if (!error) return "Unknown Freighter error";
  if (typeof error === "string") return error;
  if (typeof error === "object" && error !== null && "message" in error) {
    return String((error as { message: string }).message);
  }
  return "Freighter request failed";
}
