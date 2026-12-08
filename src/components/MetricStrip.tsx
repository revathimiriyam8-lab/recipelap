import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

export interface KpiItem {
  label: string;
  value: string;
  context?: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  tone?: 'emerald' | 'purple' | 'charcoal' | 'amber' | 'crimson';
}

interface MetricStripProps {
  items: KpiItem[];
  columns?: 3 | 4 | 5;
}

export const MetricStrip: React.FC<MetricStripProps> = ({ items, columns = 4 }) => {
  const gridClass =
    columns === 5
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
      : columns === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className={`grid ${gridClass} bg-white border border-[#DFD7C8] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#EAE3D5]`}>
      {items.map((item) => {
        const trendColor =
          item.trend === 'up'
            ? 'text-[#146C53]'
            : item.trend === 'down'
              ? 'text-[#B83838]'
              : 'text-[#72767A]';

        const accentBar =
          item.tone === 'emerald'
            ? 'text-[#146C53]'
            : item.tone === 'purple'
              ? 'text-[#6B5B8C]'
              : item.tone === 'amber'
                ? 'text-[#B4691E]'
                : item.tone === 'crimson'
                  ? 'text-[#B83838]'
                  : 'text-[#1E2022]';

        return (
          <div key={item.label} className="p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5F6368] tracking-normal">{item.label}</span>
              {item.delta && (
                <span className={`inline-flex items-center gap-0.5 text-xs font-mono font-medium tabular-nums ${trendColor}`}>
                  {item.trend === 'up' && <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />}
                  {item.trend === 'down' && <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />}
                  {(!item.trend || item.trend === 'neutral') && <Minus className="w-3 h-3" aria-hidden="true" />}
                  {item.delta}
                </span>
              )}
            </div>
            <div className={`text-2xl font-semibold font-mono tabular-nums tracking-tight ${accentBar}`}>
              {item.value}
            </div>
            {item.context && <p className="text-xs text-[#72767A] truncate">{item.context}</p>}
          </div>
        );
      })}
    </div>
  );
};
