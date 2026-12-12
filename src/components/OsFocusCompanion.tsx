import { useState } from 'react';
import {
  ChevronRight,
  ExternalLink,
  HelpCircle,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';

export type OsPlatform = 'iphone' | 'android';

const OS_STORAGE_KEY = 'dayflow-os-platform';

export function getSavedOsPlatform(): OsPlatform {
  if (typeof window === 'undefined') return 'iphone';
  const stored = window.localStorage.getItem(OS_STORAGE_KEY);
  return stored === 'android' ? 'android' : 'iphone';
}

interface OsFocusCompanionProps {
  compact?: boolean;
}

export function OsFocusCompanion({ compact = false }: OsFocusCompanionProps) {
  const [platform, setPlatform] = useState<OsPlatform>(getSavedOsPlatform);
  const [showIphoneGuide, setShowIphoneGuide] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  const handleSelectPlatform = (next: OsPlatform) => {
    setPlatform(next);
    window.localStorage.setItem(OS_STORAGE_KEY, next);
  };

  const handleRunIphoneShortcut = () => {
    window.location.href = 'shortcuts://run-shortcut?name=DayFlowFocus';
  };

  const handleOpenAndroidFocusSettings = () => {
    // Deep link to Android Do Not Disturb / Zen Mode settings where supported
    window.location.href = 'intent:#Intent;action=android.settings.ZEN_MODE_SETTINGS;end';
    setShowAndroidGuide(true);
  };

  return (
    <>
      <div
        className={`rounded-2xl border border-stone-200/90 bg-white/90 dark:border-slate-800 dark:bg-slate-900/75 ${
          compact ? 'p-3.5' : 'p-4'
        } space-y-3`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PhoneCall className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Calls-Only OS Focus Companion
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Silence distracting apps while keeping phone calls reachable.
              </p>
            </div>
          </div>

          {/* OS Platform Settings Toggle */}
          <div
            role="group"
            aria-label="Device operating system"
            className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-950"
          >
            <button
              type="button"
              onClick={() => handleSelectPlatform('iphone')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                platform === 'iphone'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              iPhone
            </button>
            <button
              type="button"
              onClick={() => handleSelectPlatform('android')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                platform === 'android'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Android
            </button>
          </div>
        </div>

        {platform === 'iphone' ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-stone-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <Smartphone className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                  Apple Shortcut: DayFlowFocus
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  1-tap trigger for Calls-Only Focus Mode
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowIphoneGuide(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                3-Step Setup
              </button>
              <button
                type="button"
                onClick={handleRunIphoneShortcut}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500 transition-colors"
              >
                <span>Enable iPhone Focus</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-stone-200/80 bg-stone-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    Digital Wellbeing / Calls-Only DND
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Turn on as your timer starts to block notifications except calls.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAndroidGuide((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
                >
                  <span>{showAndroidGuide ? 'Hide Steps' : 'Guide'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenAndroidFocusSettings}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500 transition-colors"
                >
                  <span>Open Focus / DND</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {showAndroidGuide && (
              <ol className="space-y-1.5 border-t border-stone-200/80 dark:border-slate-800 pt-2.5 text-[11px] text-slate-600 dark:text-slate-300">
                <li>
                  <strong className="text-slate-900 dark:text-white">1.</strong> Open{' '}
                  <span className="font-medium">Settings &rarr; Modes / Do Not Disturb</span> or{' '}
                  <span className="font-medium">Digital Wellbeing &rarr; Focus mode</span>.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">2.</strong> Under{' '}
                  <span className="font-medium">People / Calls</span>, allow{' '}
                  <span className="font-medium">Calls from anyone</span> (or Starred contacts) and
                  mute all app notifications.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">3.</strong> Tap{' '}
                  <span className="font-medium">Turn on now</span> right as you start your DayFlow
                  timer.
                </li>
              </ol>
            )}
          </div>
        )}
      </div>

      {/* 3-Step Apple Shortcut Setup Modal */}
      {showIphoneGuide && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  3-Step iPhone Focus Shortcut
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIphoneGuide(false)}
                aria-label="Close shortcut guide"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <ol className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <li className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    Step 1 — Create Calls-Only Focus:
                  </span>{' '}
                  In iPhone <span className="font-medium">Settings &rarr; Focus</span>, add a Focus
                  (e.g. Work or Deep Focus) and set <span className="font-medium">People</span> to
                  allow calls only and silence all apps.
                </li>
                <li className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    Step 2 — Build the Shortcut:
                  </span>{' '}
                  Open Apple <span className="font-medium">Shortcuts</span>, tap{' '}
                  <span className="font-medium">+</span>, add the{' '}
                  <span className="font-medium">Set Focus</span> action, and choose{' '}
                  <span className="font-medium">Turn [Your Focus] On</span>.
                </li>
                <li className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    Step 3 — Name it DayFlowFocus:
                  </span>{' '}
                  Rename the shortcut to exactly{' '}
                  <code className="rounded bg-stone-200/80 px-1.5 py-0.5 font-mono text-[11px] text-slate-900 dark:bg-slate-800 dark:text-indigo-200">
                    DayFlowFocus
                  </code>{' '}
                  so DayFlow&apos;s 1-tap button triggers it immediately.
                </li>
              </ol>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowIphoneGuide(false)}
                  className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-stone-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowIphoneGuide(false);
                    handleRunIphoneShortcut();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  Test Shortcut
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
