import { useState, useEffect, useCallback } from "react";
import { getFreighter, freighterErrorMessage } from "@/lib/freighter";

export function useWallet() {
  const [address, setAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const checkConnection = useCallback(async () => {
    try {
      const freighter = await getFreighter();
      const { isConnected, error: connectError } = await freighter.isConnected();

      if (connectError) {
        console.warn("Freighter connection check:", freighterErrorMessage(connectError));
        return;
      }

      if (!isConnected) return;

      const { isAllowed } = await freighter.isAllowed();
      if (!isAllowed) return;

      const { address: pubKey, error } = await freighter.getAddress();
      if (error) {
        console.warn("Freighter getAddress:", freighterErrorMessage(error));
        return;
      }

      if (pubKey) {
        setAddress(pubKey);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  const connect = async () => {
    try {
      const freighter = await getFreighter();
      const { isConnected, error: connectError } = await freighter.isConnected();

      if (connectError) {
        throw new Error(freighterErrorMessage(connectError));
      }

      if (!isConnected) {
        const install = window.confirm(
          "Freighter wallet extension is not installed. Open the Freighter download page?"
        );
        if (install) {
          window.open("https://www.freighter.app/", "_blank");
        }
        return;
      }

      const { address: pubKey, error } = await freighter.requestAccess();
      if (error) {
        throw new Error(freighterErrorMessage(error));
      }

      if (!pubKey) {
        throw new Error("No wallet address returned from Freighter");
      }

      setAddress(pubKey);
      return pubKey;
    } catch (e) {
      console.error(e);
      const message = e instanceof Error ? e.message : "Connection failed";
      alert(`Connection failed: ${message}`);
    }
  };

  const sign = async (xdr: string, network: string) => {
    const freighter = await getFreighter();
    const { signedTxXdr, error } = await freighter.signTransaction(xdr, {
      networkPassphrase: network,
    });
    if (error) {
      throw new Error(freighterErrorMessage(error));
    }
    return signedTxXdr;
  };

  const disconnect = () => {
    setAddress(null);
  };

  return {
    address,
    loading,
    connect,
    disconnect,
    signTransaction: sign,
  };
}
