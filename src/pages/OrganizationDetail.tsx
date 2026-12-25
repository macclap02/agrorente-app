import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Globe,
  Mail,
  Phone,
  CheckCircle2,
  Award,
  Star,
  MessageCircle,
  Clock,
  Shield,
  ShieldCheck,
  ExternalLink,
  Navigation,
  Send,
  Lock,
  Flag,
} from 'lucide-react';
import type { Organization } from '../types/directory';
import { directoryService } from '../services/directoryService';
import { calculateDistance, formatDistance, getProximityBadge } from '../utils/distanceCalculator';
import { getWhatsAppUrl, normalizeDirectoryText } from '../utils/directoryUtils';
import { useCountryPack } from '../context/CountryPackContext';
import { useAuth } from '../context/AuthContext';
import { canAccessDirectDirectoryContacts } from '../utils/premium';
import { checkActionRateLimit, submitAbuseReport } from '../utils/antiScamService';
import AntiScamBanner from '../components/common/AntiScamBanner';
import PartnerLeadModal from '../components/directory/PartnerLeadModal';

const OrganizationDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activePack } = useCountryPack();
  const canSeeDirectContacts = canAccessDirectDirectoryContacts(user);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [showReportBox, setShowReportBox] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrganization = async () => {
      if (!id) return;

      try {
        setLoading(true);
        const org = await directoryService.getOrganizationById(id);
        setOrganization(org);
      } catch (error) {
        console.error('Error fetching organization:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrganization();
  }, [id]);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        () => {
          // Géolocalisation refusée ou indisponible
        }
      );
    }
  }, []);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-8">
        <div className="premium-card p-12 animate-pulse bg-slate-100 dark:bg-slate-800 h-96" />
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="max-w-5xl mx-auto p-8">
        <div className="premium-card p-12 text-center bg-white dark:bg-slate-900">
          <Award className="h-16 w-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-700 dark:text-slate-200 mb-2">
            Organisation introuvable
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mb-6">
            Cette organisation n'existe pas ou a été supprimée.
          </p>
          <button type="button" onClick={() => navigate('/directory')} className="btn-primary">
            Retour à l'annuaire
          </button>
        </div>
      </div>
    );
  }

  let distance: number | null = null;
  if (userLocation && organization.latitude && organization.longitude) {
    distance = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      organization.latitude,
      organization.longitude
    );
  }

  const sameCountry = activePack
    ? normalizeDirectoryText(organization.country) === normalizeDirectoryText(activePack.countryName)
    : true;
  const proximityBadge = distance !== null ? getProximityBadge(distance, sameCountry) : null;
  const waUrl = getWhatsAppUrl(organization);

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20 animate-fadeIn">
      {/* Breadcrumb */}
      <button
        type="button"
        onClick={() => navigate('/directory')}
        className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors font-bold text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à l'annuaire
      </button>

      {/* Header Card */}
      <div className="premium-card overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
        <div className="md:flex">
          {/* Logo Section */}
          <div className="md:w-64 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center p-8 border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800">
            {organization.logo_url ? (
              <img
                src={organization.logo_url}
                alt={`Logo ${organization.name}`}
                className="w-full h-auto max-h-40 object-contain mix-blend-multiply dark:mix-blend-normal"
              />
            ) : (
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-inner border border-slate-100 dark:border-slate-700">
                <Award className="h-14 w-14 text-emerald-600 dark:text-emerald-400 opacity-50" />
              </div>
            )}
          </div>

          {/* Info Section */}
          <div className="p-8 flex-1">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  {organization.name}
                </h1>
                {organization.is_certified && (
                  <span className="text-amber-500" title="Partenaire Certifié">
                    <ShieldCheck className="h-6 w-6 fill-amber-50 dark:fill-amber-900/30" />
                  </span>
                )}
                {organization.is_verified && !organization.is_certified && (
                  <span className="text-emerald-500" title="Compte Vérifié">
                    <CheckCircle2 className="h-6 w-6 fill-emerald-50 dark:fill-emerald-900/30" />
                  </span>
                )}
                {organization.is_premium && (
                  <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 text-xs font-black uppercase tracking-widest px-3 py-1 rounded-lg border border-amber-200 dark:border-amber-800">
                    ⭐ Elite
                  </span>
                )}
                {proximityBadge && (
                  <span className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-black uppercase px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    {proximityBadge === 'local'
                      ? '📍 Local'
                      : proximityBadge === 'regional'
                        ? '🌍 Régional'
                        : '✈️ International'}
                  </span>
                )}
              </div>

              {organization.type?.name && (
                <p className="text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                  {organization.type.name}
                </p>
              )}

              <div className="flex flex-col gap-2 text-sm font-bold text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {organization.location}
                    {organization.country && !organization.location?.includes(organization.country)
                      ? `, ${organization.country}`
                      : ''}
                  </span>
                </div>
                {organization.local_landmarks && (
                  <div className="text-xs text-slate-400 dark:text-slate-500 ml-5 font-medium">
                    📍 Proche de : {organization.local_landmarks}
                  </div>
                )}
                {distance !== null && (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <Navigation className="h-4 w-4" />
                      À {formatDistance(distance)} de votre position
                    </div>
                    {organization.latitude && organization.longitude && (
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${organization.latitude},${organization.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Itinéraire Google Maps
                      </a>
                    )}
                  </div>
                )}
              </div>

              {organization.rating > 0 && (
                <div className="flex items-center gap-2 pt-1">
                  <div className="flex items-center gap-1 text-amber-500">
                    <Star className="h-5 w-5 fill-amber-500" />
                    <span className="font-bold">{organization.rating.toFixed(1)}</span>
                  </div>
                  <span className="text-sm text-slate-400 dark:text-slate-500">
                    ({organization.reviews_count || 0} avis)
                  </span>
                </div>
              )}
            </div>

            {/* Contact Buttons (Anti-scraping : coordonnées directes réservées Exploitant/Investisseur + fiches vérifiées) */}
            <div className="flex flex-wrap gap-3 mt-6">
              <button
                type="button"
                onClick={() => setShowLeadModal(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg shadow-emerald-600/20"
              >
                <Send className="h-4 w-4" />
                Demander un devis / Mise en relation
              </button>

              {canSeeDirectContacts && organization.is_verified ? (
                <>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-emerald-600 hover:text-white transition-all flex items-center gap-2"
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp Direct
                    </a>
                  )}

                  {organization.contact_phone && (
                    <a
                      href={`tel:${organization.contact_phone}`}
                      className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                    >
                      <Phone className="h-4 w-4" />
                      Appeler
                    </a>
                  )}

                  {organization.contact_email && (
                    <a
                      href={`mailto:${organization.contact_email}`}
                      className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                    >
                      <Mail className="h-4 w-4" />
                      Email
                    </a>
                  )}
                </>
              ) : (
                (waUrl || organization.contact_phone || organization.contact_email) && (
                  <Link
                    to="/premium"
                    className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 px-4 py-2.5 rounded-xl font-bold text-xs hover:border-emerald-500 transition-colors flex items-center gap-2"
                  >
                    <Lock className="h-3.5 w-3.5 text-amber-500" />
                    Contacts directs protégés (Pack Exploitant)
                  </Link>
                )
              )}

              {organization.website && (
                <a
                  href={organization.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                >
                  <Globe className="h-4 w-4" />
                  Site web
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowReportBox((v) => !v);
                  setReportStatus(null);
                }}
                className="bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 px-3.5 py-2.5 rounded-xl font-bold text-xs hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors flex items-center gap-1.5"
              >
                <Flag className="h-3.5 w-3.5" />
                Signaler un abus
              </button>
            </div>

            {showReportBox && (
              <div className="mt-4 p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800 space-y-3">
                <p className="text-xs font-black text-rose-900 dark:text-rose-200 uppercase tracking-wider">
                  Signaler cette fiche (usurpation, demande d’argent suspecte, faux contact)
                </p>
                {reportStatus ? (
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{reportStatus}</p>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const limit = checkActionRateLimit('abuse_report', 5);
                      if (!limit.allowed) {
                        setReportStatus('Limite de signalements atteinte pour aujourd’hui.');
                        return;
                      }
                      await submitAbuseReport({
                        target_type: 'organization',
                        target_name: organization.name,
                        target_id: organization.id,
                        reason: reportReason.trim(),
                        reporter_contact: user?.email || undefined,
                      });
                      setReportReason('');
                      setReportStatus('✓ Signalement enregistré. Notre équipe sécurité vérifie cette fiche.');
                    }}
                    className="flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      required
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Expliquez brièvement le comportement suspect…"
                      className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-xs font-medium text-slate-900 dark:text-white outline-none"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black uppercase tracking-wider shrink-0"
                    >
                      Envoyer
                    </button>
                  </form>
                )}
              </div>
            )}

            <AntiScamBanner compact className="mt-5" />
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">
          <div className="premium-card p-8 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
            <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight mb-4">
              À propos
            </h2>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {organization.description ||
                'Acteur du secteur agricole engagé pour le développement durable en Afrique.'}
            </p>
          </div>

          {organization.specializations && organization.specializations.length > 0 && (
            <div className="premium-card p-8 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight mb-4 flex items-center gap-2">
                <Award className="h-5 w-5 text-emerald-500" />
                Spécialisations &amp; Filières couvertes
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {organization.specializations.map((spec, idx) => (
                  <span
                    key={idx}
                    className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-black rounded-xl border border-emerald-200/70 dark:border-emerald-800"
                  >
                    {spec.specialization?.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="premium-card p-6 border border-emerald-100 bg-emerald-50/30 dark:bg-slate-900 dark:border-slate-800">
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-widest mb-4 flex items-center gap-2">
              <Shield className="h-4 w-4 text-emerald-600" />
              Confiance &amp; Vérification
            </h3>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-lg ${
                    organization.verification_status === 'verified'
                      ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                  }`}
                >
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white">
                    Statut AgroRente
                  </p>
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                    {organization.is_certified
                      ? 'Partenaire Certifié'
                      : organization.is_verified
                        ? 'Compte Vérifié'
                        : 'En cours de validation'}
                  </p>
                </div>
              </div>

              {(organization.registration_number || organization.official_accreditation) && (
                <div className="pt-4 border-t border-emerald-100/50 dark:border-slate-800 space-y-3">
                  {organization.registration_number && (
                    <div>
                      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                        N° RCCM / NIF
                      </p>
                      <p className="text-sm font-mono font-bold text-slate-700 dark:text-slate-300">
                        {organization.registration_number}
                      </p>
                    </div>
                  )}
                  {organization.official_accreditation && (
                    <div>
                      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                        Agrément d'État
                      </p>
                      <p className="text-sm font-mono font-bold text-slate-700 dark:text-slate-300">
                        {organization.official_accreditation}
                      </p>
                    </div>
                  )}
                  {organization.verification_date && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold italic">
                      <Clock className="h-3 w-3" />
                      Vérifié le {new Date(organization.verification_date).toLocaleDateString('fr-FR')}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Map */}
      {organization.latitude && organization.longitude && (
        <div className="premium-card p-0 overflow-hidden border border-slate-200 dark:border-slate-800">
          <div className="h-64 bg-slate-100 dark:bg-slate-800 relative">
            <iframe
              title={`Localisation de ${organization.name}`}
              className="w-full h-full"
              frameBorder="0"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${organization.longitude - 0.02},${organization.latitude - 0.02},${organization.longitude + 0.02},${organization.latitude + 0.02}&layer=mapnik&marker=${organization.latitude},${organization.longitude}`}
            />
          </div>
        </div>
      )}

      {/* Reviews Section */}
      <div className="premium-card p-8 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
        <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight mb-6">
          Avis clients
        </h2>
        {organization.reviews && organization.reviews.length > 0 ? (
          <div className="space-y-4">
            {organization.reviews.map((review) => (
              <div
                key={review.id}
                className="border-b border-slate-100 dark:border-slate-800 pb-4 last:border-0"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex items-center gap-1 text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < review.rating ? 'fill-amber-500' : 'fill-slate-200 dark:fill-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {new Date(review.created_at).toLocaleDateString('fr-FR')}
                  </span>
                </div>
                {review.comment && (
                  <p className="text-sm text-slate-600 dark:text-slate-300">{review.comment}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-400 dark:text-slate-500 text-center py-6 text-sm">
            Aucun avis pour le moment. Contactez ce partenaire via le bouton « Demander un devis » ci-dessus.
          </p>
        )}
      </div>

      <PartnerLeadModal
        organization={showLeadModal ? organization : null}
        onClose={() => setShowLeadModal(false)}
      />
    </div>
  );
};

export default OrganizationDetail;
