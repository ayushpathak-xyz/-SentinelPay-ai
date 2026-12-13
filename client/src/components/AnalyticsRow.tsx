import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnalyticsSummary } from '../types';

interface AnalyticsRowProps {
  summary: AnalyticsSummary | null;
}

const VECTOR_COLORS = ['#EF4444', '#F59E0B', '#EC4899', '#38BDF8'];

export const AnalyticsRow: React.FC<AnalyticsRowProps> = ({ summary }) => {
  const volumeData = summary?.timeSeriesVolume ?? [];
  const vectorData = summary?.attackVectorBreakdown ?? [];

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Chart 1: Transaction Volume & Blocked Trend */}
      <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Transaction Volume &amp; Blocked Trend
            </h3>
            <p className="text-xs text-slate-400">
              Approved vs. Blocked throughput across 15-minute windows
            </p>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px]">
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Approved
            </span>
            <span className="flex items-center gap-1 text-red-400">
              <span className="h-2 w-2 rounded-full bg-red-400" />
              Blocked
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={volumeData}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="approvedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="blockedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
              <XAxis
                dataKey="label"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#090D16',
                  borderColor: '#1F2937',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#F1F5F9',
                }}
              />
              <Area
                type="monotone"
                dataKey="approved"
                name="Approved"
                stroke="#10B981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#approvedGrad)"
              />
              <Area
                type="monotone"
                dataKey="blocked"
                name="Blocked"
                stroke="#EF4444"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#blockedGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Fraud Breakdown by Attack Vector */}
      <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-4">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-slate-100">
            Fraud Breakdown by Attack Vector
          </h3>
          <p className="text-xs text-slate-400">
            Rule triggers across monitored payment traffic
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={vectorData}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
              <XAxis
                dataKey="label"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(31, 41, 55, 0.4)' }}
                contentStyle={{
                  backgroundColor: '#090D16',
                  borderColor: '#1F2937',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#F1F5F9',
                }}
              />
              <Bar dataKey="count" name="Triggers" radius={[6, 6, 0, 0]}>
                {vectorData.map((entry, idx) => (
                  <Cell
                    key={entry.vector}
                    fill={VECTOR_COLORS[idx % VECTOR_COLORS.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
