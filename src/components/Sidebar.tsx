import React from 'react';
import {
  Activity,
  BookOpen,
  Calculator,
  CalendarDays,
  FileUp,
  LayoutDashboard,
  Package,
  ShoppingBasket,
  X,
} from 'lucide-react';
import { ActiveView } from '../types/kitchen';

interface SidebarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onOpenLanding: () => void;
  shoppingCount: number;
  lowStockCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: ActiveView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

/** Primary navigation sidebar for switching between RecipeLab views. */
export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  onOpenLanding,
  shoppingCount,
  lowStockCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'recipes', label: 'Recipes & Collections', icon: BookOpen },
    { id: 'planner', label: 'Meal Planner', icon: CalendarDays },
    { id: 'shopping', label: 'Shopping List', icon: ShoppingBasket, count: shoppingCount },
    { id: 'ingredients', label: 'Ingredients & Pantry', icon: Package, count: lowStockCount },
    { id: 'calculator', label: 'Recipe Calculator', icon: Calculator },
    { id: 'nutrition', label: 'Nutrition Tracker', icon: Activity },
    { id: 'import-export', label: 'Import & Export', icon: FileUp },
  ];

  const handleSelect = (id: ActiveView) => {
    onNavigate(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#F3EDE2] border-r border-[#E2D9C8] text-[#33261F]">
      <div className="h-16 px-6 flex items-center justify-between border-b border-[#E2D9C8] shrink-0">
        <button
          onClick={() => {
            onOpenLanding();
            onCloseMobile();
          }}
          className="font-display text-2xl font-semibold tracking-tight text-[#33261F] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A6650] rounded"
        >
          RecipeLab
        </button>
        <button
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-2 text-[#59463B] hover:text-[#33261F] rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A6650] ${
                isActive
                  ? 'bg-[#4A6650] text-[#FBF8F3]'
                  : 'text-[#59463B] hover:bg-[#EAE1D2] hover:text-[#33261F]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ml-2 ${
                    isActive ? 'text-[#E8EFE9]' : 'text-[#A3442C]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-6 py-4 border-t border-[#E2D9C8] text-xs text-[#7B675B]">
        <p className="font-medium text-[#59463B]">Local Kitchen Storage</p>
        <p className="mt-0.5">Saved automatically in browser</p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 no-print">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#33261F]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{navContent}</div>
        </div>
      )}
    </>
  );
};
