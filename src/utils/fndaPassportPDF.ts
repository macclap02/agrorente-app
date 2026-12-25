/**
 * fndaPassportPDF.ts
 * Génère le "Passeport de Bancabilité Programme National" (ex. FNDA / AgriConnect Bénin, MIFA Togo, DER Sénégal)
 * au format PDF structuré prêt pour dépôt en agence ATDA, SFD (PADME, CLCAM) ou Banque partenaire.
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { BusinessPlan } from '../services/businessPlanService';
import { formatCurrency } from './currencyUtils';
import { registerExportedDocumentCode } from './antiScamService';

export function exportNationalFinancingPassportPDF(
  businessPlan: BusinessPlan,
  location: string,
  options?: { save?: boolean; promoterName?: string; ifu?: string; npi?: string }
): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const cmp = businessPlan.publicFinancingComparison;
  const ctx = businessPlan.countryPolicyContext;
  const cur = businessPlan.currency;
  const nowStr = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // 1. En-tête institutionnel
  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(
    `PASSEPORT DE BANCABILITÉ — ${(ctx?.programShortBadge || 'PROGRAMME AGRICOLE').toUpperCase()}`,
    14,
    14
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Dossier de pré-instruction bancaire / ${cmp?.institution || 'Financement Agricole'} · Édité le ${nowStr}`,
    14,
    22
  );
  doc.setFontSize(8.5);
  doc.text(
    `AgroRente Africa · ${businessPlan.technicalMetadata.cropName} (${businessPlan.technicalMetadata.areaHectares} ha) · ${location}`,
    14,
    29
  );

  // 2. Identification projet & ancrage territorial
  let y = 42;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Identification du Projet & Ancrage Territorial', 14, y);
  y += 4;

  const idRows: string[][] = [
    ['Spéculation & Surface', `${businessPlan.technicalMetadata.cropName} — ${businessPlan.technicalMetadata.areaHectares} ha`],
    ['Localisation / Zone', location || ctx?.countryName || 'Bénin'],
    [
      'Pôle Territorial / Agence',
      ctx?.territorialPole
        ? `${ctx.territorialPole.agencyName} (${ctx.territorialPole.code} — Siège : ${ctx.territorialPole.hqCity})`
        : 'À confirmer selon la commune',
    ],
    [
      'Statut Filière Prioritaire',
      ctx?.priorityCropPolicy
        ? `OUI — ${ctx.priorityCropPolicy.badgeLabel} (${ctx.priorityCropPolicy.nationalTarget || 'Filière stratégique'})`
        : 'Filière complémentaire éligible selon guichet',
    ],
    [
      'Identifiants Souverains',
      `${ctx?.sovereignIdentifiers.taxIdCode || 'IFU'} : ${options?.ifu || 'À compléter'}  |  ${ctx?.sovereignIdentifiers.citizenIdCode || 'NPI'} : ${options?.npi || 'À compléter'}`,
    ],
    [
      'Cohérence Pédoclimatique',
      `Score ${businessPlan.compatibilityAnalysis.overallScore}/100 (${businessPlan.compatibilityAnalysis.verdict.toUpperCase()}) — Sol ${businessPlan.compatibilityAnalysis.soilType}`,
    ],
  ];

  autoTable(doc, {
    startY: y,
    body: idRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55, fillColor: [241, 245, 249] } },
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 95) + 8;

  // 3. Comparatif Financier : Bancaire Classique vs Dispositif Bonifié (FNDA / MIFA / DER)
  if (cmp) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`2. Comparatif de Bancabilité : Classique vs ${cmp.institution} (${cmp.windowCode})`, 14, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['Indicateur Financier', 'Crédit Bancaire Classique', `Montage ${cmp.windowCode} (${cmp.programShortBadge})`, 'Impact / Gain']],
      body: [
        [
          'Taux d’intérêt annuel',
          `${cmp.standardScenario.interestRatePercent} %`,
          `${cmp.subsidizedScenario.interestRatePercent} % (bonifié)`,
          `-${(cmp.standardScenario.interestRatePercent - cmp.subsidizedScenario.interestRatePercent).toFixed(1)} pts`,
        ],
        [
          'Apport personnel requis',
          formatCurrency(cmp.standardScenario.ownContributionFcfa, cur),
          formatCurrency(cmp.subsidizedScenario.ownContributionFcfa, cur),
          formatCurrency(
            Math.max(0, cmp.standardScenario.ownContributionFcfa - cmp.subsidizedScenario.ownContributionFcfa),
            cur
          ),
        ],
        [
          'Subvention / Co-financement',
          '0 FCFA',
          formatCurrency(cmp.subsidizedScenario.grantSubsidyFcfa, cur),
          cmp.subsidizedScenario.grantSubsidyFcfa > 0 ? 'Allègement CAPEX' : 'Via Guichet 1 ATDA',
        ],
        [
          'Montant du prêt financé',
          formatCurrency(cmp.standardScenario.loanAmountFcfa, cur),
          formatCurrency(cmp.subsidizedScenario.loanAmountFcfa, cur),
          `Garantie ${cmp.subsidizedScenario.guaranteeCoveragePercent} % (${formatCurrency(cmp.subsidizedScenario.guaranteeAmountFcfa, cur)})`,
        ],
        [
          'Service annuel de la dette',
          formatCurrency(cmp.standardScenario.annualDebtServiceFcfa, cur),
          formatCurrency(cmp.subsidizedScenario.annualDebtServiceFcfa, cur),
          `+${formatCurrency(cmp.cashflowReliefPerYearFcfa, cur)} / an`,
        ],
        [
          'Coût total intérêts (5 ans)',
          formatCurrency(cmp.standardScenario.totalInterest5YearsFcfa, cur),
          formatCurrency(cmp.subsidizedScenario.totalInterest5YearsFcfa, cur),
          `Économie : ${formatCurrency(cmp.interestSavings5YearsFcfa, cur)}`,
        ],
        [
          'Ratio DSCR (Couverture Dette)',
          `${cmp.standardScenario.dscr.toFixed(2)}x`,
          `${cmp.subsidizedScenario.dscr.toFixed(2)}x`,
          `${cmp.dscrGain >= 0 ? '+' : ''}${cmp.dscrGain.toFixed(2)}x (${cmp.subsidizedScenario.dscr >= 1.25 ? 'BANCABLE' : 'À renforcer'})`,
        ],
        [
          'Économie Douane & TVA Équip.',
          '0 FCFA',
          formatCurrency(cmp.subsidizedScenario.customsTaxSavingsFcfa, cur),
          'Exonération machinisme/froid',
        ],
      ],
      styles: { fontSize: 8, cellPadding: 2.3 },
      headStyles: { fillColor: [6, 95, 70], textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        2: { fontStyle: 'bold', textColor: [6, 95, 70] },
        3: { fontStyle: 'bold' },
      },
    });

    y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 175) + 8;
  }

  // 4. Compte de Résultat Synthétique 5 ans
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Projections Financières sur 5 Ans & Capacité de Remboursement', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Année', "Chiffre d'Affaires", 'Charges OPEX', 'EBITDA (EBE)', 'Résultat Net']],
    body: businessPlan.financialStatements.incomeStatement.years.map((yr) => [
      String(yr.year),
      formatCurrency(yr.revenue, cur),
      formatCurrency(yr.operatingCosts, cur),
      formatCurrency(yr.ebitda, cur),
      formatCurrency(yr.netProfit, cur),
    ]),
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
  });

  // Page 2 : Check-list recevabilité, Banques/SFD partenaires & Règles marché
  doc.addPage();
  let y2 = 20;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(6, 78, 59);
  doc.text('4. Check-list de Recevabilité & Institutions Partenaires', 14, y2);
  y2 += 6;

  if (cmp) {
    autoTable(doc, {
      startY: y2,
      head: [['Pièce / Condition de Recevabilité', 'Statut']],
      body: cmp.eligibilityChecklist.map((item) => [item, '[  ] À joindre / Vérifié']),
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [6, 95, 70], textColor: 255 },
      columnStyles: { 1: { cellWidth: 42, halign: 'center' } },
    });
    y2 = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 90) + 8;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('Banques & SFD partenaires recommandés pour le dépôt :', 14, y2);
    y2 += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(cmp.partnerFinancialInstitutions.join('  ·  '), 14, y2, { maxWidth: 182 });
    y2 += 10;
  }

  if (ctx && ctx.applicableRules.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(6, 78, 59);
    doc.text('5. Cadre Réglementaire, Débouchés & Interopérabilité', 14, y2);
    y2 += 5;

    autoTable(doc, {
      startY: y2,
      head: [['Règle / Dispositif', 'Portée & Action Recommandée']],
      body: ctx.applicableRules.map((r) => [r.title, `${r.summary}\n→ ${r.actionableAdvice}`]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' } },
    });
    y2 = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 170) + 8;
  }

  const integrityCode = registerExportedDocumentCode('NATIONAL_PASSPORT_PDF', {
    cropName: businessPlan.technicalMetadata.cropName,
    country: ctx?.countryName || businessPlan.countryRegime?.country || 'Afrique',
    areaHa: businessPlan.technicalMetadata.areaHectares,
  });

  // Pied de page transparence & anti-fraude
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, Math.min(y2, 252), 182, 26, 2, 2, 'FD');
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Empreinte ${integrityCode} · Document généré par AgroRente Africa (${businessPlan.technicalMetadata.dataSourceLabel}). Ce passeport déclaratif sert de pré-instruction technique à valider auprès de l'institution partenaire. AgroRente ne réclame JAMAIS de frais de déblocage sur Mobile Money personnel (Contrôle : /verify).`,
    18,
    Math.min(y2 + 6, 258),
    { maxWidth: 174 }
  );

  if (options?.save !== false) {
    const slug = (businessPlan.technicalMetadata.cropId || 'projet').replace(/[^a-z0-9_-]/gi, '_');
    doc.save(`Passeport_Bancable_${ctx?.countryName || 'AgroRente'}_${slug}_${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  return doc;
}
