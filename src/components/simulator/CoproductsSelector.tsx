import React, { useState, useEffect } from 'react';
import { Package, TrendingUp, AlertCircle, Check } from 'lucide-react';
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
        return { text: 'Invest. faible', color: 'bg-emerald-100 text-emerald-700' };
      case 'medium':
        return { text: 'Invest. moyen', color: 'bg-amber-100 text-amber-700' };
      case 'high':
        return { text: 'Invest. élevé', color: 'bg-red-100 text-red-700' };
    }
  };

  if (coproducts.length === 0) {
    return (
      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 text-center">
        <p className="text-slate-500 text-sm">Aucune option de valorisation disponible pour cette culture.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header avec stats */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg flex items-center justify-center">
            <Package className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">Valorisation des coproduits</h4>
            <p className="text-xs text-slate-500">{coproducts.length} options disponibles</p>
          </div>
        </div>
        
        {calculation && calculation.totalRevenue > 0 && (
          <div className="text-right bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-2 px-3">
            <p className="text-xs text-emerald-600 font-medium">Revenu additionnel estimé</p>
            <p className="text-lg font-bold text-emerald-700">
              {formatCurrency(calculation.totalRevenue, country)}
            </p>
            <p className="text-[10px] text-emerald-500">
              sur {calculation.totalWasteValorized.toFixed(0)}kg de déchets
            </p>
          </div>
        )}
      </div>

      {/* Liste des options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {coproducts.map((coproduct) => {
          const isSelected = selectedCoproducts.includes(coproduct.id);
          const investment = getInvestmentLabel(coproduct.investmentRequired);
          
          return (
            <button
              key={coproduct.id}
              onClick={() => toggleCoproduct(coproduct.id)}
              className={`relative p-3 rounded-xl border-2 text-left transition-all ${
                isSelected
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-emerald-300'
              }`}
            >
              {/* Badge de sélection */}
              {isSelected && (
                <div className="absolute top-2 right-2 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
              )}
              
              <div className="flex items-start gap-3">
                <span className="text-2xl">{coproduct.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-slate-900 dark:text-white">
                    {coproduct.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {coproduct.description}
                  </p>
                  
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${investment.color}`}>
                      {investment.text}
                    </span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {formatCurrency(coproduct.revenuePerKg, country)}/kg
                    </span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Détail du calcul */}
      {calculation && calculation.details.length > 0 && (
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-3">
          <h5 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            Détail de la valorisation
          </h5>
          
          <div className="space-y-2">
            {calculation.details.map((detail, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span>{detail.option.icon}</span>
                  <span className="text-slate-700 dark:text-slate-300">{detail.option.name}</span>
                  <span className="text-xs text-slate-400">({detail.wasteUsed.toFixed(0)}kg)</span>
                </div>
                <span className="font-bold text-emerald-600">
                  +{formatCurrency(detail.revenue, country)}
                </span>
              </div>
            ))}
          </div>
          
          <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex items-center justify-between">
            <span className="font-bold text-slate-900 dark:text-white">Total revenu coproduits</span>
            <span className="text-lg font-black text-emerald-600">
              {formatCurrency(calculation.totalRevenue, country)}
            </span>
          </div>
          
          <div className="flex items-start gap-2 text-xs text-slate-500 bg-white dark:bg-slate-700 p-2 rounded-lg">
            <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
            <p>
              Estimation basée sur 30% du rendement valorisable. Les revenus réels dépendent de la qualité, 
              du marché local et de votre capacité de transformation.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoproductsSelector;
