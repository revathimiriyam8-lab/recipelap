import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  IngredientCategory,
  MeasurementUnit,
  ShoppingListItem,
} from '../types/kitchen';
import {
  ALL_UNITS,
  INGREDIENT_CATEGORIES,
  formatQuantity,
} from '../utils/units';
import { addDays, formatLocalDate, getMondayOfWeek } from '../hooks/useKitchenStore';
import {
  downloadTextFile,
  shoppingListToCsv,
  shoppingListToPlainText,
} from '../utils/io';

/** Props for the aisle-grouped smart shopping list view. */
interface ShoppingListViewProps {
  items: ShoppingListItem[];
  onGenerateFromRange: (
    startDate: string,
    endDate: string,
    deductPantry: boolean
  ) => void;
  onTogglePurchased: (itemId: string, restockPantry: boolean) => void;
  onAddCustomItem: (item: Omit<ShoppingListItem, 'id'>) => void;
  onRemoveItem: (itemId: string) => void;
  onClearPurchased: () => void;
}

/** Interactive shopping list grouped by grocery aisle with pantry restock and exports. */
export const ShoppingListView: React.FC<ShoppingListViewProps> = ({
  items,
  onGenerateFromRange,
  onTogglePurchased,
  onAddCustomItem,
  onRemoveItem,
  onClearPurchased,
}) => {
  const today = new Date();
  const monday = getMondayOfWeek(today);

  const [startDate, setStartDate] = useState(formatLocalDate(monday));
  const [endDate, setEndDate] = useState(formatLocalDate(addDays(monday, 6)));
  const [deductPantry, setDeductPantry] = useState(true);
  const [restockOnPurchase, setRestockOnPurchase] = useState(true);

  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState(1);
  const [customUnit, setCustomUnit] = useState<MeasurementUnit>('whole');
  const [customCategory, setCustomCategory] = useState<IngredientCategory>('Other');

  const groupedItems = useMemo(() => {
    const map = new Map<IngredientCategory, ShoppingListItem[]>();
    for (const cat of INGREDIENT_CATEGORIES) {
      map.set(cat, []);
    }
    for (const item of items) {
      const arr = map.get(item.category) ?? [];
      arr.push(item);
      map.set(item.category, arr);
    }
    return Array.from(map.entries()).filter(([, list]) => list.length > 0);
  }, [items]);

  const remainingCount = items.filter((i) => !i.purchased).length;
  const purchasedCount = items.length - remainingCount;

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onAddCustomItem({
      name: customName.trim(),
      quantity: Math.max(0.1, customQty),
      unit: customUnit,
      category: customCategory,
      purchased: false,
      isCustom: true,
      sourceRecipes: ['Custom item'],
    });
    setCustomName('');
    setCustomQty(1);
  };

  // Render shopping list actions, quick-add form, and grouped items
  return (
    <div className="flex-1 flex flex-col w-full divide-y divide-[#E2D9C8]">
      {/* Generator & Export Controls */}
      <section className="w-full bg-[#FFFFFF] p-5 sm:p-6 space-y-5 no-print">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#33261F]">
              Generate Smart Shopping List from Meal Plans
            </h2>
            <p className="text-sm text-[#59463B]">
              Automatically scales planned servings, combines duplicate ingredients across recipes, and organizes items by grocery aisle.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() =>
                downloadTextFile(
                  'recipelab-shopping-list.txt',
                  shoppingListToPlainText(items),
                  'text/plain'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export TXT</span>
            </button>
            <button
              onClick={() =>
                downloadTextFile(
                  'recipelab-shopping-list.csv',
                  shoppingListToCsv(items),
                  'text/csv'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-4 pt-4 border-t border-[#F3EDE2]">
          <div>
            <label className="block text-xs text-[#7B675B] mb-1">From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs text-[#7B675B] mb-1">To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#33261F] pb-2 cursor-pointer">
            <input
              type="checkbox"
              checked={deductPantry}
              onChange={(e) => setDeductPantry(e.target.checked)}
            />
            <span>Deduct current pantry stock</span>
          </label>

          <button
            onClick={() => onGenerateFromRange(startDate, endDate, deductPantry)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Generate List</span>
          </button>
        </div>
      </section>

      {/* Add Custom Product */}
      <section className="w-full bg-[#FBF8F3] p-5 sm:p-6 no-print">
        <form onSubmit={handleAddCustom} className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-[#59463B] mb-1">
              Add Custom Item
            </label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g., Espresso beans, Paper towels, Sea salt..."
              className="w-full px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#59463B] mb-1">Qty</label>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={customQty}
              onChange={(e) => setCustomQty(Number(e.target.value))}
              className="w-20 px-3 py-2 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#59463B] mb-1">Unit</label>
            <select
              value={customUnit}
              onChange={(e) => setCustomUnit(e.target.value as MeasurementUnit)}
              className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
            >
              {ALL_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#59463B] mb-1">Category</label>
            <select
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value as IngredientCategory)}
              className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
            >
              {INGREDIENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#BF553A] hover:bg-[#A3442C] text-[#FBF8F3] text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Item</span>
          </button>
        </form>
      </section>

      {/* Shopping List Summary & Grouped Items */}
      <section className="w-full flex-1 bg-[#FFFFFF] p-5 sm:p-6 space-y-6 print-card">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2D9C8]">
          <div className="flex items-center gap-4 text-sm">
            <span className="font-mono font-semibold text-[#33261F] tabular-nums">
              {remainingCount} remaining
            </span>
            <span className="text-[#D4C8B4]">·</span>
            <span className="font-mono text-[#7B675B] tabular-nums">
              {purchasedCount} purchased
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 no-print">
            <label className="inline-flex items-center gap-2 text-xs text-[#59463B] cursor-pointer">
              <input
                type="checkbox"
                checked={restockOnPurchase}
                onChange={(e) => setRestockOnPurchase(e.target.checked)}
              />
              <span>Auto-add to Pantry when marked purchased</span>
            </label>
            {purchasedCount > 0 && (
              <button
                onClick={onClearPurchased}
                className="text-xs font-semibold text-[#A3442C] hover:underline cursor-pointer"
              >
                Clear Purchased
              </button>
            )}
          </div>
        </div>

        {groupedItems.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="font-display text-lg font-semibold text-[#33261F]">
              Your shopping list is empty
            </p>
            <p className="text-sm text-[#59463B]">
              Select a date range above and click &ldquo;Generate List&rdquo; to pull ingredients from your Meal Planner.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {groupedItems.map(([category, list]) => (
              <div key={category} className="space-y-3">
                <h3 className="font-display text-base font-semibold text-[#4A6650] pb-2 border-b border-[#E2D9C8]">
                  {category}
                </h3>
                <ul className="divide-y divide-[#F3EDE2]">
                  {list.map((item) => (
                    <li
                      key={item.id}
                      className="py-2.5 flex items-start justify-between gap-3"
                    >
                      <button
                        onClick={() => onTogglePurchased(item.id, restockOnPurchase)}
                        className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded border flex items-center justify-center mt-0.5 shrink-0 ${
                            item.purchased
                              ? 'bg-[#4A6650] border-[#4A6650] text-white'
                              : 'border-[#B9AA92]'
                          }`}
                        >
                          {item.purchased && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className={`min-w-0 ${item.purchased ? 'opacity-50 line-through' : ''}`}>
                          <p className="text-sm font-medium text-[#33261F] truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#7B675B] truncate">
                            {item.sourceRecipes.join(', ')}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            item.purchased ? 'text-[#7B675B] line-through' : 'text-[#33261F]'
                          }`}
                        >
                          {formatQuantity(item.quantity, item.unit)} {item.unit}
                        </span>
                        <button
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="p-1 text-[#7B675B] hover:text-[#A3442C] no-print cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
