import React from 'react';

interface SegmentedControlOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  badge?: number;
}

interface SegmentedControlProps {
  options: SegmentedControlOption[];
  value: string;
  onChange: (value: string) => void;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  className?: string;
}

/**
 * SegmentedControl iOS-style
 * Composant de navigation par onglets pour mobile
 * Design app-native avec animations CSS fluides
 */
export const SegmentedControl: React.FC<SegmentedControlProps> = ({
  options,
  value,
  onChange,
  size = 'md',
  fullWidth = true,
  className = '',
}) => {
  const sizeClasses = {
    sm: 'p-1 rounded-lg',
    md: 'p-1.5 rounded-xl',
    lg: 'p-2 rounded-2xl',
  };

  const buttonSizeClasses = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  const handleClick = (optionValue: string) => {
    // Haptic feedback
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(5);
    }
    onChange(optionValue);
  };

  return (
    <div
      className={`
        relative flex bg-slate-100 dark:bg-slate-800/80 
        ${sizeClasses[size]} 
        ${fullWidth ? 'w-full' : 'inline-flex'}
        ${className}
      `}
      role="tablist"
    >
      {options.map((option) => {
        const isActive = value === option.value;
        
        return (
          <button
            key={option.value}
            onClick={() => handleClick(option.value)}
            className={`
              relative flex-1 flex items-center justify-center gap-2
              ${buttonSizeClasses[size]}
              font-bold rounded-lg
              transition-all duration-200 ease-out
              active:scale-95
              overflow-hidden
              ${isActive 
                ? 'text-emerald-700 dark:text-emerald-400' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }
            `}
            role="tab"
            aria-selected={isActive}
          >
            {/* Background animé pour l'item actif - CSS only */}
            <span 
              className={`
                absolute inset-0 bg-white dark:bg-slate-700 rounded-lg shadow-sm
                transition-all duration-300 ease-out
                ${isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}
              `}
            />
            
            {/* Contenu */}
            <span className="relative z-10 flex items-center gap-2">
              {option.icon && <span className="opacity-80">{option.icon}</span>}
              <span className="whitespace-nowrap">{option.label}</span>
              {option.badge !== undefined && option.badge > 0 && (
                <span className={`
                  relative z-10 
                  min-w-[18px] h-[18px] 
                  flex items-center justify-center 
                  text-[10px] font-black 
                  rounded-full 
                  transition-colors duration-200
                  ${isActive 
                    ? 'bg-emerald-500 text-white' 
                    : 'bg-slate-300 dark:bg-slate-600 text-slate-700 dark:text-slate-300'
                  }
                `}>
                  {option.badge > 99 ? '99+' : option.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default SegmentedControl;
