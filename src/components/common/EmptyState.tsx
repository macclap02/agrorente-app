import React from 'react';
import { 
  Search, 
  Inbox, 
  MapPin, 
  FileText, 
  AlertCircle, 
  Plus,
  RefreshCw,
  ArrowRight
} from 'lucide-react';

export type EmptyStateVariant = 
  | 'default'
  | 'no-results'
  | 'no-data'
  | 'no-location'
  | 'no-documents'
  | 'error'
  | 'action-required';

interface EmptyStateProps {
  variant?: EmptyStateVariant;
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

const variantConfig = {
  default: {
    icon: Inbox,
    title: 'Aucune donnée disponible',
    description: 'Il n\'y a aucune information à afficher pour le moment.',
  },
  'no-results': {
    icon: Search,
    title: 'Aucun résultat trouvé',
    description: 'Aucun élément ne correspond à votre recherche. Essayez avec d\'autres critères.',
  },
  'no-data': {
    icon: FileText,
    title: 'Pas de données',
    description: 'Les données n\'ont pas encore été chargées ou sont indisponibles.',
  },
  'no-location': {
    icon: MapPin,
    title: 'Localisation requise',
    description: 'Veuillez sélectionner une localisation sur la carte pour continuer.',
  },
  'no-documents': {
    icon: FileText,
    title: 'Aucun document',
    description: 'Vous n\'avez pas encore de documents enregistrés.',
  },
  error: {
    icon: AlertCircle,
    title: 'Une erreur est survenue',
    description: 'Impossible de charger les données. Veuillez réessayer.',
  },
  'action-required': {
    icon: Plus,
    title: 'Commencer',
    description: 'Créez votre premier élément pour commencer à utiliser cette fonctionnalité.',
  },
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  variant = 'default',
  title,
  description,
  icon,
  action,
  secondaryAction,
  className = '',
}) => {
  const config = variantConfig[variant];
  const DefaultIcon = config.icon;
  const displayIcon = icon || <DefaultIcon className="w-16 h-16" />;
  const displayTitle = title || config.title;
  const displayDescription = description || config.description;

  return (
    <div className={`flex flex-col items-center justify-center text-center p-8 ${className}`}>
      {/* Icon */}
      <div className="mb-6 text-slate-300 dark:text-slate-600">
        {displayIcon}
      </div>

      {/* Title & Description */}
      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
        {displayTitle}
      </h3>
      <p className="text-slate-500 dark:text-slate-400 max-w-md mb-6">
        {displayDescription}
      </p>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        {action && (
          <button
            onClick={action.onClick}
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {action.icon || <Plus className="w-5 h-5" />}
            {action.label}
          </button>
        )}
        {secondaryAction && (
          <button
            onClick={secondaryAction.onClick}
            className="px-6 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {secondaryAction.label}
          </button>
        )}
      </div>
    </div>
  );
};

// Specialized empty states for specific use cases

export const EmptySimulator: React.FC<{
  onLaunch: () => void;
}> = ({ onLaunch }) => {
  return (
    <EmptyState
      variant="no-location"
      title="Lancez votre première simulation"
      description="Sélectionnez un terrain sur la carte et entrez vos paramètres pour obtenir une analyse complète."
      action={{
        label: 'Lancer une simulation',
        onClick: onLaunch,
        icon: <MapPin className="w-5 h-5" />,
      }}
    />
  );
};

export const EmptyHistory: React.FC<{
  onNewSimulation: () => void;
}> = ({ onNewSimulation }) => {
  return (
    <EmptyState
      variant="no-data"
      title="Aucune simulation enregistrée"
      description="Vos simulations précédentes apparaîtront ici une fois effectuées."
      action={{
        label: 'Nouvelle simulation',
        onClick: onNewSimulation,
        icon: <Plus className="w-5 h-5" />,
      }}
    />
  );
};

export const EmptyDirectory: React.FC<{
  onSearch: () => void;
}> = ({ onSearch }) => {
  return (
    <EmptyState
      variant="no-results"
      title="Aucun prestataire trouvé"
      description="Aucun prestataire ne correspond à votre recherche dans cette région."
      action={{
        label: 'Modifier la recherche',
        onClick: onSearch,
        icon: <Search className="w-5 h-5" />,
      }}
    />
  );
};

export const EmptyFavorites: React.FC<{
  onBrowse: () => void;
}> = ({ onBrowse }) => {
  return (
    <EmptyState
      variant="no-data"
      title="Aucun favori"
      description="Ajoutez des cultures ou des prestataires à vos favoris pour les retrouver facilement."
      action={{
        label: 'Parcourir les options',
        onClick: onBrowse,
        icon: <ArrowRight className="w-5 h-5" />,
      }}
    />
  );
};

export const EmptyNotifications: React.FC<{
  onRefresh: () => void;
}> = ({ onRefresh }) => {
  return (
    <EmptyState
      variant="no-data"
      title="Aucune notification"
      description="Vous serez notifié ici des mises à jour importantes et des alertes."
      action={{
        label: 'Actualiser',
        onClick: onRefresh,
        icon: <RefreshCw className="w-5 h-5" />,
      }}
    />
  );
};

// Compact inline empty state for cards/sections
export const InlineEmpty: React.FC<{
  message: string;
  size?: 'sm' | 'md';
}> = ({ message, size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-8 h-8' : 'w-12 h-12';
  const textSize = size === 'sm' ? 'text-sm' : 'text-base';

  return (
    <div className="flex flex-col items-center justify-center py-8 px-4">
      <Inbox className={`${iconSize} text-slate-300 dark:text-slate-600 mb-3`} />
      <p className={`${textSize} text-slate-500 dark:text-slate-400 text-center`}>
        {message}
      </p>
    </div>
  );
};
