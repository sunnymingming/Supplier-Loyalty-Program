import { BarChart3, TrendingUp, Users, History, Award, Star } from "lucide-react";

interface AnalyticsSummary {
  totalIssued: string;
  activeSuppliers: number;
  redemptionRate: string;
  avgPerformance: string;
  totalRewardsIssued?: string;
  totalRedeemed?: string;
  qualityBreakdown?: Array<{ tier: string; count: number; avgRating: number }>;
  tokenDistribution?: Array<{ supplier: string; balance: number }>;
  recentTransactions: Array<{
    id: number;
    type: string;
    supplier: string;
    amount: string;
    date: string;
  }>;
  dataSource?: string;
}

interface AnalyticsViewProps {
  summary: AnalyticsSummary | null;
  trends: Array<{ month: string; performance: number; deliveries?: number; tokensIssued?: number }>;
}

export default function AnalyticsView({ summary, trends }: AnalyticsViewProps) {
  if (!summary) return <div className="text-center py-20 text-slate-500 font-medium">Loading analytics...</div>;

  const maxDistribution = Math.max(...(summary.tokenDistribution?.map((t) => t.balance) ?? [1]));

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total SUPPLY Issued"
          value={parseFloat(summary.totalIssued).toLocaleString()}
          icon={<Award className="text-blue-600" />}
          trend={summary.totalRewardsIssued ? `${summary.totalRewardsIssued} lifetime rewards` : "+12% from last month"}
        />
        <MetricCard
          title="Active Suppliers"
          value={summary.activeSuppliers.toString()}
          icon={<Users className="text-emerald-600" />}
          trend={`${summary.activeSuppliers} with token balances`}
        />
        <MetricCard
          title="Redemption Rate"
          value={summary.redemptionRate}
          icon={<TrendingUp className="text-purple-600" />}
          trend={summary.totalRedeemed ? `${summary.totalRedeemed} SUPPLY redeemed` : "Healthy engagement"}
        />
        <MetricCard
          title="Avg. Performance"
          value={summary.avgPerformance}
          icon={<BarChart3 className="text-orange-600" />}
          trend="Up 2% this week"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-8">
            <h3 className="font-bold text-slate-900 text-lg">Performance Trends</h3>
            <select className="text-sm border-none bg-slate-50 rounded-lg p-2 font-medium">
              <option>Last 6 Months</option>
              <option>Last Year</option>
            </select>
          </div>

          {trends.length > 0 ? (
            <div className="h-64 flex items-end justify-between gap-4">
              {trends.map((t, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-4">
                  <div
                    className="w-full bg-blue-100 rounded-t-lg relative group transition-all hover:bg-blue-600 min-h-[8px]"
                    style={{ height: `${t.performance}%` }}
                  >
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      {t.performance}%
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase">{t.month}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-slate-500 py-20">No trend data available.</p>
          )}
        </div>

        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-8">
            <History className="text-slate-400 w-5 h-5" />
            <h3 className="font-bold text-slate-900 text-lg">Recent Activity</h3>
          </div>

          <div className="space-y-6 max-h-64 overflow-y-auto">
            {summary.recentTransactions.length > 0 ? (
              summary.recentTransactions.map((tx) => (
                <div key={tx.id} className="flex items-start gap-4">
                  <div
                    className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${tx.type === "REWARD" ? "bg-blue-500" : "bg-emerald-500"}`}
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {tx.type === "REWARD" ? "Issued" : "Redeemed"} {tx.amount} SUPPLY
                    </p>
                    <p className="text-xs text-slate-500">
                      {tx.supplier} • {tx.date}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500 text-center py-10">No recent activity found.</p>
            )}
          </div>
        </div>
      </div>

      {(summary.qualityBreakdown?.length || summary.tokenDistribution?.length) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {summary.qualityBreakdown && summary.qualityBreakdown.length > 0 && (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <Star className="text-amber-500 w-5 h-5" />
                <h3 className="font-bold text-slate-900 text-lg">Quality by Tier</h3>
              </div>
              <div className="space-y-4">
                {summary.qualityBreakdown.map((item) => (
                  <div key={item.tier} className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{item.tier}</p>
                      <p className="text-xs text-slate-500">{item.count} suppliers</p>
                    </div>
                    <p className="text-lg font-black text-amber-600">{item.avgRating}/5</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {summary.tokenDistribution && summary.tokenDistribution.length > 0 && (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <Award className="text-emerald-600 w-5 h-5" />
                <h3 className="font-bold text-slate-900 text-lg">Token Distribution</h3>
              </div>
              <div className="space-y-4">
                {summary.tokenDistribution.map((item) => (
                  <div key={item.supplier}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-slate-700 truncate mr-2">{item.supplier}</span>
                      <span className="font-black text-emerald-600">{item.balance}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${(item.balance / maxDistribution) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MetricCard({
  title,
  value,
  icon,
  trend,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend: string;
}) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 rounded-xl bg-slate-50">{icon}</div>
        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full uppercase tracking-wider">
          Live
        </span>
      </div>
      <div>
        <p className="text-slate-500 text-sm font-medium mb-1">{title}</p>
        <h4 className="text-2xl font-black text-slate-900 mb-2">{value}</h4>
        <p className="text-xs font-semibold text-slate-400">{trend}</p>
      </div>
    </div>
  );
}
