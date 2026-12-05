import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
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
    Navigation
} from 'lucide-react';
import type { Organization } from '../types/directory';
import { directoryService } from '../services/directoryService';
import { calculateDistance, formatDistance, getProximityBadge } from '../utils/distanceCalculator';
import { useAuth } from '../context/AuthContext';

const OrganizationDetail = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [organization, setOrganization] = useState<Organization | null>(null);
    const [loading, setLoading] = useState(true);
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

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

    // Récupérer la localisation de l'utilisateur (depuis son profil terrain ou géolocalisation)
    useEffect(() => {
        // TODO: Récupérer depuis le profil terrain de l'utilisateur si disponible
        // Pour l'instant, on peut demander la géolocalisation du navigateur
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setUserLocation({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    });
                },
                () => {
                    // Géolocalisation refusée ou non disponible
                    console.log('Geolocation not available');
                }
            );
        }
    }, []);

    if (loading) {
        return (
            <div className="max-w-5xl mx-auto p-8">
                <div className="premium-card p-12 animate-pulse bg-slate-50 h-96"></div>
            </div>
        );
    }

    if (!organization) {
        return (
            <div className="max-w-5xl mx-auto p-8">
                <div className="premium-card p-12 text-center">
                    <Award className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-slate-400 mb-2">Organisation introuvable</h2>
                    <p className="text-slate-500 mb-6">Cette organisation n'existe pas ou a été supprimée.</p>
                    <button onClick={() => navigate('/directory')} className="btn-primary">
                        Retour à l'annuaire
                    </button>
                </div>
            </div>
        );
    }

    // Calculer la distance si les coordonnées sont disponibles
    let distance: number | null = null;
    if (userLocation && organization.latitude && organization.longitude) {
        distance = calculateDistance(
            userLocation.lat,
            userLocation.lng,
            organization.latitude,
            organization.longitude
        );
    }

    const proximityBadge = getProximityBadge(distance, true); // TODO: Vérifier si même pays

    return (
        <div className="max-w-5xl mx-auto space-y-8 pb-20">
            {/* Breadcrumb */}
            <button
                onClick={() => navigate('/directory')}
                className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors font-medium"
            >
                <ArrowLeft className="h-4 w-4" />
                Retour à l'annuaire
            </button>

            {/* Header Card */}
            <div className="premium-card overflow-hidden dark:bg-slate-900 dark:border-slate-800">
                <div className="md:flex">
                    {/* Logo Section */}
                    <div className="md:w-64 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center p-8 border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800">
                        {organization.logo_url ? (
                            <img
                                src={organization.logo_url}
                                alt={`Logo ${organization.name}`}
                                className="w-full h-auto object-contain mix-blend-multiply dark:mix-blend-normal"
                            />
                        ) : (
                            <div className="bg-white dark:bg-slate-700 p-6 rounded-2xl shadow-inner">
                                <Award className="h-16 w-16 text-emerald-600 dark:text-emerald-400 opacity-20" />
                            </div>
                        )}
                    </div>

                    {/* Info Section */}
                    <div className="p-8 flex-1">
                        <div className="flex items-start justify-between mb-4">
                            <div className="space-y-2">
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                        {organization.name}
                                    </h1>
                                    {organization.is_certified && (
                                        <div className="text-amber-500" title="Partenaire Certifié">
                                            <ShieldCheck className="h-6 w-6 fill-amber-50 dark:fill-amber-900/30" />
                                        </div>
                                    )}
                                    {organization.is_verified && !organization.is_certified && (
                                        <div className="text-emerald-500" title="Compte Vérifié">
                                            <CheckCircle2 className="h-6 w-6 fill-emerald-50 dark:fill-emerald-900/30" />
                                        </div>
                                    )}
                                    {organization.is_premium && (
                                        <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-black uppercase tracking-widest px-3 py-1 rounded-lg border border-amber-200 dark:border-amber-800 shadow-sm">
                                            Elite
                                        </span>
                                    )}
                                </div>

                                <div className="flex flex-col gap-2 text-sm font-bold text-slate-500 dark:text-slate-400">
                                    <div className="flex items-center gap-1.5">
                                        <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                        {organization.location}
                                    </div>
                                    {organization.local_landmarks && (
                                        <div className="text-xs text-slate-400 dark:text-slate-500 ml-5 lowercase tracking-tight font-medium -mt-1">
                                            📍 Proche de : {organization.local_landmarks}
                                        </div>
                                    )}
                                    {distance !== null && (
                                        <div className="flex flex-col gap-2">
                                            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                                                <Navigation className="h-4 w-4" />
                                                À {formatDistance(distance)} de votre position
                                            </div>
                                            {organization.latitude && organization.longitude && (
                                                <a
                                                    href={`https://www.google.com/maps/dir/?api=1&destination=${organization.latitude},${organization.longitude}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center gap-2 text-xs text-blue-600 hover:text-blue-700 font-bold transition-colors ml-5"
                                                >
                                                    <ExternalLink className="h-3 w-3" />
                                                    Tracer l'itinéraire sur Google Maps
                                                </a>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center gap-2 pt-1">
                                    <div className="flex items-center gap-1 text-amber-500">
                                        <Star className="h-5 w-5 fill-amber-500" />
                                        <span className="font-bold">{organization.rating?.toFixed(1) || 'N/A'}</span>
                                    </div>
                                    <span className="text-sm text-slate-400 dark:text-slate-500">
                                        ({organization.reviews_count || 0} avis)
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Contact Buttons */}
                        <div className="flex flex-wrap gap-3 mt-6">
                            <a
                                href={`https://wa.me/${(organization.whatsapp_number || organization.contact_phone || '').replace(/[^0-9]/g, '')}?text=Bonjour, je vous contacte via Agrorente concernant vos services.`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-emerald-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-emerald-700 transition-all flex items-center gap-2 shadow-lg shadow-emerald-200 dark:shadow-none"
                            >
                                <MessageCircle className="h-4 w-4" />
                                WhatsApp Direct
                            </a>
                            {organization.contact_phone && (
                                <a
                                    href={`tel:${organization.contact_phone}`}
                                    className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                                >
                                    <Phone className="h-4 w-4" />
                                    Appeler
                                </a>
                            )}
                            {organization.contact_email && (
                                <a
                                    href={`mailto:${organization.contact_email}`}
                                    className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                                >
                                    <Mail className="h-4 w-4" />
                                    Email
                                </a>
                            )}
                            {organization.website && (
                                <a
                                    href={organization.website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                                >
                                    <Globe className="h-4 w-4" />
                                    Site web
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-8">
                    {/* Description */}
                    <div className="premium-card p-8 dark:bg-slate-900 dark:border-slate-800">
                        <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-4">
                            À propos
                        </h2>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            {organization.description || 'Expert du secteur agricole engagé pour le développement durable en Afrique.'}
                        </p>
                    </div>

                    {/* Specializations */}
                    {organization.specializations && organization.specializations.length > 0 && (
                        <div className="premium-card p-8 dark:bg-slate-900 dark:border-slate-800">
                            <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-4 flex items-center gap-2">
                                <Award className="h-5 w-5 text-emerald-500" />
                                Spécialisations & Expertises
                            </h2>
                            <div className="flex flex-wrap gap-3">
                                {organization.specializations.map((spec, idx) => (
                                    <span
                                        key={idx}
                                        className="px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-sm font-bold rounded-xl border border-emerald-100 dark:border-emerald-800"
                                    >
                                        {spec.specialization?.name}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="space-y-8">
                    {/* Verification Section */}
                    <div className="premium-card p-6 border-emerald-100 bg-emerald-50/30 dark:bg-slate-900 dark:border-slate-800">
                        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Shield className="h-4 w-4 text-emerald-600" />
                            Confiance & Vérification
                        </h3>

                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${organization.verification_status === 'verified' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                                    <CheckCircle2 className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-black uppercase tracking-tight">Statut Agrorente</p>
                                    <p className="text-sm font-bold text-slate-600 dark:text-slate-400">
                                        {organization.is_certified ? 'Partenaire Certifié' : organization.is_verified ? 'Compte Vérifié' : 'En cours de validation'}
                                    </p>
                                </div>
                            </div>

                            {(organization.registration_number || organization.official_accreditation) && (
                                <div className="pt-4 border-t border-emerald-100/50 dark:border-slate-800 space-y-3">
                                    {organization.registration_number && (
                                        <div>
                                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">N° RCCM / NIF</p>
                                            <p className="text-sm font-mono font-bold text-slate-700 dark:text-slate-300">{organization.registration_number}</p>
                                        </div>
                                    )}
                                    {organization.official_accreditation && (
                                        <div>
                                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Agrément d'État</p>
                                            <p className="text-sm font-mono font-bold text-slate-700 dark:text-slate-300">{organization.official_accreditation}</p>
                                        </div>
                                    )}
                                    {organization.verification_date && (
                                        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold italic">
                                            <Clock className="h-3 w-3" />
                                            Vérifié le {new Date(organization.verification_date).toLocaleDateString()}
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
                <div className="premium-card p-0 overflow-hidden dark:border-slate-800">
                    <div className="h-64 bg-slate-100 dark:bg-slate-800 relative">
                        <iframe
                            title="Localisation"
                            className="w-full h-full"
                            frameBorder="0"
                            src={`https://www.openstreetmap.org/export/embed.html?bbox=${organization.longitude - 0.01},${organization.latitude - 0.01},${organization.longitude + 0.01},${organization.latitude + 0.01}&layer=mapnik&marker=${organization.latitude},${organization.longitude}`}
                        ></iframe>
                    </div>
                </div>
            )}

            {/* Reviews Section */}
            <div className="premium-card p-8 dark:bg-slate-900 dark:border-slate-800">
                <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-6">
                    Avis clients
                </h2>
                {organization.reviews && organization.reviews.length > 0 ? (
                    <div className="space-y-4">
                        {organization.reviews.map((review) => (
                            <div key={review.id} className="border-b border-slate-100 dark:border-slate-800 pb-4 last:border-0">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="flex items-center gap-1 text-amber-500">
                                        {[...Array(5)].map((_, i) => (
                                            <Star
                                                key={i}
                                                className={`h-4 w-4 ${i < review.rating ? 'fill-amber-500' : 'fill-slate-200 dark:fill-slate-700'}`}
                                            />
                                        ))}
                                    </div>
                                    <span className="text-xs text-slate-400 dark:text-slate-500">
                                        {new Date(review.created_at).toLocaleDateString('fr-FR')}
                                    </span>
                                </div>
                                {review.comment && (
                                    <p className="text-sm text-slate-600 dark:text-slate-400">{review.comment}</p>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-slate-400 dark:text-slate-500 text-center py-8">
                        Aucun avis pour le moment. Soyez le premier à laisser un avis !
                    </p>
                )}
            </div>
        </div>
    );
};

export default OrganizationDetail;
