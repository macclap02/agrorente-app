import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, MapPin, Globe, Mail, CheckCircle2, Award, MessageCircle, ExternalLink, Navigation, ShieldCheck } from 'lucide-react';
import type { Organization } from '../../types/directory';
import { formatDistance, getProximityBadge } from '../../utils/distanceCalculator';
import { EmptyDirectory } from '../common/EmptyState';

interface DirectoryListProps {
  organizations: Organization[];
  loading: boolean;
}

const DirectoryList: React.FC<DirectoryListProps> = ({ organizations, loading }) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="grid gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="premium-card p-6 h-48 animate-pulse bg-slate-50 dark:bg-slate-800 border-none"></div>
        ))}
      </div>
    );
  }

  if (organizations.length === 0) {
    return (
      <EmptyDirectory onSearch={() => {}} />
    );
  }

  const getProximityBadgeComponent = (org: Organization) => {
    if (!org.distance) return null;

    const badge = getProximityBadge(org.distance, true); // TODO: Vérifier si même pays

    const badgeConfig = {
      local: {
        bg: 'bg-emerald-50 dark:bg-emerald-900/20',
        text: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-emerald-200 dark:border-emerald-800',
        label: '📍 Local'
      },
      regional: {
        bg: 'bg-blue-50 dark:bg-blue-900/20',
        text: 'text-blue-700 dark:text-blue-400',
        border: 'border-blue-200 dark:border-blue-800',
        label: '🌍 Régional'
      },
      international: {
        bg: 'bg-amber-50 dark:bg-amber-900/20',
        text: 'text-amber-700 dark:text-amber-400',
        border: 'border-amber-200 dark:border-amber-800',
        label: '✈️ International'
      }
    };

    const config = badgeConfig[badge];

    return (
      <span className={`${config.bg} ${config.text} ${config.border} text-xs font-black uppercase tracking-widest px-2 py-0.5 rounded-lg border shadow-sm`}>
        {config.label}
      </span>
    );
  };

  return (
    <div className="grid gap-6">
      {organizations.map((org) => (
        <div
          key={org.id}
          className="premium-card group hover:-translate-y-1 transition-all overflow-hidden border-slate-100 dark:border-slate-800 flex flex-col md:flex-row dark:bg-slate-900"
        >
          {/* Logo/Image Section */}
          <div className="md:w-48 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800 h-48 md:h-auto overflow-hidden relative">
            {org.logo_url ? (
              <div className="p-6 h-full w-full flex items-center justify-center">
                <img
                  src={org.logo_url}
                  alt={`Logo ${org.name}`}
                  className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal group-hover:scale-110 transition-transform duration-500"
                />
              </div>
            ) : org.image_url ? (
              <img
                src={org.image_url}
                alt={org.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
              />
            ) : (
              <div className="bg-white dark:bg-slate-700 p-4 rounded-2xl shadow-inner text-emerald-600 dark:text-emerald-400">
                <Award className="h-10 w-10 opacity-20" />
              </div>
            )}
            
            {/* Source overlay for images */}
            {(org.id.startsWith('osm-') || org.id.startsWith('wd-')) && (
              <div className="absolute bottom-2 right-2 bg-black/40 backdrop-blur-md text-xs text-white px-1.5 py-0.5 rounded font-black uppercase tracking-widest">
                Source: {org.id.startsWith('osm-') ? 'OSM' : 'Wikidata'}
              </div>
            )}
          </div>

          {/* Info Section */}
          <div className="p-8 flex-1 flex flex-col">
            <div className="flex items-start justify-between mb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                    {org.name}
                  </h3>
                  
                  {/* Source Badge */}
                  {org.id.startsWith('static-') ? (
                    <span className="bg-blue-100 text-blue-700 text-xs font-black uppercase tracking-widest px-1.5 py-0.5 rounded border border-blue-200">Expert / Institution</span>
                  ) : org.id.startsWith('wd-') ? (
                    <span className="bg-purple-100 text-purple-700 text-xs font-black uppercase tracking-widest px-1.5 py-0.5 rounded border border-purple-200">Institution (Wikidata)</span>
                  ) : org.id.startsWith('osm-') ? (
                    <span className="bg-slate-100 text-slate-500 text-xs font-black uppercase tracking-widest px-1.5 py-0.5 rounded border border-slate-200">Communauté (OSM)</span>
                  ) : (
                    <span className="bg-emerald-100 text-emerald-700 text-xs font-black uppercase tracking-widest px-1.5 py-0.5 rounded border border-emerald-200">Partenaire Officiel</span>
                  )}

                  {org.is_certified && (
                    <div className="text-amber-500" title="Partenaire Certifié Agrorente">
                      <ShieldCheck className="h-5 w-5 fill-amber-50" />
                    </div>
                  )}
                  {org.is_verified && !org.is_certified && (
                    <div className="text-emerald-500" title="Compte Vérifié">
                      <CheckCircle2 className="h-5 w-5 fill-emerald-50" />
                    </div>
                  )}
                  {org.is_premium && (
                    <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-black uppercase tracking-widest px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800 shadow-sm">
                      Elite
                    </span>
                  )}
                  {getProximityBadgeComponent(org)}
                </div>
                <div className="flex items-center gap-3 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex-wrap">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      {org.location || 'Afrique de l\'Ouest'}
                    </div>
                    {org.local_landmarks && (
                      <div className="text-xs text-slate-400 dark:text-slate-500 ml-4 lowercase tracking-tight font-medium">
                        📍 Proche de : {org.local_landmarks}
                      </div>
                    )}
                  </div>
                  {org.distance && (
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <Navigation className="h-3.5 w-3.5" />
                        À {formatDistance(org.distance)}
                      </div>
                      {org.latitude && org.longitude && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${org.latitude},${org.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-500 hover:text-blue-600 font-bold ml-4 lowercase tracking-tight flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink className="h-2.5 w-2.5" />
                          Ouvrir dans Maps
                        </a>
                      )}
                    </div>
                  )}
                  <div className="h-1 w-1 bg-slate-200 dark:bg-slate-600 rounded-full"></div>
                  <div className="flex items-center gap-1 text-amber-500">
                    <Star className="h-3.5 w-3.5 fill-amber-500" />
                    {org.rating?.toFixed(1) || 'N/A'}
                    <span className="text-slate-400 dark:text-slate-500 font-medium ml-0.5 lowercase tracking-normal text-xs">
                      ({org.reviews_count || 0} avis)
                    </span>
                  </div>
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-2">
                <a
                  href={`https://wa.me/${(org.whatsapp_number || org.contact_phone)?.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-emerald-50 text-emerald-700 p-2.5 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                  title="Contacter par WhatsApp"
                >
                  <MessageCircle className="h-5 w-5" />
                </a>
              </div>
            </div>

            <p className="text-slate-600 text-sm leading-relaxed line-clamp-2 font-medium mb-6">
              {org.description || 'Expert du secteur agricole engagé pour le développement durable en Afrique.'}
            </p>

            <div className="mt-auto flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-6 border-t border-slate-50">
              <div className="flex flex-wrap gap-2">
                {org.specializations?.slice(0, 3).map((spec, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 bg-slate-100 text-slate-600 text-xs font-black uppercase tracking-widest rounded-lg"
                  >
                    {spec.specialization?.name}
                  </span>
                ))}
                {org.specializations && org.specializations.length > 3 && (
                  <span className="text-xs font-bold text-slate-400 flex items-center">+{org.specializations.length - 3}</span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {org.website && (
                  <a
                    href={org.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"
                    title="Visiter le site web"
                  >
                    <Globe className="h-5 w-5" />
                  </a>
                )}
                {org.contact_email && (
                  <a
                    href={`mailto:${org.contact_email}`}
                    className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"
                    title="Envoyer un email"
                  >
                    <Mail className="h-5 w-5" />
                  </a>
                )}
                <button
                  onClick={() => navigate(`/directory/${org.id}`)}
                  className="btn-primary !py-2 !px-4 text-xs font-bold flex items-center gap-2"
                >
                  <span>Fiche Détail</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default DirectoryList;
