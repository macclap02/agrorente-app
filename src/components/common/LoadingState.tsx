import React from 'react';
import { Loader2, Database, Cloud, Zap, Leaf } from 'lucide-react';

export type LoadingSize = 'sm' | 'md' | 'lg' | 'xl';
export type LoadingVariant = 'default' | 'database' | 'weather' | 'calculation' | 'agriculture';

interface LoadingStateProps {
  message?: string;
  subMessage?: string;
  size?: LoadingSize;
  variant?: LoadingVariant;
  fullScreen?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12',
};

const iconMap = {
  default: Loader2,
  database: Database,
  weather: Cloud,
  calculation: Zap,
  agriculture: Leaf,
};

const variantMessages = {
  default: {
    primary: 'Chargement...',
    secondary: 'Veuillez patienter',
  },
  database: {
    primary: 'Chargement des données...',
    secondary: 'Connexion à la base de données',
  },
  weather: {
    primary: 'Analyse météo...',
    secondary: 'Récupération des données climatiques',
  },
  calculation: {
    primary: 'Calcul en cours...',
    secondary: 'Traitement des données',
  },
  agriculture: {
    primary: 'Analyse agricole...',
    secondary: 'Traitement des données pédologiques',
  },
};

export const LoadingSpinner: React.FC<{
  size?: LoadingSize;
  className?: string;
}> = ({ size = 'md', className = '' }) => {
  return (
    <Loader2 className={`animate-spin ${sizeClasses[size]} ${className}`} />
  );
};

export const LoadingState: React.FC<LoadingStateProps> = ({
  message,
  subMessage,
  size = 'lg',
  variant = 'default',
  fullScreen = false,
  className = '',
}) => {
  const Icon = iconMap[variant];
  const defaultMessages = variantMessages[variant];
  const displayMessage = message || defaultMessages.primary;
  const displaySubMessage = subMessage || defaultMessages.secondary;

  const content = (
    <div className={`flex flex-col items-center justify-center space-y-4 ${className}`}>
      {/* Animated Icon */}
      <div className="relative">
        <div className="absolute inset-0 bg-emerald-500/20 rounded-full animate-ping" />
        <div className="relative bg-emerald-100 dark:bg-emerald-900/30 rounded-full p-4">
          <Icon className={`${sizeClasses[size]} text-emerald-600 dark:text-emerald-400 animate-spin`} />
        </div>
      </div>

      {/* Messages */}
      <div className="text-center space-y-2">
        <p className="text-sm font-bold text-slate-900 dark:text-white animate-pulse">
          {displayMessage}
        </p>
        {displaySubMessage && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {displaySubMessage}
          </p>
        )}
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl p-8 max-w-md w-full">
          {content}
        </div>
      </div>
    );
  }

  return content;
};

// Compact inline loading for buttons/cards
export const InlineLoading: React.FC<{
  text?: string;
  size?: LoadingSize;
}> = ({ text = 'Chargement...', size = 'sm' }) => {
  return (
    <div className="flex items-center gap-2">
      <LoadingSpinner size={size} />
      <span className="text-sm text-slate-600 dark:text-slate-400">{text}</span>
    </div>
  );
};

// Skeleton loading for cards
export const SkeletonCard: React.FC<{
  className?: string;
}> = ({ className = '' }) => {
  return (
    <div className={`bg-white dark:bg-slate-800 rounded-2xl p-6 space-y-4 ${className}`}>
      <div className="flex items-center space-x-4">
        <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-full animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse w-3/4" />
          <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded animate-pulse w-1/2" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded animate-pulse w-5/6" />
      </div>
    </div>
  );
};

// Progress bar loading
export const ProgressBar: React.FC<{
  progress: number;
  message?: string;
  className?: string;
}> = ({ progress, message, className = '' }) => {
  return (
    <div className={`space-y-2 ${className}`}>
      {message && (
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{message}</p>
      )}
      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
        <div
          className="bg-emerald-600 h-2 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 text-right">
        {Math.round(progress)}%
      </p>
    </div>
  );
};

// Stepped loading for multi-step processes
export const SteppedLoading: React.FC<{
  steps: string[];
  currentStep: number;
  className?: string;
}> = ({ steps, currentStep, className = '' }) => {
  return (
    <div className={`space-y-3 ${className}`}>
      {steps.map((step, index) => {
        const isCompleted = index < currentStep;
        const isCurrent = index === currentStep;
        const isPending = index > currentStep;

        return (
          <div
            key={index}
            className={`flex items-center gap-3 ${
              isCurrent ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
            }`}
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                isCompleted
                  ? 'bg-emerald-600 text-white'
                  : isCurrent
                  ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
              }`}
            >
              {isCompleted ? '✓' : index + 1}
            </div>
            <span className={`text-sm ${isCurrent ? 'font-bold' : ''}`}>{step}</span>
            {isCurrent && <LoadingSpinner size="sm" />}
          </div>
        );
      })}
    </div>
  );
};
