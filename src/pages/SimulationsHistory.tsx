import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { pb, isPocketBaseConfigured, pocStorage } from '../lib/pocketbase';
import type { SimResult } from '../types/simulator';
import { quotaService, UserQuota } from '../services/quotaService';
import { BusinessPlanService } from '../services/businessPlanService';
import { generateBusinessPlanPDF } from '../utils/businessPlanPDF';
import {
  Calendar,
  BarChart3,
  Download,
  Trash2,
  Loader2,
  AlertCircle,
  Crown,
} from 'lucide-react';
import { formatCurrency } from '../utils/currencyUtils';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyHistory } from '../components/common/EmptyState';

interface SimulationRecord {
  id: string;
  created_at: string;
  country: string;
  crop: string;
  area_ha: number;
  expected_yield: number;
  net_profit: number;
  raw_result: SimResult;
}

const SimulationsHistory = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [simulations, setSimulations] = useState<SimulationRecord[]>([]);
  const [quota, setQuota] = useState<UserQuota | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      setError(null);

      let mapped: SimulationRecord[] = [];
      if (isPocketBaseConfigured && !String(user.id).startsWith('POC-')) {
        try {
          const records = await pb.collection('simulations').getFullList({
            filter: `user_id = "${user.id}"`,
            sort: '-created',
            requestKey: 'simulations-history',
          });
          mapped = records.map((r) => ({
            id: r.id,
            created_at: r.created,
            country: r.country,
            crop: r.crop,
            area_ha: r.area_ha,
            expected_yield: r.expected_yield,
            net_profit: r.net_profit,
            raw_result: r.raw_result,
          })) as unknown as SimulationRecord[];
        } catch {
          // Fallback local si PocketBase indisponible
        }
      }

      if (mapped.length === 0) {
        const local = pocStorage.get<any[]>('simulations', []);
        mapped = local
          .filter((r) => r.user_id === user.id || r.user_id === 'poc-guest')
          .map((r) => ({
            id: r.id,
            created_at: r.created || r.created_at || new Date().toISOString(),
            country: r.country || 'Bénin',
            crop: r.raw_result?.cropName || r.crop || 'Projet',
            area_ha: r.area_ha || 0,
            expected_yield: r.expected_yield || 0,
            net_profit: r.net_profit || 0,
            raw_result: r.raw_result,
          }));
      }

      setSimulations(mapped);
      const userQuota = await quotaService.getUserQuota(user.id);
      setQuota(userQuota);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const deleteSimulation = async (id: string) => {
    if (!confirm('Supprimer cette simulation ?')) return;

    if (isPocketBaseConfigured && !id.startsWith('poc-sim-')) {
      try {
        await pb.collection('simulations').delete(id);
      } catch {
        // Continue local removal
      }
    }
    const local = pocStorage.get<any[]>('simulations', []);
    pocStorage.set(
      'simulations',
      local.filter((s) => s.id !== id)
    );
    setSimulations((prev) => prev.filter((s) => s.id !== id));
  };

  const handleDownloadPdf = async (sim: SimulationRecord) => {
    if (!sim.raw_result) return;
    setExportingId(sim.id);
    try {
      const bp = await BusinessPlanService.generateBusinessPlan(sim.raw_result, sim.country, sim.country);
      await generateBusinessPlanPDF(bp, sim.country);
    } catch (err: any) {
      setError(err?.message || "Impossible de générer le PDF de cette simulation.");
    } finally {
      setExportingId(null);
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center">
        <AlertCircle className="h-12 w-12 text-slate-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Connexion requise</h2>
        <p className="text-slate-600 dark:text-slate-400 mt-2">
          Connectez-vous pour accéder à votre historique de simulations.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600 mx-auto" />
      </div>
    );
  }

  const remainingSimulations =
    quota && quota.simulationsLimit !== -1 ? quota.simulationsLimit - quota.simulationsUsed : null;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      <header className="space-y-3">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
          Mes <span className="text-emerald-600">Simulations</span>
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-lg">
          Retrouvez et ré-exportez en PDF vos précédents audits agro-économiques.
        </p>
      </header>

      {quota && (
        <div className="premium-card p-6 bg-gradient-to-br from-emerald-50 to-cyan-50 dark:from-slate-800 dark:to-slate-900 border-emerald-100 dark:border-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-100 dark:bg-emerald-900/40 p-3 rounded-xl">
                <BarChart3 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Quota Mensuel
                </p>
                <p className="text-2xl font-black text-slate-900 dark:text-white">
                  {quota.simulationsLimit === -1 ? (
                    <span className="flex items-center gap-2">
                      Illimité <Crown className="h-5 w-5 text-amber-500" />
                    </span>
                  ) : (
                    `${quota.simulationsUsed} / ${quota.simulationsLimit}`
                  )}
                </p>
              </div>
            </div>
            {remainingSimulations !== null && remainingSimulations <= 2 && (
              <Link
                to="/premium"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest transition-all"
              >
                Passer à Premium
              </Link>
            )}
          </div>
          {quota.simulationsLimit !== -1 && (
            <div className="mt-4">
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div
                  className="bg-emerald-600 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(100, (quota.simulationsUsed / quota.simulationsLimit) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Réinitialisation le {new Date(quota.resetDate).toLocaleDateString('fr-FR')}
              </p>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="premium-card p-4 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">
          <AlertCircle className="h-5 w-5 inline mr-2" />
          {error}
        </div>
      )}

      {simulations.length === 0 ? (
        <EmptyHistory onNewSimulation={() => navigate('/simulator')} />
      ) : (
        <div className="grid gap-5">
          {simulations.map((sim) => (
            <div key={sim.id} className="premium-card p-6 hover:-translate-y-0.5 transition-all">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2.5 mb-2">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                      {sim.crop}
                    </h3>
                    <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold px-2.5 py-1 rounded">
                      {sim.country}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4" />
                      {new Date(sim.created_at).toLocaleDateString('fr-FR')}
                    </div>
                    {sim.area_ha > 0 && <div>Surface : {sim.area_ha} ha</div>}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs font-black uppercase tracking-widest text-slate-400">Résultat An 1</p>
                    <p
                      className={`text-xl font-black ${
                        sim.net_profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatCurrency(sim.net_profit, sim.country)}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    {sim.raw_result && (
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf(sim)}
                        disabled={exportingId === sim.id}
                        aria-label={`Télécharger le PDF de ${sim.crop}`}
                        className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-colors"
                        title="Télécharger le rapport PDF"
                      >
                        {exportingId === sim.id ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <Download className="h-5 w-5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteSimulation(sim.id)}
                      aria-label={`Supprimer la simulation ${sim.crop}`}
                      className="p-2.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SimulationsHistory;
