import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Home, Sprout, Calculator, Users, BookOpen } from 'lucide-react';

// Haptic feedback helper
const triggerHaptic = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(10);
    }
};

const FixedBottomNavigation = () => {
    const location = useLocation();
    const navigate = useNavigate();

    // 4 items maximum pour meilleure UX mobile
    // Item 3 (Simulateur) devient un FAB (Floating Action Button) central
    const navItems = [
        { path: '/', label: 'Accueil', icon: Home, showLabel: true },
        { path: '/cultures', label: 'Cultures', icon: Sprout, showLabel: true },
        { path: '/simulator', label: 'Simuler', icon: Calculator, isFab: true }, // FAB central
        { path: '/articles', label: 'Guides', icon: BookOpen, showLabel: true },
        { path: '/directory', label: 'Annuaire', icon: Users, showLabel: true },
    ];

    const handleFabClick = () => {
        triggerHaptic();
        navigate('/simulator');
    };

    return (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[100]">
            {/* Background avec safe area pour iPhone X+ */}
            <nav className="relative bg-slate-900/95 backdrop-blur-xl border-t border-white/10 flex items-end justify-around h-[72px] px-2 pb-[env(safe-area-inset-bottom,0px)] shadow-2xl shadow-black/20">
                {navItems.map((item, index) => {
                    const isActive = location.pathname === item.path || 
                                   (item.path !== '/' && location.pathname.startsWith(item.path));

                    // FAB Central (3ème position - index 2)
                    if (item.isFab) {
                        return (
                            <div key="fab" className="relative flex flex-col items-center -top-5 mx-2">
                                <button
                                    onClick={handleFabClick}
                                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl active:scale-90 ${
                                        isActive
                                            ? 'bg-emerald-500 shadow-emerald-500/50 scale-110'
                                            : 'bg-emerald-600 shadow-emerald-600/40 hover:bg-emerald-500'
                                    }`}
                                    aria-label={item.label}
                                >
                                    <item.icon className="h-7 w-7 text-white" strokeWidth={2} />
                                </button>
                                <span className={`text-[10px] font-bold mt-1.5 transition-colors ${
                                    isActive ? 'text-emerald-400' : 'text-slate-400'
                                }`}>
                                    {item.label}
                                </span>
                            </div>
                        );
                    }

                    // Items normaux avec touch target 64px minimum
                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={triggerHaptic}
                            className={({ isActive }) => `
                                relative flex flex-col items-center justify-start 
                                min-w-[60px] h-full py-2 px-2
                                rounded-2xl
                                transition-all duration-200 
                                active:scale-95 active:bg-white/5
                                ${isActive ? 'text-emerald-400' : 'text-slate-400'}
                            `}
                        >
                            {({ isActive }) => (
                                <div className="flex flex-col items-center gap-1">
                                    {/* Icon container avec zone tactile 40px */}
                                    <div className={`
                                        w-10 h-10 flex items-center justify-center rounded-xl
                                        transition-all duration-200
                                        ${isActive 
                                            ? 'bg-emerald-400/20 text-emerald-400' 
                                            : 'text-slate-400 hover:bg-white/5'
                                        }
                                    `}>
                                        <item.icon 
                                            className={`h-6 w-6 transition-transform duration-200 ${
                                                isActive ? 'scale-110' : ''
                                            }`} 
                                            strokeWidth={isActive ? 2.5 : 2}
                                        />
                                    </div>
                                    
                                    {/* Label toujours visible et lisible */}
                                    <span className={`
                                        text-[10px] font-bold leading-none
                                        transition-colors duration-200
                                        ${isActive ? 'text-emerald-400' : 'text-slate-400'}
                                    `}>
                                        {item.label}
                                    </span>
                                    
                                    {/* Indicateur actif (dot) */}
                                    {isActive && (
                                        <div className="absolute -bottom-0.5 w-1 h-1 bg-emerald-400 rounded-full" />
                                    )}
                                </div>
                            )}
                        </NavLink>
                    );
                })}
            </nav>
        </div>
    );
};

export default FixedBottomNavigation;
