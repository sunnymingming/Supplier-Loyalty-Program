import type { Request, Response } from "express";
import { server, getLoyaltyAsset } from "../lib/stellar";
import { getData } from "../lib/dataService";

const HORIZON_TIMEOUT_MS = 4000;

async function fetchHorizonStats(): Promise<{ totalIssued: string; activeSuppliers: number } | null> {
  try {
    const asset = getLoyaltyAsset();
    const assetResponse = await Promise.race([
      server
        .assets()
        .forCode(asset.getCode())
        .forIssuer(asset.getIssuer())
        .call(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Horizon timeout")), HORIZON_TIMEOUT_MS)
      ),
    ]);

    const stats = assetResponse.records[0] as { amount?: string; num_accounts?: number } | undefined;
    if (!stats) return null;

    return {
      totalIssued: stats.amount || "0",
      activeSuppliers: stats.num_accounts || 0,
    };
  } catch {
    return null;
  }
}

function computeFallbackStats(data: ReturnType<typeof getData>) {
  const suppliers = data.suppliers as Array<{ balance?: string }>;
  const totalIssued = suppliers
    .reduce((sum, s) => sum + parseFloat(s.balance || "0"), 0)
    .toString();
  const activeSuppliers = suppliers.filter((s) => parseFloat(s.balance || "0") > 0).length;

  return { totalIssued, activeSuppliers };
}

export const getAnalyticsSummary = async (req: Request, res: Response) => {
  try {
    const data = getData();
    const horizonStats = await fetchHorizonStats();
    const fallbackStats = computeFallbackStats(data);
    const stats = horizonStats ?? fallbackStats;

    const hasLiveData = horizonStats !== null;

    res.json({
      totalIssued: stats.totalIssued,
      activeSuppliers: stats.activeSuppliers,
      redemptionRate: data.analytics.redemptionRate,
      avgPerformance: data.analytics.avgPerformance,
      totalRewardsIssued: data.analytics.totalRewardsIssued,
      totalRedeemed: data.analytics.totalRedeemed,
      qualityBreakdown: data.analytics.qualityBreakdown,
      tokenDistribution: data.analytics.tokenDistribution,
      recentTransactions: data.analytics.recentTransactions,
      dataSource: hasLiveData ? "stellar" : "seed",
    });
  } catch (error) {
    console.error("Analytics fetch failed:", error);
    res.status(500).json({ error: "Failed to fetch analytics summary" });
  }
};

export const getPerformanceTrends = (req: Request, res: Response) => {
  try {
    const data = getData();
    res.json(data.analytics.trends);
  } catch (error) {
    console.error("Trends fetch failed:", error);
    res.status(500).json({ error: "Failed to fetch performance trends" });
  }
};
