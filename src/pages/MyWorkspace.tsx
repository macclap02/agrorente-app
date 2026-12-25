import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  FileKey2,
  GitCompare,
  Heart,
  KeyRound,
  Layers,
  Lock,
  MapPin,
  Pin,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { CooperativeAggregationTab } from '../components/workspace/CooperativeAggregationTab';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../hooks/useFavorites';
import { crops as allCrops } from '../data/crops';
import { africanCountries } from '../data/countries';
import {
  canUsePatrimonialVault,
  getMaxParcels,
  getSubscriptionTier,
} from '../utils/premium';
import {
  DEFAULT_CHECKLIST,
  deleteUserParcel,
  deleteUserProjection,
  duplicateProjection,
  listUserParcels,
  listUserProjections,
  saveUserParcel,
  togglePinProjection,
} from '../services/landWorkspaceService';
import {
  exportNotaryTransmissionPDF,
  issueNewRecoveryCode,
  loadVaultConfig,
  revokeRecoveryCode,
  setVaultPin,
  verifyVaultPin,
} from '../services/vaultService';
import type {
  LandParcel,
  LegalStatusType,
  ParcelChecklist,
  ParcelMaturityStatus,
  PatrimonialParcelDetails,
  PatrimonialVaultConfig,
  SavedProjection,
} from '../types/workspace';

type WorkspaceTab = 'parcels' | 'cooperative' | 'vault' | 'account';

interface MyWorkspaceProps {
  initialTab?: WorkspaceTab;
}

