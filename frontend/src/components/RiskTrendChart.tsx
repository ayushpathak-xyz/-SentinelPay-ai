import { Activity } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR, formatShortTime } from '../api';
import type { TransactionAnalysis } from '../types';

interface RiskTrendChartProps {
  transactions: TransactionAnalysis[];
}

export function RiskTrendChart({ transactions }: RiskTrendChartProps) {
  // Transactions arrive newest-first; chart displays chronological left-to-right (last 25)
  const chartData = transactions
    .slice(0, 25)
    .reverse()
    .map((tx, idx) => ({
      index: idx + 1,
      id: tx.transaction_id,
      time: formatShortTime(tx.timestamp),
      risk: tx.risk_percentage,
      amount: tx.features.amount,
      status: tx.status,
      scenario: tx.scenario_tag,
    }));

  return (
    <section className="rounded-xl border border-slate-800/90 bg-[#0D1424] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            Real-Time Risk Score Trend (Last 25 Transactions)
          </h2>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            35% 2FA Threshold
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-400" />
            65% Gemini AI SAR Trigger
          </span>
        </div>
      </div>

      <div className="h-52 w-full">
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-800 text-xs text-slate-500">
            Risk trend telemetry will plot as transactions stream in.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="riskScoreGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fill: '#64748b', fontSize: 10 }}
                axisLine={{ stroke: '#1e293b' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={(val) => `${val}%`}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine
                y={65}
                stroke="#ef4444"
                strokeDasharray="4 4"
                strokeOpacity={0.7}
              />
              <ReferenceLine
                y={35}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                strokeOpacity={0.55}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0].payload as (typeof chartData)[number];
                  return (
                    <div className="rounded-lg border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs shadow-xl">
                      <div className="font-mono font-bold text-white">{point.id}</div>
                      <div className="mt-0.5 text-slate-400">
                        {point.time} · {point.scenario.replace('_', ' ')}
                      </div>
                      <div className="mt-1 flex items-center gap-3 font-mono">
                        <span className="text-cyan-300">Risk: {point.risk}%</span>
                        <span className="text-slate-200">{formatINR(point.amount)}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                        Status: {point.status}
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="risk"
                stroke="#38bdf8"
                strokeWidth={2.2}
                fillOpacity={1}
                fill="url(#riskScoreGradient)"
                dot={{ r: 3, fill: '#38bdf8', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#f8fafc', stroke: '#38bdf8', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
