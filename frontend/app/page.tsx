"use client";

import Link from "next/link";
import { Truck, ShieldCheck, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <div className="max-w-4xl w-full text-center space-y-8">
        <div className="space-y-4">
          <h1 className="text-5xl font-bold text-slate-900 tracking-tight">
            Supplier Loyalty Program
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            A blockchain-based reward system for supply chain excellence. 
            Buyers reward performance. Suppliers gain priority.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mt-12">
          {/* Buyer Card */}
          <Link href="/buyer" className="group">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 hover:border-blue-500 transition-all hover:shadow-md h-full text-left">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-6 group-hover:bg-blue-600 transition-colors">
                <ShieldCheck className="text-blue-600 group-hover:text-white" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">I am a Buyer</h2>
              <p className="text-slate-600 mb-6">
                Manage your suppliers, track performance, and issue loyalty tokens for on-time delivery.
              </p>
              <div className="flex items-center text-blue-600 font-semibold">
                Go to Dashboard <ArrowRight className="ml-2 w-4 h-4" />
              </div>
            </div>
          </Link>

          {/* Supplier Card */}
          <Link href="/supplier" className="group">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 hover:border-emerald-500 transition-all hover:shadow-md h-full text-left">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mb-6 group-hover:bg-emerald-600 transition-colors">
                <Truck className="text-emerald-600 group-hover:text-white" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">I am a Supplier</h2>
              <p className="text-slate-600 mb-6">
                Connect your wallet to view your rewards, check balances, and redeem tokens for priority orders.
              </p>
              <div className="flex items-center text-emerald-600 font-semibold">
                Connect & View <ArrowRight className="ml-2 w-4 h-4" />
              </div>
            </div>
          </Link>
        </div>
        
        <div className="pt-12 text-slate-400 text-sm">
          Powered by Stellar Classic Assets
        </div>
      </div>
    </main>
  );
}
