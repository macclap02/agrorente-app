/**
 * cooperativeService.ts
 * Module Coopérative / Agrégation (OPA), Traçabilité Polygone GeoJSON (EUDR / e-Foncier)
 * et Scoring Crédit Alternatif "AgroScore" (0–1000) pour banques, SFD, FNDA, SFI et offtakers (GDIZ).
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getCountryPackForCountry, getPrimaryFinancingWindow, getPriorityCropPolicy } from '../packs';
import { crops as allCrops } from '../data/crops';
import { getPrice } from '../data/marketPrices';
import { parseYieldKgPerHa } from './calculationService';

export interface CampaignMilestones {
  landPrepVerified: boolean;
  certifiedSeedsUsed: boolean;
  inputsApplied: boolean;
  midCycleVerified: boolean;
  harvestDelivered: boolean;
}

export interface CooperativeMember {
  id: string;
  fullName: string;
  gender: 'F' | 'M';
  isYouthUnder35: boolean;
  sovereignCitizenId: string; // NPI (Bénin), NIU (Togo), NNI (CI), NIN (SN)
  phoneMobileMoney: string;
  mobileNetwork: 'MTN MoMo' | 'Moov Money' | 'Celtiis Cash' | 'Orange Money' | 'Wave' | 'TMoney';
  areaHa: number;
  gpsLat: number;
  gpsLon: number;
  hasLandDocument: boolean;
  milestones: CampaignMilestones;
  pastSeasonsRepaid: number; // Historique de campagnes remboursées sans incident
}

export interface CooperativeProfile {
  id: string;
  userId: string;
  name: string;
  country: string;
  poleCode: string; // ex. 'PDA-7' ou 'PDA-4'
  cropId: string; // ex. 'ananas', 'soja', 'anacarde_benin', 'mais', 'riz'
  taxIdIfu: string; // IFU coopérative (obligatoire FNDA)
  targetOfftaker: string; // ex. 'GDIZ Glo-Djigbé'
  members: CooperativeMember[];
  updatedAt: string;
}

export interface AgroScoreBreakdown {
  score: number; // 0..1000
  grade: 'A+' | 'A' | 'B' | 'C';
  bankabilityLabel: string;
  identityAndLandPoints: number; // /250
  geoTraceabilityPoints: number; // /200
  intensificationPoints: number; // /250
  executionAndHistoryPoints: number; // /300
}

export interface CooperativeConsolidatedMetrics {
  memberCount: number;
  totalAreaHa: number;
  womenCount: number;
  womenPercent: number;
  youthCount: number;
  youthPercent: number;
  estimatedJobsSupported: number;
  estimatedTotalYieldTonnes: number;
  estimatedGrossValueFcfa: number;
  averageAgroScore: number;
  cooperativeGrade: AgroScoreBreakdown['grade'];
  eligibleCreditEnvelopeFcfa: number;
  publicGuaranteeCoverageFcfa: number;
  subsidizedRatePercent: number;
  eudrGeoTraceabilityPercent: number;
}

const COOP_STORAGE_PREFIX = 'agrorente_coop_v1_';

/**
 * Calcule le score de crédit alternatif "AgroScore" (0 à 1000) d'un producteur
 * à partir de signaux vérifiables non-hypothécaires (identité souveraine, foncier,
 * polygone GPS, semences certifiées, jalons de campagne et historique Mobile Money).
 */