const STATUS_META: Record<ParcelMaturityStatus, { label: string; badge: string }> = {
  thinking: { label: 'En réflexion', badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  validated: { label: 'Scénario retenu', badge: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300' },
  preparing: { label: 'En préparation', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  active: { label: 'En exploitation', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
};

const CHECKLIST_LABELS: { key: keyof ParcelChecklist; label: string }[] = [
  { key: 'titleVerified', label: 'Statut foncier vérifié' },
  { key: 'waterSecured', label: 'Accès à l’eau sécurisé' },
  { key: 'soilAnalyzed', label: 'Sol / terrain évalué' },
  { key: 'budgetReady', label: 'Budget de campagne bouclé' },
  { key: 'operatorIdentified', label: 'Équipe ou gérant identifié' },
];

const EMPTY_PATRIMONIAL: PatrimonialParcelDetails = {
  legalStatus: 'convention_vente',
  legalReference: '',
  acquisitionDate: '',
  acquisitionCostFcfa: 0,
  isRental: false,
  caretakerName: '',
  caretakerPhone: '',
  notaryName: '',
  notaryCity: '',
  notaryPhone: '',
  notaryFileRef: '',
  originalsLocation: '',
  confidentialNotes: '',
};

const fmtFcfa = (v: number) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(v)) + ' FCFA';

const MyWorkspace: React.FC<MyWorkspaceProps> = ({ initialTab = 'parcels' }) => {
  const { user } = useAuth();
  const { favorites } = useFavorites();
  const userId = user?.id || 'guest';

  const tier = getSubscriptionTier(user);
  const maxParcels = getMaxParcels(user);
  const vaultAllowed = canUsePatrimonialVault(user);

  const [tab, setTab] = useState<WorkspaceTab>(initialTab);
  const [parcels, setParcels] = useState<LandParcel[]>([]);
  const [projections, setProjections] = useState<SavedProjection[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastSavedText, setLastSavedText] = useState<string>('');

  // Formulaire ajout / édition parcelle
  const [showParcelForm, setShowParcelForm] = useState(false);
  const [editingParcelId, setEditingParcelId] = useState<string | null>(null);
  const [parcelForm, setParcelForm] = useState({
    name: '',
    country: 'Bénin',
    region: '',
    areaHa: '2',
    soilType: 'limoneux',
    soilPh: '',
    topography: 'plateau' as LandParcel['topography'],
    waterAccess: 'borehole' as LandParcel['waterAccess'],
    gpsCoordinates: '',
    ownerPresence: 'resident' as LandParcel['ownerPresence'],
    features: [] as string[],
    notes: '',
  });

  // Comparateur côte à côte (2 projections)
  const [compareIds, setCompareIds] = useState<string[]>([]);

  // Coffre Patrimonial (PIN + Notaire)
  const [vaultConfig, setVaultConfig] = useState<PatrimonialVaultConfig | null>(null);
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState('');
  const [plainRecoveryCode, setPlainRecoveryCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [vaultParcelId, setVaultParcelId] = useState<string>('');
  const [patForm, setPatForm] = useState<PatrimonialParcelDetails>(EMPTY_PATRIMONIAL);
  const lockTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const [pList, vCfg] = await Promise.all([
        listUserParcels(userId),
        loadVaultConfig(userId, user?.email || '', user?.name || user?.email || 'Exploitant'),
      ]);
      if (!active) return;
      setParcels(pList);
      setProjections(listUserProjections(userId));
      setVaultConfig(vCfg);
      if (pList[0]) {
        setVaultParcelId(pList[0].id);
        setPatForm({ ...EMPTY_PATRIMONIAL, ...(pList[0].patrimonial || {}) });
      }
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [userId, user?.email, user?.name]);

  // Verrouillage automatique du coffre après 5 minutes d'inactivité
  useEffect(() => {
    if (!vaultUnlocked) return;
    if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = window.setTimeout(() => {
      setVaultUnlocked(false);
      setPlainRecoveryCode(null);
    }, 5 * 60 * 1000);
    return () => {
      if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    };
  }, [vaultUnlocked, patForm, vaultParcelId]);

  const totalAreaHa = useMemo(
    () => Math.round(parcels.reduce((s, p) => s + (Number(p.areaHa) || 0), 0) * 100) / 100,
    [parcels]
  );

  const canAddAnotherParcel = parcels.length < maxParcels;

  const markSaved = () => {
    setLastSavedText(`Sauvegardé à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`);
  };

  const openNewParcelForm = () => {
    setEditingParcelId(null);
    setParcelForm({
      name: '',
      country: 'Bénin',
      region: '',
      areaHa: '2',
      soilType: 'limoneux',
      soilPh: '',
      topography: 'plateau',
      waterAccess: 'borehole',
      gpsCoordinates: '',
      ownerPresence: 'resident',
      features: [],
      notes: '',
    });
    setShowParcelForm(true);
  };

  const openEditParcelForm = (p: LandParcel) => {
    setEditingParcelId(p.id);
    setParcelForm({
      name: p.name,
      country: p.country,
      region: p.region,
      areaHa: String(p.areaHa),
      soilType: p.soilType,
      soilPh: p.soilPh ? String(p.soilPh) : '',
      topography: p.topography,
      waterAccess: p.waterAccess,
      gpsCoordinates: p.gpsCoordinates,
      ownerPresence: p.ownerPresence,
      features: p.features || [],
      notes: p.notes || '',
    });
    setShowParcelForm(true);
  };

  const handleSaveParcel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parcelForm.name.trim()) return;
    const existing = editingParcelId ? parcels.find((p) => p.id === editingParcelId) : undefined;
    const saved = await saveUserParcel({
      id: existing?.id || '',
      userId,
      name: parcelForm.name.trim(),
      country: parcelForm.country,
      region: parcelForm.region.trim(),
      areaHa: Math.max(0.1, parseFloat(parcelForm.areaHa) || 1),
      soilType: parcelForm.soilType,
      soilPh: parcelForm.soilPh ? parseFloat(parcelForm.soilPh) : undefined,
      topography: parcelForm.topography,
      waterAccess: parcelForm.waterAccess,
      gpsCoordinates: parcelForm.gpsCoordinates.trim(),
      ownerPresence: parcelForm.ownerPresence,
      features: parcelForm.features,
      notes: parcelForm.notes.trim(),
      status: existing?.status || 'thinking',
      checklist: existing?.checklist || { ...DEFAULT_CHECKLIST },
      patrimonial: existing?.patrimonial,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    setParcels((prev) =>
      existing ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
    );
    if (!vaultParcelId) {
      setVaultParcelId(saved.id);
      setPatForm({ ...EMPTY_PATRIMONIAL, ...(saved.patrimonial || {}) });
    }
    setShowParcelForm(false);
    markSaved();
  };

  const handleToggleChecklist = async (parcel: LandParcel, key: keyof ParcelChecklist) => {
    const updated = await saveUserParcel({
      ...parcel,
      checklist: { ...parcel.checklist, [key]: !parcel.checklist[key] },
    });
    setParcels((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    markSaved();
  };

  const handleStatusChange = async (parcel: LandParcel, status: ParcelMaturityStatus) => {
    const updated = await saveUserParcel({ ...parcel, status });
    setParcels((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    markSaved();
  };

  const handleDeleteParcel = async (parcelId: string) => {
    if (!window.confirm('Supprimer définitivement cette parcelle de votre espace ?')) return;
    await deleteUserParcel(userId, parcelId);
    setParcels((prev) => prev.filter((p) => p.id !== parcelId));
    markSaved();
  };

  const handleToggleCompare = (projId: string) => {
    setCompareIds((prev) =>
      prev.includes(projId) ? prev.filter((id) => id !== projId) : [...prev.slice(-1), projId]
    );
  };

  // Actions Coffre Patrimonial
  const handleCreatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    if (!/^\d{6}$/.test(pinInput)) {
      setPinError('Choisissez un code PIN de 6 chiffres exactement.');
      return;
    }
    if (pinInput !== pinConfirm) {
      setPinError('Les deux codes PIN ne correspondent pas.');
      return;
    }
    if (!vaultConfig) return;
    const updated = await setVaultPin(vaultConfig, pinInput, parcels);
    setVaultConfig(updated);
    setVaultUnlocked(true);
    setPinInput('');
    setPinConfirm('');
  };

  const handleUnlockPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    if (!vaultConfig) return;
    const ok = await verifyVaultPin(vaultConfig, pinInput);
    if (!ok) {
      setPinError('Code PIN incorrect.');
      return;
    }
    setVaultUnlocked(true);
    setPinInput('');
  };

  const handleSavePatrimonialDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = parcels.find((p) => p.id === vaultParcelId);
    if (!target) return;
    const updated = await saveUserParcel({ ...target, patrimonial: patForm });
    const nextList = parcels.map((p) => (p.id === updated.id ? updated : p));
    setParcels(nextList);
    markSaved();
  };

  const handleGenerateRecoveryCode = async () => {
    if (!vaultConfig) return;
    const { config, plainCode } = await issueNewRecoveryCode(vaultConfig, parcels);
    setVaultConfig(config);
    setPlainRecoveryCode(plainCode);
  };

  const handleRevokeRecoveryCode = async () => {
    if (!vaultConfig) return;
    if (!window.confirm('Révoquer le code actuel ? L’ancien pli scellé ne permettra plus d’accéder au dossier.')) return;
    const updated = await revokeRecoveryCode(vaultConfig);
    setVaultConfig(updated);
    setPlainRecoveryCode(null);
  };

  const comparedProjections = useMemo(
    () => compareIds.map((id) => projections.find((p) => p.id === id)).filter((p): p is SavedProjection => Boolean(p)),
    [compareIds, projections]
  );

  const favoriteCrops = useMemo(
    () => allCrops.filter((c) => favorites.includes(c.id)),
    [favorites]
  );

  const tierLabel =
    tier === 'investor'
      ? 'Pack Investisseur'
      : tier === 'farmer'
        ? 'Pack Exploitant'
        : tier === 'seasonal'
          ? 'Pass Campagne (2 000 FCFA)'
          : 'Compte Gratuit';

  return (
    <div className="max-w-6xl mx-auto pb-28 space-y-8 animate-fadeIn">
      <Helmet>
        <title>Mon Espace & Parcelles | AgroRente Africa</title>
      </Helmet>

      {/* Bandeau de synthèse calme et rassurant */}
      <header className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white rounded-3xl p-6 md:p-8 shadow-xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.2em] text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Dossier privé · Jamais publié
            </span>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight">
              Bonjour{user?.name ? `, ${user.name}` : ''}
            </h1>
            <p className="text-emerald-100/80 text-sm md:text-base max-w-2xl">
              Retrouvez ici vos terrains, leurs spécifications techniques et vos projections d'exploitation en toute
              sérénité.
            </p>
          </div>

          <div className="text-right space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-black">
              {tier !== 'free' && <Crown className="h-3.5 w-3.5 text-amber-300" />}
              {tierLabel}
            </span>
            {lastSavedText && <p className="text-[11px] text-emerald-200">{lastSavedText}</p>}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/15">
          <div className="bg-white/10 rounded-2xl p-3.5">
            <p className="text-[10px] font-black uppercase tracking-wider text-emerald-200">Parcelles suivies</p>
            <p className="text-xl md:text-2xl font-black mt-0.5">
              {parcels.length}
              {maxParcels !== Infinity && <span className="text-xs font-semibold text-emerald-200"> / {maxParcels}</span>}
            </p>
          </div>
          <div className="bg-white/10 rounded-2xl p-3.5">
            <p className="text-[10px] font-black uppercase tracking-wider text-emerald-200">Surface cumulée</p>
            <p className="text-xl md:text-2xl font-black mt-0.5">{totalAreaHa} ha</p>
          </div>
          <div className="bg-white/10 rounded-2xl p-3.5">
            <p className="text-[10px] font-black uppercase tracking-wider text-emerald-200">Projections sauvées</p>
            <p className="text-xl md:text-2xl font-black mt-0.5">{projections.length}</p>
          </div>
        </div>
      </header>

      {/* Navigation 3 onglets */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setTab('parcels')}
          className={`whitespace-nowrap px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 border transition-all ${
            tab === 'parcels'
              ? 'bg-emerald-600 border-emerald-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <MapPin className="h-4 w-4" /> Mes Parcelles & Projets
        </button>

        <button
          type="button"
          onClick={() => setTab('cooperative')}
          className={`whitespace-nowrap px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 border transition-all ${
            tab === 'cooperative'
              ? 'bg-emerald-600 border-emerald-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Users className="h-4 w-4" /> Coopérative & AgroScore
        </button>

        <button
          type="button"
          onClick={() => setTab('vault')}
          className={`whitespace-nowrap px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 border transition-all ${
            tab === 'vault'
              ? 'bg-slate-900 dark:bg-amber-600 border-slate-900 dark:border-amber-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Shield className="h-4 w-4" /> Coffre Patrimonial & Notaire
          {!vaultAllowed && <Lock className="h-3.5 w-3.5 text-amber-500" />}
        </button>

        <button
          type="button"
          onClick={() => setTab('account')}
          className={`whitespace-nowrap px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 border transition-all ${
            tab === 'account'
              ? 'bg-emerald-600 border-emerald-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <UserIcon className="h-4 w-4" /> Favoris & Compte
        </button>
      </div>

      {/* ONGLET 1B : COOPÉRATIVE, AGRÉGATION & AGROSCORE */}
      {tab === 'cooperative' && <CooperativeAggregationTab userId={userId} />}

      {/* ONGLET 1 : MES PARCELLES & PROJETS */}
      {tab === 'parcels' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">Dossiers Fonciers</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {maxParcels === Infinity
                  ? 'Votre abonnement vous permet d’enregistrer un nombre illimité de parcelles.'
                  : 'Compte gratuit : 1 parcelle incluse. Passez abonné pour suivre plusieurs terrains en illimité.'}
              </p>
            </div>

            {canAddAnotherParcel ? (
              <button
                type="button"
                onClick={openNewParcelForm}
                className="btn-primary !py-3 !px-5 text-xs uppercase tracking-wider inline-flex items-center gap-2"
              >
                <Plus className="h-4 w-4" /> Ajouter une parcelle
              </button>
            ) : (
              <Link
                to="/premium"
                className="btn-secondary !py-3 !px-5 text-xs uppercase tracking-wider inline-flex items-center gap-2 border-amber-300 text-amber-700 dark:text-amber-300"
              >
                <Crown className="h-4 w-4" /> Débloquer parcelles illimitées
              </Link>
            )}
          </div>

          {/* Formulaire Ajout / Édition Parcelle */}
          {showParcelForm && (
            <form
              onSubmit={handleSaveParcel}
              className="bg-white dark:bg-slate-900 rounded-3xl p-6 border-2 border-emerald-500/40 shadow-lg space-y-5"
            >
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {editingParcelId ? 'Modifier la parcelle' : 'Nouvelle parcelle'}
              </h3>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Nom du terrain *</label>
                  <input
                    required
                    type="text"
                    placeholder="ex. Parcelle Allada — 3 ha"
                    value={parcelForm.name}
                    onChange={(e) => setParcelForm((f) => ({ ...f, name: e.target.value }))}
                    className="input-field !py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Pays</label>
                  <select
                    value={parcelForm.country}
                    onChange={(e) => setParcelForm((f) => ({ ...f, country: e.target.value }))}
                    className="input-field !py-2.5 text-sm"
                  >
                    {africanCountries.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Commune / Région</label>
                  <input
                    type="text"
                    placeholder="ex. Atlantique, Allada"
                    value={parcelForm.region}
                    onChange={(e) => setParcelForm((f) => ({ ...f, region: e.target.value }))}
                    className="input-field !py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Surface (ha)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={parcelForm.areaHa}
                    onChange={(e) => setParcelForm((f) => ({ ...f, areaHa: e.target.value }))}
                    className="input-field !py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Type de sol</label>
                  <select
                    value={parcelForm.soilType}
                    onChange={(e) => setParcelForm((f) => ({ ...f, soilType: e.target.value }))}
                    className="input-field !py-2.5 text-sm"
                  >
                    <option value="limoneux">Limoneux</option>
                    <option value="sableux">Sableux</option>
                    <option value="argileux">Argileux</option>
                    <option value="franco-sableux">Franco-sableux</option>
                    <option value="latéritique">Latéritique</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Source d'eau</label>
                  <select
                    value={parcelForm.waterAccess}
                    onChange={(e) =>
                      setParcelForm((f) => ({ ...f, waterAccess: e.target.value as LandParcel['waterAccess'] }))
                    }
                    className="input-field !py-2.5 text-sm"
                  >
                    <option value="borehole">Forage</option>
                    <option value="river">Cours d'eau / Bas-fond</option>
                    <option value="well">Puits</option>
                    <option value="rain">Pluvial uniquement</option>
                    <option value="none">Aucune eau sur place</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Relief</label>
                  <select
                    value={parcelForm.topography}
                    onChange={(e) =>
                      setParcelForm((f) => ({ ...f, topography: e.target.value as LandParcel['topography'] }))
                    }
                    className="input-field !py-2.5 text-sm"
                  >
                    <option value="plateau">Plateau plat</option>
                    <option value="bas_fond">Bas-fond humide</option>
                    <option value="pente">En pente</option>
                    <option value="mixte">Mixte (plateau + bas-fond)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Coordonnées GPS</label>
                  <input
                    type="text"
                    placeholder="ex. 6.6654, 2.1514"
                    value={parcelForm.gpsCoordinates}
                    onChange={(e) => setParcelForm((f) => ({ ...f, gpsCoordinates: e.target.value }))}
                    className="input-field !py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Présence sur place</label>
                  <select
                    value={parcelForm.ownerPresence}
                    onChange={(e) =>
                      setParcelForm((f) => ({ ...f, ownerPresence: e.target.value as LandParcel['ownerPresence'] }))
                    }
                    className="input-field !py-2.5 text-sm"
                  >
                    <option value="resident">Exploitant sur place</option>
                    <option value="occasional">Visites ponctuelles</option>
                    <option value="absent">À distance / Diaspora</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Notes libres</label>
                <textarea
                  rows={2}
                  placeholder="Historique cultural, accès route en saison des pluies, remarques..."
                  value={parcelForm.notes}
                  onChange={(e) => setParcelForm((f) => ({ ...f, notes: e.target.value }))}
                  className="input-field text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowParcelForm(false)}
                  className="btn-secondary !py-2.5 !px-4 text-xs"
                >
                  Annuler
                </button>
                <button type="submit" className="btn-primary !py-2.5 !px-5 text-xs">
                  Enregistrer la parcelle
                </button>
              </div>
            </form>
          )}

          {/* Comparateur côte à côte si 2 projections sélectionnées */}
          {comparedProjections.length === 2 && (
            <div className="bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wider text-sky-800 dark:text-sky-300 flex items-center gap-2">
                  <GitCompare className="h-4 w-4" /> Comparateur de scénarios
                </h3>
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-xs font-bold text-sky-700 dark:text-sky-300 hover:underline"
                >
                  Fermer
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {comparedProjections.map((p) => (
                  <div key={p.id} className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-sky-100 dark:border-slate-800 space-y-2 text-xs">
                    <p className="font-black text-sm text-slate-900 dark:text-white">{p.title}</p>
                    <p className="text-slate-500">{p.summaryCrops.join(' · ')}</p>
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <div>
                        <span className="text-slate-400 block">Investissement</span>
                        <strong className="text-slate-900 dark:text-white">{fmtFcfa(p.investmentFcfa)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Marge / an</span>
                        <strong className="text-emerald-600">{fmtFcfa(p.annualProfitFcfa)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">ROI</span>
                        <strong>{p.roiPercent} %</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">1er revenu</span>
                        <strong>~{p.firstRevenueMonths} mois</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Liste des parcelles */}
          {loading ? (
            <div className="py-12 text-center text-slate-400 text-sm">Chargement de votre espace…</div>
          ) : parcels.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-800 space-y-4">
              <MapPin className="h-10 w-10 text-emerald-500 mx-auto" />
              <h3 className="text-xl font-black text-slate-900 dark:text-white">Enregistrez votre première parcelle</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Saisissez ses caractéristiques une seule fois : vous pourrez y rattacher plusieurs scénarios
                d'exploitation et suivre votre avancée sereinement.
              </p>
              <button type="button" onClick={openNewParcelForm} className="btn-primary !py-3 !px-6 text-xs">
                Créer mon premier dossier foncier
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {parcels.map((parcel) => {
                const parcelProjs = projections.filter((pr) => pr.parcelId === parcel.id);
                const doneCount = CHECKLIST_LABELS.filter((c) => parcel.checklist[c.key]).length;
                return (
                  <article
                    key={parcel.id}
                    className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6"
                  >
                    {/* En-tête parcelle */}
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-xl font-black text-slate-900 dark:text-white">{parcel.name}</h3>
                          <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full ${STATUS_META[parcel.status].badge}`}>
                            {STATUS_META[parcel.status].label}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-500">
                          {parcel.country}
                          {parcel.region ? ` • ${parcel.region}` : ''} • {parcel.areaHa} ha • Sol {parcel.soilType} • Eau :{' '}
                          {parcel.waterAccess}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Statut de la parcelle"
                          value={parcel.status}
                          onChange={(e) => handleStatusChange(parcel, e.target.value as ParcelMaturityStatus)}
                          className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="thinking">En réflexion</option>
                          <option value="validated">Scénario retenu</option>
                          <option value="preparing">En préparation</option>
                          <option value="active">En exploitation</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => openEditParcelForm(parcel)}
                          className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteParcel(parcel.id)}
                          aria-label="Supprimer la parcelle"
                          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Check-list rassurante */}
                    <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-black uppercase tracking-wider text-slate-500">
                          Préparation du terrain ({doneCount}/{CHECKLIST_LABELS.length})
                        </span>
                        <span className="font-bold text-emerald-600">
                          {Math.round((doneCount / CHECKLIST_LABELS.length) * 100)} %
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {CHECKLIST_LABELS.map((item) => {
                          const checked = parcel.checklist[item.key];
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => handleToggleChecklist(parcel, item.key)}
                              className={`text-xs font-bold px-3 py-1.5 rounded-xl border inline-flex items-center gap-1.5 transition-all ${
                                checked
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-800 dark:text-emerald-300'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
                              }`}
                            >
                              <CheckCircle2 className={`h-3.5 w-3.5 ${checked ? 'text-emerald-600' : 'text-slate-300'}`} />
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Projections rattachées */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                          Projections enregistrées ({parcelProjs.length})
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            to={`/parcellage?land_id=${encodeURIComponent(parcel.id)}&area=${encodeURIComponent(String(parcel.areaHa))}&country=${encodeURIComponent(parcel.country)}&soil=${encodeURIComponent(parcel.soilType)}&water=${encodeURIComponent(parcel.waterAccess)}`}
                            className="text-xs font-black text-white bg-teal-600 hover:bg-teal-500 px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 shadow-sm transition-colors"
                          >
                            <Layers className="h-3.5 w-3.5" /> Parceller ce terrain (Lots & 3 Sœurs)
                          </Link>
                          <Link
                            to={`/simulator?mode=premium&land_id=${encodeURIComponent(parcel.id)}`}
                            className="text-xs font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 hover:bg-emerald-100"
                          >
                            <Calculator className="h-3.5 w-3.5" /> + Audit monoculture
                          </Link>
                        </div>
                      </div>

                      {parcelProjs.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">
                          Aucune projection encore rattachée à cette parcelle. Lancez un scénario ci-dessus puis cliquez
                          sur « Enregistrer dans ma parcelle ».
                        </p>
                      ) : (
                        <div className="grid md:grid-cols-2 gap-4">
                          {parcelProjs.map((pr) => (
                            <div
                              key={pr.id}
                              className={`rounded-2xl p-4 border-2 space-y-3 ${
                                pr.isPinned
                                  ? 'border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/20'
                                  : 'border-slate-200 dark:border-slate-800'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  {pr.isPinned && (
                                    <span className="text-[10px] font-black uppercase text-emerald-600 block">
                                      ★ Scénario retenu
                                    </span>
                                  )}
                                  <p className="font-black text-sm text-slate-900 dark:text-white">{pr.title}</p>
                                  <p className="text-xs text-slate-500">{pr.summaryCrops.join(' · ')}</p>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    title="Épingler comme scénario retenu"
                                    onClick={() => setProjections(togglePinProjection(userId, pr.id))}
                                    className={`p-1.5 rounded-lg ${pr.isPinned ? 'text-emerald-600' : 'text-slate-400 hover:text-emerald-600'}`}
                                  >
                                    <Pin className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Comparer avec un autre scénario"
                                    onClick={() => handleToggleCompare(pr.id)}
                                    className={`p-1.5 rounded-lg ${compareIds.includes(pr.id) ? 'bg-sky-100 text-sky-700' : 'text-slate-400 hover:text-sky-600'}`}
                                  >
                                    <GitCompare className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Dupliquer pour tester une variante"
                                    onClick={() => setProjections(duplicateProjection(userId, pr.id))}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                                  >
                                    <Copy className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Supprimer"
                                    onClick={() => setProjections(deleteUserProjection(userId, pr.id))}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Budget net</span>
                                  <strong className="text-slate-800 dark:text-slate-100">{fmtFcfa(pr.investmentFcfa)}</strong>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Marge / an</span>
                                  <strong className="text-emerald-600">{fmtFcfa(pr.annualProfitFcfa)}</strong>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">ROI</span>
                                  <strong>{pr.roiPercent} %</strong>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ONGLET 2 : COFFRE PATRIMONIAL & PROTOCOLE NOTAIRE */}
      {tab === 'vault' && (
        <div className="space-y-6">
          {!vaultAllowed ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 md:p-12 border border-amber-200 dark:border-amber-900/50 text-center max-w-2xl mx-auto space-y-5 shadow-lg">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center mx-auto text-amber-600">
                <Shield className="h-8 w-8" />
              </div>
              <span className="inline-block text-[11px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
                Réservé Pack Exploitant & Pack Investisseur
              </span>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                Coffre Patrimonial (PIN) & Protocole Notaire
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Sécurisez les références foncières de vos terrains, les coordonnées de vos gérants et de votre étude
                notariale derrière un code PIN à 6 chiffres, et générez un <strong>Kit de Transmission Notarial</strong>{' '}
                (PDF + code révocable sous pli scellé) pour que votre famille puisse tout retrouver sereinement en cas
                de décès.
              </p>
              <p className="text-xs text-slate-400">
                Non inclus dans le Compte Gratuit ni dans le Pass Campagne (2 000 FCFA).
              </p>
              <Link to="/premium" className="btn-primary !py-3.5 !px-6 inline-flex items-center gap-2 text-xs uppercase tracking-wider">
                <Crown className="h-4 w-4" /> Passer au Pack Exploitant ou Investisseur
              </Link>
            </div>
          ) : !vaultUnlocked ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 max-w-md mx-auto space-y-5 shadow-lg">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 rounded-2xl bg-slate-900 dark:bg-emerald-900/50 text-white flex items-center justify-center mx-auto">
                  <Lock className="h-6 w-6" />
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  {vaultConfig?.pinHash ? 'Déverrouiller votre Coffre' : 'Créer votre Code PIN (6 chiffres)'}
                </h2>
                <p className="text-xs text-slate-500">
                  {vaultConfig?.pinHash
                    ? 'Verrouillage automatique après 5 minutes d’inactivité.'
                    : 'Ce code PIN protège vos données foncières sensibles contre toute consultation sur un appareil partagé.'}
                </p>
              </div>

              <form onSubmit={vaultConfig?.pinHash ? handleUnlockPin : handleCreatePin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Code PIN (6 chiffres)</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="input-field text-center text-xl tracking-[0.5em] font-black"
                  />
                </div>
                {!vaultConfig?.pinHash && (
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Confirmer le PIN</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={pinConfirm}
                      onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••••"
                      className="input-field text-center text-xl tracking-[0.5em] font-black"
                    />
                  </div>
                )}
                {pinError && <p className="text-xs font-bold text-rose-600">{pinError}</p>}
                <button type="submit" className="btn-primary !py-3 w-full text-xs uppercase tracking-wider">
                  {vaultConfig?.pinHash ? 'Déverrouiller le Coffre' : 'Activer le Coffre Patrimonial'}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Barre d'état coffre déverrouillé */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl px-5 py-3">
                <span className="text-xs font-black text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-2">
                  <Unlock className="h-4 w-4" /> Coffre déverrouillé (verrouillage auto dans 5 min)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setVaultUnlocked(false);
                    setPlainRecoveryCode(null);
                  }}
                  className="text-xs font-black text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1.5"
                >
                  <Lock className="h-3.5 w-3.5" /> Verrouiller maintenant
                </button>
              </div>

              {/* Fiche patrimoniale par parcelle */}
              <form
                onSubmit={handleSavePatrimonialDetails}
                className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Informations juridiques & contacts locaux
                  </h3>
                  {parcels.length > 0 && (
                    <select
                      value={vaultParcelId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setVaultParcelId(id);
                        const found = parcels.find((p) => p.id === id);
                        setPatForm({ ...EMPTY_PATRIMONIAL, ...(found?.patrimonial || {}) });
                      }}
                      className="input-field !w-auto !py-2 text-xs font-bold"
                    >
                      {parcels.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {parcels.length === 0 ? (
                  <p className="text-sm text-slate-500">Ajoutez d'abord une parcelle dans l'onglet « Mes Parcelles ».</p>
                ) : (
                  <>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Statut juridique</label>
                        <select
                          value={patForm.legalStatus}
                          onChange={(e) =>
                            setPatForm((f) => ({ ...f, legalStatus: e.target.value as LegalStatusType }))
                          }
                          className="input-field !py-2 text-sm"
                        >
                          <option value="titre_foncier">Titre foncier</option>
                          <option value="permis_habiter">Permis d'habiter</option>
                          <option value="convention_vente">Convention de vente</option>
                          <option value="bail">Bail / Location</option>
                          <option value="coutumier">Droit coutumier</option>
                          <option value="autre">Autre</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">N° Titre / Référence</label>
                        <input
                          type="text"
                          value={patForm.legalReference}
                          onChange={(e) => setPatForm((f) => ({ ...f, legalReference: e.target.value }))}
                          placeholder="ex. TF n° 4582 / Conv. 2024"
                          className="input-field !py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                          Prix d'achat / Loyer annuel (FCFA)
                        </label>
                        <input
                          type="number"
                          value={patForm.acquisitionCostFcfa || ''}
                          onChange={(e) =>
                            setPatForm((f) => ({ ...f, acquisitionCostFcfa: parseInt(e.target.value, 10) || 0 }))
                          }
                          className="input-field !py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                          Gérant / Métayer / Gardien
                        </label>
                        <input
                          type="text"
                          value={patForm.caretakerName}
                          onChange={(e) => setPatForm((f) => ({ ...f, caretakerName: e.target.value }))}
                          placeholder="Nom complet"
                          className="input-field !py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Téléphone gérant</label>
                        <input
                          type="text"
                          value={patForm.caretakerPhone}
                          onChange={(e) => setPatForm((f) => ({ ...f, caretakerPhone: e.target.value }))}
                          placeholder="+229 ..."
                          className="input-field !py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Étude notariale</label>
                        <input
                          type="text"
                          value={patForm.notaryName}
                          onChange={(e) => setPatForm((f) => ({ ...f, notaryName: e.target.value }))}
                          placeholder="Maître ..."
                          className="input-field !py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Ville & Tél. notaire</label>
                        <input
                          type="text"
                          value={patForm.notaryCity}
                          onChange={(e) => setPatForm((f) => ({ ...f, notaryCity: e.target.value }))}
                          placeholder="Cotonou / Abidjan — +229..."
                          className="input-field !py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                          Emplacement des originaux papier
                        </label>
                        <input
                          type="text"
                          value={patForm.originalsLocation}
                          onChange={(e) => setPatForm((f) => ({ ...f, originalsLocation: e.target.value }))}
                          placeholder="ex. Originaux chez Me X + copie classeur bleu domicile"
                          className="input-field !py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button type="submit" className="btn-primary !py-2.5 !px-5 text-xs">
                        Sauvegarder dans le Coffre
                      </button>
                    </div>
                  </>
                )}
              </form>

              {/* Protocole Notaire & Kit de Transmission */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <FileKey2 className="h-5 w-5 text-emerald-600" /> Kit de Transmission Notarial
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Générez votre Dossier PDF Notarial et un Code de Récupération unique à remettre sous pli scellé à
                      votre notaire. En cas de décès, la famille ou le notaire pourra consulter l'inventaire en lecture
                      seule via <Link to="/transmission" className="underline font-bold">/transmission</Link>.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      exportNotaryTransmissionPDF({
                        ownerName: user?.name || user?.email || 'Titulaire',
                        ownerEmail: user?.email || '',
                        parcels,
                        projections,
                      })
                    }
                    className="btn-primary !py-2.5 !px-4 text-xs inline-flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" /> Télécharger le PDF Notarial
                  </button>
                </div>

                {/* Gestion du code de récupération */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs">
                      <p className="font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                        <KeyRound className="h-4 w-4 text-amber-500" />
                        Code de récupération pour pli scellé
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        {vaultConfig?.recoveryCodeHash
                          ? `Actif (généré le ${new Date(vaultConfig.recoveryGeneratedAt || Date.now()).toLocaleDateString('fr-FR')}) — seul son hash est stocké.`
                          : 'Aucun code actif pour le moment.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleGenerateRecoveryCode}
                        className="btn-secondary !py-2 !px-3.5 text-xs inline-flex items-center gap-1.5"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {vaultConfig?.recoveryCodeHash ? 'Régénérer un code' : 'Générer un code'}
                      </button>
                      {vaultConfig?.recoveryCodeHash && (
                        <button
                          type="button"
                          onClick={handleRevokeRecoveryCode}
                          className="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 text-xs font-bold"
                        >
                          Révoquer
                        </button>
                      )}
                    </div>
                  </div>

                  {plainRecoveryCode && (
                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 space-y-2">
                      <p className="text-xs font-black text-amber-900 dark:text-amber-200">
                        ⚠️ Notez ce code maintenant : il ne sera plus jamais affiché en clair.
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <code className="text-lg font-black tracking-widest text-slate-900 dark:text-white">
                          {plainRecoveryCode}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(plainRecoveryCode).catch(() => {});
                            setCopiedCode(true);
                            setTimeout(() => setCopiedCode(false), 2000);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5 border border-amber-200"
                        >
                          {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedCode ? 'Copié' : 'Copier'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Journal des accès notariaux */}
                {vaultConfig && vaultConfig.accessLogs.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                      Journal des consultations (/transmission)
                    </p>
                    <div className="space-y-1.5">
                      {vaultConfig.accessLogs.map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800"
                        >
                          <span>
                            <strong>{log.notaryOffice}</strong> ({log.requesterName}) —{' '}
                            {new Date(log.accessedAt).toLocaleString('fr-FR')}
                          </span>
                          <span
                            className={`font-black uppercase text-[10px] px-2 py-0.5 rounded-full ${
                              log.status === 'granted'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {log.status === 'granted' ? 'Autorisé' : 'Refusé'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-slate-400 flex items-start gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  Cet espace est un outil d'inventaire et de traçabilité qui facilite le travail de votre notaire. Il ne
                  remplace ni un titre foncier officiel ni un testament authentique.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ONGLET 3 : FAVORIS & COMPTE */}
      {tab === 'account' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <UserIcon className="h-5 w-5 text-emerald-600" /> Mon Compte
            </h2>
            <div className="space-y-2 text-sm">
              <p>
                <span className="text-slate-400">Nom :</span> <strong>{user?.name || 'Non renseigné'}</strong>
              </p>
              <p>
                <span className="text-slate-400">E-mail :</span> <strong>{user?.email || '—'}</strong>
              </p>
              <p>
                <span className="text-slate-400">Offre active :</span> <strong>{tierLabel}</strong>
              </p>
            </div>
            <Link to="/premium" className="btn-secondary !py-2.5 !px-4 text-xs inline-block">
              Gérer mon abonnement
            </Link>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Heart className="h-5 w-5 text-rose-500" /> Cultures favorites ({favoriteCrops.length})
            </h2>
            {favoriteCrops.length === 0 ? (
              <p className="text-sm text-slate-500">
                Aucune culture en favori.{' '}
                <Link to="/cultures" className="text-emerald-600 font-bold hover:underline">
                  Parcourir le catalogue
                </Link>
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {favoriteCrops.map((crop) => (
                  <Link
                    key={crop.id}
                    to={`/cultures/${crop.id}`}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-xs font-bold truncate"
                  >
                    {crop.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MyWorkspace;
