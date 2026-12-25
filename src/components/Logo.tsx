import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  animated?: boolean;
  size?: 'md' | 'lg';
}

const Logo: React.FC<LogoProps> = ({
  className = 'h-8 w-auto',
  showText = true,
  animated = false,
  size = 'md',
}) => {
  const logoUrl = '/logo.png';

  if (animated) {
    const coinDim = size === 'lg' ? 'w-32 h-32' : 'w-24 h-24';

    return (
      <div className="flex flex-col items-center justify-center space-y-5">
        <div className="relative flex items-center justify-center">
          {/* Halo doré/émeraude subtil sous la pièce */}
          <div className="absolute -inset-4 rounded-full bg-gradient-to-tr from-emerald-500/20 via-amber-400/20 to-emerald-400/20 blur-2xl animate-pulse pointer-events-none" />

          <div className="perspective-1000 relative">
            <div className={`relative ${coinDim} animate-coin transform-style-3d`}>
              {/* Face Avant (Recto) */}
              <div
                className="absolute inset-0 backface-hidden rounded-full overflow-hidden bg-white ring-4 ring-amber-400/70 shadow-2xl"
                style={{ transform: 'translateZ(3px)' }}
              >
                <img
                  src={logoUrl}
                  alt="AgroRente Africa"
                  className="w-full h-full object-cover scale-105"
                />
              </div>

              {/* Tranche dorée centrale (donne le volume métallique lors du passage sur la tranche) */}
              <div
                className="absolute inset-0 rounded-full bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700"
                style={{ transform: 'translateZ(0px)' }}
              />

              {/* Face Arrière (Verso, rotation horizontale 180° sur Y) */}
              <div
                className="absolute inset-0 backface-hidden rounded-full overflow-hidden bg-white ring-4 ring-amber-400/70 shadow-2xl"
                style={{ transform: 'rotateY(180deg) translateZ(3px)' }}
              >
                <img
                  src={logoUrl}
                  alt="AgroRente Africa"
                  className="w-full h-full object-cover scale-105"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Ombre portée au sol */}
        <div className="w-20 h-2.5 rounded-full bg-slate-900/15 dark:bg-emerald-400/20 blur-sm" />

        {showText && (
          <span className="text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tighter uppercase">
            AGRORENTE<span className="text-emerald-600 dark:text-emerald-400">AFRICA</span>
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-3">
      <div className="relative flex-shrink-0">
        <img
          src={logoUrl}
          alt="AgroRente Africa"
          className={`${className} rounded-full shadow-sm border border-amber-500/10`}
        />
      </div>
      {showText && (
        <span className="text-xl font-black text-slate-900 dark:text-slate-50 tracking-tighter uppercase whitespace-nowrap">
          AGRORENTE<span className="text-emerald-600">AFRICA</span>
        </span>
      )}
    </div>
  );
};

export default Logo;