export function computeMemberAgroScore(member: CooperativeMember): AgroScoreBreakdown {
  // 1. Identité souveraine + Mobile Money + Document foncier (max 250)
  let identityAndLandPoints = 0;
  if (member.sovereignCitizenId.trim().length >= 6) identityAndLandPoints += 90;
  if (member.phoneMobileMoney.trim().length >= 8) identityAndLandPoints += 70;
  if (member.hasLandDocument) identityAndLandPoints += 90;

  // 2. Traçabilité GPS / Polygone GeoJSON (max 200)
  let geoTraceabilityPoints = 0;
  const hasValidGps =
    Number.isFinite(member.gpsLat) &&
    Number.isFinite(member.gpsLon) &&
    Math.abs(member.gpsLat) > 0.1 &&
    Math.abs(member.gpsLon) > 0.1;
  if (hasValidGps) geoTraceabilityPoints += 150;
  if (member.areaHa >= 0.25) geoTraceabilityPoints += 50;

  // 3. Intensification & Bonnes Pratiques (max 250)
  let intensificationPoints = 0;
  if (member.milestones.certifiedSeedsUsed) intensificationPoints += 130;
  if (member.milestones.landPrepVerified) intensificationPoints += 60;
  if (member.milestones.inputsApplied) intensificationPoints += 60;

  // 4. Exécution de campagne & Historique de remboursement (max 300)
  let executionAndHistoryPoints = 0;
  if (member.milestones.midCycleVerified) executionAndHistoryPoints += 75;
  if (member.milestones.harvestDelivered) executionAndHistoryPoints += 105;
  executionAndHistoryPoints += Math.min(120, Math.max(0, member.pastSeasonsRepaid) * 40);

  const score = Math.min(
    1000,
    identityAndLandPoints + geoTraceabilityPoints + intensificationPoints + executionAndHistoryPoints
  );

  const grade: AgroScoreBreakdown['grade'] =
    score >= 800 ? 'A+' : score >= 650 ? 'A' : score >= 480 ? 'B' : 'C';

  const bankabilityLabel =
    grade === 'A+'
      ? 'Bancabilité Optimale (Crédit Bonifié Rapide)'
      : grade === 'A'
        ? 'Bancable (Éligible Garantie FNDA / SFD)'
        : grade === 'B'
          ? 'Bancabilité Conditionnelle (Suivi ATDA requis)'
          : 'En structuration (Compléter NPI / GPS / Jalons)';

  return {
    score,
    grade,
    bankabilityLabel,
    identityAndLandPoints,
    geoTraceabilityPoints,
    intensificationPoints,
    executionAndHistoryPoints,
  };
}

/**
 * Génère un polygone GeoJSON carré fermé autour d'un centroïde GPS correspondant à `areaHa` hectares,
 * conforme au format WGS84 (RFC 7946) requis pour e-Foncier et la traçabilité export EUDR.
 */
export function buildMemberGeoJsonPolygon(
  lat: number,
  lon: number,
  areaHa: number
): [number, number][] {
  const areaM2 = Math.max(500, areaHa * 10_000);
  const halfSideM = Math.sqrt(areaM2) / 2;
  const dLat = halfSideM / 111_320;
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const dLon = halfSideM / (111_320 * cosLat);

  const p1: [number, number] = [Number((lon - dLon).toFixed(6)), Number((lat - dLat).toFixed(6))];
  const p2: [number, number] = [Number((lon + dLon).toFixed(6)), Number((lat - dLat).toFixed(6))];
  const p3: [number, number] = [Number((lon + dLon).toFixed(6)), Number((lat + dLat).toFixed(6))];
  const p4: [number, number] = [Number((lon - dLon).toFixed(6)), Number((lat + dLat).toFixed(6))];
  return [p1, p2, p3, p4, p1];
}

/**
 * Construit un GeoJSON FeatureCollection complet pour tous les membres géolocalisés d'une coopérative.
 */
