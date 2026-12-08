import React, { useMemo, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';
import {
  computeCustomerAnalytics,
  CustomerSegmentName,
  formatCurrency,
  formatNumber,
} from '../engine/analytics';
import { Dataset } from '../types/bizmetrics';
import { CHART_COLORS, ChartCanvas } from '../components/ChartCanvas';
import { KpiItem, MetricStrip } from '../components/MetricStrip';
import { DataTable, TableColumn } from '../components/DataTable';

interface CustomerAnalyticsModuleProps {
  dataset: Dataset;
}

export const CustomerAnalyticsModule: React.FC<CustomerAnalyticsModuleProps> = ({ dataset }) => {
  const [selectedSegment, setSelectedSegment] = useState<'ALL' | CustomerSegmentName>('ALL');

  const cust = useMemo(() => computeCustomerAnalytics(dataset), [dataset]);

  const filteredCustomers = useMemo(() => {
    if (selectedSegment === 'ALL') return cust.topCustomers;
    return cust.topCustomers.filter((c) => c.segment === selectedSegment);
  }, [cust.topCustomers, selectedSegment]);

  const kpis: KpiItem[] = [
    {
      label: 'Active Accounts',
      value: formatNumber(cust.totalCustomers),
      context: `${formatNumber(cust.repeatCustomers)} repeat buyers`,
      tone: 'charcoal',
    },
    {
      label: 'Repeat Purchase Rate',
      value: `${cust.repeatRatePct.toFixed(1)}%`,
      context: 'Accounts with 2+ orders',
      tone: 'emerald',
    },
    {
      label: 'Avg Order Frequency',
      value: `${cust.avgFrequency.toFixed(1)}×`,
      context: 'Orders per customer account',
      tone: 'purple',
    },
    {
      label: 'Estimated 3-Yr CLV',
      value: formatCurrency(cust.avgClv, true),
      context: 'Empirical frequency × AOV × retention',
      tone: 'emerald',
    },
  ];

  const segmentConfig = useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: cust.segments.map((s) => s.segment),
        datasets: [
          {
            label: 'Segment Revenue',
            data: cust.segments.map((s) => Math.round(s.revenue)),
            backgroundColor: [
              CHART_COLORS.emerald,
              CHART_COLORS.emeraldLight,
              CHART_COLORS.purple,
              CHART_COLORS.amber,
              CHART_COLORS.slateWarm,
            ],
            borderRadius: 4,
            maxBarThickness: 48,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => formatCurrency(Number(v), true) },
          },
        },
      },
    }),
    [cust.segments]
  );

  const frequencyConfig = useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: cust.frequencyBuckets.map((b) => b.label),
        datasets: [
          {
            label: 'Customers',
            data: cust.frequencyBuckets.map((b) => b.count),
            backgroundColor: CHART_COLORS.purple,
            borderRadius: 4,
            maxBarThickness: 44,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, precision: 0 },
          },
        },
      },
    }),
    [cust.frequencyBuckets]
  );

  const trendConfig = useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: cust.monthlyTrends.map((t) => t.label),
        datasets: [
          {
            label: 'Returning Customers',
            data: cust.monthlyTrends.map((t) => t.returningCustomers),
            backgroundColor: CHART_COLORS.emerald,
            borderRadius: 2,
          },
          {
            label: 'New Customers',
            data: cust.monthlyTrends.map((t) => t.newCustomers),
            backgroundColor: CHART_COLORS.purpleLight,
            borderRadius: 2,
          },
        ],
      },
      options: {
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: { color: CHART_COLORS.tick, maxRotation: 0 } },
          y: { stacked: true, grid: { color: CHART_COLORS.grid }, ticks: { color: CHART_COLORS.tick, precision: 0 } },
        },
      },
    }),
    [cust.monthlyTrends]
  );

  const retentionConfig = useMemo<ChartConfiguration<'line'>>(
    () => ({
      type: 'line',
      data: {
        labels: cust.retentionCurve.map((r) => `Month +${r.monthsSinceFirst}`),
        datasets: [
          {
            label: 'Active Cohort %',
            data: cust.retentionCurve.map((r) => Number(r.activePct.toFixed(1))),
            borderColor: CHART_COLORS.purple,
            backgroundColor: CHART_COLORS.purpleFill,
            fill: true,
            tension: 0.25,
            borderWidth: 2,
          },
        ],
      },
      options: {
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
          y: {
            min: 0,
            max: 100,
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => `${v}%` },
          },
        },
      },
    }),
    [cust.retentionCurve]
  );

  const columns: TableColumn<Record<string, unknown>>[] = [
    { key: 'customer', label: 'Customer Account' },
    { key: 'segment', label: 'RFM Segment' },
    { key: 'orders', label: 'Orders', numeric: true, render: (r) => formatNumber(Number(r.orders)) },
    { key: 'totalRevenue', label: 'Total Spend', numeric: true, render: (r) => formatCurrency(Number(r.totalRevenue)) },
    { key: 'avgOrderValue', label: 'Avg Order', numeric: true, render: (r) => formatCurrency(Number(r.avgOrderValue)) },
    { key: 'recencyMonths', label: 'Recency (Mo)', numeric: true, render: (r) => `${Number(r.recencyMonths)} mo` },
    {
      key: 'estimatedClv',
      label: 'Est. 3-Yr CLV',
      numeric: true,
      render: (r) => <span className="text-[#146C53] font-medium">{formatCurrency(Number(r.estimatedClv))}</span>,
    },
  ];

  if (!cust.hasCustomerColumn) {
    return (
      <div className="bg-white border border-[#DFD7C8] rounded-lg p-10 text-center space-y-2">
        <h2 className="text-lg font-semibold text-[#1E2022]">Customer Column Required</h2>
        <p className="text-sm text-[#5F6368] max-w-md mx-auto">
          Map a customer or account column in Data Import to compute RFM segmentation, purchase frequency, retention cohorts, and CLV estimates.
        </p>
      </div>
    );
  }

  const SEGMENTS: Array<'ALL' | CustomerSegmentName> = [
    'ALL',
    'Champions',
    'Loyal Accounts',
    'Growth Potential',
    'At Risk',
    'Dormant',
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#1E2022] tracking-tight">Customer Analytics</h1>
        <p className="text-sm text-[#5F6368] mt-1">
          RFM account segmentation, repeat purchase velocity, cohort retention, and empirical lifetime value estimates.
        </p>
      </div>

      <MetricStrip items={kpis} columns={4} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#1E2022]">Revenue by RFM Segment</h2>
            <p className="text-xs text-[#72767A]">Classified dynamically from recency, order frequency, and spend quartiles</p>
          </div>
          <ChartCanvas config={segmentConfig} height={250} />
        </div>

        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#1E2022]">Purchase Frequency Distribution</h2>
            <p className="text-xs text-[#72767A]">Number of accounts grouped by cumulative order count</p>
          </div>
          <ChartCanvas config={frequencyConfig} height={250} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#1E2022]">Monthly Customer Activity Trends</h2>
            <p className="text-xs text-[#72767A]">First-time buyers vs. returning accounts per period</p>
          </div>
          <ChartCanvas config={trendConfig} height={250} />
        </div>

        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#1E2022]">Cohort Retention Curve</h2>
            <p className="text-xs text-[#72767A]">Percentage of eligible accounts transacting N months after acquisition</p>
          </div>
          <ChartCanvas config={retentionConfig} height={250} />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#1E2022]">Customer Lifetime Value & RFM Directory</h2>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F1ECE1] rounded-md">
            {SEGMENTS.map((seg) => (
              <button
                key={seg}
                type="button"
                onClick={() => setSelectedSegment(seg)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  selectedSegment === seg
                    ? 'bg-white text-[#1E2022] shadow-xs'
                    : 'text-[#5F6368] hover:text-[#1E2022]'
                }`}
              >
                {seg === 'ALL' ? 'All Segments' : seg}
              </button>
            ))}
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={filteredCustomers as unknown as Record<string, unknown>[]}
          pageSize={10}
          searchPlaceholder="Search customer accounts..."
        />
      </div>
    </div>
  );
};
