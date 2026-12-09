import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { Recipe } from '../types/kitchen';
import { formatQuantity } from '../utils/units';

/** Props for the distraction-free step-by-step cooking mode overlay. */
interface CookingModeViewProps {
  recipe: Recipe;
  initialServings?: number;
  onExit: () => void;
}

/** Active kitchen countdown timer state. */
interface ActiveTimer {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
}

function playChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.42);
    });
  } catch {
    // Ignore audio context restriction if unmuted
  }
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Full-screen guided cooking mode with ingredient checklist and timers. */
export const CookingModeView: React.FC<CookingModeViewProps> = ({
  recipe,
  initialServings,
  onExit,
}) => {
  const [servings, setServings] = useState(initialServings ?? recipe.servings);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [viewAllSteps, setViewAllSteps] = useState(false);
  const [dimSurface, setDimSurface] = useState(false);
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [customMinutes, setCustomMinutes] = useState(5);
  const chimedRef = useRef<Set<string>>(new Set());

  const scaleFactor = servings / Math.max(1, recipe.servings);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.remainingSeconds <= 0) return t;
          const next = t.remainingSeconds - 1;
          if (next === 0 && !chimedRef.current.has(t.id)) {
            chimedRef.current.add(t.id);
            playChime();
          }
          return { ...t, remainingSeconds: next, running: next > 0 };
        })
      );
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setActiveStepIdx((i) => Math.min(recipe.steps.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setActiveStepIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [recipe.steps.length, onExit]);

  const startTimer = (label: string, minutes: number) => {
    const total = Math.max(1, Math.round(minutes * 60));
    setTimers((prev) => [
      ...prev,
      {
        id: `timer-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        label,
        totalSeconds: total,
        remainingSeconds: total,
        running: true,
      },
    ]);
  };

  const toggleIngredient = (id: string) => {
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const currentStep = recipe.steps[activeStepIdx];

  const surfaceBg = dimSurface ? 'bg-[#261D17] text-[#FBF8F3]' : 'bg-[#FBF8F3] text-[#33261F]';
  const cardBg = dimSurface
    ? 'bg-[#33261F] border-[#59463B]'
    : 'bg-[#FFFFFF] border-[#E2D9C8]';
  const mutedText = dimSurface ? 'text-[#D4C8B4]' : 'text-[#59463B]';

  // Render full-screen cooking mode overlay
  return (
    <div className={`fixed inset-0 z-50 overflow-y-auto flex flex-col ${surfaceBg} transition-colors`}>
      {/* Top Bar */}
      <header
        className={`sticky top-0 z-20 px-4 sm:px-6 h-16 border-b flex items-center justify-between gap-4 shrink-0 ${
          dimSurface
            ? 'bg-[#261D17] border-[#59463B]'
            : 'bg-[#FBF8F3] border-[#E2D9C8]'
        }`}
      >
        <div className="min-w-0">
          <p className={`text-xs ${mutedText}`}>Cooking Mode</p>
          <h1 className="font-display text-lg sm:text-xl font-semibold truncate">
            {recipe.title}
          </h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setDimSurface((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium border rounded-lg cursor-pointer whitespace-nowrap ${
              dimSurface
                ? 'border-[#59463B] text-[#FBF8F3]'
                : 'border-[#E2D9C8] text-[#59463B]'
            }`}
          >
            {dimSurface ? 'Warm Cream' : 'Low-Glare Mode'}
          </button>
          <button
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      <div className="w-full flex-1 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-current/15">
        {/* Left: Adjustable Servings + Ingredient Checklist */}
        <aside className="lg:col-span-4 divide-y divide-current/15 flex flex-col">
          <div className={`p-5 sm:p-6 ${cardBg} border-0`}>
            <div className="flex items-center justify-between pb-4 border-b border-current/10">
              <span className="text-sm font-semibold">Servings</span>
              <div className="inline-flex items-center gap-2">
                <button
                  onClick={() => setServings((s) => Math.max(1, s - 1))}
                  aria-label="Decrease servings"
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-current/20 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono text-base font-semibold w-8 text-center tabular-nums">
                  {servings}
                </span>
                <button
                  onClick={() => setServings((s) => Math.min(32, s + 1))}
                  aria-label="Increase servings"
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-current/20 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <h2 className="font-display text-lg font-semibold mt-4 mb-3">
              Ingredient Checklist
            </h2>

            <ul className="space-y-2.5">
              {recipe.ingredients.map((ing) => {
                const checked = Boolean(checkedIngredients[ing.id]);
                const scaled = ing.quantity * scaleFactor;
                return (
                  <li key={ing.id}>
                    <button
                      onClick={() => toggleIngredient(ing.id)}
                      className={`w-full text-left flex items-start gap-3 p-2.5 rounded-lg transition-colors cursor-pointer ${
                        checked ? 'opacity-55 line-through' : 'hover:bg-current/5'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded border flex items-center justify-center mt-0.5 shrink-0 ${
                          checked
                            ? 'bg-[#4A6650] border-[#4A6650] text-white'
                            : 'border-current/30'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className="flex-1 text-sm">
                        <span className="font-mono font-semibold tabular-nums mr-1.5">
                          {formatQuantity(scaled, ing.unit)} {ing.unit}
                        </span>
                        <span>{ing.name}</span>
                        {ing.prepNote && (
                          <span className={`ml-1 ${mutedText}`}>({ing.prepNote})</span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Kitchen Timers */}
          <div className={`p-5 sm:p-6 space-y-4 flex-1 ${cardBg} border-0`}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Kitchen Timers</h2>
              <Clock className="w-4 h-4 text-[#BF553A]" />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={240}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Math.max(1, Number(e.target.value)))}
                className="w-20 px-3 py-1.5 text-sm font-mono bg-transparent border border-current/25 rounded-lg tabular-nums"
              />
              <span className={`text-xs ${mutedText}`}>min</span>
              <button
                onClick={() => startTimer(`Timer (${customMinutes}m)`, customMinutes)}
                className="ml-auto px-3.5 py-1.5 bg-[#BF553A] hover:bg-[#A3442C] text-[#FBF8F3] text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
              >
                Start Timer
              </button>
            </div>

            {timers.length === 0 ? (
              <p className={`text-xs ${mutedText}`}>
                Start a step timer or create a custom countdown above.
              </p>
            ) : (
              <div className="space-y-2.5">
                {timers.map((timer) => (
                  <div
                    key={timer.id}
                    className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${
                      timer.remainingSeconds === 0
                        ? 'border-[#BF553A] bg-[#BF553A]/15'
                        : 'border-current/15'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{timer.label}</p>
                      <p className="font-mono text-xl font-semibold tabular-nums">
                        {timer.remainingSeconds === 0
                          ? 'Done'
                          : formatTimer(timer.remainingSeconds)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {timer.remainingSeconds > 0 && (
                        <button
                          onClick={() =>
                            setTimers((prev) =>
                              prev.map((t) =>
                                t.id === timer.id ? { ...t, running: !t.running } : t
                              )
                            )
                          }
                          aria-label={timer.running ? 'Pause timer' : 'Resume timer'}
                          className="p-2 rounded-md hover:bg-current/10 cursor-pointer"
                        >
                          {timer.running ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          chimedRef.current.delete(timer.id);
                          setTimers((prev) =>
                            prev.map((t) =>
                              t.id === timer.id
                                ? {
                                    ...t,
                                    remainingSeconds: t.totalSeconds,
                                    running: false,
                                  }
                                : t
                            )
                          );
                        }}
                        aria-label="Reset timer"
                        className="p-2 rounded-md hover:bg-current/10 cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() =>
                          setTimers((prev) => prev.filter((t) => t.id !== timer.id))
                        }
                        aria-label="Delete timer"
                        className="p-2 rounded-md hover:bg-current/10 text-[#BF553A] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right: Step-by-Step Focus View */}
        <main className={`lg:col-span-8 p-6 sm:p-10 ${cardBg} border-0`}>
          <div>
            <div className="flex items-center justify-between gap-4 pb-6 border-b border-current/10">
              <span className="font-mono text-sm font-semibold text-[#4A6650] tabular-nums">
                Step {activeStepIdx + 1} of {recipe.steps.length}
              </span>
              <button
                onClick={() => setViewAllSteps((v) => !v)}
                className="text-xs font-semibold underline cursor-pointer"
              >
                {viewAllSteps ? 'Focus Single Step' : 'Show All Steps'}
              </button>
            </div>

            {!viewAllSteps && currentStep ? (
              <div className="py-10 space-y-8">
                <p className="font-display text-2xl sm:text-3xl leading-snug">
                  {currentStep.instruction}
                </p>

                {currentStep.timerMinutes && (
                  <div>
                    <button
                      onClick={() =>
                        startTimer(
                          `Step ${activeStepIdx + 1}`,
                          currentStep.timerMinutes ?? 1
                        )
                      }
                      className="inline-flex items-center gap-2 px-5 py-3 bg-[#BF553A] hover:bg-[#A3442C] text-[#FBF8F3] text-sm font-medium rounded-lg cursor-pointer"
                    >
                      <Clock className="w-4 h-4" />
                      <span>Start {currentStep.timerMinutes} min Timer</span>
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between pt-6 border-t border-current/10">
                  <button
                    onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))}
                    disabled={activeStepIdx === 0}
                    className="inline-flex items-center gap-2 px-4 py-2.5 border border-current/25 rounded-lg text-sm font-medium disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {recipe.steps.map((s, idx) => (
                      <button
                        key={s.id}
                        onClick={() => setActiveStepIdx(idx)}
                        aria-label={`Jump to step ${idx + 1}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === activeStepIdx
                            ? 'w-7 bg-[#4A6650]'
                            : 'w-2 bg-current/20 hover:bg-current/40'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    onClick={() =>
                      setActiveStepIdx((i) => Math.min(recipe.steps.length - 1, i + 1))
                    }
                    disabled={activeStepIdx === recipe.steps.length - 1}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#4A6650] text-[#FBF8F3] rounded-lg text-sm font-medium disabled:opacity-40 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <ol className="py-6 space-y-6">
                {recipe.steps.map((step, idx) => (
                  <li
                    key={step.id}
                    onClick={() => {
                      setActiveStepIdx(idx);
                      setViewAllSteps(false);
                    }}
                    className={`p-4 rounded-lg border transition-colors cursor-pointer ${
                      idx === activeStepIdx
                        ? 'border-[#4A6650] bg-[#4A6650]/10'
                        : 'border-current/10 hover:border-current/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex gap-4">
                        <span className="font-mono text-sm font-semibold text-[#4A6650] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <p className="text-base leading-relaxed">{step.instruction}</p>
                      </div>
                      {step.timerMinutes && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            startTimer(`Step ${idx + 1}`, step.timerMinutes ?? 1);
                          }}
                          className="px-3 py-1.5 bg-[#BF553A] text-[#FBF8F3] text-xs font-medium rounded-md shrink-0 cursor-pointer"
                        >
                          {step.timerMinutes}m timer
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