export function buildCooperativeGeoJson(coop: CooperativeProfile) {
  const pack = getCountryPackForCountry(coop.country);
  const crop = allCrops.find((c) => c.id === coop.cropId);

  return {
    type: 'FeatureCollection' as const,
    name: coop.name,
    metadata: {
      cooperativeName: coop.name,
      country: coop.country,
      program: pack?.programShortBadge || 'AgroRente Africa',
      poleCode: coop.poleCode,
      taxIdIfu: coop.taxIdIfu,
      cropId: coop.cropId,
      cropName: crop?.name || coop.cropId,
      targetOfftaker: coop.targetOfftaker,
      generatedAt: new Date().toISOString(),
      standard: 'RFC 7946 WGS84 · Compatible EUDR & e-Foncier',
    },
    features: coop.members
      .filter((m) => Number.isFinite(m.gpsLat) && Number.isFinite(m.gpsLon))
      .map((m) => {
        const agroScore = computeMemberAgroScore(m);
        return {
          type: 'Feature' as const,
          properties: {
            memberId: m.id,
            producerName: m.fullName,
            sovereignId: m.sovereignCitizenId,
            gender: m.gender,
            isYouthUnder35: m.isYouthUnder35,
            areaHa: m.areaHa,
            cropId: coop.cropId,
            certifiedSeeds: m.milestones.certifiedSeedsUsed,
            agroScore: agroScore.score,
            agroGrade: agroScore.grade,
            mobileNetwork: m.mobileNetwork,
          },
          geometry: {
            type: 'Polygon' as const,
            coordinates: [buildMemberGeoJsonPolygon(m.gpsLat, m.gpsLon, m.areaHa)],
          },
        };
      }),
  };
}

/**
 * Consolide les indicateurs économiques, de bancabilité et d'impact ESG (Genre / Jeunes / Emplois)
 * d'une coopérative agricole.
 */
export function computeCooperativeMetrics(coop: CooperativeProfile): CooperativeConsolidatedMetrics {
  const members = coop.members || [];
  const memberCount = members.length;
  const totalAreaHa = Math.round(members.reduce((s, m) => s + (Number(m.areaHa) || 0), 0) * 100) / 100;
  const womenCount = members.filter((m) => m.gender === 'F').length;
  const youthCount = members.filter((m) => m.isYouthUnder35).length;

  const pack = getCountryPackForCountry(coop.country);
  const cropPolicy = getPriorityCropPolicy(pack, coop.cropId);
  const loanWindow = getPrimaryFinancingWindow(pack);
  const cropData = allCrops.find((c) => c.id === coop.cropId);

  const baseYieldKgHa = Math.max(1200, parseYieldKgPerHa(cropData?.keyPoints?.yield, coop.cropId) || 2200);
  const priceFcfaKg = Math.max(150, getPrice(coop.cropId, coop.country) || 300);

  let totalYieldKg = 0;
  let scoreSum = 0;
  let geoValidCount = 0;

  members.forEach((m) => {
    const mult = m.milestones.certifiedSeedsUsed ? (cropPolicy?.certifiedSeedYieldMultiplier ?? 1.35) : 1.0;
    totalYieldKg += m.areaHa * baseYieldKgHa * mult;
    scoreSum += computeMemberAgroScore(m).score;
    if (Number.isFinite(m.gpsLat) && Number.isFinite(m.gpsLon) && Math.abs(m.gpsLat) > 0.1) {
      geoValidCount += 1;
    }
  });

  const averageAgroScore = memberCount > 0 ? Math.round(scoreSum / memberCount) : 0;
  const cooperativeGrade: AgroScoreBreakdown['grade'] =
    averageAgroScore >= 800 ? 'A+' : averageAgroScore >= 650 ? 'A' : averageAgroScore >= 480 ? 'B' : 'C';

  const estimatedTotalYieldTonnes = Math.round((totalYieldKg / 1000) * 10) / 10;
  const estimatedGrossValueFcfa = Math.round(totalYieldKg * priceFcfaKg);

  // Enveloppe crédit campagne/équipement mobilisable (~35 % de la valeur récolte si score >= 650, sinon 20 %)
  const ltvFactor = averageAgroScore >= 650 ? 0.35 : averageAgroScore >= 480 ? 0.25 : 0.15;
  const eligibleCreditEnvelopeFcfa = Math.round(estimatedGrossValueFcfa * ltvFactor);
  const guaranteeRatio = loanWindow?.guaranteeCoverageRatio ?? 0.5;
  const publicGuaranteeCoverageFcfa = Math.round(eligibleCreditEnvelopeFcfa * guaranteeRatio);

  return {
    memberCount,
    totalAreaHa,
    womenCount,
    womenPercent: memberCount > 0 ? Math.round((womenCount / memberCount) * 100) : 0,
    youthCount,
    youthPercent: memberCount > 0 ? Math.round((youthCount / memberCount) * 100) : 0,
    estimatedJobsSupported: Math.max(memberCount, Math.round(totalAreaHa * 2.4 + memberCount)),
    estimatedTotalYieldTonnes,
    estimatedGrossValueFcfa,
    averageAgroScore,
    cooperativeGrade,
    eligibleCreditEnvelopeFcfa,
    publicGuaranteeCoverageFcfa,
    subsidizedRatePercent: Number(((loanWindow?.subsidizedInterestRate ?? 0.02) * 100).toFixed(1)),
    eudrGeoTraceabilityPercent: memberCount > 0 ? Math.round((geoValidCount / memberCount) * 100) : 0,
  };
}

