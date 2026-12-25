import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star,
  MapPin,
  Globe,
  Mail,
  CheckCircle2,
  Award,
  MessageCircle,
  ExternalLink,
  Navigation,
  ShieldCheck,
  Send,
} from 'lucide-react';
import type { Organization } from '../../types/directory';
import { formatDistance, getProximityBadge } from '../../utils/distanceCalculator';
import { getWhatsAppUrl, normalizeDirectoryText } from '../../utils/directoryUtils';
import { useAuth } from '../../context/AuthContext';
import { canAccessDirectDirectoryContacts } from '../../utils/premium';
import { EmptyDirectory } from '../common/EmptyState';

interface DirectoryListProps {
  organizations: Organization[];
  loading: boolean;
  onReset?: () => void;
  onRequestQuote?: (org: Organization) => void;
  activeCountryName?: string | null;
}

const DirectoryList: React.FC<DirectoryListProps> = ({
  organizations,
  loading,
  onReset,
  onRequestQuote,
  activeCountryName,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canSeeDirectContacts = canAccessDirectDirectoryContacts(user);

  if (loading) {
    return (
      <div className="grid gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="premium-card p-6 h-48 animate-pulse bg-slate-100 dark:bg-slate-800 border-none"
          />
        ))}
      </div>
    );
  }

  if (organizations.length === 0) {
    return <EmptyDirectory onSearch={() => onReset?.()} />;
  }

  const getProximityBadgeComponent = (org: Organization) => {
    if (org.distance === undefined) return null;

    const sameCountry = activeCountryName
      ? normalizeDirectoryText(org.country) === normalizeDirectoryText(activeCountryName)
      : true;
    const badge = getProximityBadge(org.distance, sameCountry);

    const badgeConfig = {
      local: {
        bg: 'bg-emerald-50 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-300',
        border: 'border-emerald-200 dark:border-emerald-800',
        label: '📍 Local',
      },
      regional: {
        bg: 'bg-blue-50 dark:bg-blue-900/30',
        text: 'text-blue-700 dark:text-blue-300',
        border: 'border-blue-200 dark:border-blue-800',
        label: '🌍 Régional',
      },
      international: {
        bg: 'bg-amber-50 dark:bg-amber-900/30',
        text: 'text-amber-700 dark:text-amber-300',
        border: 'border-amber-200 dark:border-amber-800',
        label: '✈️ International',
      },
    };

    const config = badgeConfig[badge];

    return (
      <span
        className={`${config.bg} ${config.text} ${config.border} text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border shadow-sm`}
      >
        {config.label}
      </span>
    );
  };

  return (
    <div className="grid gap-5">
      {organizations.map((org) => {
        const waUrl = getWhatsAppUrl(org);

        return (
          <div
            key={org.id}
            className="premium-card group hover:-translate-y-0.5 transition-all overflow-hidden border border-slate-200/70 dark:border-slate-800 flex flex-col md:flex-row bg-white dark:bg-slate-900"
          >
            {/* Logo/Image Section */}
            <div className="md:w-44 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800 h-40 md:h-auto overflow-hidden relative shrink-0">
              {org.logo_url ? (
                <div className="p-5 h-full w-full flex items-center justify-center">
                  <img
                    src={org.logo_url}
                    alt={`Logo ${org.name}`}
                    className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              ) : org.image_url ? (
                <img
                  src={org.image_url}
                  alt={org.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              ) : (
                <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-inner text-emerald-600 dark:text-emerald-400 border border-slate-100 dark:border-slate-700">
                  <Award className="h-9 w-9 opacity-60" />
                </div>
              )}

              {(org.id.startsWith('osm-') || org.id.startsWith('wd-')) && (
                <div className="absolute bottom-2 right-2 bg-slate-950/70 backdrop-blur-md text-[10px] text-white px-2 py-0.5 rounded font-black uppercase tracking-wider">
                  {org.id.startsWith('osm-') ? 'OSM' : 'Wikidata'}
                </div>
              )}
            </div>

            {/* Info Section */}
            <div className="p-6 flex-1 flex flex-col min-w-0">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3
                      onClick={() => navigate(`/directory/${org.id}`)}
                      className="text-lg font-black text-slate-900 dark:text-white tracking-tight group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      {org.name}
                    </h3>

                    {org.type?.name && (
                      <span className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border border-emerald-200/70 dark:border-emerald-800">
                        {org.type.name}
                      </span>
                    )}

                    {org.is_certified && (
                      <span
                        className="text-amber-500 inline-flex items-center"
                        title="Partenaire Certifié AgroRente"
                      >
                        <ShieldCheck className="h-5 w-5 fill-amber-50 dark:fill-amber-950/40" />
                      </span>
                    )}
                    {org.is_verified && !org.is_certified && (
                      <span className="text-emerald-500 inline-flex items-center" title="Compte Vérifié">
                        <CheckCircle2 className="h-5 w-5 fill-emerald-50 dark:fill-emerald-950/40" />
                      </span>
                    )}
                    {org.is_premium && (
                      <span className="bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800">
                        ⭐ Elite
                      </span>
                    )}
                    {getProximityBadgeComponent(org)}
                  </div>

                  <div className="flex items-center gap-3 text-xs font-bold text-slate-500 dark:text-slate-400 flex-wrap">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {org.location}
                        {org.country && !org.location?.includes(org.country) ? `, ${org.country}` : ''}
                      </span>
                    </div>

                    {org.distance !== undefined && (
                      <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <Navigation className="h-3.5 w-3.5" />
                        <span>À {formatDistance(org.distance)}</span>
                      </div>
                    )}

                    {org.rating > 0 && (
                      <div className="flex items-center gap-1 text-amber-500">
                        <Star className="h-3.5 w-3.5 fill-amber-500" />
                        <span>{org.rating.toFixed(1)}</span>
                        {org.reviews_count > 0 && (
                          <span className="text-slate-400 dark:text-slate-500 font-medium">
                            ({org.reviews_count})
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {org.local_landmarks && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      📍 Repère : {org.local_landmarks}
                    </p>
                  )}
                </div>

                {/* WhatsApp direct UNIQUEMENT si fiche vérifiée KYC ET abonné Exploitant/Investisseur (anti-scraping / anti-broutage) */}
                {waUrl && org.is_verified && canSeeDirectContacts && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 p-2.5 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm shrink-0"
                    title="Contacter par WhatsApp"
                    aria-label={`Contacter ${org.name} par WhatsApp`}
                  >
                    <MessageCircle className="h-5 w-5" />
                  </a>
                )}
              </div>

              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed line-clamp-2 font-medium mb-4">
                {org.description ||
                  'Acteur du secteur agricole engagé pour le développement durable en Afrique.'}
              </p>

              <div className="mt-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap gap-1.5">
                  {org.specializations?.slice(0, 4).map((spec, idx) => {
                    const label = spec.specialization?.name;
                    if (!label) return null;
                    return (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold rounded-lg border border-slate-200/70 dark:border-slate-700"
                      >
                        {label}
                      </span>
                    );
                  })}
                  {org.specializations && org.specializations.length > 4 && (
                    <span className="text-xs font-bold text-slate-400 dark:text-slate-500 flex items-center px-1">
                      +{org.specializations.length - 4}
                    </span>
                  )}
                </div>

                <div className="flex items-center flex-wrap gap-2">
                  {org.website && (
                    <a
                      href={org.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-slate-400 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                      title="Visiter le site web"
                      aria-label={`Site web de ${org.name}`}
                    >
                      <Globe className="h-4 w-4" />
                    </a>
                  )}
                  {org.contact_email && org.is_verified && canSeeDirectContacts && (
                    <a
                      href={`mailto:${org.contact_email}`}
                      className="p-2 text-slate-400 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                      title="Envoyer un email"
                      aria-label={`Envoyer un email à ${org.name}`}
                    >
                      <Mail className="h-4 w-4" />
                    </a>
                  )}
                  {onRequestQuote && (
                    <button
                      type="button"
                      onClick={() => onRequestQuote(org)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white border border-emerald-200 dark:border-emerald-800 text-xs font-black transition-all flex items-center gap-1.5"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Demander un devis</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/directory/${org.id}`)}
                    className="btn-primary !py-2 !px-3.5 text-xs font-bold flex items-center gap-1.5"
                  >
                    <span>Fiche</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default DirectoryList;
