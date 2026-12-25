import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Smartphone,
  MapPin,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Image as ImageIcon,
  Globe,
  FileText,
  Zap,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { directoryService, DEFAULT_ORGANIZATION_TYPES } from '../services/directoryService';
import { verificationService } from '../services/verificationService';
import { isPocketBaseConfigured } from '../lib/pocketbase';
import LocationPicker from '../components/ui/LocationPicker';
import { useAuth } from '../context/AuthContext';
import { useCountryPack } from '../context/CountryPackContext';
import { africanCountries } from '../data/countries';
import { makeSpecializations } from '../utils/directoryUtils';
import {
  checkActionRateLimit,
  detectSuspiciousContent,
  recordRateLimitedAction,
} from '../utils/antiScamService';

const RegisterOrganization = () => {
  const navigate = useNavigate();
  const { user, createQuickAccount } = useAuth();
  const { activePack } = useCountryPack();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    type_id: '',
    description: '',
    location: '',
    country: activePack?.countryName || 'Bénin',
    specializations_raw: '',
    contact_email: '',
    contact_phone: '',
    whatsapp_number: '',
    website: '',
    local_landmarks: '',
    registration_number: '',
    official_accreditation: '',
    position_title: '',
    latitude: null as number | null,
    longitude: null as number | null,
  });

  const [files, setFiles] = useState<{
    id_document: File | null;
    selfie: File | null;
    business_doc: File | null;
  }>({
    id_document: null,
    selfie: null,
    business_doc: null,
  });

  const [types, setTypes] = useState<{ id: string; name: string }[]>(DEFAULT_ORGANIZATION_TYPES);

  useEffect(() => {
    directoryService
      .getOrganizationTypes()
      .then((list) => {
        if (list && list.length > 0) setTypes(list);
      })
      .catch(() => setTypes(DEFAULT_ORGANIZATION_TYPES));
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLocationSelect = (lat: number, lng: number) => {
    setFormData((prev) => ({ ...prev, latitude: lat, longitude: lng }));
  };

  const handleFileChange = (
    type: 'id_document' | 'selfie' | 'business_doc',
    file: File | null
  ) => {
    setFiles((prev) => ({ ...prev, [type]: file }));
  };

  const handleQuickAuth = async () => {
    setAuthLoading(true);
    setSubmitError(null);
    try {
      const res = await createQuickAccount();
      if (!res.success) {
        setSubmitError(res.error || 'Impossible de créer un accès rapide.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSubmitError(null);

    const rate = checkActionRateLimit('org_register', 2);
    if (!rate.allowed) {
      setSubmitError('Limite anti-spam atteinte (2 dépôts de fiche / 24h).');
      setLoading(false);
      return;
    }

    const scan = detectSuspiciousContent(`${formData.name} ${formData.description}`);
    if (scan.flagged) {
      setSubmitError(
        `Contenu bloqué par notre protection anti-fraude : ${scan.reasons[0]}. Veuillez décrire votre activité de façon factuelle sans promesse financière abusive.`
      );
      setLoading(false);
      return;
    }

    try {
      let activeUser = user;
      // Si l'utilisateur n'est pas encore connecté, crée un compte rapide automatiquement au lieu de jeter son dossier !
      if (!activeUser) {
        const quick = await createQuickAccount();
        if (!quick.success || !quick.user) {
          setSubmitError('Veuillez vous connecter pour finaliser le dépôt de votre dossier partenaire.');
          setLoading(false);
          return;
        }
        activeUser = quick.user as typeof user;
      }

      const { position_title, specializations_raw, ...orgData } = formData;
      const specList = specializations_raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const selectedType = types.find((t) => t.id === formData.type_id);
      const org = await directoryService.createOrganization({
        ...orgData,
        type: selectedType ? { ...selectedType, created_at: new Date().toISOString() } : undefined,
        specializations:
          specList.length > 0 ? makeSpecializations(`local-${Date.now()}`, specList) : [],
        latitude: formData.latitude ?? undefined,
        longitude: formData.longitude ?? undefined,
        verification_status: 'pending',
        is_premium: false,
        is_verified: false,
        is_certified: false,
        rating: 0,
        reviews_count: 0,
        owner_id: activeUser?.id || 'poc-user',
      });

      if (
        isPocketBaseConfigured &&
        activeUser?.id &&
        files.id_document &&
        files.selfie &&
        files.business_doc
      ) {
        try {
          await verificationService.createUserVerification(
            activeUser.id,
            {
              id_document: files.id_document,
              selfie: files.selfie,
              business_doc: files.business_doc,
            },
            {
              organization_id: org.id,
              position_title,
              status: 'pending',
              is_investor: false,
            }
          );
        } catch {
          // Fiche déjà créée localement ou sur PocketBase
        }
      }

      recordRateLimitedAction('org_register');
      setStep(4);
    } catch (error) {
      console.error('Error registering organization:', error);
      setSubmitError("Une erreur est survenue lors de l'enregistrement. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

  const canSubmit = Boolean(
    formData.name.trim() &&
      formData.country.trim() &&
      formData.position_title.trim() &&
      (!isPocketBaseConfigured || (files.id_document && files.selfie && files.business_doc))
  );

  return (
    <div className="max-w-3xl mx-auto py-10 px-4 space-y-6 animate-fadeIn">
      {/* Alerte douce d'authentification EN AMONT (plus de piège à l'étape 3 !) */}
      {!user && step < 4 && (
        <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-black text-amber-950 dark:text-amber-200">
                Vous n’êtes pas encore connecté
              </p>
              <p className="text-amber-800/90 dark:text-amber-300/90 mt-0.5">
                Connectez-vous ou activez un accès rapide en 1 clic avant de soumettre votre fiche pour pouvoir gérer vos demandes de devis B2B.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleQuickAuth}
              disabled={authLoading}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
            >
              <Zap className="h-3.5 w-3.5" />
              {authLoading ? 'Activation...' : 'Accès rapide'}
            </button>
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-black uppercase tracking-wider"
            >
              Connexion
            </Link>
          </div>
        </div>
      )}

      {/* Stepper */}
      <div className="flex items-center justify-between mb-6">
        {[
          { num: 1, label: 'Identité' },
          { num: 2, label: 'Terrain & GPS' },
          { num: 3, label: 'Vérification' },
        ].map((s, idx) => (
          <div key={s.num} className="flex items-center flex-1 last:flex-none">
            <div className="flex items-center gap-2">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-black transition-all ${
                  step >= s.num
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                }`}
              >
                {step > s.num ? <CheckCircle2 className="h-5 w-5" /> : s.num}
              </div>
              <span className="hidden sm:inline text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                {s.label}
              </span>
            </div>
            {idx < 2 && (
              <div
                className={`flex-1 h-1 mx-4 rounded-full ${
                  step > s.num ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {submitError && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm font-bold flex items-center gap-2">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {submitError}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-100 dark:border-slate-800">
        {step === 1 && (
          <div className="space-y-6 animate-fadeIn">
            <header className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-black uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" /> Réseau B2B AgroRente Africa
              </div>
              <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Identité de votre Organisation
              </h1>
              <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
                Apparaissez sur la carte, dans l’annuaire et recevez directement des demandes de devis des exploitants et investisseurs.
              </p>
            </header>

            <div className="space-y-5">
              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                    Nom de l'Organisation *
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                    placeholder="Ex: Pépinière Allada / Coopérative Cajou"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                    Secteur / Type d'Acteur *
                  </label>
                  <select
                    name="type_id"
                    value={formData.type_id}
                    onChange={handleChange}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                  >
                    <option value="">Sélectionner...</option>
                    {types.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                  Filières &amp; Expertises (séparées par des virgules)
                </label>
                <input
                  type="text"
                  name="specializations_raw"
                  value={formData.specializations_raw}
                  onChange={handleChange}
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                  placeholder="Ex: Ananas, Anacarde, Irrigation goutte-à-goutte, Semences certifiées"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                  E-mail professionnel
                </label>
                <input
                  type="email"
                  name="contact_email"
                  value={formData.contact_email}
                  onChange={handleChange}
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                  placeholder="contact@votre-organisation.com"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                    Téléphone Appel
                  </label>
                  <input
                    type="tel"
                    name="contact_phone"
                    value={formData.contact_phone}
                    onChange={handleChange}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                    placeholder="+229 01 XX XX XX XX"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                    Numéro WhatsApp B2B
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      name="whatsapp_number"
                      value={formData.whatsapp_number}
                      onChange={handleChange}
                      className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none pl-12"
                      placeholder="Ex: 2290197000000"
                    />
                    <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500 h-5 w-5" />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                  Présentation de vos services
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none min-h-[110px]"
                  placeholder="Décrivez vos capacités de fourniture, zones desservies, certifications..."
                />
              </div>

              <button
                type="button"
                onClick={nextStep}
                disabled={!formData.name.trim()}
                className="btn-primary w-full py-4 flex items-center justify-center gap-3 text-base disabled:opacity-50"
              >
                Continuer <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-fadeIn">
            <header>
              <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Ancrage Terrain &amp; Géolocalisation
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium text-sm">
                Permet aux porteurs de projets de vous repérer sur la Carte interactive et de calculer la distance depuis leur parcelle.
              </p>
            </header>

            <div className="space-y-5">
              <div className="space-y-3">
                <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                  Point GPS (cliquez sur la carte)
                </label>
                <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 h-64 bg-slate-50">
                  <LocationPicker onLocationSelect={handleLocationSelect} />
                </div>
                {formData.latitude ? (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 justify-end">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Position enregistrée ({formData.latitude.toFixed(4)},{' '}
                    {formData.longitude?.toFixed(4)})
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 italic text-right">
                    Optionnel mais fortement recommandé pour apparaître sur la Carte Annuaire
                  </p>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                    Pays *
                  </label>
                  <select
                    name="country"
                    value={formData.country}
                    onChange={handleChange}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                  >
                    {africanCountries.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                    Ville / Commune *
                  </label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                    placeholder="Ex: Allada / Parakou / Korhogo"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                  Repères Locaux (Terrain)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="local_landmarks"
                    value={formData.local_landmarks}
                    onChange={handleChange}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none pl-12"
                    placeholder="Ex: Carrefour IITA, face station-service"
                  />
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-500 h-5 w-5" />
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={prevStep}
                  className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Retour
                </button>
                <button
                  type="button"
                  onClick={nextStep}
                  className="flex-[2] btn-primary py-4 flex items-center justify-center gap-3 text-base"
                >
                  Continuer <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <form onSubmit={handleSubmit} className="space-y-6 animate-fadeIn">
            <header>
              <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Crédibilité &amp; Validation
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium text-sm">
                Complétez vos justificatifs pour obtenir le badge « Partenaire Vérifié AgroRente ».
              </p>
            </header>

            <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border-l-4 border-blue-500 rounded-2xl flex gap-3">
              <ShieldCheck className="h-6 w-6 text-blue-600 dark:text-blue-400 shrink-0" />
              <p className="text-xs text-blue-900 dark:text-blue-200 font-medium leading-relaxed">
                Les dossiers complets (RCCM/IFU + pièce d’identité) bénéficient d’une validation prioritaire sous 48h et du badge de confiance.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                  Numéro RCCM / IFU / NIF
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="registration_number"
                    value={formData.registration_number}
                    onChange={handleChange}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none pl-12"
                    placeholder="Ex: RB/COT/2024/B/0000"
                  />
                  <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-5 w-5" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                  Fonction du déclarant *
                </label>
                <input
                  type="text"
                  name="position_title"
                  required
                  value={formData.position_title}
                  onChange={handleChange}
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                  placeholder="Ex: Gérant, Président Coopérative..."
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                  Agrément Pro (Optionnel)
                </label>
                <input
                  type="text"
                  name="official_accreditation"
                  value={formData.official_accreditation}
                  onChange={handleChange}
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                  placeholder="Agrément semencier / phytosanitaire..."
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">
                  Site Web / Page Pro
                </label>
                <div className="relative">
                  <input
                    type="url"
                    name="website"
                    value={formData.website}
                    onChange={handleChange}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none pl-12"
                    placeholder="https://votresite.com"
                  />
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest">
                Pièces justificatives {!isPocketBaseConfigured && '(Optionnel en mode démo)'}
              </h3>

              <div className="grid md:grid-cols-3 gap-4">
                {[
                  { key: 'id_document' as const, label: 'CNI / Passeport', accept: 'image/*,.pdf', icon: ImageIcon },
                  { key: 'selfie' as const, label: 'Selfie avec pièce', accept: 'image/*', icon: Smartphone },
                  { key: 'business_doc' as const, label: 'RCCM / Statuts', accept: 'image/*,.pdf', icon: FileText },
                ].map((doc) => {
                  const file = files[doc.key];
                  const IconComp = doc.icon;
                  return (
                    <div key={doc.key} className="relative group cursor-pointer">
                      <input
                        type="file"
                        accept={doc.accept}
                        onChange={(e) => handleFileChange(doc.key, e.target.files?.[0] || null)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div
                        className={`p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border-2 border-dashed ${
                          file
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                            : 'border-slate-200 dark:border-slate-700'
                        } flex flex-col items-center justify-center text-center transition-colors h-28`}
                      >
                        {file ? (
                          <>
                            <CheckCircle2 className="h-6 w-6 text-emerald-600 mb-1.5" />
                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 truncate w-full px-1">
                              {file.name}
                            </span>
                          </>
                        ) : (
                          <>
                            <IconComp className="h-5 w-5 text-slate-400 mb-1.5" />
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                              {doc.label}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={prevStep}
                className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Retour
              </button>
              <button
                type="submit"
                disabled={loading || !canSubmit}
                className="flex-[2] btn-primary py-4 flex items-center justify-center gap-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Enregistrement...' : 'Publier ma fiche partenaire'}
                {!loading && <CheckCircle2 className="h-5 w-5" />}
              </button>
            </div>
          </form>
        )}

        {step === 4 && (
          <div className="text-center space-y-6 animate-slideUp py-4">
            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/40 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
            </div>
            <header className="space-y-2">
              <h1 className="text-3xl font-black text-slate-900 dark:text-white">
                Fiche Partenaire enregistrée !
              </h1>
              <p className="text-slate-600 dark:text-slate-300 max-w-md mx-auto text-sm font-medium">
                Votre organisation <strong>{formData.name}</strong> est maintenant référencée et soumise à validation pour l’attribution du badge Certifié.
              </p>
            </header>

            <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto pt-2">
              <button type="button" onClick={() => navigate('/directory')} className="btn-primary py-3.5 text-sm">
                Voir dans l'annuaire
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 py-3.5 rounded-xl font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Accueil
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-slate-400 text-xs font-bold uppercase tracking-widest">
        AgroRente Africa Professional Network
      </p>
    </div>
  );
};

export default RegisterOrganization;