export function createStarterCooperative(userId: string, country = 'Bénin'): CooperativeProfile {
  const pack = getCountryPackForCountry(country);
  const isBenin = country.toLowerCase().includes('bénin') || country.toLowerCase().includes('benin');

  return {
    id: `coop-${Date.now()}`,
    userId,
    name: isBenin ? 'Coopérative AgriConnect Plateau d’Allada (Modèle)' : `Coopérative Pilote ${country}`,
    country,
    poleCode: pack?.territorialPoles[pack.territorialPoles.length - 1]?.code || 'PDA-7',
    cropId: pack?.priorityCrops[0]?.cropId || 'mais',
    taxIdIfu: isBenin ? '3202612345678' : '',
    targetOfftaker: pack?.defaultOfftakers[0] || 'Transformateur Industriel National',
    updatedAt: new Date().toISOString(),
    members: isBenin
      ? [
          {
            id: 'mem-1',
            fullName: 'Afiavi Houngbédji',
            gender: 'F',
            isYouthUnder35: true,
            sovereignCitizenId: 'NPI-2048819204',
            phoneMobileMoney: '+229 01 97 12 34 56',
            mobileNetwork: 'MTN MoMo',
            areaHa: 2.5,
            gpsLat: 6.6655,
            gpsLon: 2.1514,
            hasLandDocument: true,
            pastSeasonsRepaid: 2,
            milestones: {
              landPrepVerified: true,
              certifiedSeedsUsed: true,
              inputsApplied: true,
              midCycleVerified: true,
              harvestDelivered: false,
            },
          },
          {
            id: 'mem-2',
            fullName: 'Kossi Agbessi',
            gender: 'M',
            isYouthUnder35: true,
            sovereignCitizenId: 'NPI-2047712389',
            phoneMobileMoney: '+229 01 66 45 78 90',
            mobileNetwork: 'Celtiis Cash',
            areaHa: 3.0,
            gpsLat: 6.6812,
            gpsLon: 2.1695,
            hasLandDocument: true,
            pastSeasonsRepaid: 1,
            milestones: {
              landPrepVerified: true,
              certifiedSeedsUsed: true,
              inputsApplied: true,
              midCycleVerified: false,
              harvestDelivered: false,
            },
          },
          {
            id: 'mem-3',
            fullName: 'Sènakpon Dossou',
            gender: 'F',
            isYouthUnder35: false,
            sovereignCitizenId: 'NPI-2046601142',
            phoneMobileMoney: '+229 01 95 33 21 09',
            mobileNetwork: 'Moov Money',
            areaHa: 4.0,
            gpsLat: 6.652,
            gpsLon: 2.138,
            hasLandDocument: true,
            pastSeasonsRepaid: 3,
            milestones: {
              landPrepVerified: true,
              certifiedSeedsUsed: true,
              inputsApplied: true,
              midCycleVerified: true,
              harvestDelivered: true,
            },
          },
        ]
      : [],
  };
}

