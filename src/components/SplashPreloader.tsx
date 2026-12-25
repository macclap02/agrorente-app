import React, { useEffect, useState } from 'react';
import Logo from './Logo';
import { resolveAssetUrl } from '../utils/assetsUrl';

const SESSION_KEY = 'agrorente_splash_seen_v1';
const MIN_DURATION_MS = 1350;
const MAX_DURATION_MS = 2500;

const HOME_PRELOAD_IMAGES = [
  '/logo.png',
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=1600',
  resolveAssetUrl('/images/equipment/hurlimann-xe100.webp'),
  resolveAssetUrl('/images/equipment/hurlimann-xe80.webp'),
  resolveAssetUrl('/images/equipment/iseki-tle4550.webp'),
  resolveAssetUrl('/images/equipment/galucho-charrue-ar.webp'),
];

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

export const SplashPreloader: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem(SESSION_KEY);
    } catch {
      return false;
    }
  });
  const [fadingOut, setFadingOut] = useState(false);
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    if (!visible) return;

    let cancelled = false;
    const startTime = Date.now();

    // Animation progressive fluide de la jauge pendant le préchargement
    const tick = setInterval(() => {
      setProgress((prev) => (prev < 92 ? prev + 6 : prev));
    }, 120);

    const tasks: Promise<unknown>[] = [
      ...HOME_PRELOAD_IMAGES.map(preloadImage),
      import('../pages/Home').catch(() => undefined),
      import('../data/crops').catch(() => undefined),
      import('../data/staticContacts').catch(() => undefined),
    ];

    const finishSplash = () => {
      if (cancelled) return;
      clearInterval(tick);
      setProgress(100);
      setFadingOut(true);
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // Ignore private browsing quota
      }
      setTimeout(() => {
        if (!cancelled) setVisible(false);
      }, 360);
    };

    const maxCapTimer = setTimeout(finishSplash, MAX_DURATION_MS);

    Promise.allSettled(tasks).then(() => {
      const elapsed = Date.now() - startTime;
      const waitRemaining = Math.max(0, MIN_DURATION_MS - elapsed);
      setTimeout(() => {
        clearTimeout(maxCapTimer);
        finishSplash();
      }, waitRemaining);
    });

    return () => {
      cancelled = true;
      clearInterval(tick);
      clearTimeout(maxCapTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      onClick={() => {
        try {
          sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          // Ignore
        }
        setFadingOut(true);
        setTimeout(() => setVisible(false), 200);
      }}
      role="status"
      aria-live="polite"
      aria-label="Chargement d'AgroRente Africa"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-white via-emerald-50/40 to-amber-50/30 dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950/50 backdrop-blur-md transition-opacity duration-350 cursor-pointer ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center px-6 text-center max-w-xs w-full">
        <Logo showText={true} animated={true} size="lg" />

        {/* Barre de progression discrète */}
        <div className="w-48 h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden mt-7">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="mt-3.5 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
          Préparation des données agricoles…
        </p>
      </div>
    </div>
  );
};

export default SplashPreloader;
