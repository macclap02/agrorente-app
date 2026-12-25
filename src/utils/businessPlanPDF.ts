import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BusinessPlan } from '../services/businessPlanService';
import { customsExemptionService } from '../services/customsExemptionService';
import { livestockGuides } from '../data/livestockGuides';
import { formatCurrency, SupportedCurrency } from './currencyUtils';
import { registerExportedDocumentCode } from './antiScamService';

export interface PDFExportOptions {
    save?: boolean;
    filename?: string;
}

type RGB = [number, number, number];

const COLORS: Record<string, RGB> = {
    emeraldDark: [6, 78, 59],      // #064E3B
    emerald: [16, 185, 129],       // #10B981
    emeraldSoft: [236, 253, 245],  // #ECFDF5
    charcoal: [15, 23, 42],        // #0F172A
    slate: [71, 85, 105],          // #475569
    muted: [148, 163, 184],        // #94A3B8
    ivory: [248, 250, 252],        // #F8FAFC
    border: [226, 232, 240],       // #E2E8F0
    white: [255, 255, 255],
    gold: [217, 119, 6],           // #D97706
    goldSoft: [254, 243, 199],     // #FEF3C7
    red: [220, 38, 38],            // #DC2626
    redSoft: [254, 226, 226],      // #FEE2E2
    blue: [37, 99, 235],           // #2563EB
    blueSoft: [239, 246, 255],     // #EFF6FF
};

/**
 * Nettoie les chaines pour compatibilite WinAnsi/Helvetica de jsPDF
 * (supprime markdown brut, espaces insecables, emojis et glyphes hors Latin-1).
 */
const pdfSafe = (input: unknown): string => {
    if (input === null || input === undefined) return '';
    return String(input)
        .replace(/\*\*/g, '')
        .replace(/__/g, '')
        .replace(/[\u00a0\u202f\u2009]/g, ' ')
        .replace(/œ/g, 'oe')
        .replace(/Œ/g, 'OE')
        .replace(/[’‘]/g, "'")
        .replace(/[“”«»]/g, '"')
        .replace(/[—–]/g, '-')
        .replace(/→/g, '->')
        .replace(/≥/g, '>=')
        .replace(/≤/g, '<=')
        .replace(/×/g, 'x')
        .replace(/•/g, '-')
        .replace(/…/g, '...')
        .replace(/€/g, 'EUR')
        // Supprime emojis et caracteres hors Latin-1 imprimable (sauf saut de ligne)
        .replace(/[^\x0A\x20-\x7E\xA1-\xFF]/g, '')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
};

const fmtMoney = (amount: number, currency: SupportedCurrency = 'XOF'): string => {
    const safeVal = Number.isFinite(amount) ? Math.round(amount) : 0;
    return pdfSafe(formatCurrency(safeVal, currency));
};