export function loadCooperativeProfile(userId: string, defaultCountry = 'Bénin'): CooperativeProfile {
  try {
    const raw = localStorage.getItem(COOP_STORAGE_PREFIX + userId);
    if (raw) {
      const parsed = JSON.parse(raw) as CooperativeProfile;
      if (parsed && Array.isArray(parsed.members)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return createStarterCooperative(userId, defaultCountry);
}

export function saveCooperativeProfile(coop: CooperativeProfile): CooperativeProfile {
  const next = { ...coop, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(COOP_STORAGE_PREFIX + coop.userId, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function downloadCooperativeGeoJson(coop: CooperativeProfile): void {
  const geo = buildCooperativeGeoJson(coop);
  const blob = new Blob([JSON.stringify(geo, null, 2)], { type: 'application/geo+json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Polygones_EUDR_${coop.country}_${coop.poleCode}_${new Date().toISOString().slice(0, 10)}.geojson`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportCooperativePassportPDF(
  coop: CooperativeProfile,
  options?: { save?: boolean }
): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const metrics = computeCooperativeMetrics(coop);
  const pack = getCountryPackForCountry(coop.country);
  const crop = allCrops.find((c) => c.id === coop.cropId);
  const fmt = (n: number) => `${new Intl.NumberFormat('fr-FR').format(Math.round(n))} FCFA`;

  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('PASSEPORT COLLECTIF COOPÉRATIVE & AGROSCORE', 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `${coop.name} · ${pack?.programShortBadge || coop.country} (${coop.poleCode}) · Offtaker : ${coop.targetOfftaker}`,
    14,
    22
  );
  doc.setFontSize(8.5);
  doc.text(
    `Filière : ${crop?.name || coop.cropId} · ${pack?.sovereignIdentifiers.taxIdCode || 'IFU'} : ${coop.taxIdIfu || 'Non renseigné'} · Édité le ${new Date().toLocaleDateString('fr-FR')}`,
    14,
    29
  );

  autoTable(doc, {
    startY: 42,
    head: [['Indicateur Consolidé (Bancabilité, Agrégation & Impact ESG)', 'Valeur']],
    body: [
      ['Membres enrôlés & Surface agrégée', `${metrics.memberCount} producteurs · ${metrics.totalAreaHa} ha`],
      ['Volume livrable estimé (Offtake)', `${metrics.estimatedTotalYieldTonnes} tonnes (${fmt(metrics.estimatedGrossValueFcfa)})`],
      ['AgroScore Moyen Coopérative', `${metrics.averageAgroScore} / 1000 (Classe ${metrics.cooperativeGrade})`],
      [
        'Enveloppe Crédit Bonifié Mobilisable',
        `${fmt(metrics.eligibleCreditEnvelopeFcfa)} (Taux ~${metrics.subsidizedRatePercent} %, Garantie publique ${fmt(metrics.publicGuaranteeCoverageFcfa)})`,
      ],
      ['Traçabilité Polygone GPS (EUDR / e-Foncier)', `${metrics.eudrGeoTraceabilityPercent} % des parcelles`],
      [
        'Indicateurs Impact Bailleurs (BM / SFI)',
        `${metrics.womenPercent} % Femmes · ${metrics.youthPercent} % Jeunes (<35 ans) · ~${metrics.estimatedJobsSupported} emplois ruraux soutenus`,
      ],
    ],
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [6, 95, 70], textColor: 255 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 85 } },
  });

  const yAfter = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 105) + 8;

  autoTable(doc, {
    startY: yAfter,
    head: [['Producteur', pack?.sovereignIdentifiers.citizenIdCode || 'ID', 'Surface', 'GPS', 'Paiement', 'AgroScore']],
    body: coop.members.map((m) => {
      const sc = computeMemberAgroScore(m);
      return [
        `${m.fullName} (${m.gender}${m.isYouthUnder35 ? ', <35' : ''})`,
        m.sovereignCitizenId || '—',
        `${m.areaHa} ha`,
        `${m.gpsLat.toFixed(3)}, ${m.gpsLon.toFixed(3)}`,
        `${m.mobileNetwork}\n${m.phoneMobileMoney}`,
        `${sc.score}/1000 (${sc.grade})`,
      ];
    }),
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
  });

  if (options?.save !== false) {
    doc.save(`Passeport_Cooperative_${coop.country}_${coop.poleCode}_${new Date().toISOString().slice(0, 10)}.pdf`);
  }
  return doc;
}
