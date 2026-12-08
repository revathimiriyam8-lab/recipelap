import React, { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import type { ChartConfiguration, ChartType } from 'chart.js';

export const CHART_COLORS = {
  emerald: '#146C53',
  emeraldLight: '#1D8A6B',
  emeraldFill: 'rgba(20, 108, 83, 0.14)',
  purple: '#6B5B8C',
  purpleLight: '#8B79AD',
  purpleFill: 'rgba(107, 91, 140, 0.14)',
  charcoal: '#2A2D30',
  charcoalFill: 'rgba(42, 45, 48, 0.12)',
  amber: '#B4691E',
  amberFill: 'rgba(180, 105, 30, 0.14)',
  crimson: '#B83838',
  slateWarm: '#7C7467',
  grid: '#ECE6DA',
  tick: '#5F6368',
  series: ['#146C53', '#6B5B8C', '#2A2D30', '#B4691E', '#3A8E76', '#9584B5', '#7C7467', '#4B5563'],
};

interface ChartCanvasProps {
  config: ChartConfiguration<ChartType>;
  height?: number;
  className?: string;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

export const ChartCanvas: React.FC<ChartCanvasProps> = ({
  config,
  height = 290,
  className = '',
  onCanvasReady,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);
  const [chartError, setChartError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    try {
      setChartError(null);
      const baseOptions = {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 220 },
        interaction: {
          mode: 'index' as const,
          intersect: false,
        },
        plugins: {
          legend: {
            position: 'top' as const,
            align: 'end' as const,
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              pointStyle: 'rectRounded',
              color: '#4B4E52',
              font: {
                family: '"DM Sans", sans-serif',
                size: 12,
                weight: 500,
              },
              padding: 14,
            },
          },
          tooltip: {
            backgroundColor: '#1E2022',
            titleColor: '#FAF8F3',
            bodyColor: '#E5DEC9',
            borderColor: '#3A3E42',
            borderWidth: 1,
            padding: 10,
            cornerRadius: 6,
            titleFont: { family: '"Plus Jakarta Sans", sans-serif', size: 12, weight: 600 },
            bodyFont: { family: '"IBM Plex Mono", monospace', size: 11 },
          },
        },
      };

      const mergedConfig: ChartConfiguration<ChartType> = {
        ...config,
        options: {
          ...baseOptions,
          ...config.options,
          plugins: {
            ...baseOptions.plugins,
            ...(config.options?.plugins || {}),
            legend: {
              ...baseOptions.plugins.legend,
              ...(config.options?.plugins?.legend || {}),
            },
            tooltip: {
              ...baseOptions.plugins.tooltip,
              ...(config.options?.plugins?.tooltip || {}),
            },
          },
        },
      };

      chartInstanceRef.current = new Chart(canvas, mergedConfig);
      if (onCanvasReady) onCanvasReady(canvas);
    } catch (err) {
      setChartError(err instanceof Error ? err.message : 'Unable to render chart.');
    }

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
      if (onCanvasReady) onCanvasReady(null);
    };
  }, [config, onCanvasReady]);

  if (chartError) {
    return (
      <div
        className={`w-full flex items-center justify-center bg-[#FAF8F3] border border-[#DFD7C8] text-xs text-[#72767A] ${className}`}
        style={{ height: `${height}px` }}
      >
        Chart unavailable: {chartError}
      </div>
    );
  }

  return (
    <div className={`relative w-full ${className}`} style={{ height: `${height}px` }}>
      <canvas ref={canvasRef} />
    </div>
  );
};
