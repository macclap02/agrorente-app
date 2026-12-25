import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ExternalLink } from 'lucide-react';
import { ANTI_SCAM_CHARTER } from '../../utils/antiScamService';

interface AntiScamBannerProps {
  compact?: boolean;
  className?: string;
}

export const AntiScamBanner: React.FC<AntiScamBannerProps> = ({
  compact = false,
  className = '',
}) => {
  return (
    <div
      className={`rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800/70 p-3.5 sm:p-4 text-xs ${className}`}
      role="note"
      aria-label={ANTI_SCAM_CHARTER.title}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-black text-amber-950 dark:text-amber-200">
              {ANTI_SCAM_CHARTER.title}
            </p>
            <p className="text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
              {ANTI_SCAM_CHARTER.headline}
            </p>
            {!compact && (
              <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                Vérifiez toujours les références dossiers (`AGRO-BRK` / `AGRO-SP` / `AGRO-DOC`) avant tout engagement financier.
              </p>
            )}
          </div>
        </div>
        <Link
          to="/verify"
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] uppercase tracking-wider transition-colors self-start sm:self-center"
        >
          <span>Vérifier / Signaler</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
};

export default AntiScamBanner;
