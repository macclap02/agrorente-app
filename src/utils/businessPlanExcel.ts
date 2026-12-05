import * as XLSX from 'xlsx';
import { BusinessPlan } from '../services/businessPlanService';
import { formatCurrency } from './currencyUtils';

const autoFitColumns = (rows: unknown[][]): Array<{ wch: number }> => {
    const colWidths: number[] = [];
    rows.forEach((row) => {
        row.forEach((cell, colIdx) => {
            const len = String(cell ?? '').length;
            colWidths[colIdx] = Math.min(55, Math.max(colWidths[colIdx] || 12, len + 3));
        });
    });
    return colWidths.map((wch) => ({ wch }));
};

const TREND_FR: Record<string, string> = {
    UP: 'Hausse',
    DOWN: 'Baisse',
    STABLE: 'Stable',
};

export const generateBusinessPlanExcel = (
    businessPlan: BusinessPlan,
    location: string,
    options: { save?: boolean; filename?: string } = {}
) => {
    const wb = XLSX.utils.book_new();
    const cur = businessPlan.currency || 'XOF';
    const meta = businessPlan.technicalMetadata;
    const summary = businessPlan.executiveSummary;
    const ratios = businessPlan.financialStatements.ratios;
    const years = businessPlan.financialStatements.incomeStatement.years;

    const totalNeed = summary.investmentRequired + summary.workingCapital;
    const totalSources = summary.ownContribution + summary.loanAmount || 1;

    // ===== FEUILLE 1 : SYNTHESE EXECUTIVE =====
    const summaryData = [
        ['BUSINESS PLAN BANCABLE - AGRORENTE AFRICA'],
        [''],
        ['INFORMATIONS PROJET'],
        ['Spéculation', meta.cropName],
        ['Localisation', location],
        ['Pays', businessPlan.countryRegime.country],
        ['Surface / Dimensionnement', businessPlan.isPisciculture ? 'Unité piscicole' : `${meta.areaHectares} ha`],
        ['Source de données', meta.dataSourceLabel],
        ['Date de génération', new Date().toLocaleDateString('fr-FR')],
        [''],
        ['INDICATEURS CLÉS DE RENTABILITÉ'],
        ['Investissement initial (CAPEX)', summary.investmentRequired, formatCurrency(summary.investmentRequired, cur)],
        ['Besoin en Fonds de Roulement (BFR)', summary.workingCapital, formatCurrency(summary.workingCapital, cur)],
        ['Besoin total de financement', totalNeed, formatCurrency(totalNeed, cur)],
        ['Apport personnel', summary.ownContribution, `${((summary.ownContribution / totalSources) * 100).toFixed(1)} %`],
        ['Emprunt bancaire', summary.loanAmount, `${((summary.loanAmount / totalSources) * 100).toFixed(1)} %`],
        ['ROI annualisé moyen (5 ans)', `${summary.projectedROI.toFixed(1)} %`],
        ['TRI réel (flux t=0 inclus)', `${summary.IRR.toFixed(1)} %`],
        ['VAN (taux 10 %)', summary.NPV, formatCurrency(summary.NPV, cur)],
        ['DSCR moyen', summary.loanAmount > 0 ? `${summary.DSCR.toFixed(2)}x` : 'Sans dette'],
        ['Délai de retour (Payback)', summary.paybackPeriod > 0 ? `${summary.paybackPeriod} mois` : '> 60 mois'],
        ['Seuil de rentabilité (Volume)', `${summary.breakEvenQuantity.toLocaleString('fr-FR')} ${businessPlan.isLivestock ? 'unités' : 'kg'}`],
        ['Seuil de rentabilité (CA)', summary.breakEvenRevenue, formatCurrency(summary.breakEvenRevenue, cur)],
        ['Niveau de risque', summary.riskLevel],
        ['Verdict viabilité', summary.viabilityStatus || 'N/A'],
        [''],
        ['AVANTAGES FISCAUX & INCITATIONS'],
        ...summary.taxIncentives.map((incentive, i) => [`Incitation ${i + 1}`, incentive]),
    ];
    const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
    ws1['!cols'] = autoFitColumns(summaryData);
    XLSX.utils.book_append_sheet(wb, ws1, 'Synthese Executive');

    // ===== FEUILLE 2 : CAPEX & AMORTISSEMENTS =====
    const capexData = [
        ['VENTILATION DU CAPEX & CHARGES INITIALES'],
        ['Catégorie', 'Description', `Montant (${cur})`, 'Part (%)'],
        ...businessPlan.costBreakdown.map((c) => {
            const total = businessPlan.costBreakdown.reduce((s, i) => s + i.amount, 0) || 1;
            return [c.category, c.description, c.amount, `${((c.amount / total) * 100).toFixed(1)} %`];
        }),
        [''],
        ['TABLEAU DES AMORTISSEMENTS LINÉAIRES (5 ANS)'],
        ['Actif', 'Catégorie', `Valeur brute (${cur})`, 'Durée (ans)', `Dotation/an (${cur})`, `Cumul 5 ans (${cur})`, `VNC An 5 (${cur})`],
        ...(businessPlan.financialStatements.depreciationTable || []).map((d) => [
            d.asset,
            d.category,
            d.purchaseValue,
            d.durationYears,
            d.annualDotation,
            d.total5Years,
            d.netBookValueYear5,
        ]),
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(capexData);
    ws2['!cols'] = autoFitColumns(capexData);
    XLSX.utils.book_append_sheet(wb, ws2, 'CAPEX & Amortissements');

    // ===== FEUILLE 3 : COMPTE DE RESULTAT 5 ANS =====
    const incomeData = [
        ['COMPTE DE RÉSULTAT PRÉVISIONNEL SUR 5 ANS (OHADA / UEMOA)'],
        [''],
        [
            'Année',
            `Chiffre d'Affaires (${cur})`,
            `Charges OPEX (${cur})`,
            `EBITDA (${cur})`,
            `Amortissements (${cur})`,
            `EBIT (${cur})`,
            `Intérêts (${cur})`,
            `Résultat Avant Impôt (${cur})`,
            `Impôt IS (${cur})`,
            `Résultat Net (${cur})`,
            'Marge Nette (%)',
        ],
        ...years.map((y) => [
            `An ${y.year}`,
            y.revenue,
            y.operatingCosts,
            y.ebitda,
            y.depreciation,
            y.ebit,
            y.interest,
            y.preTaxProfit,
            y.tax,
            y.netProfit,
            y.revenue > 0 ? `${((y.netProfit / y.revenue) * 100).toFixed(1)} %` : 'N/A',
        ]),
        [''],
        ['RATIOS FINANCIERS & BANCAIRES'],
        ['Marge Brute', `${ratios.grossMargin.toFixed(1)} %`],
        ['Marge EBITDA', `${ratios.ebitdaMargin.toFixed(1)} %`],
        ['Marge Nette', `${ratios.netMargin.toFixed(1)} %`],
        ['ROI', `${ratios.roi.toFixed(1)} %`],
        ['ROE', `${ratios.roe.toFixed(1)} %`],
        ['DSCR', `${ratios.dscr.toFixed(2)}x`],
        ['Ratio d\'endettement', `${ratios.debtRatio.toFixed(1)} %`],
        ['Ratio de liquidité', `${ratios.currentRatio.toFixed(2)}x`],
        [''],
        ['STRESS-TESTS / SCÉNARIOS (BASE ANNÉE 1)'],
        ['Scénario', 'Hypothèses', `CA (${cur})`, `Charges (${cur})`, `Résultat Net (${cur})`],
        [
            'Prudent',
            'CA -20 % / Coûts +10 %',
            businessPlan.financialStatements.scenarios.pessimistic.revenue,
            businessPlan.financialStatements.scenarios.pessimistic.cost,
            businessPlan.financialStatements.scenarios.pessimistic.profit,
        ],
        [
            'Réaliste',
            'Hypothèses centrales',
            businessPlan.financialStatements.scenarios.realistic.revenue,
            businessPlan.financialStatements.scenarios.realistic.cost,
            businessPlan.financialStatements.scenarios.realistic.profit,
        ],
        [
            'Optimiste',
            'CA +15 % / Coûts -5 %',
            businessPlan.financialStatements.scenarios.optimistic.revenue,
            businessPlan.financialStatements.scenarios.optimistic.cost,
            businessPlan.financialStatements.scenarios.optimistic.profit,
        ],
    ];
    const ws3 = XLSX.utils.aoa_to_sheet(incomeData);
    ws3['!cols'] = autoFitColumns(incomeData);
    XLSX.utils.book_append_sheet(wb, ws3, 'Compte Resultat 5 Ans');

    // ===== FEUILLE 4 : TRESORERIE AN 1 =====
    const cashFlowData = [
        ['PLAN DE TRÉSORERIE MENSUEL (ANNÉE 1)'],
        [''],
        ['Mois', `Encaissements (${cur})`, `Décaissements (${cur})`, `Flux Net (${cur})`, `Trésorerie Cumulée (${cur})`],
        ...businessPlan.financialStatements.cashFlow.map((cf) => [
            cf.month,
            cf.inflow,
            cf.outflow,
            cf.netCash,
            cf.cumulative,
        ]),
    ];
    const ws4 = XLSX.utils.aoa_to_sheet(cashFlowData);
    ws4['!cols'] = autoFitColumns(cashFlowData);
    XLSX.utils.book_append_sheet(wb, ws4, 'Tresorerie An 1');

    // ===== FEUILLE 5 : ANALYSE MARCHE & SWOT =====
    const marketData = [
        ['ANALYSE DE MARCHÉ & SAISONNALITÉ'],
        [''],
        ['Mois', `Prix indicatif (${cur})`, 'Tendance'],
        ...businessPlan.marketAnalysis.priceTrend.months.map((month, i) => [
            month,
            businessPlan.marketAnalysis.priceTrend.prices[i],
            TREND_FR[businessPlan.marketAnalysis.priceTrend.trend] || 'Stable',
        ]),
        [''],
        ['CANAUX DE DISTRIBUTION'],
        ['Canal', 'Marge (%)', 'Part Volume (%)', 'Recommandation'],
        ...businessPlan.marketAnalysis.distributionChannels.map((ch) => [
            ch.channel,
            ch.margin,
            ch.volume,
            ch.recommendation,
        ]),
        [''],
        ['MATRICE SWOT'],
        ['Forces', ...businessPlan.marketAnalysis.swot.strengths],
        ['Faiblesses', ...businessPlan.marketAnalysis.swot.weaknesses],
        ['Opportunités', ...businessPlan.marketAnalysis.swot.opportunities],
        ['Menaces', ...businessPlan.marketAnalysis.swot.threats],
    ];
    const ws5 = XLSX.utils.aoa_to_sheet(marketData);
    ws5['!cols'] = autoFitColumns(marketData);
    XLSX.utils.book_append_sheet(wb, ws5, 'Marche & SWOT');

    // ===== FEUILLE 6 : PLAN OPERATIONNEL 12 MOIS =====
    const technicalData = [
        ['PLAN OPÉRATIONNEL 12 MOIS'],
        [''],
        ['Mois', 'Activités clés', 'Main-d\'œuvre (H/J)', `Coût estimé (${cur})`],
        ...businessPlan.technicalPlan.calendar.map((cal) => [
            cal.month,
            cal.activities.join(' ; '),
            cal.labor,
            cal.costs,
        ]),
        [''],
        ['RESSOURCES HUMAINES'],
        ['Personnel permanent', businessPlan.technicalPlan.laborRequirements.permanent],
        ['Main-d\'œuvre saisonnière', businessPlan.technicalPlan.laborRequirements.seasonal],
        ['Masse salariale annuelle', businessPlan.technicalPlan.laborRequirements.totalCost],
        [''],
        ['CERTIFICATIONS RECOMMANDÉES'],
        ...businessPlan.technicalPlan.certifications.map((cert) => [cert]),
    ];
    const ws6 = XLSX.utils.aoa_to_sheet(technicalData);
    ws6['!cols'] = autoFitColumns(technicalData);
    XLSX.utils.book_append_sheet(wb, ws6, 'Plan Operationnel');

    // ===== FEUILLE 7 : RISQUES & SENSIBILITE =====
    const riskData = [
        ['ANALYSE DES RISQUES & SENSIBILITÉ'],
        [''],
        ['SENSIBILITÉ PRIX'],
        ['Variation (%)', `Impact Résultat Net (${cur})`],
        ...businessPlan.riskAssessment.sensitivityAnalysis.priceVariation.map((s) => [`${s.change}%`, s.impact]),
        [''],
        ['SENSIBILITÉ RENDEMENT'],
        ['Variation (%)', `Impact Résultat Net (${cur})`],
        ...businessPlan.riskAssessment.sensitivityAnalysis.yieldVariation.map((s) => [`${s.change}%`, s.impact]),
        [''],
        ['SENSIBILITÉ COÛTS'],
        ['Variation (%)', `Impact Résultat Net (${cur})`],
        ...businessPlan.riskAssessment.sensitivityAnalysis.costVariation.map((s) => [`${s.change}%`, s.impact]),
        [''],
        ['MATRICE DES RISQUES'],
        ['Risque', 'Probabilité', 'Impact', 'Mitigation'],
        ...businessPlan.riskAssessment.riskMatrix.map((r) => [r.risk, r.probability, r.impact, r.mitigation]),
        [''],
        ['ASSURANCES RECOMMANDÉES'],
        ...businessPlan.riskAssessment.insuranceRecommendations.map((ins) => [ins]),
    ];
    const ws7 = XLSX.utils.aoa_to_sheet(riskData);
    ws7['!cols'] = autoFitColumns(riskData);
    XLSX.utils.book_append_sheet(wb, ws7, 'Risques & Sensibilite');

    if (options.save !== false) {
        const slugLoc = location.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'projet';
        const fileName =
            options.filename ||
            `BusinessPlan-Bancable-${slugLoc}-${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(wb, fileName);
    }

    return wb;
};
