/** @module IngredientsPantryView */
import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Minus,
  Plus,
  Search,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react';
import {
  IngredientCategory,
  IngredientLibraryItem,
  MeasurementUnit,
  ShoppingListItem,
} from '../types/kitchen';
import { ALL_UNITS, INGREDIENT_CATEGORIES } from '../utils/units';

/** Props for the ingredient library and pantry inventory manager. */
interface IngredientsPantryViewProps {
  ingredients: IngredientLibraryItem[];
  onUpsertIngredient: (item: IngredientLibraryItem) => void;
  onAdjustStock: (id: string, delta: number) => void;
  onDeleteIngredient: (id: string) => void;
  onAddToShoppingList: (item: Omit<ShoppingListItem, 'id'>) => void;
}

/** Manages pantry stock levels, low-stock alerts, substitutions, and ingredient nutrition. */
export const IngredientsPantryView: React.FC<IngredientsPantryViewProps> = ({
  ingredients,
  onUpsertIngredient,
  onAdjustStock,
  onDeleteIngredient,
  onAddToShoppingList,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | IngredientCategory>('All');
  const [stockFilter, setStockFilter] = useState<'all' | 'low'>('all');
  const [editing, setEditing] = useState<IngredientLibraryItem | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  // Modal state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<IngredientCategory>('Produce');
  const [defaultUnit, setDefaultUnit] = useState<MeasurementUnit>('g');
  const [pantryQuantity, setPantryQuantity] = useState(0);
  const [lowStockThreshold, setLowStockThreshold] = useState(100);
  const [substitutionsText, setSubstitutionsText] = useState('');
  const [gramsPerDefaultUnit, setGramsPerDefaultUnit] = useState(100);
  const [calories, setCalories] = useState(100);
  const [protein, setProtein] = useState(5);
  const [carbs, setCarbs] = useState(10);
  const [fat, setFat] = useState(3);

  const openEditor = (item?: IngredientLibraryItem) => {
    if (item) {
      setEditing(item);
      setName(item.name);
      setCategory(item.category);
      setDefaultUnit(item.defaultUnit);
      setPantryQuantity(item.pantryQuantity);
      setLowStockThreshold(item.lowStockThreshold);
      setSubstitutionsText(item.substitutions.join(', '));
      setGramsPerDefaultUnit(item.gramsPerDefaultUnit ?? 100);
      setCalories(item.nutritionPer100g.calories);
      setProtein(item.nutritionPer100g.protein);
      setCarbs(item.nutritionPer100g.carbs);
      setFat(item.nutritionPer100g.fat);
    } else {
      setEditing(null);
      setName('');
      setCategory('Produce');
      setDefaultUnit('g');
      setPantryQuantity(250);
      setLowStockThreshold(100);
      setSubstitutionsText('');
      setGramsPerDefaultUnit(100);
      setCalories(100);
      setProtein(4);
      setCarbs(15);
      setFat(2);
    }
    setShowEditor(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: IngredientLibraryItem = {
      id: editing?.id ?? `ing-${Date.now()}`,
      name: name.trim(),
      category,
      defaultUnit,
      pantryQuantity: Math.max(0, pantryQuantity),
      lowStockThreshold: Math.max(0, lowStockThreshold),
      substitutions: substitutionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      gramsPerDefaultUnit: Math.max(0.1, gramsPerDefaultUnit),
      densityGPerMl: editing?.densityGPerMl,
      nutritionPer100g: {
        calories: Math.max(0, calories),
        protein: Math.max(0, protein),
        carbs: Math.max(0, carbs),
        fat: Math.max(0, fat),
      },
    };
    onUpsertIngredient(item);
    setShowEditor(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (stockFilter === 'low' && item.pantryQuantity > item.lowStockThreshold) return false;
      if (q) {
        const hay = `${item.name} ${item.category} ${item.substitutions.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ingredients, search, categoryFilter, stockFilter]);

  const lowCount = ingredients.filter((i) => i.pantryQuantity <= i.lowStockThreshold).length;

  const getStepDelta = (unit: MeasurementUnit): number => {
    if (unit === 'g' || unit === 'ml') return 50;
    if (unit === 'kg' || unit === 'l') return 0.5;
    return 1;
  };

  // Render pantry filters, stock table, and add/edit drawer
  return (
    <div className="flex-1 flex flex-col w-full divide-y divide-[#E2D9C8]">
      {/* Header Controls */}
      <section className="w-full bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 bg-[#F3EDE2] rounded-lg">
              <button
                onClick={() => setStockFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                  stockFilter === 'all'
                    ? 'bg-[#FFFFFF] text-[#33261F]'
                    : 'text-[#59463B]'
                }`}
              >
                All Ingredients ({ingredients.length})
              </button>
              <button
                onClick={() => setStockFilter('low')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                  stockFilter === 'low'
                    ? 'bg-[#FFFFFF] text-[#A3442C]'
                    : 'text-[#59463B]'
                }`}
              >
                Low / Out of Stock ({lowCount})
              </button>
            </div>
          </div>

          <button
            onClick={() => openEditor()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Ingredient</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-[#F3EDE2]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7B675B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ingredients or substitutions..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | IngredientCategory)}
            className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
          >
            <option value="All">All categories</option>
            {INGREDIENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Ingredient & Pantry Table */}
      <section className="w-full flex-1 bg-[#FFFFFF] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F3EDE2]/70 border-b border-[#E2D9C8] text-xs font-semibold text-[#59463B]">
                <th className="py-3 px-4">Ingredient</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Pantry Stock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Substitutions</th>
                <th className="py-3 px-4 text-right">Nutrition / 100g</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE2] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#7B675B]">
                    No ingredients match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const isOut = item.pantryQuantity <= 0;
                  const isLow = !isOut && item.pantryQuantity <= item.lowStockThreshold;
                  const delta = getStepDelta(item.defaultUnit);

                  return (
                    <tr key={item.id} className="hover:bg-[#FBF8F3] transition-colors">
                      <td className="py-3 px-4 font-medium text-[#33261F]">{item.name}</td>
                      <td className="py-3 px-4 text-xs text-[#59463B]">{item.category}</td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => onAdjustStock(item.id, -delta)}
                            aria-label={`Decrease ${item.name} stock`}
                            className="p-1 border border-[#E2D9C8] rounded hover:border-[#B9AA92] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-mono text-xs font-semibold tabular-nums min-w-[64px] text-center">
                            {item.pantryQuantity} {item.defaultUnit}
                          </span>
                          <button
                            onClick={() => onAdjustStock(item.id, delta)}
                            aria-label={`Increase ${item.name} stock`}
                            className="p-1 border border-[#E2D9C8] rounded hover:border-[#B9AA92] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A3442C]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Out of stock</span>
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#BF553A]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Low stock</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#38503D]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>In stock</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#59463B] max-w-[220px]">
                        {item.substitutions.length > 0 ? item.substitutions.join(', ') : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#59463B] tabular-nums whitespace-nowrap">
                        {item.nutritionPer100g.calories} kcal · {item.nutritionPer100g.protein}g P
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              const restockQty = Math.max(
                                delta,
                                item.lowStockThreshold * 2 - item.pantryQuantity
                              );
                              onAddToShoppingList({
                                name: item.name,
                                quantity: Math.round(restockQty * 100) / 100,
                                unit: item.defaultUnit,
                                category: item.category,
                                purchased: false,
                                isCustom: false,
                                sourceRecipes: ['Pantry restock'],
                                ingredientId: item.id,
                              });
                              setAddedFeedback(item.id);
                              setTimeout(() => setAddedFeedback(null), 1500);
                            }}
                            title="Add to Shopping List"
                            className="px-2 py-1 text-xs text-[#4A6650] hover:bg-[#E8EFE9] rounded cursor-pointer inline-flex items-center gap-1"
                          >
                            <ShoppingBasket className="w-3.5 h-3.5" />
                            <span>{addedFeedback === item.id ? 'Added' : 'Restock'}</span>
                          </button>
                          <button
                            onClick={() => openEditor(item)}
                            aria-label={`Edit ${item.name}`}
                            className="p-1.5 text-[#59463B] hover:text-[#33261F] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteIngredient(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="p-1.5 text-[#7B675B] hover:text-[#A3442C] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Ingredient Editor Modal */}
      {showEditor && (
        <div className="fixed inset-0 z-50 bg-[#33261F]/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-[#FFFFFF] border border-[#E2D9C8] rounded-xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#33261F]">
                {editing ? 'Edit Ingredient' : 'Add Ingredient to Library'}
              </h3>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="p-1 text-[#7B675B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#59463B] mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#59463B] mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as IngredientCategory)}
                  className="w-full px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
                >
                  {INGREDIENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#59463B] mb-1">
                  Default Unit
                </label>
                <select
                  value={defaultUnit}
                  onChange={(e) => setDefaultUnit(e.target.value as MeasurementUnit)}
                  className="w-full px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
                >
                  {ALL_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#59463B] mb-1">
                  Pantry Quantity ({defaultUnit})
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={pantryQuantity}
                  onChange={(e) => setPantryQuantity(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#59463B] mb-1">
                  Low-Stock Alert Threshold
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#59463B] mb-1">
                  Substitutions (comma-separated)
                </label>
                <input
                  type="text"
                  value={substitutionsText}
                  onChange={(e) => setSubstitutionsText(e.target.value)}
                  placeholder="e.g., Almond Milk, Soy Milk"
                  className="w-full px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
                />
              </div>

              <div className="sm:col-span-2 pt-2 border-t border-[#E2D9C8]">
                <p className="text-xs font-semibold text-[#33261F] mb-2">
                  Nutritional Density (per 100g) &amp; Unit Weight
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div>
                    <label className="block text-[11px] text-[#7B675B]">g / {defaultUnit}</label>
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={gramsPerDefaultUnit}
                      onChange={(e) => setGramsPerDefaultUnit(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#7B675B]">kcal</label>
                    <input
                      type="number"
                      min="0"
                      value={calories}
                      onChange={(e) => setCalories(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#7B675B]">Protein (g)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={protein}
                      onChange={(e) => setProtein(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#7B675B]">Carbs (g)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={carbs}
                      onChange={(e) => setCarbs(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#7B675B]">Fat (g)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={fat}
                      onChange={(e) => setFat(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2D9C8]">
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="px-4 py-2 text-sm border border-[#E2D9C8] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium bg-[#4A6650] text-[#FBF8F3] rounded-lg cursor-pointer"
              >
                Save Ingredient
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