const fmtCompactMoney = (amount: number): string => {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)} Md`;
    if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)} M`;
    if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)} k`;
    return `${sign}${Math.round(abs)}`;
};

const fmtNumber = (val: number, decimals = 0): string => {
    const safeVal = Number.isFinite(val) ? val : 0;
    return pdfSafe(
        new Intl.NumberFormat('fr-FR', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
        }).format(safeVal)
    );
};

const fmtPercent = (val: number, decimals = 1): string => {
    const safeVal = Number.isFinite(val) ? val : 0;
    return `${safeVal.toFixed(decimals)} %`;
};

const EMPLOYMENT_LABELS: Record<string, string> = {
    self_managed: 'Exploitation directe (autogestion)',
    hired_workers: 'Main-d\'oeuvre salariee / gerant dedie',
    metayage: 'Metayage / partage de recolte',
    cooperative: 'Gestion en cooperative agricole',
};

const TREND_LABELS: Record<string, string> = {
    UP: 'Hausse',
    DOWN: 'Baisse',
    STABLE: 'Stable',
};

const LEVEL_LABELS: Record<string, string> = {
    LOW: 'Faible',
    MEDIUM: 'Modere',
    HIGH: 'Eleve',
};

const CHANNEL_LABELS: Record<string, string> = {
    LOCAL: 'Marche Local / Collecteurs',
    REGIONAL: 'Marche Regional / Grossistes',
    EXPORT: 'Export / Transformation',
};

const CATEGORY_LABELS: Record<string, string> = {
    equipment: 'Materiel & Equipements',
    buildings: 'Batiments & Infrastructures',
    irrigation: 'Irrigation & Hydraulique',
    vehicles: 'Logistique & Vehicules',
    greenhouses: 'Serres & Ouvrages speciaux',
};

const buildDocumentReference = (bp: BusinessPlan): string => {
    const now = new Date();
    const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const countryCode = pdfSafe(bp.countryRegime.country || 'AF')
        .replace(/[^A-Za-z]/g, '')
        .slice(0, 3)
        .toUpperCase() || 'AFR';
    const cropCode = pdfSafe(bp.technicalMetadata.cropId || bp.technicalMetadata.cropName || 'PRJ')
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 4)
        .toUpperCase() || 'PROJ';
    return `ARF-${ym}-${countryCode}-${cropCode}`;
};

const drawBrandEmblem = (doc: jsPDF, x: number, y: number, size: number) => {
    // Ecusson vert emeraude + feuille stylisee en vecteur (net a toute resolution)
    doc.setFillColor(...COLORS.emerald);
    doc.roundedRect(x, y, size, size, size * 0.22, size * 0.22, 'F');

    doc.setFillColor(...COLORS.white);
    doc.triangle(
        x + size * 0.26,
        y + size * 0.72,
        x + size * 0.74,
        y + size * 0.24,
        x + size * 0.74,
        y + size * 0.72,
        'F'
    );
    doc.setDrawColor(...COLORS.emeraldDark);
    doc.setLineWidth(0.5);
    doc.line(x + size * 0.30, y + size * 0.72, x + size * 0.70, y + size * 0.32);
};

export const generateBusinessPlanPDF = async (
    businessPlan: BusinessPlan,
    location: string,
    options: PDFExportOptions = {}
): Promise<jsPDF> => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;
    const topSafeY = 24;
    const bottomSafeY = 276;

    const currency: SupportedCurrency = businessPlan.currency || 'XOF';
    const {
        executiveSummary: summary,
        marketAnalysis,
        technicalPlan,
        financialStatements,
        riskAssessment,
        compatibilityAnalysis: compat,
        countryRegime,
        costBreakdown,
        technicalMetadata: meta,
    } = businessPlan;

    const isLivestock = Boolean(businessPlan.isLivestock);
    const isPisciculture = Boolean(businessPlan.isPisciculture);
    const filiereLabel = isPisciculture
        ? 'FILIERE PISCICOLE'
        : isLivestock
            ? 'FILIERE ELEVAGE'
            : 'PRODUCTION VEGETALE';

    const docRef = buildDocumentReference(businessPlan);
    const editionDate = new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });

    let currentY = topSafeY;

    const getLastTableY = (): number => {
        const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
        return lastTable?.finalY ? lastTable.finalY + 6 : currentY + 10;
    };

    const startNewPage = () => {
        doc.addPage();
        currentY = topSafeY;
    };

    const ensureSpace = (neededMm: number) => {
        if (currentY + neededMm > bottomSafeY) {
            startNewPage();
        }
    };

    const drawSectionHeader = (num: string, title: string, subtitle?: string) => {
        ensureSpace(22);
        // Ligne d'accent superieure
        doc.setFillColor(...COLORS.emeraldDark);
        doc.roundedRect(margin, currentY, 10, 8, 1.5, 1.5, 'F');
        doc.setTextColor(...COLORS.white);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(num, margin + 5, currentY + 5.5, { align: 'center' });

        doc.setTextColor(...COLORS.charcoal);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13.5);
        doc.text(pdfSafe(title), margin + 13, currentY + 5.8);

        if (subtitle) {
            doc.setTextColor(...COLORS.slate);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.text(pdfSafe(subtitle), margin + 13, currentY + 10.5);
            currentY += 13;
        } else {
            currentY += 10;
        }

        doc.setDrawColor(...COLORS.emerald);
        doc.setLineWidth(0.5);
        doc.line(margin, currentY, pageWidth - margin, currentY);
        currentY += 5;
    };

    const drawSubHeading = (title: string) => {
        ensureSpace(12);
        doc.setTextColor(...COLORS.emeraldDark);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.text(pdfSafe(title), margin, currentY);
        currentY += 5;
    };

    const drawWrappedParagraph = (text: string, fontSize = 9, color: RGB = COLORS.slate) => {
        const cleaned = pdfSafe(text);
        if (!cleaned) return;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(fontSize);
        doc.setTextColor(...color);
        const lines: string[] = doc.splitTextToSize(cleaned, contentWidth);
        const lineHeight = fontSize * 0.45;
        ensureSpace(lines.length * lineHeight + 3);
        doc.text(lines, margin, currentY);
        currentY += lines.length * lineHeight + 3;
    };

    const drawInfoCallout = (
        title: string,
        body: string,
        tone: 'emerald' | 'gold' | 'red' | 'blue' = 'emerald'
    ) => {
        const bgMap: Record<typeof tone, RGB> = {
            emerald: COLORS.emeraldSoft,
            gold: COLORS.goldSoft,
            red: COLORS.redSoft,
            blue: COLORS.blueSoft,
        };
        const accentMap: Record<typeof tone, RGB> = {
            emerald: COLORS.emeraldDark,
            gold: COLORS.gold,
            red: COLORS.red,
            blue: COLORS.blue,
        };

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        const lines: string[] = doc.splitTextToSize(pdfSafe(body), contentWidth - 10);
        const boxH = Math.max(15, 9 + lines.length * 4);
        ensureSpace(boxH + 4);

        doc.setFillColor(...bgMap[tone]);
        doc.setDrawColor(...accentMap[tone]);
        doc.setLineWidth(0.25);
        doc.roundedRect(margin, currentY, contentWidth, boxH, 2, 2, 'FD');
        doc.setFillColor(...accentMap[tone]);
        doc.rect(margin, currentY, 2.2, boxH, 'F');

        doc.setTextColor(...accentMap[tone]);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(pdfSafe(title), margin + 5.5, currentY + 5.5);

        doc.setTextColor(...COLORS.charcoal);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.3);
        doc.text(lines, margin + 5.5, currentY + 10.2);

        currentY += boxH + 4;
    };

    // =========================================================================
    // GRAPHIQUES VECTORIELS NATIFS (4 graphiques institutionnels)
    // =========================================================================

    // Graphique 1 : Jauges horizontales de compatibilite terrain / technique
    const drawCompatibilityGauges = () => {
        const items = [
            { label: 'Score Global', score: compat.overallScore },
            { label: isPisciculture ? 'Systeme / Bassins' : isLivestock ? 'Infrastructures' : 'Qualite du Sol', score: compat.soilScore },
            { label: isPisciculture ? 'Qualite Thermique' : 'Climat & Zone', score: compat.climateScore },
            { label: 'Ressource en Eau', score: compat.waterScore },
        ];

        const boxH = 38;
        ensureSpace(boxH + 4);

        doc.setFillColor(...COLORS.ivory);
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.3);
        doc.roundedRect(margin, currentY, contentWidth, boxH, 2.5, 2.5, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.charcoal);
        doc.text('Synthese des Indices de Faisabilite Technique (sur 100)', margin + 4, currentY + 6.5);

        const barX = margin + 45;
        const barW = contentWidth - 65;

        items.forEach((item, idx) => {
            const rowY = currentY + 12.5 + idx * 6.2;
            const score = Math.max(0, Math.min(100, Math.round(item.score || 0)));
            const barColor: RGB =
                score >= 75 ? COLORS.emerald : score >= 55 ? COLORS.gold : COLORS.red;

            doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
            doc.setFontSize(8.2);
            doc.setTextColor(...COLORS.charcoal);
            doc.text(pdfSafe(item.label), margin + 4, rowY + 3);

            // Track
            doc.setFillColor(...COLORS.border);
            doc.roundedRect(barX, rowY, barW, 3.6, 1.5, 1.5, 'F');
            // Fill
            const fillW = Math.max(2, (barW * score) / 100);
            doc.setFillColor(...barColor);
            doc.roundedRect(barX, rowY, fillW, 3.6, 1.5, 1.5, 'F');

            // Score text
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.2);
            doc.setTextColor(...barColor);
            doc.text(`${score}/100`, barX + barW + 4, rowY + 3);
        });

        currentY += boxH + 5;
    };

    // Graphique 2 : Repartition horizontale du CAPEX
    const drawCapexChart = () => {
        const validItems = (costBreakdown || [])
            .filter((item) => item.amount > 0)
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 6);
        if (validItems.length === 0) return;

        const total = validItems.reduce((sum, item) => sum + item.amount, 0) || 1;
        const boxH = 14 + validItems.length * 7.5;
        ensureSpace(boxH + 4);

        doc.setFillColor(...COLORS.ivory);
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.3);
        doc.roundedRect(margin, currentY, contentWidth, boxH, 2.5, 2.5, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.charcoal);
        doc.text('Repartition Structurelle des Investissements & Charges An 1', margin + 4, currentY + 6.5);

        const palette: RGB[] = [
            COLORS.emeraldDark,
            COLORS.emerald,
            COLORS.blue,
            COLORS.gold,
            COLORS.slate,
            COLORS.muted,
        ];

        const barX = margin + 56;
        const barMaxW = contentWidth - 96;

        validItems.forEach((item, idx) => {
            const y = currentY + 11.5 + idx * 7.2;
            const share = (item.amount / total) * 100;
            const label = pdfSafe(item.category);
            const clippedLabel = label.length > 30 ? `${label.slice(0, 28)}...` : label;

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(...COLORS.charcoal);
            doc.text(clippedLabel, margin + 4, y + 3.2);

            doc.setFillColor(...COLORS.border);
            doc.roundedRect(barX, y, barMaxW, 4, 1.2, 1.2, 'F');

            const w = Math.max(2, (barMaxW * share) / 100);
            doc.setFillColor(...palette[idx % palette.length]);
            doc.roundedRect(barX, y, w, 4, 1.2, 1.2, 'F');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.6);
            doc.setTextColor(...COLORS.slate);
            doc.text(
                `${fmtCompactMoney(item.amount)} (${share.toFixed(0)}%)`,
                barX + barMaxW + 3,
                y + 3.2
            );
        });

        currentY += boxH + 5;
    };

    // Graphique 3 : Barres groupees 5 ans (CA / Charges / Resultat Net)
    const drawFiveYearChart = () => {
        const years = financialStatements.incomeStatement.years;
        if (!years || years.length === 0) return;

        const chartH = 64;
        ensureSpace(chartH + 6);

        doc.setFillColor(...COLORS.ivory);
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.3);
        doc.roundedRect(margin, currentY, contentWidth, chartH, 2.5, 2.5, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.charcoal);
        doc.text('Trajectoire Financiere 5 Ans : CA, Charges d\'Exploitation et Resultat Net', margin + 4, currentY + 6.5);

        // Legende
        const legendY = currentY + 6.5;
        const legendItems: Array<{ label: string; color: RGB; x: number }> = [
            { label: 'Chiffre d\'Affaires', color: COLORS.emeraldDark, x: pageWidth - margin - 78 },
            { label: 'Charges OPEX', color: COLORS.slate, x: pageWidth - margin - 46 },
            { label: 'Resultat Net', color: COLORS.gold, x: pageWidth - margin - 20 },
        ];
        doc.setFontSize(6.8);
        doc.setFont('helvetica', 'normal');
        legendItems.forEach((leg) => {
            doc.setFillColor(...leg.color);
            doc.rect(leg.x - 3.5, legendY - 2.3, 2.6, 2.6, 'F');
            doc.setTextColor(...COLORS.slate);
            doc.text(leg.label, leg.x, legendY);
        });

        const plotX = margin + 22;
        const plotY = currentY + 13;
        const plotW = contentWidth - 28;
        const plotH = 39;

        const allVals = years.flatMap((y) => [y.revenue, y.operatingCosts, y.netProfit, 0]);
        const maxVal = Math.max(...allVals, 1);
        const minVal = Math.min(...allVals, 0);
        const span = maxVal - minVal || 1;
        const toY = (v: number) => plotY + plotH - ((v - minVal) / span) * plotH;
        const zeroY = toY(0);

        // Grille horizontale (4 niveaux)
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.2);
        for (let i = 0; i <= 3; i++) {
            const v = minVal + (span * i) / 3;
            const gy = toY(v);
            doc.line(plotX, gy, plotX + plotW, gy);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.8);
            doc.setTextColor(...COLORS.muted);
            doc.text(fmtCompactMoney(v), plotX - 2, gy + 1.5, { align: 'right' });
        }

        // Ligne zero
        doc.setDrawColor(...COLORS.slate);
        doc.setLineWidth(0.35);
        doc.line(plotX, zeroY, plotX + plotW, zeroY);

        const groupW = plotW / years.length;
        const barW = Math.min(7.5, groupW * 0.22);

        years.forEach((y, idx) => {
            const groupCenter = plotX + groupW * idx + groupW / 2;
            const bars: Array<{ value: number; color: RGB; offset: number }> = [
                { value: y.revenue, color: COLORS.emeraldDark, offset: -barW * 1.15 },
                { value: y.operatingCosts, color: COLORS.slate, offset: 0 },
                { value: y.netProfit, color: y.netProfit >= 0 ? COLORS.gold : COLORS.red, offset: barW * 1.15 },
            ];

            bars.forEach((b) => {
                const yTop = b.value >= 0 ? toY(b.value) : zeroY;
                const yBot = b.value >= 0 ? zeroY : toY(b.value);
                const h = Math.max(0.6, yBot - yTop);
                doc.setFillColor(...b.color);
                doc.rect(groupCenter + b.offset - barW / 2, yTop, barW, h, 'F');
            });

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(...COLORS.charcoal);
            doc.text(`An ${y.year}`, groupCenter, plotY + plotH + 5.5, { align: 'center' });
        });

        currentY += chartH + 5;
    };

    // Graphique 4 : Courbe de tresorerie cumulee An 1 (mise en evidence du pic BFR)
    const drawCashFlowCurve = () => {
        const cf = financialStatements.cashFlow;
        if (!cf || cf.length < 2) return;

        const chartH = 58;
        ensureSpace(chartH + 6);

        doc.setFillColor(...COLORS.ivory);
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.3);
        doc.roundedRect(margin, currentY, contentWidth, chartH, 2.5, 2.5, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.charcoal);
        doc.text('Courbe de Tresorerie Cumulee (Annee 1) & Besoin en Fonds de Roulement', margin + 4, currentY + 6.5);

        const plotX = margin + 22;
        const plotY = currentY + 12;
        const plotW = contentWidth - 28;
        const plotH = 34;

        const values = cf.map((c) => c.cumulative);
        const maxVal = Math.max(...values, 0);
        const minVal = Math.min(...values, 0);
        const span = maxVal - minVal || 1;

        const toX = (i: number) => plotX + (plotW * i) / (cf.length - 1);
        const toY = (v: number) => plotY + plotH - ((v - minVal) / span) * plotH;
        const zeroY = toY(0);

        // Grille
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.2);
        [minVal, (minVal + maxVal) / 2, maxVal].forEach((v) => {
            const gy = toY(v);
            doc.line(plotX, gy, plotX + plotW, gy);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.8);
            doc.setTextColor(...COLORS.muted);
            doc.text(fmtCompactMoney(v), plotX - 2, gy + 1.5, { align: 'right' });
        });

        // Ligne zero en pointilles
        doc.setDrawColor(...COLORS.slate);
        doc.setLineWidth(0.3);
        doc.line(plotX, zeroY, plotX + plotW, zeroY);

        // Segments de courbe
        let minIdx = 0;
        values.forEach((v, i) => {
            if (v < values[minIdx]) minIdx = i;
        });

        for (let i = 0; i < cf.length - 1; i++) {
            const x1 = toX(i);
            const y1 = toY(values[i]);
            const x2 = toX(i + 1);
            const y2 = toY(values[i + 1]);
            const isNegativeSeg = values[i] < 0 && values[i + 1] < 0;
            doc.setDrawColor(...(isNegativeSeg ? COLORS.red : COLORS.emeraldDark));
            doc.setLineWidth(0.8);
            doc.line(x1, y1, x2, y2);
        }

        // Points & labels mois
        cf.forEach((c, i) => {
            const px = toX(i);
            const py = toY(c.cumulative);
            doc.setFillColor(...(c.cumulative < 0 ? COLORS.red : COLORS.emerald));
            doc.circle(px, py, i === minIdx || i === cf.length - 1 ? 1.5 : 0.9, 'F');

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.8);
            doc.setTextColor(...COLORS.slate);
            doc.text(pdfSafe(c.month).slice(0, 3), px, plotY + plotH + 5, { align: 'center' });
        });

        // Annotation creux BFR si negatif
        if (values[minIdx] < 0) {
            const bx = toX(minIdx);
            const by = toY(values[minIdx]);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7);
            doc.setTextColor(...COLORS.red);
            doc.text(
                `Pic BFR: ${fmtCompactMoney(values[minIdx])}`,
                Math.min(plotX + plotW - 18, Math.max(plotX + 18, bx)),
                Math.min(plotY + plotH - 1, by + 4.5),
                { align: 'center' }
            );
        }

        // Annotation solde final
        const endVal = values[values.length - 1];
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(...(endVal >= 0 ? COLORS.emeraldDark : COLORS.red));
        doc.text(
            `M12: ${fmtCompactMoney(endVal)}`,
            plotX + plotW,
            Math.max(plotY + 3, toY(endVal) - 2.5),
            { align: 'right' }
        );

        currentY += chartH + 5;
    };

    // =========================================================================
    // PAGE 1 : COUVERTURE INSTITUTIONNELLE
    // =========================================================================
    // Bandeau superieur Deep Emerald
    doc.setFillColor(...COLORS.emeraldDark);
    doc.rect(0, 0, pageWidth, 86, 'F');

    // Accent geometrique discret a droite
    doc.setFillColor(10, 102, 77);
    doc.triangle(pageWidth - 65, 0, pageWidth, 0, pageWidth, 86, 'F');
    doc.setFillColor(...COLORS.emerald);
    doc.rect(0, 84, pageWidth, 2.5, 'F');

    // Embleme & Marque
    drawBrandEmblem(doc, margin, 14, 12);
    doc.setTextColor(...COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('AGRORENTE AFRICA', margin + 15.5, 19.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(167, 243, 208);
    doc.text('INGENIERIE AGRO-ECONOMIQUE & DOSSIERS BANCABLES', margin + 15.5, 24.5);

    // Badge Filiere en haut a droite
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(pageWidth - margin - 46, 15, 46, 8, 2, 2, 'F');
    doc.setTextColor(...COLORS.emeraldDark);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(filiereLabel, pageWidth - margin - 23, 20.2, { align: 'center' });

    // Titre principal
    doc.setTextColor(...COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('BUSINESS PLAN & AUDIT', margin, 46);
    doc.setFontSize(19);
    doc.setTextColor(167, 243, 208);
    doc.text('DE FAISABILITE AGRO-FINANCIERE', margin, 55);

    // Nom du projet / speculation
    const projectTitle = pdfSafe(
        `${meta.cropName}${meta.cropVariant ? ` (${meta.cropVariant})` : ''}`
    );
    doc.setTextColor(...COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(projectTitle, margin, 68);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(209, 250, 229);
    doc.text(
        pdfSafe(`${location} - ${countryRegime.country}  |  Ref. ${docRef}  |  Edite le ${editionDate}`),
        margin,
        76
    );

    // Carte Verdict de Viabilite
    const verdictStatus = summary.viabilityStatus || (summary.projectedROI >= 15 ? 'viable' : summary.projectedROI >= 0 ? 'conditional' : 'unviable');
    const verdictConfig =
        verdictStatus === 'viable'
            ? { label: 'PROJET VIABLE & BANCABLE', bg: COLORS.emeraldSoft, fg: COLORS.emeraldDark }
            : verdictStatus === 'conditional'
                ? { label: 'VIABILITE CONDITIONNELLE (OPTIMISATION REQUISE)', bg: COLORS.goldSoft, fg: COLORS.gold }
                : { label: 'RISQUE CRITIQUE - RECALIBRAGE INDISPENSABLE', bg: COLORS.redSoft, fg: COLORS.red };

    doc.setFillColor(...verdictConfig.bg);
    doc.setDrawColor(...verdictConfig.fg);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, 95, contentWidth, 24, 3, 3, 'FD');

    doc.setTextColor(...verdictConfig.fg);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(verdictConfig.label, margin + 6, 104);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...COLORS.charcoal);
    const verdictLine = `Score de viabilite : ${Math.round(summary.viabilityScore ?? compat.overallScore)}/100   |   Niveau de risque : ${LEVEL_LABELS[summary.riskLevel] || summary.riskLevel}   |   TRI 5 ans : ${fmtPercent(summary.IRR)}   |   Retour : ${summary.paybackPeriod > 0 ? `${summary.paybackPeriod} mois` : 'N/A'}`;
    doc.text(pdfSafe(verdictLine), margin + 6, 112.5);

    // Fiche d'Identite Projet (2 colonnes)
    doc.setFillColor(...COLORS.ivory);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, 126, contentWidth, 52, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.emeraldDark);
    doc.text('FICHE SIGNALETIQUE DU PROJET', margin + 6, 134);

    const surfaceDisplay = isPisciculture
        ? 'Unite piscicole hors-sol / etangs'
        : isLivestock
            ? `${meta.areaHectares > 0 ? `${fmtNumber(meta.areaHectares, 2)} ha / ` : ''}Unite d'elevage`
            : `${fmtNumber(meta.areaHectares, 2)} hectare(s)`;

    const coverFacts: Array<[string, string]> = [
        ['Speculation retenue', projectTitle],
        ['Zone & Pays', `${location}, ${countryRegime.country}`],
        ['Dimensionnement', surfaceDisplay],
        ['Cycle de production', `${meta.timeToHarvestMonths} mois`],
        ['Besoin financier total', fmtMoney(summary.investmentRequired + summary.workingCapital, currency)],
        ['Source referentielle', meta.dataSourceLabel],
        ['Modele d\'exploitation', EMPLOYMENT_LABELS[meta.employmentModel || 'self_managed'] || meta.employmentModel || 'Autogestion'],
        ['Devise de reporting', currency === 'XOF' || currency === 'XAF' ? `${currency} (FCFA)` : currency],
    ];

    coverFacts.forEach(([k, v], i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const fx = margin + 6 + col * (contentWidth / 2);
        const fy = 142 + row * 9;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLORS.muted);
        doc.text(pdfSafe(k.toUpperCase()), fx, fy);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.8);
        doc.setTextColor(...COLORS.charcoal);
        const clipped = pdfSafe(v);
        doc.text(clipped.length > 42 ? `${clipped.slice(0, 40)}...` : clipped, fx, fy + 4);
    });

    // Sommaire du dossier
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(margin, 185, contentWidth, 78, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.emeraldDark);
    doc.text('SOMMAIRE DU DOSSIER BANCABLE', margin + 6, 193);

    const tocItems = [
        ['01', 'Synthese Executive & Hypotheses Structurantes', 'Indicateurs cles (CAPEX, TRI, VAN, DSCR) & cadrage'],
        ['02', 'Diagnostic Technique & Adequation Terrain', 'Indices de faisabilite, infrastructures & protocole filiere'],
        ['03', 'Investissements (CAPEX), Amortissements & Financement', 'Detail CAPEX, amortissements OHADA/UEMOA 5 ans'],
        ['04', 'Etats Financiers Previsionnels sur 5 Ans', 'Compte de resultat complet & trajectoire graphique'],
        ['05', 'Plan de Tresorerie An 1 (BFR) & Ratios Bancaires', 'Flux mensuels M1-M12, courbe BFR & solvabilite'],
        ['06', 'Stress-Tests, Sensibilite & Matrice des Risques', 'Scenarios Prudent/Realiste/Optimiste & assurances'],
        ['07', 'Analyse Marche, SWOT, Gouvernance & Fiscalite', 'Saisonnalite prix, canaux, regime fiscal & douanes'],
        ['08', 'Plan Operationnel 12 Mois, Verdict & Methodologie', 'Calendrier M1-M12, feuille de route & avertissement'],
    ];

    tocItems.forEach(([num, label, desc], idx) => {
        const ty = 201 + idx * 7.5;
        doc.setFillColor(...COLORS.emeraldSoft);
        doc.roundedRect(margin + 6, ty - 3.6, 8, 5.2, 1, 1, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLORS.emeraldDark);
        doc.text(num, margin + 10, ty, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...COLORS.charcoal);
        doc.text(label, margin + 17, ty);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.4);
        doc.setTextColor(...COLORS.slate);
        doc.text(desc, pageWidth - margin - 6, ty, { align: 'right' });
    });

    // Mention de bas de couverture
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(
        'Document confidentiel etabli a titre d\'aide a la decision bancaire et technique via AgroRente Africa.',
        pageWidth / 2,
        282,
        { align: 'center' }
    );

    // =========================================================================
    // SECTION 1 : SYNTHESE EXECUTIVE & HYPOTHESES STRUCTURANTES
    // =========================================================================
    startNewPage();
    drawSectionHeader(
        '01',
        'Synthese Executive & Hypotheses Structurantes',
        'Vue consolidee de la rentabilite, du besoin de financement et des parametres retenus'
    );

    const years = financialStatements.incomeStatement.years;
    const totalRevenue5y = years.reduce((s, y) => s + y.revenue, 0);
    const totalNetProfit5y = years.reduce((s, y) => s + y.netProfit, 0);
    const totalNeed = summary.investmentRequired + summary.workingCapital;

    // 6 Cartes KPI (2 rangees de 3)
    const kpiCards: Array<{ label: string; value: string; sub: string; accent: RGB }> = [
        {
            label: 'BESOIN TOTAL (CAPEX + BFR)',
            value: fmtMoney(totalNeed, currency),
            sub: `CAPEX ${fmtCompactMoney(summary.investmentRequired)} + BFR ${fmtCompactMoney(summary.workingCapital)}`,
            accent: COLORS.charcoal,
        },
        {
            label: 'CHIFFRE D\'AFFAIRES 5 ANS',
            value: fmtMoney(totalRevenue5y, currency),
            sub: `An 1 : ${fmtMoney(years[0]?.revenue || 0, currency)}`,
            accent: COLORS.emeraldDark,
        },
        {
            label: 'RESULTAT NET CUMULE 5 ANS',
            value: fmtMoney(totalNetProfit5y, currency),
            sub: `Marge nette moy. : ${fmtPercent(financialStatements.ratios.netMargin)}`,
            accent: totalNetProfit5y >= 0 ? COLORS.emerald : COLORS.red,
        },
        {
            label: 'TRI PROJETE (5 ANS)',
            value: fmtPercent(summary.IRR),
            sub: `ROI annualise : ${fmtPercent(summary.projectedROI)}`,
            accent: summary.IRR >= 15 ? COLORS.emeraldDark : summary.IRR >= 0 ? COLORS.gold : COLORS.red,
        },
        {
            label: 'VAN (ACTUALISEE A 10%)',
            value: fmtMoney(summary.NPV, currency),
            sub: summary.NPV >= 0 ? 'Creation de valeur positive' : 'Creation de valeur negative',
            accent: summary.NPV >= 0 ? COLORS.emeraldDark : COLORS.red,
        },
        {
            label: 'PAYBACK & COUVERTURE DETTE',
            value: summary.paybackPeriod > 0 ? `${summary.paybackPeriod} mois` : '> 60 mois',
            sub: `DSCR moyen : ${summary.DSCR > 0 ? `${summary.DSCR.toFixed(2)}x` : 'N/A'}`,
            accent: summary.DSCR >= 1.25 || summary.loanAmount === 0 ? COLORS.emeraldDark : COLORS.gold,
        },
    ];

    const cardW = (contentWidth - 8) / 3;
    const cardH = 24;
    ensureSpace(cardH * 2 + 10);

    kpiCards.forEach((card, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx = margin + col * (cardW + 4);
        const cy = currentY + row * (cardH + 4);

        doc.setFillColor(...COLORS.ivory);
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.3);
        doc.roundedRect(cx, cy, cardW, cardH, 2, 2, 'FD');

        doc.setFillColor(...card.accent);
        doc.rect(cx, cy, cardW, 1.8, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.6);
        doc.setTextColor(...COLORS.muted);
        doc.text(pdfSafe(card.label), cx + 3, cy + 6.5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(...card.accent);
        doc.text(pdfSafe(card.value), cx + 3, cy + 14);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...COLORS.slate);
        const clippedSub = pdfSafe(card.sub);
        doc.text(clippedSub.length > 34 ? `${clippedSub.slice(0, 32)}...` : clippedSub, cx + 3, cy + 20);
    });

    currentY += cardH * 2 + 10;

    // Tableau des Hypotheses Structurantes
    drawSubHeading('Hypotheses Structurantes & Seuil de Rentabilite');

    const unitLabel = isLivestock ? 'tetes / unites' : 'kg';
    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Parametre structurant', 'Valeur retenue', 'Portee & Lecture bancaire']],
        body: [
            [
                'Production annuelle attendue',
                `${fmtNumber(meta.expectedYieldKg)} ${unitLabel}`,
                `Cycle de ${meta.timeToHarvestMonths} mois${meta.harvestDate ? ` (1ere recolte : ${pdfSafe(meta.harvestDate)})` : ''}`,
            ],
            [
                'Prix de vente unitaire retenu',
                `${fmtMoney(meta.marketPricePerKg, currency)} / ${isLivestock ? 'unite' : 'kg'}`,
                `Moyenne regionale estimee : ${fmtMoney(marketAnalysis.competition.regionalAveragePrice, currency)}`,
            ],
            [
                'Seuil de rentabilite (Point mort)',
                `${fmtNumber(summary.breakEvenQuantity)} ${unitLabel}`,
                `Soit un CA minimum de ${fmtMoney(summary.breakEvenRevenue, currency)}`,
            ],
            [
                'Structure de financement',
                `Apport ${fmtMoney(summary.ownContribution, currency)}`,
                `Emprunt bancaire : ${fmtMoney(summary.loanAmount, currency)} | BFR : ${fmtMoney(summary.workingCapital, currency)}`,
            ],
            [
                'Source des parametres',
                pdfSafe(meta.dataSourceLabel),
                'A confirmer par devis fournisseurs & mercuriales locales avant decaissement',
            ],
        ],
        theme: 'grid',
        styles: { fontSize: 8.2, cellPadding: 2.6, textColor: COLORS.charcoal, lineColor: COLORS.border },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 52 }, 1: { cellWidth: 46 } },
    });
    currentY = getLastTableY();

    if (meta.assumptionsNotes && meta.assumptionsNotes.length > 0) {
        drawInfoCallout(
            'Notes d\'hypotheses techniques retenues',
            meta.assumptionsNotes.map((n) => `- ${pdfSafe(n)}`).join('\n'),
            'blue'
        );
    }

    // =========================================================================
    // SECTION 2 : DIAGNOSTIC TECHNIQUE & ADEQUATION TERRAIN
    // =========================================================================
    ensureSpace(95);
    drawSectionHeader(
        '02',
        'Diagnostic Technique & Adequation Terrain',
        isPisciculture
            ? 'Evaluation des bassins, de la qualite de l\'eau et des parametres biologiques'
            : isLivestock
                ? 'Evaluation des infrastructures zootechniques, de l\'alimentation et de la prophylaxie'
                : 'Evaluation pedo-climatique, hydrique et infrastructurelle de la parcelle'
    );

    drawCompatibilityGauges();

    const compatTone =
        compat.verdict === 'optimal' || compat.verdict === 'compatible'
            ? 'emerald'
            : compat.verdict === 'tolerable'
                ? 'gold'
                : 'red';

    drawInfoCallout(
        `Verdict d'adequation : ${compat.verdict.toUpperCase()} (${compat.soilType} | ${compat.climateZone} | Eau : ${compat.waterSource})`,
        compat.explanationText,
        compatTone
    );

    // Tableau Infrastructures & Certifications
    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Volet technique', 'Details identifies']],
        body: [
            [
                'Recommandations prioritaires',
                compat.recommendations.length > 0
                    ? compat.recommendations.map((r) => `- ${pdfSafe(r)}`).join('\n')
                    : 'Respect strict de l\'itineraire technique et du suivi sanitaire.',
            ],
            [
                'Infrastructures existantes',
                technicalPlan.infrastructure.existing.length > 0
                    ? technicalPlan.infrastructure.existing.map((e) => `- ${pdfSafe(e)}`).join('\n')
                    : 'Aucune infrastructure prealable declaree.',
            ],
            [
                `Infrastructures a amenager (Priorite : ${LEVEL_LABELS[technicalPlan.infrastructure.priority] || technicalPlan.infrastructure.priority})`,
                technicalPlan.infrastructure.needed.length > 0
                    ? technicalPlan.infrastructure.needed.map((n) => `- ${pdfSafe(n)}`).join('\n')
                    : 'Amenagements standards inclus au CAPEX.',
            ],
            [
                'Normes & Certifications cibles',
                technicalPlan.certifications.length > 0
                    ? technicalPlan.certifications.map((c) => pdfSafe(c)).join(' | ')
                    : 'Bonnes Pratiques Agricoles (BPA) locales',
            ],
        ],
        theme: 'grid',
        styles: { fontSize: 8.2, cellPadding: 2.8, textColor: COLORS.charcoal, lineColor: COLORS.border },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55 } },
    });
    currentY = getLastTableY();

    // Protocole zootechnique specifique si elevage
    if (isLivestock && meta.cropId) {
        const guide = livestockGuides.find((g) => g.id === meta.cropId);
        if (guide) {
            drawSubHeading(`Protocole Zootechnique & Calendrier Sanitaire (${guide.name})`);
            if (guide.feeding.length > 0) {
                autoTable(doc, {
                    startY: currentY,
                    margin: { left: margin, right: margin },
                    head: [['Stade / Age', 'Type d\'aliment', 'Ration', 'Frequence']],
                    body: guide.feeding.map((f) => [
                        pdfSafe(f.age),
                        pdfSafe(f.type),
                        pdfSafe(f.quantity),
                        pdfSafe(f.frequency),
                    ]),
                    theme: 'grid',
                    styles: { fontSize: 7.8, cellPadding: 2.2, textColor: COLORS.charcoal, lineColor: COLORS.border },
                    headStyles: { fillColor: COLORS.slate, textColor: COLORS.white, fontStyle: 'bold' },
                    alternateRowStyles: { fillColor: COLORS.ivory },
                });
                currentY = getLastTableY();
            }

            if (guide.healthCalendar.length > 0) {
                autoTable(doc, {
                    startY: currentY,
                    margin: { left: margin, right: margin },
                    head: [['Semaine', 'Intervention prophylactique', 'Produits / Protocoles']],
                    body: guide.healthCalendar.map((h) => [
                        `S${h.week}`,
                        pdfSafe(h.action),
                        pdfSafe(h.products.join(', ')),
                    ]),
                    theme: 'grid',
                    styles: { fontSize: 7.8, cellPadding: 2.2, textColor: COLORS.charcoal, lineColor: COLORS.border },
                    headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold' },
                    alternateRowStyles: { fillColor: COLORS.ivory },
                    columnStyles: { 0: { cellWidth: 20, halign: 'center', fontStyle: 'bold' } },
                });
                currentY = getLastTableY();
            }
        }
    }

    // =========================================================================
    // SECTION 3 : PLAN D'INVESTISSEMENT (CAPEX), AMORTISSEMENTS & FINANCEMENT
    // =========================================================================
    startNewPage();
    drawSectionHeader(
        '03',
        'Plan d\'Investissement (CAPEX), Amortissements & Financement',
        'Ventilation des emplois initiaux, tableau d\'amortissements UEMOA/OHADA et plan de ressources'
    );

    const totalCapexBreakdown = costBreakdown.reduce((s, c) => s + (c.amount || 0), 0) || summary.investmentRequired || 1;
    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Poste d\'investissement / Charge', 'Detail operationnel', 'Montant', 'Part (%)']],
        body: [
            ...costBreakdown.map((item) => [
                pdfSafe(item.category),
                pdfSafe(item.description || '-'),
                fmtMoney(item.amount, currency),
                fmtPercent((item.amount / totalCapexBreakdown) * 100),
            ]),
            [
                'TOTAL INVESTISSEMENT INITIAL (CAPEX)',
                'Hors Besoin en Fonds de Roulement (BFR)',
                fmtMoney(summary.investmentRequired, currency),
                '100.0 %',
            ],
        ],
        theme: 'grid',
        styles: { fontSize: 8.2, cellPadding: 2.5, textColor: COLORS.charcoal, lineColor: COLORS.border },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 52 },
            2: { halign: 'right', cellWidth: 34 },
            3: { halign: 'right', cellWidth: 20 },
        },
        didParseCell: (data) => {
            if (data.row.index === costBreakdown.length) {
                data.cell.styles.fillColor = COLORS.emeraldSoft;
                data.cell.styles.fontStyle = 'bold';
                data.cell.styles.textColor = COLORS.emeraldDark;
            }
        },
    });
    currentY = getLastTableY();

    drawCapexChart();

    // Plan de financement reel (emplois / ressources)
    drawSubHeading('Plan de Financement Initial (Emplois & Ressources)');
    const totalFinSources = (summary.ownContribution + summary.loanAmount) || 1;
    const ownPct = (summary.ownContribution / totalFinSources) * 100;
    const loanPct = (summary.loanAmount / totalFinSources) * 100;

    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Emplois (Besoins)', 'Montant', 'Ressources (Financement)', 'Montant', 'Part']],
        body: [
            [
                'Investissements initiaux (CAPEX)',
                fmtMoney(summary.investmentRequired, currency),
                'Apport personnel / Fonds propres',
                fmtMoney(summary.ownContribution, currency),
                fmtPercent(ownPct),
            ],
            [
                'Besoin en Fonds de Roulement (BFR)',
                fmtMoney(summary.workingCapital, currency),
                'Emprunt bancaire / SFD (5 ans)',
                fmtMoney(summary.loanAmount, currency),
                fmtPercent(loanPct),
            ],
            [
                'TOTAL DES EMPLOIS',
                fmtMoney(totalNeed, currency),
                'TOTAL DES RESSOURCES',
                fmtMoney(summary.ownContribution + summary.loanAmount, currency),
                '100.0 %',
            ],
        ],
        theme: 'grid',
        styles: { fontSize: 8.1, cellPadding: 2.6, textColor: COLORS.charcoal, lineColor: COLORS.border },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold' },
        columnStyles: {
            1: { halign: 'right', fontStyle: 'bold' },
            3: { halign: 'right', fontStyle: 'bold' },
            4: { halign: 'right', cellWidth: 18 },
        },
        didParseCell: (data) => {
            if (data.row.index === 2) {
                data.cell.styles.fillColor = COLORS.emeraldSoft;
                data.cell.styles.fontStyle = 'bold';
                data.cell.styles.textColor = COLORS.emeraldDark;
            }
        },
    });
    currentY = getLastTableY();

    // Tableau des amortissements UEMOA 5 ans
    drawSubHeading(`Plan d'Amortissements Lineaires sur 5 Ans (${countryRegime.country})`);
    const depTable = financialStatements.depreciationTable || [];
    if (depTable.length > 0) {
        const totGross = depTable.reduce((s, d) => s + d.purchaseValue, 0);
        const totAnnual = depTable.reduce((s, d) => s + d.annualDotation, 0);
        const tot5y = depTable.reduce((s, d) => s + d.total5Years, 0);
        const totVnc = depTable.reduce((s, d) => s + d.netBookValueYear5, 0);

        autoTable(doc, {
            startY: currentY,
            margin: { left: margin, right: margin },
            head: [['Immobilisation', 'Categorie', 'Valeur brute', 'Duree', 'Dotation/an', 'Cumul 5 ans', 'VNC An 5']],
            body: [
                ...depTable.map((d) => [
                    pdfSafe(d.asset),
                    pdfSafe(CATEGORY_LABELS[d.category] || d.category),
                    fmtMoney(d.purchaseValue, currency),
                    `${d.durationYears} ans`,
                    fmtMoney(d.annualDotation, currency),
                    fmtMoney(d.total5Years, currency),
                    fmtMoney(d.netBookValueYear5, currency),
                ]),
                [
                    'TOTAL IMMOBILISATIONS',
                    '-',
                    fmtMoney(totGross, currency),
                    '-',
                    fmtMoney(totAnnual, currency),
                    fmtMoney(tot5y, currency),
                    fmtMoney(totVnc, currency),
                ],
            ],
            theme: 'grid',
            styles: { fontSize: 7.5, cellPadding: 2.2, textColor: COLORS.charcoal, lineColor: COLORS.border },
            headStyles: { fillColor: COLORS.slate, textColor: COLORS.white, fontStyle: 'bold' },
            alternateRowStyles: { fillColor: COLORS.ivory },
            columnStyles: {
                2: { halign: 'right' },
                3: { halign: 'center' },
                4: { halign: 'right' },
                5: { halign: 'right' },
                6: { halign: 'right' },
            },
            didParseCell: (data) => {
                if (data.row.index === depTable.length) {
                    data.cell.styles.fillColor = COLORS.emeraldSoft;
                    data.cell.styles.fontStyle = 'bold';
                }
            },
        });
        currentY = getLastTableY();
    } else {
        drawWrappedParagraph('Aucune immobilisation amortissable isolee : les couts sont passes en charges d\'exploitation.');
    }

    // =========================================================================
    // SECTION 4 : ETATS FINANCIERS PREVISIONNELS SUR 5 ANS
    // =========================================================================
    startNewPage();
    drawSectionHeader(
        '04',
        'Etats Financiers Previsionnels sur 5 Ans',
        'Compte de resultat analytique (SYSCOHADA), dotations, frais financiers et fiscalite agricole'
    );

    const sumCol = (fn: (y: typeof years[number]) => number) => years.reduce((s, y) => s + fn(y), 0);
    const totRev = sumCol((y) => y.revenue);
    const totOpex = sumCol((y) => y.operatingCosts);
    const totEbitda = sumCol((y) => y.ebitda);
    const totDep = sumCol((y) => y.depreciation);
    const totEbit = sumCol((y) => y.ebit);
    const totInt = sumCol((y) => y.interest);
    const totEbt = sumCol((y) => y.preTaxProfit);
    const totTax = sumCol((y) => y.tax);
    const totNet = sumCol((y) => y.netProfit);

    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Poste du Compte de Resultat', ...years.map((y) => `An ${y.year}`), 'Total 5 Ans']],
        body: [
            ['Chiffre d\'Affaires (CA)', ...years.map((y) => fmtMoney(y.revenue, currency)), fmtMoney(totRev, currency)],
            ['Charges d\'Exploitation (OPEX)', ...years.map((y) => fmtMoney(y.operatingCosts, currency)), fmtMoney(totOpex, currency)],
            ['EBITDA (Excedent Brut)', ...years.map((y) => fmtMoney(y.ebitda, currency)), fmtMoney(totEbitda, currency)],
            ['Dotations Amortissements', ...years.map((y) => fmtMoney(y.depreciation, currency)), fmtMoney(totDep, currency)],
            ['Resultat d\'Exploitation (EBIT)', ...years.map((y) => fmtMoney(y.ebit, currency)), fmtMoney(totEbit, currency)],
            ['Charges Financieres (Interets)', ...years.map((y) => fmtMoney(y.interest, currency)), fmtMoney(totInt, currency)],
            ['Resultat Avant Impot (EBT)', ...years.map((y) => fmtMoney(y.preTaxProfit, currency)), fmtMoney(totEbt, currency)],
            ['Impot sur les Societes (IS)', ...years.map((y) => fmtMoney(y.tax, currency)), fmtMoney(totTax, currency)],
            ['RESULTAT NET', ...years.map((y) => fmtMoney(y.netProfit, currency)), fmtMoney(totNet, currency)],
            [
                'Marge Nette (%)',
                ...years.map((y) => (y.revenue > 0 ? fmtPercent((y.netProfit / y.revenue) * 100) : 'N/A')),
                totRev > 0 ? fmtPercent((totNet / totRev) * 100) : 'N/A',
            ],
        ],
        theme: 'grid',
        styles: { fontSize: 7.4, cellPadding: 2.3, textColor: COLORS.charcoal, lineColor: COLORS.border, halign: 'right' },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold', halign: 'center' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: { 0: { halign: 'left', fontStyle: 'bold', cellWidth: 48 } },
        didParseCell: (data) => {
            if (data.section === 'body') {
                if (data.row.index === 2 || data.row.index === 4) {
                    data.cell.styles.fontStyle = 'bold';
                }
                if (data.row.index === 8) {
                    data.cell.styles.fillColor = COLORS.emeraldSoft;
                    data.cell.styles.fontStyle = 'bold';
                    data.cell.styles.textColor = COLORS.emeraldDark;
                }
            }
        },
    });
    currentY = getLastTableY();

    drawFiveYearChart();

    drawInfoCallout(
        'Lecture fiscale & comptable',
        `L'impot sur les societes (${countryRegime.corporateTax.agricultural}% regime agricole ${countryRegime.country}) n'est applique que sur les exercices beneficiaires (EBT > 0) et tient compte des exonerations en vigueur. Les dotations aux amortissements sont calculees en lineaire sur les immobilisations identifiees au CAPEX.`,
        'emerald'
    );

    // =========================================================================
    // SECTION 5 : PLAN DE TRESORERIE AN 1 (BFR) & RATIOS BANCAIRES
    // =========================================================================
    startNewPage();
    drawSectionHeader(
        '05',
        'Plan de Tresorerie Annee 1 & Ratios Bancaires',
        'Suivi mensuel des encaissements/decaissements, creux de tresorerie et indicateurs de solvabilite'
    );

    drawCashFlowCurve();

    const cf = financialStatements.cashFlow;
    const minCfRow = cf.reduce((min, cur) => (cur.cumulative < min.cumulative ? cur : min), cf[0]);

    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Mois', 'Encaissements', 'Decaissements', 'Flux Net Mensuel', 'Tresorerie Cumulee']],
        body: cf.map((c) => [
            pdfSafe(c.month),
            fmtMoney(c.inflow, currency),
            fmtMoney(c.outflow, currency),
            fmtMoney(c.netCash, currency),
            fmtMoney(c.cumulative, currency),
        ]),
        theme: 'grid',
        styles: { fontSize: 7.6, cellPadding: 2.1, textColor: COLORS.charcoal, lineColor: COLORS.border, halign: 'right' },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold', halign: 'center' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: { 0: { halign: 'left', fontStyle: 'bold', cellWidth: 26 } },
        didParseCell: (data) => {
            if (data.section === 'body' && data.column.index === 4) {
                const rowData = cf[data.row.index];
                if (rowData && rowData.cumulative < 0) {
                    data.cell.styles.textColor = COLORS.red;
                    data.cell.styles.fontStyle = 'bold';
                } else {
                    data.cell.styles.textColor = COLORS.emeraldDark;
                }
            }
        },
    });
    currentY = getLastTableY();

    if (minCfRow && minCfRow.cumulative < 0) {
        drawInfoCallout(
            `Tension maximale de tresorerie detectee en ${pdfSafe(minCfRow.month)}`,
            `Le cumul de tresorerie d'exploitation atteint un point bas de ${fmtMoney(minCfRow.cumulative, currency)}. Le Besoin en Fonds de Roulement (BFR) prevu de ${fmtMoney(summary.workingCapital, currency)} doit etre mobilise des le demarrage pour eviter toute rupture d'intrants avant les premieres ventes.`,
            'gold'
        );
    }

    drawSubHeading('Tableau des Ratios Financiers & Criteres Bancaires');
    const r = financialStatements.ratios;
    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Ratio financier', 'Valeur projet', 'Norme bancaire indicative', 'Appreciation']],
        body: [
            ['Marge Brute / EBITDA', fmtPercent(r.ebitdaMargin), '>= 25 %', r.ebitdaMargin >= 25 ? 'Solide' : 'A surveiller'],
            ['Marge Nette moyenne (5 ans)', fmtPercent(r.netMargin), '>= 15 %', r.netMargin >= 15 ? 'Satisfaisant' : 'Tendu'],
            ['Retour sur Investissement (ROI)', fmtPercent(r.roi), '>= 20 % / an', r.roi >= 20 ? 'Attractif' : 'Modere'],
            ['Rentabilite des Fonds Propres (ROE)', fmtPercent(r.roe), '>= 25 %', r.roe >= 25 ? 'Performant' : 'Modere'],
            [
                'Couverture de la Dette (DSCR)',
                summary.loanAmount > 0 ? `${r.dscr.toFixed(2)}x` : 'Sans dette',
                '>= 1.25x',
                summary.loanAmount === 0 || r.dscr >= 1.25 ? 'Bancable' : 'Insuffisant',
            ],
            ['Ratio d\'Endettement (Dette / Total)', fmtPercent(r.debtRatio), '<= 70 %', r.debtRatio <= 70 ? 'Equilibre' : 'Levier eleve'],
            ['Ratio de Liquidite Generale', `${r.currentRatio.toFixed(2)}x`, '>= 1.20x', r.currentRatio >= 1.2 ? 'Sain' : 'Vigilance BFR'],
        ],
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.3, textColor: COLORS.charcoal, lineColor: COLORS.border },
        headStyles: { fillColor: COLORS.slate, textColor: COLORS.white, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 62 },
            1: { halign: 'right', fontStyle: 'bold', cellWidth: 32 },
            2: { halign: 'center', cellWidth: 42 },
            3: { halign: 'center', fontStyle: 'bold' },
        },
    });
    currentY = getLastTableY();

    // =========================================================================
    // SECTION 6 : STRESS-TESTS, SENSIBILITE & GESTION DES RISQUES
    // =========================================================================
    startNewPage();
    drawSectionHeader(
        '06',
        'Stress-Tests, Sensibilite & Gestion des Risques',
        'Resistance du projet aux chocs prix/rendements/couts et dispositifs de couverture'
    );

    drawSubHeading('Comparatif des 3 Scenarios (Base Annee 1)');
    const sc = financialStatements.scenarios;
    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Scenario', 'Hypotheses appliquees', 'Chiffre d\'Affaires', 'Charges Totales', 'Resultat Net An 1']],
        body: [
            [
                'Prudent (Stress)',
                'CA -20 % / Couts +10 %',
                fmtMoney(sc.pessimistic.revenue, currency),
                fmtMoney(sc.pessimistic.cost, currency),
                fmtMoney(sc.pessimistic.profit, currency),
            ],
            [
                'Realiste (Central)',
                'Parametres de reference',
                fmtMoney(sc.realistic.revenue, currency),
                fmtMoney(sc.realistic.cost, currency),
                fmtMoney(sc.realistic.profit, currency),
            ],
            [
                'Optimiste',
                'CA +15 % / Couts -5 %',
                fmtMoney(sc.optimistic.revenue, currency),
                fmtMoney(sc.optimistic.cost, currency),
                fmtMoney(sc.optimistic.profit, currency),
            ],
        ],
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.5, textColor: COLORS.charcoal, lineColor: COLORS.border, halign: 'right' },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold', halign: 'center' },
        columnStyles: { 0: { halign: 'left', fontStyle: 'bold' }, 1: { halign: 'left' } },
        didParseCell: (data) => {
            if (data.section === 'body' && data.row.index === 1) {
                data.cell.styles.fillColor = COLORS.emeraldSoft;
                data.cell.styles.fontStyle = 'bold';
            }
        },
    });
    currentY = getLastTableY();

    drawSubHeading('Analyse de Sensibilite (Impact sur le Resultat Net Annuel)');
    const sens = riskAssessment.sensitivityAnalysis;
    const sensRows = [
        ['Prix de vente (-20% / -10% / +10% / +20%)', ...sens.priceVariation.filter((p) => p.change !== 0).slice(0, 4).map((p) => `${p.impact >= 0 ? '+' : ''}${fmtMoney(p.impact, currency)}`)],
        ['Rendement / Volume (-30% / -15% / +10% / +20%)', ...sens.yieldVariation.filter((p) => p.change !== 0).slice(0, 4).map((p) => `${p.impact >= 0 ? '+' : ''}${fmtMoney(p.impact, currency)}`)],
        ['Couts d\'exploitation (-10% / +10% / +20%)', ...sens.costVariation.filter((p) => p.change !== 0).slice(0, 3).map((p) => `${p.impact >= 0 ? '+' : ''}${fmtMoney(p.impact, currency)}`), '-'],
    ];

    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Facteur teste', 'Choc defavorable fort', 'Choc modere', 'Variation favorable 1', 'Variation favorable 2']],
        body: sensRows,
        theme: 'grid',
        styles: { fontSize: 7.5, cellPadding: 2.3, textColor: COLORS.charcoal, lineColor: COLORS.border, halign: 'right' },
        headStyles: { fillColor: COLORS.slate, textColor: COLORS.white, fontStyle: 'bold', halign: 'center' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: { 0: { halign: 'left', fontStyle: 'bold', cellWidth: 56 } },
    });
    currentY = getLastTableY();

    drawSubHeading('Matrice des Risques & Mesures de Mitigation');
    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Risque identifie', 'Probabilite', 'Impact', 'Plan de mitigation operationnel']],
        body: riskAssessment.riskMatrix.map((rm) => [
            pdfSafe(rm.risk),
            LEVEL_LABELS[rm.probability] || rm.probability,
            LEVEL_LABELS[rm.impact] || rm.impact,
            pdfSafe(rm.mitigation),
        ]),
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.5, textColor: COLORS.charcoal, lineColor: COLORS.border },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 42 },
            1: { halign: 'center', cellWidth: 22, fontStyle: 'bold' },
            2: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
        },
        didParseCell: (data) => {
            if (data.section === 'body' && (data.column.index === 1 || data.column.index === 2)) {
                const raw = String(data.cell.raw || '');
                if (raw === 'Eleve') data.cell.styles.textColor = COLORS.red;
                else if (raw === 'Modere') data.cell.styles.textColor = COLORS.gold;
                else data.cell.styles.textColor = COLORS.emeraldDark;
            }
        },
    });
    currentY = getLastTableY();

    if (riskAssessment.insuranceRecommendations.length > 0) {
        drawInfoCallout(
            'Couvertures & Assurances Agricoles Recommandees',
            riskAssessment.insuranceRecommendations.map((ins) => `- ${pdfSafe(ins)}`).join('\n'),
            'blue'
        );
    }

    // =========================================================================
    // SECTION 7 : MARCHE, SWOT, GOUVERNANCE & FISCALITE / DOUANES
    // =========================================================================
    startNewPage();
    drawSectionHeader(
        '07',
        'Analyse Marche, Strategie SWOT, Gouvernance & Fiscalite',
        'Saisonnalite des cours, debouches commerciaux, organisation humaine et cadre reglementaire'
    );

    drawSubHeading(
        `Saisonnalite Indicative des Prix (${TREND_LABELS[marketAnalysis.priceTrend.trend] || 'Stable'} | Volatilite : ${fmtPercent(marketAnalysis.priceTrend.volatility)})`
    );

    const months = marketAnalysis.priceTrend.months;
    const prices = marketAnalysis.priceTrend.prices;
    const half = Math.ceil(months.length / 2);
    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Semestre 1', ...months.slice(0, half).map((m) => pdfSafe(m).slice(0, 4))]],
        body: [
            ['Prix indicatif', ...prices.slice(0, half).map((p) => fmtMoney(p, currency))],
            ['Semestre 2', ...months.slice(half).map((m) => pdfSafe(m).slice(0, 4))],
            ['Prix indicatif', ...prices.slice(half).map((p) => fmtMoney(p, currency))],
        ],
        theme: 'grid',
        styles: { fontSize: 7.4, cellPadding: 2, textColor: COLORS.charcoal, lineColor: COLORS.border, halign: 'center' },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold' },
        columnStyles: { 0: { halign: 'left', fontStyle: 'bold', cellWidth: 28 } },
        didParseCell: (data) => {
            if (data.section === 'body' && data.row.index === 1) {
                data.cell.styles.fillColor = COLORS.emeraldDark;
                data.cell.styles.textColor = COLORS.white;
                data.cell.styles.fontStyle = 'bold';
            }
        },
    });
    currentY = getLastTableY();

    drawSubHeading('Canaux de Distribution & Positionnement Commercial');
    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Canal commercial', 'Part volume', 'Marge estimee', 'Strategie recommandee']],
        body: marketAnalysis.distributionChannels.map((ch) => [
            CHANNEL_LABELS[ch.channel] || ch.channel,
            `${ch.volume} %`,
            `${ch.margin} %`,
            pdfSafe(ch.recommendation),
        ]),
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.4, textColor: COLORS.charcoal, lineColor: COLORS.border },
        headStyles: { fillColor: COLORS.slate, textColor: COLORS.white, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 48 }, 1: { halign: 'center', cellWidth: 22 }, 2: { halign: 'center', cellWidth: 24 } },
    });
    currentY = getLastTableY();

    // Matrice SWOT 2x2
    drawSubHeading('Analyse Strategique SWOT');
    const swotBlocks = [
        { title: 'FORCES', items: marketAnalysis.swot.strengths, bg: COLORS.emeraldSoft, accent: COLORS.emeraldDark },
        { title: 'FAIBLESSES', items: marketAnalysis.swot.weaknesses, bg: COLORS.goldSoft, accent: COLORS.gold },
        { title: 'OPPORTUNITES', items: marketAnalysis.swot.opportunities, bg: COLORS.blueSoft, accent: COLORS.blue },
        { title: 'MENACES', items: marketAnalysis.swot.threats, bg: COLORS.redSoft, accent: COLORS.red },
    ];
    const swotW = (contentWidth - 4) / 2;
    const swotH = 34;
    ensureSpace(swotH * 2 + 8);

    swotBlocks.forEach((blk, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const sx = margin + col * (swotW + 4);
        const sy = currentY + row * (swotH + 4);

        doc.setFillColor(...blk.bg);
        doc.setDrawColor(...blk.accent);
        doc.setLineWidth(0.25);
        doc.roundedRect(sx, sy, swotW, swotH, 2, 2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(...blk.accent);
        doc.text(blk.title, sx + 4, sy + 5.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLORS.charcoal);
        const textBlock = blk.items.slice(0, 4).map((it) => `- ${pdfSafe(it)}`).join('\n');
        const lines: string[] = doc.splitTextToSize(textBlock, swotW - 8);
        doc.text(lines.slice(0, 6), sx + 4, sy + 10.5);
    });
    currentY += swotH * 2 + 9;

    // Gouvernance & Cadre Fiscal / Douanier
    drawSubHeading('Organisation Humaine, Regime Fiscal & Avantages Douaniers');
    const customsBenefit = customsExemptionService.getCountryBenefit(countryRegime.country);
    const customsStatus = customsBenefit.isFullyExempt
        ? `Exoneration integrale (${customsBenefit.totalExemptionRatePercent}% d'economie theorique : 0% douane & 0% TVA)`
        : `Regime preferentiel partiel (${customsBenefit.totalExemptionRatePercent}% d'avantage estime sous convention agreee)`;

    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Rubrique', 'Dispositif applicable au projet']],
        body: [
            [
                'Modele de gouvernance',
                `${EMPLOYMENT_LABELS[meta.employmentModel || 'self_managed'] || meta.employmentModel || 'Autogestion'}${meta.employmentRationale ? ` - ${pdfSafe(meta.employmentRationale)}` : ''}`,
            ],
            [
                'Besoin en main-d\'oeuvre',
                `${technicalPlan.laborRequirements.permanent} permanent(s), ${technicalPlan.laborRequirements.seasonal} saisonnier(s) - Masse salariale annuelle estimee : ${fmtMoney(technicalPlan.laborRequirements.totalCost, currency)}`,
            ],
            [
                `Fiscalite agricole (${countryRegime.country})`,
                `IS agricole : ${countryRegime.corporateTax.agricultural}% (standard ${countryRegime.corporateTax.standard}%) | TVA intrants : ${countryRegime.vat.agriculturalInputs}% | Exonerations : ${pdfSafe(countryRegime.corporateTax.exemptions.join(', '))}`,
            ],
            [
                'Exonerations douanieres machinisme',
                `${customsStatus}. Base legale : ${pdfSafe(customsBenefit.legalReference)}.`,
            ],
        ],
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.5, textColor: COLORS.charcoal, lineColor: COLORS.border },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 } },
    });
    currentY = getLastTableY();

    // =========================================================================
    // SECTION 8 : PLAN OPERATIONNEL 12 MOIS, VERDICT & NOTE METHODOLOGIQUE
    // =========================================================================
    startNewPage();
    drawSectionHeader(
        '08',
        'Plan Operationnel 12 Mois, Verdict & Methodologie',
        'Calendrier d\'execution complet (M1-M12), checklist de lancement et cadre methodologique'
    );

    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Mois', 'Activites operationnelles cles', 'Charge (H/J)', 'Budget mensuel']],
        body: technicalPlan.calendar.map((item) => [
            pdfSafe(item.month),
            pdfSafe(item.activities.join(' ; ')),
            fmtNumber(item.labor),
            fmtMoney(item.costs, currency),
        ]),
        theme: 'grid',
        styles: { fontSize: 7.7, cellPadding: 2.1, textColor: COLORS.charcoal, lineColor: COLORS.border },
        headStyles: { fillColor: COLORS.emeraldDark, textColor: COLORS.white, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 22 },
            2: { halign: 'center', cellWidth: 22 },
            3: { halign: 'right', cellWidth: 34 },
        },
    });
    currentY = getLastTableY();

    // Checklist de lancement bancable
    drawSubHeading('Feuille de Route de Lancement (M-2 a M+12)');
    autoTable(doc, {
        startY: currentY,
        margin: { left: margin, right: margin },
        head: [['Phase', 'Jalons critiques de securisation']],
        body: [
            ['M-2 a M-1 (Pre-financement)', 'Validation fonciere, analyse physique/laboratoire du terrain ou de l\'eau, collecte de 3 devis pro-forma fournisseurs et formalisation du dossier de credit.'],
            ['M1 a M2 (Installation)', 'Decaissement CAPEX, amenagement hydraulique/infrastructures, securisation du stock d\'intrants certifie et mise en place du cahier de tresorerie.'],
            ['M3 a M6 (Production)', 'Suivi technique/prophylactique hebdomadaire, controle des rendements intermediaires et pre-contractualisation commerciale avec acheteurs/transformateurs.'],
            ['M7 a M12 (Recolte & Remboursement)', 'Mise en marche echelonnee, constitution de la reserve d\'autofinancement pour la campagne 2 et suivi rigoureux des echeances bancaires.'],
        ],
        theme: 'grid',
        styles: { fontSize: 7.9, cellPadding: 2.3, textColor: COLORS.charcoal, lineColor: COLORS.border },
        headStyles: { fillColor: COLORS.slate, textColor: COLORS.white, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: COLORS.ivory },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 46 } },
    });
    currentY = getLastTableY();

    // Verdict d'Expert Argumente
    const expertVerdictBody =
        verdictStatus === 'viable'
            ? `Au vu des parametres modelises, le projet "${projectTitle}" a ${location} (${countryRegime.country}) presente une rentabilite nette positive (TRI ${fmtPercent(summary.IRR)}, VAN ${fmtMoney(summary.NPV, currency)}, retour estime en ${summary.paybackPeriod} mois). Sa bancabilite reste conditionnee a la maitrise effective du BFR initial (${fmtMoney(summary.workingCapital, currency)}) et a la securisation des debouches avant recolte.`
            : verdictStatus === 'conditional'
                ? `Le projet "${projectTitle}" affiche une viabilite conditionnelle (score ${Math.round(summary.viabilityScore ?? compat.overallScore)}/100, TRI ${fmtPercent(summary.IRR)}). Avant tout engagement bancaire, il convient de reduire le CAPEX unitaire, securiser l'acces a l'eau/aux intrants et verifier la capacite de remboursement en scenario prudent (${fmtMoney(sc.pessimistic.profit, currency)} en An 1).`
                : `En l'etat actuel des parametres, l'equation economique ou technique ne satisfait pas les criteres usuels de bancabilite. Un recalibrage de la surface/cheptel, du financement ou du choix de speculation est vivement recommande avant investissement.`;

    drawInfoCallout(
        'Verdict d\'Expert AgroRente Africa',
        expertVerdictBody,
        verdictStatus === 'viable' ? 'emerald' : verdictStatus === 'conditional' ? 'gold' : 'red'
    );

    // Note methodologique transparente
    drawInfoCallout(
        'Note Methodologique & Limites d\'Utilisation',
        `Ce dossier a ete genere a partir des donnees saisies par l'utilisateur et du referentiel agro-economique regional AgroRente Africa (${meta.dataSourceLabel}). Les projections financieres, courbes de prix et rendements constituent des estimations indicatives destinees a structurer un dossier d'investissement ; elles ne remplacent pas une analyse pedologique/hydraulique en laboratoire, des devis fournisseurs fermes ni un audit juridique et fiscal local.`,
        'blue'
    );

    const integrityCode = registerExportedDocumentCode('BUSINESS_PLAN_PDF', {
        cropName: meta.cropName || 'Projet agricole',
        country: countryRegime.country || 'Afrique',
        areaHa: meta.areaHectares || 1,
    });

    // =========================================================================
    // EN-TETES & PIEDS DE PAGE SUR TOUTES LES PAGES INTERIEURES (2..N)
    // =========================================================================
    const totalPages = doc.getNumberOfPages();
    for (let page = 2; page <= totalPages; page++) {
        doc.setPage(page);

        // Header institutionnel
        doc.setFillColor(...COLORS.emeraldDark);
        doc.rect(0, 0, pageWidth, 14, 'F');
        doc.setFillColor(...COLORS.emerald);
        doc.rect(0, 14, pageWidth, 0.9, 'F');

        drawBrandEmblem(doc, margin, 3.2, 7.6);
        doc.setTextColor(...COLORS.white);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.text('AGRORENTE AFRICA', margin + 10, 8.2);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        doc.setTextColor(209, 250, 229);
        const headerRight = pdfSafe(`${projectTitle} | ${location} (${countryRegime.country})`);
        doc.text(headerRight.length > 65 ? `${headerRight.slice(0, 63)}...` : headerRight, pageWidth - margin, 8.2, {
            align: 'right',
        });

        // Footer avec empreinte anti-fraude & mention declarative
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.3);
        doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.0);
        doc.setTextColor(...COLORS.muted);
        doc.text(`${integrityCode} | ${editionDate}`, margin, pageHeight - 8);
        doc.text('Simulation declarative - Ne vaut pas appel de fonds (Verif: /verify)', pageWidth / 2, pageHeight - 8, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...COLORS.charcoal);
        doc.text(`Page ${page} / ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
    }

    if (options.save !== false) {
        const slugCrop = pdfSafe(meta.cropName || 'projet')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const slugLoc = pdfSafe(location || 'afrique')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const fileName =
            options.filename ||
            `BusinessPlan-Bancable-${slugCrop || 'agro'}-${slugLoc || 'projet'}-${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(fileName);
    }

    return doc;
};
