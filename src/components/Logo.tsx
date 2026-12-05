import React from 'react';

interface LogoProps {
    className?: string;
    showText?: boolean;
    animated?: boolean;
}

const Logo: React.FC<LogoProps> = ({ className = "h-8 w-auto", showText = true, animated = false }) => {
    // New official logo path from public folder
    const logoUrl = "/logo.png";

    if (animated) {
        return (
            <div className="flex flex-col items-center justify-center space-y-4">
                <div className="perspective-1000">
                    <div className="relative w-24 h-24 animate-coin transform-style-3d">
                        {/* Front Face: Official Logo Filling the Circle */}
                        <div className="absolute inset-0 backface-hidden ring-4 ring-amber-500/10 rounded-full overflow-hidden bg-white shadow-2xl">
                            <img
                                src={logoUrl}
                                alt="AgroRente Front"
                                className="w-full h-full object-cover scale-110"
                            />
                        </div>
                        {/* Back Face: Same Official Logo Filling the Circle */}
                        <div className="absolute inset-0 backface-hidden rotate-x-180 ring-4 ring-amber-500/10 rounded-full overflow-hidden bg-white shadow-2xl">
                            <img
                                src={logoUrl}
                                alt="AgroRente Back"
                                className="w-full h-full object-cover scale-110"
                            />
                        </div>
                    </div>
                </div>
                {showText && (
                    <span className="text-xl font-black text-slate-900 dark:text-slate-50 tracking-tighter uppercase">
                        AGRORENTE<span className="text-emerald-600">AFRICA</span>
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
