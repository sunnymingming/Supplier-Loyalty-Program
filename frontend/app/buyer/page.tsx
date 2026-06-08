"use client";

import { Award, ShieldCheck, TrendingUp, Users, LayoutDashboard, RefreshCcw, AlertCircle } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import AnalyticsView from "@/components/buyer/AnalyticsView";
import { apiFetch } from "@/lib/api";

interface Supplier {
  id: string;
  name: string;
  publicKey: string;
  performance: number;
  onTimeDelivery: string;
  balance: string;
  qualityRating?: number;
  status?: string;
  category?: string;
  loyaltyTier?: string;
}

export default function BuyerDashboard() {
  const [activeTab, setActiveTab] = useState<"suppliers" | "analytics">("suppliers");
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rewarding, setRewarding] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [suppData, analData, trendData] = await Promise.all([
        apiFetch<Supplier[]>("/api/suppliers"),
        apiFetch<any>("/api/analytics/summary"),
        apiFetch<any[]>("/api/analytics/trends"),
      ]);

      if (!Array.isArray(suppData)) {
        throw new Error("Invalid supplier data received from server");
      }

      setSuppliers(suppData);
      setAnalytics(analData);
      setTrends(Array.isArray(trendData) ? trendData : []);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to load data";
      setError(message);
      console.error("Fetch error:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleReward = async (supplierPublicKey: string, amount: number) => {
    if (!supplierPublicKey) {
      alert("This supplier has no Stellar account configured. Run 'npm run setup' and 'npm run seed' in the backend.");
      return;
    }

    setRewarding(supplierPublicKey);
    try {
      const result = await apiFetch<{ success?: boolean; hash?: string; error?: string }>(
        "/api/reward/prepare",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ supplierPublicKey, amount }),
        }
      );
      if (result.success) {
        alert(`Reward successful! Hash: ${result.hash}`);
        fetchData();
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : "Failed to send reward");
    } finally {
      setRewarding(null);
    }
  };

  const formatPublicKey = (key: string) => {
    if (!key) return "No account linked";
    return `${key.slice(0, 12)}...${key.slice(-12)}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-72 bg-white border-r border-slate-200 p-8 flex flex-col fixed h-full">
        <div className="flex items-center gap-3 mb-12">
          <div className="bg-blue-600 p-2.5 rounded-xl">
            <ShieldCheck className="text-white w-6 h-6" />
          </div>
          <span className="font-black text-2xl text-slate-900 tracking-tight">LoyaltyAdmin</span>
        </div>

        <nav className="space-y-2 flex-1">
          <button
            onClick={() => setActiveTab("suppliers")}
            className={`w-full flex items-center gap-3 p-4 rounded-xl font-bold transition-all ${activeTab === "suppliers" ? "bg-blue-600 text-white shadow-lg shadow-blue-100" : "text-slate-500 hover:bg-slate-50"}`}
          >
            <Users className="w-5 h-5" /> Suppliers
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            className={`w-full flex items-center gap-3 p-4 rounded-xl font-bold transition-all ${activeTab === "analytics" ? "bg-blue-600 text-white shadow-lg shadow-blue-100" : "text-slate-500 hover:bg-slate-50"}`}
          >
            <LayoutDashboard className="w-5 h-5" /> Analytics
          </button>
        </nav>

        <div className="pt-8 border-t border-slate-100">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Network Status</p>
          <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 p-3 rounded-lg">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-xs font-bold">Stellar Testnet Connected</span>
          </div>
        </div>
      </aside>

      <main className="flex-1 ml-72 p-12">
        <header className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">
              {activeTab === "suppliers" ? "Supplier Management" : "Performance Analytics"}
            </h1>
            <p className="text-slate-500 font-medium mt-1">
              {activeTab === "suppliers"
                ? "Track performance and reward excellence across your supply chain."
                : "Real-time insights into token economy and supplier growth."}
            </p>
          </div>

          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-50 group font-bold text-slate-700"
          >
            <RefreshCcw className={`w-5 h-5 text-slate-600 ${loading ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}`} />
            Load Data
          </button>
        </header>

        {error && (
          <div className="mb-8 flex items-start gap-3 bg-red-50 border border-red-200 text-red-800 p-5 rounded-2xl">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Unable to load data</p>
              <p className="text-sm mt-1">{error}</p>
              <p className="text-sm mt-2 text-red-600">
                Make sure the backend is running on port 3002: <code className="bg-red-100 px-1 rounded">cd backend && npm run dev</code>
              </p>
            </div>
          </div>
        )}

        {loading && suppliers.length === 0 && !error ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="font-bold text-slate-400">Loading your data...</p>
          </div>
        ) : !error && suppliers.length === 0 ? (
          <div className="text-center py-32">
            <p className="font-bold text-slate-400 text-lg">No suppliers found.</p>
            <p className="text-slate-500 mt-2">Run <code className="bg-slate-100 px-2 py-1 rounded">npm run seed</code> in the backend to populate sample data.</p>
          </div>
        ) : !error ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            {activeTab === "suppliers" ? (
              <div className="grid gap-6">
                {suppliers.map((supplier) => (
                  <div
                    key={supplier.id}
                    className="group bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between transition-all hover:shadow-xl hover:border-blue-200"
                  >
                    <div className="flex items-center gap-6">
                      <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center font-black text-slate-300 text-2xl group-hover:bg-blue-50 group-hover:text-blue-200 transition-colors">
                        {supplier.name.charAt(0)}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-black text-xl text-slate-900">{supplier.name}</h3>
                          {supplier.loyaltyTier && (
                            <span className="text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-600 px-2 py-1 rounded-full">
                              {supplier.loyaltyTier}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-400 font-mono tracking-tighter bg-slate-50 px-2 py-1 rounded">
                            {formatPublicKey(supplier.publicKey)}
                          </span>
                          {supplier.category && (
                            <span className="text-xs font-medium text-slate-500">{supplier.category}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-12">
                      <div className="text-center">
                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">Performance</p>
                        <p className={`text-2xl font-black ${supplier.performance >= 90 ? "text-blue-600" : "text-orange-500"}`}>
                          {supplier.performance}%
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">On-Time</p>
                        <p className="text-2xl font-black text-slate-800">{supplier.onTimeDelivery}</p>
                      </div>
                      {supplier.qualityRating !== undefined && (
                        <div className="text-center">
                          <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">Quality</p>
                          <p className="text-2xl font-black text-amber-600">{supplier.qualityRating}/5</p>
                        </div>
                      )}
                      <div className="text-center">
                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">Tokens Held</p>
                        <p className="text-2xl font-black text-emerald-600">
                          {supplier.balance} <span className="text-xs opacity-50">SUPPLY</span>
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleReward(supplier.publicKey, 10)}
                      disabled={rewarding === supplier.publicKey || !supplier.publicKey}
                      className="bg-slate-900 hover:bg-blue-600 text-white px-8 py-4 rounded-xl font-black transition-all disabled:bg-slate-200 flex items-center gap-3 shadow-lg shadow-slate-100 hover:shadow-blue-100"
                    >
                      <Award className="w-5 h-5" />
                      {rewarding === supplier.publicKey ? "Processing..." : "Issue 10 SUPPLY"}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <AnalyticsView summary={analytics} trends={trends} />
            )}
          </div>
        ) : null}
      </main>
    </div>
  );
}
