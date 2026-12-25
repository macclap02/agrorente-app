import React, { useState, useEffect } from 'react';
import { Package, TrendingUp, AlertCircle, Check, Globe2, ShieldAlert } from 'lucide-react';
import { coproductsService, CoproductOption } from '../../services/coproductsService';
import { formatCurrency } from '../../utils/currencyUtils';

interface CoproductsSelectorProps {
  cropId: string;
  yieldKg: number;
  selectedCoproducts: string[];
  onSelectionChange: (selectedIds: string[]) => void;
  country?: 'FCFA' | 'EUR';
}

const CoproductsSelector: React.FC<CoproductsSelectorProps> = ({
  cropId,
  yieldKg,
  selectedCoproducts,
  onSelectionChange,
  country
}) => {
  const [coproducts, setCoproducts] = useState<CoproductOption[]>([]);
  const [calculation, setCalculation] = useState<{
    totalRevenue: number;
    details: { option: CoproductOption; revenue: number; wasteUsed: number }[];
    totalWasteValorized: number;
  } | null>(null);

  useEffect(() => {
    const options = coproductsService.getCoproductsForCrop(cropId);
    setCoproducts(options);
  }, [cropId]);

  useEffect(() => {
    if (yieldKg > 0 && selectedCoproducts.length > 0) {
      const calc = coproductsService.calculateCoproductRevenue(cropId, yieldKg, selectedCoproducts);
      setCalculation(calc);
    } else {
      setCalculation(null);
    }
  }, [cropId, yieldKg, selectedCoproducts]);

  const toggleCoproduct = (id: string) => {
    if (selectedCoproducts.includes(id)) {
      onSelectionChange(selectedCoproducts.filter(c => c !== id));
    } else {
      onSelectionChange([...selectedCoproducts, id]);
    }
  };

  const getInvestmentLabel = (level: 'low' | 'medium' | 'high') => {
    switch (level) {
      case 'low':
        return { text: 'Invest. faible', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' };
      case 'medium':
        return { text: 'Invest. moyen', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300' };
      case 'high':
        return { text: 'Invest. élevé', color: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300' };
    }
  };

  const hasDistillationOption = coproducts.some((c) => c.category === 'distillation');
  const distillationSelected = coproducts.some(
    (c) => c.category === 'distillation' && selectedCoproducts.includes(c.id)
  );

  if (coproducts.length === 0) {
    return (
      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 text-center">
        <p className="text-slate-500 dark:text-slate-400 text-sm">Aucune option de valorisation disponible pour cette culture.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header avec stats */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg flex items-center justify-center">
            <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">
              Valorisation des coproduits & transformation
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {coproducts.length} options disponibles
              {hasDistillationOption && ' · dont distillation / eau-de-vie (benchmark mondial)'}
            </p>
          </div>
        </div>

        {calculation && calculation.totalRevenue > 0 && (
          <div className="text-right bg-emerald-50 dark:bg-emerald-900/30 rounded-lg p-2 px-3 border border-emerald-200 dark:border-emerald-800">
            <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">Revenu additionnel estimé</p>
            <p className="text-lg font-bold text-emerald-800 dark:text-emerald-200">
              {formatCurrency(calculation.totalRevenue, country)}
            </p>
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400">
              sur {calculation.totalWasteValorized.toFixed(0)} kg valorisables
            </p>
          </div>
        )}
      </div>

      {/* Liste des options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {coproducts.map((coproduct) => {
          const isSelected = selectedCoproducts.includes(coproduct.id);
          const isDistillation = coproduct.category === 'distillation';
          const investment = getInvestmentLabel(coproduct.investmentRequired);

          return (
            <button
              type="button"
              key={coproduct.id}
              onClick={() => toggleCoproduct(coproduct.id)}
              className={`relative p-3.5 rounded-xl border-2 text-left transition-all ${
                isSelected
                  ? isDistillation
                    ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/30'
                    : 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                  : isDistillation
                    ? 'border-amber-200 dark:border-amber-800/60 bg-amber-50/30 dark:bg-slate-800/90 hover:border-amber-400'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-emerald-300'
              }`}
            >
              {/* Badge de sélection */}
              {isSelected && (
                <div
                  className={`absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center ${
                    isDistillation ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                >
                  <Check className="w-3 h-3 text-white" />
                </div>
              )}

              <div className="flex items-start gap-3">
                <span className="text-2xl shrink-0">{coproduct.icon}</span>
                <div className="flex-1 min-w-0">
                  {isDistillation && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 mb-1">
                      <Globe2 className="w-3 h-3" /> Eau-de-vie · Distillation mondiale
                    </span>
                  )}
                  <p className="font-bold text-sm text-slate-900 dark:text-white pr-5">
                    {coproduct.name}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                    {coproduct.description}
                  </p>

                  {coproduct.worldReference && (
                    <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 mt-1.5 bg-white/80 dark:bg-slate-900/60 px-2 py-1 rounded-lg border border-amber-200/70 dark:border-amber-800/40">
                      🌍 Pratique mondiale : {coproduct.worldReference}
                    </p>
                  )}

                  {coproduct.alcoholYieldNote && (
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                      ⚗️ Rendement : {coproduct.alcoholYieldNote}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${investment.color}`}>
                      {investment.text}
                    </span>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {formatCurrency(coproduct.revenuePerKg, country)}/kg valorisé
                    </span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Note réglementaire & sécurité sanitaire si option distillation disponible ou sélectionnée */}
      {(hasDistillationOption || distillationSelected) && (
        <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-3 rounded-xl">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Qualité & Réglementation Distillation :</strong> la transformation en eau-de-vie (spiritueux) ou alcool neutre
            nécessite un alambic certifié, la séparation rigoureuse des têtes/queues (sécurité méthanol) et un agrément sanitaire/fiscal local.
            Débouchés alternatifs non-alcoolisés : vinaigre gastronomique ou alcool neutre cosmétique/pharmaceutique.
          </p>
        </div>
      )}

      {/* Détail du calcul */}
      {calculation && calculation.details.length > 0 && (
        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 space-y-3 border border-slate-200 dark:border-slate-700">
          <h5 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            Détail de la valorisation
          </h5>

          <div className="space-y-2">
            {calculation.details.map((detail, index) => (
              <div key={index} className="flex items-center justify-between text-sm gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span>{detail.option.icon}</span>
                  <span className="text-slate-700 dark:text-slate-200 truncate">{detail.option.name}</span>
                  <span className="text-xs text-slate-400 shrink-0">({detail.wasteUsed.toFixed(0)} kg)</span>
                </div>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                  +{formatCurrency(detail.revenue, country)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex items-center justify-between">
            <span className="font-bold text-slate-900 dark:text-white">Total revenu coproduits</span>
            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              {formatCurrency(calculation.totalRevenue, country)}
            </span>
          </div>

          <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200/70 dark:border-slate-700">
            <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
            <p>
              Estimation prudente sur les coproduits/écarts de triage valorisables (coûts de distillation déduits). Les revenus réels
              dépendent de la qualité, du conditionnement et de vos débouchés.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoproductsSelector;
