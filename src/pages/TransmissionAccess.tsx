import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, FileKey2, MapPin, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  exportNotaryTransmissionPDF,
  verifyNotaryTransmissionAccess,
} from '../services/vaultService';
import type { LandParcel } from '../types/workspace';

const TransmissionAccess: React.FC = () => {
  const [ownerEmail, setOwnerEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [notaryOffice, setNotaryOffice] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ownerName: string; parcels: LandParcel[] } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await verifyNotaryTransmissionAccess({
        ownerEmail,
        recoveryCode,
        notaryOffice,
        requesterName,
      });
      if (!res.granted) {
        setError(res.error || 'Accès refusé.');
        return;
      }
      setResult({ ownerName: res.ownerName || ownerEmail, parcels: res.parcels || [] });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 pb-28 space-y-8 animate-fadeIn">
      <Helmet>
        <title>Accès Notaire & Transmission Patrimoniale | AgroRente Africa</title>
      </Helmet>

      <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-600">
        <ArrowLeft className="h-3.5 w-3.5" /> Retour à la connexion
      </Link>

      <header className="space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-black uppercase tracking-widest">
          <FileKey2 className="h-3.5 w-3.5 text-amber-400" /> Protocole Succession · Lecture seule
        </span>
        <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
          Accès Notaire & Transmission
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Cet accès sécurisé permet à une étude notariale ou à un ayant droit muni du <strong>pli scellé</strong> de
          consulter l'inventaire foncier du titulaire en lecture seule. Chaque consultation est journalisée.
        </p>
      </header>

      {!result ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-lg space-y-5"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">E-mail du titulaire *</label>
              <input
                type="email"
                required
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="titulaire@exemple.com"
                className="input-field text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Code de récupération du pli scellé *
              </label>
              <input
                type="text"
                required
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value.toUpperCase())}
                placeholder="AGRO-XXXX-XXXX-XXXX"
                className="input-field text-sm font-mono font-bold tracking-wider"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Étude notariale *</label>
              <input
                type="text"
                required
                value={notaryOffice}
                onChange={(e) => setNotaryOffice(e.target.value)}
                placeholder="ex. Étude Me Kouassi, Abidjan"
                className="input-field text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Nom du déclarant / mandataire *
              </label>
              <input
                type="text"
                required
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                placeholder="Nom et qualité"
                className="input-field text-sm"
              />
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary !py-3.5 w-full text-xs uppercase tracking-wider"
          >
            {loading ? 'Vérification du code…' : 'Consulter l’inventaire foncier (lecture seule)'}
          </button>

          <p className="text-[11px] text-slate-400 flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            L'accès est strictement en lecture seule et journalisé avec la date et l'identité de l'étude. Ce dossier ne
            remplace pas un acte authentique ni un testament.
          </p>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-xs font-black uppercase text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" /> Accès lecture seule autorisé et journalisé
              </p>
              <p className="font-black text-lg text-slate-900 dark:text-white">
                Inventaire de : {result.ownerName} ({result.parcels.length} parcelle(s))
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                exportNotaryTransmissionPDF({
                  ownerName: result.ownerName,
                  ownerEmail,
                  parcels: result.parcels,
                })
              }
              className="btn-primary !py-2.5 !px-4 text-xs inline-flex items-center gap-2"
            >
              <Download className="h-4 w-4" /> Télécharger le PDF Notarial
            </button>
          </div>

          <div className="space-y-4">
            {result.parcels.map((p) => (
              <div
                key={p.id}
                className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 space-y-2 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-emerald-600" /> {p.name}
                  </h3>
                  <span className="text-xs font-bold text-slate-500">
                    {p.country} {p.region ? `• ${p.region}` : ''} • {p.areaHa} ha
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <strong>GPS :</strong> {p.gpsCoordinates || 'Non renseigné'}
                </p>
                {p.patrimonial && (
                  <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    <p>
                      <strong>Statut & Réf. :</strong> {p.patrimonial.legalStatus} ({p.patrimonial.legalReference || '—'})
                    </p>
                    <p>
                      <strong>Gérant / Gardien :</strong> {p.patrimonial.caretakerName || '—'} ({p.patrimonial.caretakerPhone || '—'})
                    </p>
                    <p>
                      <strong>Étude notariale :</strong> {p.patrimonial.notaryName || '—'} ({p.patrimonial.notaryCity || '—'})
                    </p>
                    <p>
                      <strong>Originaux papier :</strong> {p.patrimonial.originalsLocation || '—'}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TransmissionAccess;
