import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from 'lucide-react';

export interface TableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  numeric?: boolean;
  render?: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
}

interface DataTableProps<T extends Record<string, unknown>> {
  columns: TableColumn<T>[];
  rows: T[];
  pageSize?: number;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  rows,
  pageSize = 10,
  searchable = true,
  searchPlaceholder = 'Filter records...',
  emptyMessage = 'No records match the current selection.',
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      columns.some((col) => {
        const raw = row[col.key];
        if (raw === null || raw === undefined) return false;
        return String(raw).toLowerCase().includes(q);
      })
    );
  }, [rows, query, columns]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    const mult = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va = col?.sortValue ? col.sortValue(a) : a[sortKey];
      const vb = col?.sortValue ? col.sortValue(b) : b[sortKey];
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mult;
      return String(va).localeCompare(String(vb)) * mult;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const slice = sorted.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
    setPage(0);
  };

  return (
    <div className="bg-white border border-[#DFD7C8] rounded-lg overflow-hidden">
      {searchable && (
        <div className="px-4 py-3 border-b border-[#EAE3D5] flex flex-wrap items-center justify-between gap-3 bg-[#FAF8F3]/60">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#72767A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder={searchPlaceholder}
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-[#DFD7C8] rounded-md text-[#1E2022] placeholder:text-[#8E9296] focus:outline-none focus:border-[#146C53]"
            />
          </div>
          <span className="text-xs text-[#72767A] font-mono tabular-nums">
            Showing {sorted.length === 0 ? 0 : safePage * pageSize + 1}–{Math.min((safePage + 1) * pageSize, sorted.length)} of {sorted.length.toLocaleString()}
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#DFD7C8] bg-[#F6F2E9]">
              {columns.map((col) => {
                const active = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    className={`px-4 py-2.5 text-xs font-semibold text-[#4B4E52] whitespace-nowrap select-none cursor-pointer hover:text-[#1E2022] transition-colors ${
                      col.align === 'right' || col.numeric ? 'text-right' : 'text-left'
                    }`}
                    onClick={() => handleSort(col.key)}
                  >
                    <span className={`inline-flex items-center gap-1 ${col.align === 'right' || col.numeric ? 'flex-row-reverse' : ''}`}>
                      {col.label}
                      {active && (sortDir === 'asc' ? <ArrowUp className="w-3 h-3 text-[#146C53]" /> : <ArrowDown className="w-3 h-3 text-[#146C53]" />)}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEAE0]">
            {slice.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-[#72767A]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              slice.map((row, idx) => (
                <tr key={idx} className="hover:bg-[#FAF8F3] transition-colors">
                  {columns.map((col) => {
                    const cellContent = col.render ? col.render(row) : row[col.key] === null || row[col.key] === undefined ? '—' : String(row[col.key]);
                    return (
                      <td
                        key={col.key}
                        className={`px-4 py-2.5 text-sm text-[#1E2022] whitespace-nowrap ${
                          col.align === 'right' || col.numeric ? 'text-right font-mono tabular-nums text-[13px]' : ''
                        }`}
                      >
                        {cellContent}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-4 py-2.5 border-t border-[#EAE3D5] bg-[#FAF8F3]/60 flex items-center justify-between text-xs text-[#5F6368]">
          <span className="font-mono tabular-nums">
            Page {safePage + 1} of {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={safePage === 0}
              className="px-2.5 py-1 border border-[#DFD7C8] bg-white rounded hover:bg-[#F1ECE1] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 text-[#1E2022] transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={safePage >= totalPages - 1}
              className="px-2.5 py-1 border border-[#DFD7C8] bg-white rounded hover:bg-[#F1ECE1] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 text-[#1E2022] transition-colors"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
