"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Truck,
  Wallet,
  ArrowUpRight,
  History,
  Zap,
  Award,
  Star,
  ArrowDownLeft,
  ArrowUpRight as ArrowSent,
  CheckCircle2,
  Info,
  Copy,
} from "lucide-react";
import { useWallet } from "@/hooks/useWallet";
import {
  fetchBalances,
  fetchSupplyTransactions,
  ASSET_CODE,
  server,
  NETWORK_PASSPHRASE,
  type SupplyTransaction,
} from "@/lib/stellar";
import { apiFetch } from "@/lib/api";
import * as StellarSdk from "@stellar/stellar-sdk";

interface SupplierProfile {
  id: string;
  name: string;
  performance: number;
  onTimeDelivery: string;
  qualityRating?: number;
  loyaltyTier?: string;
  category?: string;
  status?: string;
}

interface ProfileResponse {
  linked: boolean;
  profile: SupplierProfile | null;
  liveBalance: string | null;
}

type Notice = { type: "success" | "info" | "error"; message: string };

function formatBalance(balance: string) {
  const n = parseFloat(balance);
  if (Number.isNaN(n)) return "0";
  return n % 1 === 0 ? n.toString() : n.toFixed(2);
}

export default function SupplierDashboard() {
  const { address, loading: walletLoading, connect, signTransaction } = useWallet();
  const [balances, setBalances] = useState<StellarSdk.Horizon.HorizonApi.BalanceLine[]>([]);
  const [transactions, setTransactions] = useState<SupplyTransaction[]>([]);
  const [profile, setProfile] = useState<SupplierProfile | null>(null);
  const [linked, setLinked] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const loadData = useCallback(async () => {
    if (!address) return;

    const [b, txs, profileRes] = await Promise.all([
      fetchBalances(address),
      fetchSupplyTransactions(address),
      apiFetch<ProfileResponse>(`/api/supplier/profile?address=${encodeURIComponent(address)}`).catch(
        () => ({ linked: false, profile: null, liveBalance: null })
      ),
    ]);

    setBalances(b);
    setTransactions(txs);
    setLinked(profileRes.linked);
    setProfile(profileRes.profile);
  }, [address]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      await connect();
    } finally {
      setConnecting(false);
    }
  };

  const submitSignedXdr = async (xdr: string) => {
    const signedXdr = await signTransaction(xdr, NETWORK_PASSPHRASE);
    const tx = StellarSdk.TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
    return server.submitTransaction(tx);
  };

  const claimWelcomeReward = async () => {
    if (!address) throw new Error("Wallet not connected");

    const currentBalances = balances.length > 0 ? balances : await fetchBalances(address);
    const trustlineActive = currentBalances.some(
      (b) => "asset_code" in b && b.asset_code === ASSET_CODE
    );
    const currentBalance =
      currentBalances.find((b) => "asset_code" in b && b.asset_code === ASSET_CODE)?.balance || "0";

    if (!trustlineActive) {
      throw new Error("Enable rewards first before claiming the welcome bonus.");
    }

    if (parseFloat(currentBalance) > 0) {
      return {
        success: true,
        alreadyIssued: true,
        balance: currentBalance,
        message: `You already have ${formatBalance(currentBalance)} SUPPLY in your wallet.`,
      };
    }

    const result = await apiFetch<{ success: boolean; hash: string }>("/api/reward/prepare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ supplierPublicKey: address, amount: 10 }),
    });

    if (!result.success) {
      throw new Error("Reward transaction was not accepted by the server.");
    }

    return {
      success: true,
      hash: result.hash,
      amount: "10",
      message: "Welcome bonus of 10 SUPPLY issued to your wallet.",
    };
  };

  const handleClaimWelcome = async () => {
    if (!address) return;
    setProcessing(true);
    setNotice(null);
    try {
      const welcome = await claimWelcomeReward();
      if (welcome.alreadyIssued) {
        setNotice({
          type: "info",
          message: welcome.message || "Welcome bonus was already received.",
        });
      } else {
        setNotice({
          type: "success",
          message: welcome.message || `Welcome bonus of ${welcome.amount || "10"} SUPPLY sent to your wallet.`,
        });
      }
      await loadData();
    } catch (e) {
      console.error(e);
      setNotice({
        type: "error",
        message:
          e instanceof Error
            ? e.message
            : "Failed to claim bonus. Ensure the backend is running (cd backend && npm run dev).",
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleTrustline = async () => {
    if (!address) return;
    setProcessing(true);
    setNotice(null);
    try {
      const { xdr } = await apiFetch<{ xdr: string }>("/api/trustline/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplierPublicKey: address }),
      });
      const result = await submitSignedXdr(xdr);

      setNotice({
        type: "success",
        message: `Rewards enabled! Trustline confirmed on-chain.`,
      });

      await loadData();

      try {
        const welcome = await claimWelcomeReward();
        if (welcome.alreadyIssued) {
          setNotice({
            type: "info",
            message: welcome.message || "Rewards are active. Your existing SUPPLY balance is shown below.",
          });
        } else {
          setNotice({
            type: "success",
            message: welcome.message || `Welcome bonus: ${welcome.amount} SUPPLY sent to your wallet.`,
          });
          await loadData();
        }
      } catch (welcomeError) {
        console.warn("Welcome bonus after trustline:", welcomeError);
      }
    } catch (e) {
      console.error(e);
      setNotice({
        type: "error",
        message: e instanceof Error ? e.message : "Trustline failed",
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleRedeem = async (amount: number) => {
    if (!address) return;
    setProcessing(true);
    setNotice(null);
    try {
      const { xdr } = await apiFetch<{ xdr: string }>("/api/redeem/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplierPublicKey: address, amount }),
      });
      const result = await submitSignedXdr(xdr);
      setNotice({
        type: "success",
        message: `Redeemed ${amount} SUPPLY for priority status.`,
      });
      await loadData();
    } catch (e) {
      console.error(e);
      setNotice({
        type: "error",
        message: e instanceof Error ? e.message : "Redemption failed",
      });
    } finally {
      setProcessing(false);
    }
  };

  const copyAddress = () => {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setNotice({ type: "info", message: "Wallet address copied. Share it with a buyer to receive rewards." });
  };

  const supplyBalance =
    balances.find((b) => "asset_code" in b && b.asset_code === ASSET_CODE)?.balance || "0";

  const hasTrustline = balances.some(
    (b) => "asset_code" in b && b.asset_code === ASSET_CODE
  );

  if (walletLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!address) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="bg-white p-10 rounded-3xl shadow-sm border border-slate-200 text-center max-w-md w-full">
          <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Truck className="text-emerald-600 w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Supplier Portal</h1>
          <p className="text-slate-500 mb-8">
            Connect your wallet to manage your loyalty rewards and redeem priority status.
          </p>
          <button
            onClick={handleConnect}
            disabled={connecting}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Wallet className="w-5 h-5" />
            {connecting ? "Connecting..." : "Connect Wallet"}
          </button>
          <p className="text-xs text-slate-400 mt-4">
            Use the{" "}
            <a href="https://www.freighter.app/" target="_blank" rel="noreferrer" className="text-emerald-600 underline">
              Freighter
            </a>{" "}
            extension on Stellar Testnet. For demo data, import a supplier key from{" "}
            <code className="bg-slate-100 px-1 rounded">backend/.env</code>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 px-8 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Truck className="text-emerald-600 w-6 h-6" />
          <span className="font-bold text-lg">SupplierLink</span>
          {hasTrustline && (
            <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full">
              Rewards Active
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={copyAddress}
            className="text-xs font-mono bg-slate-100 hover:bg-slate-200 px-3 py-1 rounded-full text-slate-600 flex items-center gap-1 transition-colors"
            title="Copy full address"
          >
            {address.slice(0, 6)}...{address.slice(-6)}
            <Copy className="w-3 h-3" />
          </button>
          <button onClick={loadData} className="text-slate-400 hover:text-slate-600" title="Refresh">
            <History className="w-5 h-5" />
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-8 space-y-6">
        {notice && (
          <div
            className={`flex items-start gap-3 p-4 rounded-2xl border ${
              notice.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : notice.type === "error"
                  ? "bg-red-50 border-red-200 text-red-800"
                  : "bg-blue-50 border-blue-200 text-blue-800"
            }`}
          >
            {notice.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
            ) : (
              <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
            )}
            <p className="text-sm font-medium">{notice.message}</p>
          </div>
        )}

        {!linked && (
          <div className="flex items-start gap-3 p-4 rounded-2xl border bg-amber-50 border-amber-200 text-amber-900">
            <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold">Wallet not linked to a buyer supplier record</p>
              <p className="mt-1 text-amber-800">
                The buyer dashboard shows pre-configured demo suppliers. Your Freighter wallet is separate —
                after enabling rewards, you&apos;ll receive a <strong>10 SUPPLY welcome bonus</strong>, and buyers can
                issue more tokens to your address above.
              </p>
            </div>
          </div>
        )}

        {linked && profile && (
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-xl font-black text-slate-900">{profile.name}</h2>
                {profile.loyaltyTier && (
                  <span className="text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-600 px-2 py-1 rounded-full">
                    {profile.loyaltyTier}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-500">{profile.category} • Linked to buyer dashboard</p>
            </div>
            <div className="flex gap-10">
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">Performance</p>
                <p className="text-xl font-black text-blue-600">{profile.performance}%</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">On-Time</p>
                <p className="text-xl font-black text-slate-800">{profile.onTimeDelivery}</p>
              </div>
              {profile.qualityRating !== undefined && (
                <div className="text-center">
                  <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">Quality</p>
                  <p className="text-xl font-black text-amber-600">{profile.qualityRating}/5</p>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 bg-emerald-600 rounded-3xl p-8 text-white shadow-lg shadow-emerald-100 relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-emerald-100 font-medium mb-1">Total Reward Balance</p>
              <h2 className="text-5xl font-black mb-8">
                {formatBalance(supplyBalance)}{" "}
                <span className="text-2xl font-normal opacity-80">{ASSET_CODE}</span>
              </h2>
              <div className="flex flex-wrap gap-4">
                <button
                  onClick={() => handleRedeem(50)}
                  disabled={processing || parseFloat(supplyBalance) < 50 || !hasTrustline}
                  className="bg-white text-emerald-700 px-6 py-3 rounded-xl font-bold hover:bg-emerald-50 transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  <Zap className="w-4 h-4" /> Redeem 50 SUPPLY
                </button>
                {!hasTrustline && (
                  <button
                    onClick={handleTrustline}
                    disabled={processing}
                    className="bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-400 transition-colors border border-emerald-400 disabled:opacity-50"
                  >
                    {processing ? "Processing..." : "Enable Rewards"}
                  </button>
                )}
                {hasTrustline && parseFloat(supplyBalance) < 0.0000001 && (
                  <button
                    onClick={handleClaimWelcome}
                    disabled={processing}
                    className="bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-400 transition-colors border border-emerald-400 disabled:opacity-50"
                  >
                    {processing ? "Claiming..." : "Claim 10 SUPPLY Bonus"}
                  </button>
                )}
              </div>
            </div>
            <ArrowUpRight className="absolute -bottom-4 -right-4 w-48 h-48 opacity-10" />
          </div>

          <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-6">Next Milestones</h3>
            <div className="space-y-6">
              <div className={`flex items-center gap-4 ${parseFloat(supplyBalance) >= 50 ? "opacity-100" : ""}`}>
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Award className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">50 SUPPLY</p>
                  <p className="text-xs text-slate-500">Redeem for Priority Shipment</p>
                </div>
              </div>
              <div className="flex items-center gap-4 opacity-50">
                <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Star className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">200 SUPPLY</p>
                  <p className="text-xs text-slate-500">Premium Partner Status</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <History className="text-slate-400 w-5 h-5" />
              <h3 className="font-bold text-slate-900 text-lg">SUPPLY Transaction History</h3>
            </div>
            <button
              onClick={loadData}
              disabled={processing}
              className="text-sm font-bold text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {transactions.length > 0 ? (
            <div className="space-y-4">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        tx.type === "RECEIVED" ? "bg-emerald-100" : "bg-orange-100"
                      }`}
                    >
                      {tx.type === "RECEIVED" ? (
                        <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <ArrowSent className="w-5 h-5 text-orange-600" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">
                        {tx.type === "RECEIVED" ? "Received" : "Sent"} {formatBalance(tx.amount)} {ASSET_CODE}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {tx.type === "RECEIVED" ? "From" : "To"} {tx.counterparty.slice(0, 8)}...
                        {tx.counterparty.slice(-8)} • {tx.date}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 hidden sm:block">
                    {tx.hash.slice(0, 8)}...
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-slate-500 font-medium">No SUPPLY transactions yet.</p>
              <p className="text-sm text-slate-400 mt-2">
                {hasTrustline
                  ? "Click Claim 10 SUPPLY Bonus above, or ask a buyer to issue tokens to your wallet address."
                  : "Click Enable Rewards to activate your wallet and receive a welcome bonus."}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
