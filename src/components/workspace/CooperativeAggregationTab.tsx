/**
 * CooperativeAggregationTab.tsx
 * Onglet "Coopérative, Agrégation GDIZ & AgroScore" dans Mon Espace.
 * Permet de gérer un groupement de producteurs (OPA), tracer leurs polygones GeoJSON (EUDR / e-Foncier),
 * suivre les 5 jalons de campagne pour générer un AgroScore (0–1000) bancable et exporter le dossier FNDA/Offtake.
 */

import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  FileDown,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  CooperativeMember,
  CooperativeProfile,
  computeCooperativeMetrics,
  computeMemberAgroScore,
  downloadCooperativeGeoJson,
  exportCooperativePassportPDF,
  loadCooperativeProfile,
  saveCooperativeProfile,
} from '../../services/cooperativeService';
import { useCountryPack } from '../../context/CountryPackContext';
import { getCountryPackForCountry } from '../../packs';
import { crops as allCrops } from '../../data/crops';

interface CooperativeAggregationTabProps {
  userId: string;
}

const fmtFcfa = (n: number) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' FCFA';

export const CooperativeAggregationTab: React.FC<CooperativeAggregationTabProps> = ({ userId }) => {
  const { activePack, defaultCountryName } = useCountryPack();
  const [coop, setCoop] = useState<CooperativeProfile>(() =>
    loadCooperativeProfile(userId, defaultCountryName)
  );
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberForm, setMemberForm] = useState({
    fullName: '',
    gender: 'F' as 'F' | 'M',
    isYouthUnder35: true,
    sovereignCitizenId: '',
    phoneMobileMoney: '',
    mobileNetwork: 'MTN MoMo' as CooperativeMember['mobileNetwork'],
    areaHa: '2',
    gpsLat: '6.6655',
    gpsLon: '2.1514',
    hasLandDocument: true,
    certifiedSeedsUsed: true,
    pastSeasonsRepaid: '1',
  });

  const countryPack = useMemo(
    () => getCountryPackForCountry(coop.country) || activePack,
    [coop.country, activePack]
  );

  const metrics = useMemo(() => computeCooperativeMetrics(coop), [coop]);

  const updateCoop = (next: CooperativeProfile) => {
    const saved = saveCooperativeProfile(next);
    setCoop(saved);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberForm.fullName.trim()) return;
    const newMember: CooperativeMember = {
      id: `mem-${Date.now()}`,
      fullName: memberForm.fullName.trim(),
      gender: memberForm.gender,
      isYouthUnder35: memberForm.isYouthUnder35,
      sovereignCitizenId: memberForm.sovereignCitizenId.trim(),
      phoneMobileMoney: memberForm.phoneMobileMoney.trim(),
      mobileNetwork: memberForm.mobileNetwork,
      areaHa: Math.max(0.25, parseFloat(memberForm.areaHa) || 1),
      gpsLat: parseFloat(memberForm.gpsLat) || 6.6655,
      gpsLon: parseFloat(memberForm.gpsLon) || 2.1514,
      hasLandDocument: memberForm.hasLandDocument,
      pastSeasonsRepaid: Math.max(0, parseInt(memberForm.pastSeasonsRepaid, 10) || 0),
      milestones: {
        landPrepVerified: true,
        certifiedSeedsUsed: memberForm.certifiedSeedsUsed,
        inputsApplied: false,
        midCycleVerified: false,
        harvestDelivered: false,
      },
    };
    updateCoop({ ...coop, members: [newMember, ...coop.members] });
    setShowAddMember(false);
    setMemberForm((f) => ({ ...f, fullName: '', sovereignCitizenId: '', phoneMobileMoney: '' }));
  };

  const toggleMilestone = (
    memberId: string,
    key: keyof CooperativeMember['milestones']
  ) => {
    updateCoop({
      ...coop,
      members: coop.members.map((m) =>
        m.id === memberId
          ? { ...m, milestones: { ...m.milestones, [key]: !m.milestones[key] } }
          : m
      ),
    });
  };

  const removeMember = (memberId: string) => {
    updateCoop({
      ...coop,
      members: coop.members.filter((m) => m.id !== memberId),
    });
  };

  const priorityCropOptions = useMemo(() => {
    if (!countryPack) return allCrops.slice(0, 12);
    const ids = new Set(countryPack.priorityCrops.map((p) => p.cropId));
    const prioritized = allCrops.filter((c) => ids.has(c.id));
    const others = allCrops.filter((c) => !ids.has(c.id)).slice(0, 10);
    return [...prioritized, ...others];
  }, [countryPack]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Configuration Coopérative / OPA */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              <Users className="h-3.5 w-3.5" /> Hub Agrégation, Offtake & AgroScore Crédit Alternatif
            </span>
            <h2 className="text-xl font-black text-slate-900 dark:text-white mt-1">
              {coop.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Consolidez vos producteurs, tracez les polygones GPS (EUDR / e-Foncier) et générez un dossier collectif bancable.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadCooperativeGeoJson(coop)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs inline-flex items-center gap-2 transition-colors"
            >
              <Download className="h-4 w-4" />
              Export GeoJSON (EUDR)
            </button>
            <button
              type="button"
              onClick={() => exportCooperativePassportPDF(coop)}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 shadow-md transition-colors"
            >
              <FileDown className="h-4 w-4" />
              Passeport Collectif PDF
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Nom de la Coopérative / OPA</label>
            <input
              value={coop.name}
              onChange={(e) => updateCoop({ ...coop, name: e.target.value })}
              className="input-field !py-2 text-xs font-bold dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
              {countryPack?.sovereignIdentifiers.taxIdCode || 'IFU'} Coopérative
            </label>
            <input
              value={coop.taxIdIfu}
              onChange={(e) => updateCoop({ ...coop, taxIdIfu: e.target.value })}
              placeholder="Ex: 3202612345678"
              className="input-field !py-2 text-xs font-bold dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Filière Agrégée</label>
            <select
              value={coop.cropId}
              onChange={(e) => updateCoop({ ...coop, cropId: e.target.value })}
              className="input-field !py-2 text-xs font-bold dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            >
              {priorityCropOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Pôle Territorial (ATDA / Agropole)</label>
            <select
              value={coop.poleCode}
              onChange={(e) => updateCoop({ ...coop, poleCode: e.target.value })}
              className="input-field !py-2 text-xs font-bold dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            >
              {(countryPack?.territorialPoles || []).map((p) => (
                <option key={p.code} value={p.code}>{p.code} — {p.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* KPIs Consolidés Bancabilité, Volumes Offtake & ESG SFI/BM */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-2xl p-4">
          <p className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-400">AgroScore Coopérative</p>
          <p className="text-2xl font-black text-emerald-950 dark:text-white mt-1">
            {metrics.averageAgroScore} <span className="text-sm font-bold text-emerald-600">/ 1000 · {metrics.cooperativeGrade}</span>
          </p>
          <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-1">
            Traçabilité GPS : {metrics.eudrGeoTraceabilityPercent} %
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-[10px] font-black uppercase text-slate-400">Volume Offtake Consolidé</p>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {metrics.estimatedTotalYieldTonnes} t
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.totalAreaHa} ha · {fmtFcfa(metrics.estimatedGrossValueFcfa)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-[10px] font-black uppercase text-slate-400">Crédit Bonifié Mobilisable</p>
          <p className="text-xl font-black text-blue-700 dark:text-blue-400 mt-1">
            {fmtFcfa(metrics.eligibleCreditEnvelopeFcfa)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Taux ~{metrics.subsidizedRatePercent} % · Garantie {fmtFcfa(metrics.publicGuaranteeCoverageFcfa)}
          </p>
        </div>

        <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 rounded-2xl p-4">
          <p className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300">Impact ESG (BM / SFI)</p>
          <p className="text-xl font-black text-amber-950 dark:text-white mt-1">
            {metrics.womenPercent} % Femmes · {metrics.youthPercent} % Jeunes
          </p>
          <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-1">
            ~{metrics.estimatedJobsSupported} emplois ruraux soutenus
          </p>
        </div>
      </div>

      {/* Liste des membres & Bouton Ajout */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-black text-slate-900 dark:text-white">
          Producteurs Membres ({coop.members.length})
        </h3>
        <button
          type="button"
          onClick={() => setShowAddMember((v) => !v)}
          className="btn-primary !py-2.5 !px-4 text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> Enrôler un producteur
        </button>
      </div>

      {showAddMember && (
        <form
          onSubmit={handleAddMember}
          className="bg-white dark:bg-slate-900 rounded-2xl p-5 border-2 border-emerald-500/40 space-y-4"
        >
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              required
              placeholder="Nom complet du producteur *"
              value={memberForm.fullName}
              onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })}
              className="input-field text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
            <input
              placeholder={`${countryPack?.sovereignIdentifiers.citizenIdCode || 'NPI'} (ex. NPI-204...)`}
              value={memberForm.sovereignCitizenId}
              onChange={(e) => setMemberForm({ ...memberForm, sovereignCitizenId: e.target.value })}
              className="input-field text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
            <input
              placeholder="Téléphone Mobile Money"
              value={memberForm.phoneMobileMoney}
              onChange={(e) => setMemberForm({ ...memberForm, phoneMobileMoney: e.target.value })}
              className="input-field text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
            <select
              value={memberForm.mobileNetwork}
              onChange={(e) =>
                setMemberForm({ ...memberForm, mobileNetwork: e.target.value as CooperativeMember['mobileNetwork'] })
              }
              className="input-field text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            >
              <option value="MTN MoMo">MTN MoMo</option>
              <option value="Moov Money">Moov Money</option>
              <option value="Celtiis Cash">Celtiis Cash</option>
              <option value="Wave">Wave</option>
              <option value="Orange Money">Orange Money</option>
              <option value="TMoney">TMoney</option>
            </select>
            <input
              type="number"
              step="0.25"
              min="0.25"
              placeholder="Surface (ha)"
              value={memberForm.areaHa}
              onChange={(e) => setMemberForm({ ...memberForm, areaHa: e.target.value })}
              className="input-field text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
            <input
              type="number"
              step="0.0001"
              placeholder="Latitude GPS"
              value={memberForm.gpsLat}
              onChange={(e) => setMemberForm({ ...memberForm, gpsLat: e.target.value })}
              className="input-field text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
            <input
              type="number"
              step="0.0001"
              placeholder="Longitude GPS"
              value={memberForm.gpsLon}
              onChange={(e) => setMemberForm({ ...memberForm, gpsLon: e.target.value })}
              className="input-field text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
            <select
              value={memberForm.gender}
              onChange={(e) => setMemberForm({ ...memberForm, gender: e.target.value as 'F' | 'M' })}
              className="input-field text-xs dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            >
              <option value="F">Femme</option>
              <option value="M">Homme</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-slate-700 dark:text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={memberForm.isYouthUnder35}
                onChange={(e) => setMemberForm({ ...memberForm, isYouthUnder35: e.target.checked })}
              />
              Jeune exploitant (&lt;35 ans)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={memberForm.hasLandDocument}
                onChange={(e) => setMemberForm({ ...memberForm, hasLandDocument: e.target.checked })}
              />
              Justificatif foncier (e-Foncier / Convention)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={memberForm.certifiedSeedsUsed}
                onChange={(e) => setMemberForm({ ...memberForm, certifiedSeedsUsed: e.target.checked })}
              />
              Semences certifiées / Vitroplants
            </label>
            <button type="submit" className="ml-auto btn-primary !py-2 !px-5 text-xs">
              Enregistrer le membre
            </button>
          </div>
        </form>
      )}

      {/* Cartes Membres avec Jalons de Campagne cliquables (mettent à jour l'AgroScore en temps réel) */}
      <div className="space-y-3">
        {coop.members.map((m) => {
          const sc = computeMemberAgroScore(m);
          const milestoneLabels: { key: keyof CooperativeMember['milestones']; label: string }[] = [
            { key: 'landPrepVerified', label: '1. Labour' },
            { key: 'certifiedSeedsUsed', label: '2. Semences cert.' },
            { key: 'inputsApplied', label: '3. Intrants' },
            { key: 'midCycleVerified', label: '4. Suivi mi-cycle' },
            { key: 'harvestDelivered', label: '5. Livraison' },
          ];
          return (
            <div
              key={m.id}
              className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-slate-900 dark:text-white">{m.fullName}</span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {m.gender === 'F' ? 'Femme' : 'Homme'}{m.isYouthUnder35 ? ' · <35 ans' : ''}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">
                      {m.areaHa} ha · {m.mobileNetwork}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-3">
                    <span>ID : <strong>{m.sovereignCitizenId || 'Non saisi'}</strong></span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-emerald-500" />
                      {m.gpsLat.toFixed(4)}, {m.gpsLon.toFixed(4)} (Polygone GeoJSON prêt)
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black ${
                        sc.grade === 'A+' || sc.grade === 'A'
                          ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300'
                          : sc.grade === 'B'
                            ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Award className="h-3.5 w-3.5" />
                      AgroScore {sc.score}/1000 ({sc.grade})
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">{sc.bankabilityLabel}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeMember(m.id)}
                    aria-label={`Supprimer ${m.fullName}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 5 Jalons de Campagne (Journal vérifié) */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {milestoneLabels.map((ms) => {
                  const active = m.milestones[ms.key];
                  return (
                    <button
                      key={ms.key}
                      type="button"
                      onClick={() => toggleMilestone(m.id, ms.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border transition-colors ${
                        active
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400/60 text-emerald-800 dark:text-emerald-300'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      <CheckCircle2 className={`h-3.5 w-3.5 ${active ? 'text-emerald-600' : 'text-slate-300'}`} />
                      {ms.label}
                    </button>
                  );
                })}
                <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  {m.pastSeasonsRepaid} campagne(s) remboursée(s)
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
