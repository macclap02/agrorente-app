# Arborescence et Carte des Dépendances des Simulateurs (Audit Simple & Audit Expert)

Ce document dresse l'inventaire complet des fichiers de code impliqués dans les deux simulateurs de l'application **AGRORENTE AFRICA** ainsi que leurs liens d'implication. Il sert de guide de référence pour **isoler et prévenir les régressions / erreurs de mise à jour** lors de la modification des données agronomiques, des formules financières ou des interfaces utilisateur.

---

## 1. Vue d'Ensemble & Distinction des 2 Simulateurs

L'application propose deux niveaux de simulation accessibles via la page d'entrée unique [`Simulator.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/pages/Simulator.tsx) :

1. **Audit Simple (Simulateur Gratuit - `FreeSimulator.tsx`)** :
   - *Objectif* : Diagnostic rapide de viabilité agronomique et d'élevage en 2 minutes.
   - *Périmètre* : Compatibilité sol simplifiée, score de viabilité élevage, réduction des pertes post-récolte (chaîne du froid) et mise en relation avec des prestataires locaux.
   - *Absence* : Pas d'analyse financière multi-annuelle approfondie (sans Business Plan complet).

2. **Audit Expert (Simulateur Premium - `PremiumSimulator.tsx`)** :
   - *Objectif* : Audit agro-financier à 360° avec diagnostic de cohérence sol/climat, Business Plan complet sur 10 ans et exports officiels.
   - *Périmètre* : Analyse NPK/pH par satellite, bilans financiers (Compte de résultat, Cash-flow, Bilan, TRI/NPK/VAN, ROI), valorisation des co-produits et de la biomasse, gestion du risque de trésorerie, et génération de rapports PDF / Excel.

---

## 2. Inventaire Complet des Fichiers Impliqués

### 📍 A. Point d'Entrée & Routage
- [`project/src/pages/Simulator.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/pages/Simulator.tsx) — Contrôleur d'affichage qui bascule entre `FreeSimulator` et `PremiumSimulator` et transmet le contexte initial (`initialData`).
- [`project/src/components/SimulationLauncher.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/SimulationLauncher.tsx) — composant raccourci de lancement de simulation présent sur les fiches terrain / accueil.

---

### 🎨 B. Composants UI (Front-End)

#### Audit Simple (Gratuit)
- [`project/src/components/simulator/FreeSimulator.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/simulator/FreeSimulator.tsx) — Composant principal de l'Audit Simple.

#### Audit Expert (Premium)
- [`project/src/components/simulator/PremiumSimulator.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/simulator/PremiumSimulator.tsx) — Composant principal de l'Audit Expert.
- [`project/src/components/simulator/AlertsDisplay.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/simulator/AlertsDisplay.tsx) — Panneau d'affichage des alertes agronomiques, financières et climatiques.
- [`project/src/components/simulator/BiomassDisplay.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/simulator/BiomassDisplay.tsx) — Panneau de valorisation énergétique de la biomasse et compostage.
- [`project/src/components/simulator/CoproductsSelector.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/simulator/CoproductsSelector.tsx) — Composant de sélection des sous-produits à valoriser.
- [`project/src/components/business-plan/BusinessPlanDashboard.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/business-plan/BusinessPlanDashboard.tsx) — Tableau de bord financier interactif.
- [`project/src/components/business-plan/ExecutiveSummary.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/business-plan/ExecutiveSummary.tsx) — Synthèse exécutive du Business Plan.
- [`project/src/components/business-plan/FinancialStatements.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/business-plan/FinancialStatements.tsx) — États financiers détaillés (Solde intermédiaire de gestion, bilan, trésorerie).

#### Composants UI Partagés
- [`project/src/components/ui/LocationPicker.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/ui/LocationPicker.tsx) — Sélecteur GPS interactif avec carte OpenStreetMap / Leaflet.
- [`project/src/components/simulator/RecommendedProviders.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/simulator/RecommendedProviders.tsx) — Annuaire de proximité géolocalisé des intrants et équipements.
- [`project/src/components/Logo.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/components/Logo.tsx) — Branding d'en-tête et filigrane.

---

### ⚙️ C. Services de Calcul & Logique Métier

- [`project/src/services/calculationService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/calculationService.ts) — **Moteur Financier Principal** : Calcule le CAPEX, l'OPEX, la van/tri, les projections sur 10 ans, l'amortissement et le score de risque global.
- [`project/src/services/agroServices.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/agroServices.ts) — **Service Sol & Climat** : Récupère et interprète le profil du sol (NPK, pH, texture) et détecte le pays.
- [`project/src/services/livestockViabilityService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/livestockViabilityService.ts) — **Service d'Élevage** : Calcule le score de viabilité, la mortalité, l'alimentation et la surface nécessaire pour le bétail.
- [`project/src/services/coldChainService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/coldChainService.ts) — **Service Chaîne du Froid** : Calcule le gain financier et la baisse de perte post-récolte.
- [`project/src/services/employmentModelService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/employmentModelService.ts) — **Service Modèle de Main-d'œuvre** : Calcule les coûts salariaux (permanents, saisonniers, métayage/gérance).
- [`project/src/services/biomassService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/biomassService.ts) — **Service Biomasse** : Calcule le potentiel de valorisation en kWh/biochar/compost.
- [`project/src/services/coproductsService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/coproductsService.ts) — **Service Co-produits** : Calcule le revenu des sous-produits revalorisés.
- [`project/src/services/alertService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/alertService.ts) — **Service d'Alertes** : Génère automatiquement les avertissements agronomiques et financiers.
- [`project/src/services/depreciationService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/depreciationService.ts) — **Service d'Amortissement** : Gère l'amortissement linéaire/dégressif des immobilisations.
- [`project/src/services/businessPlanService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/businessPlanService.ts) — **Service Business Plan** : Assemble les résultats de calcul pour les tableaux financiers complets.
- [`project/src/services/cropSoilClimateMatcher.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/cropSoilClimateMatcher.ts) — Matrice d'adéquation entre besoins des cultures et caractéristiques sol/climat.
- [`project/src/services/quotaService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/quotaService.ts) — Contrôle et décompte des quotas de simulations d'un utilisateur.

---

### 🧩 D. Moteur de Simulation Modulaire v3 (`src/lib/engine/`)

- [`project/src/lib/engine/simulator.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/engine/simulator.ts) — `SimulationEngineV3` (Orchestrateur annuel croisant climat, sol, phénologie, économie et élevage).
- [`project/src/lib/engine/types.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/engine/types.ts) — Définitions TypeScript du moteur (`ClimateData`, `SoilProfile`, `CropModel`, `ParcelCosts`, etc.).
- [`project/src/lib/engine/soil.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/engine/soil.ts) — Modèle d'impact du sol et pénalités de déficit NPK.
- [`project/src/lib/engine/climate.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/engine/climate.ts) — Modèle de stress thermique et pluviométrique.
- [`project/src/lib/engine/phenology.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/engine/phenology.ts) — Phénologie et courbes d'entrée en production de la plante.
- [`project/src/lib/engine/economics.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/engine/economics.ts) — Formules de calcul des marges brutes/nettes annuelles.
- [`project/src/lib/engine/livestock.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/engine/livestock.ts) — Modèle d'évolution du cheptel et indice de conversion alimentaire.
- [`project/src/lib/engine/personas.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/engine/personas.ts) — Profils d'exploitation (Investisseur absentéiste vs Exploitant direct vs Coopérative).
- [`project/src/lib/engine/index.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/engine/index.ts) — Index de ré-exportation du moteur.

---

### 📊 E. Referentiels de Données Statiques (`src/data/`)

- [`project/src/data/crops.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/data/crops.ts) — **Base Maître des Spéculations** : Rendements théoriques, prix de vente de référence, exigences NPK, cycles, besoins en eau.
- [`project/src/data/crops_financial_data.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/data/crops_financial_data.ts) — **Structure CAPEX** : Coûts initiaux détaillés par hectare (défrichement, système d'irrigation, plants, clôture).
- [`project/src/data/countries.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/data/countries.ts) — **Macroéconomie Régionale** : Données des pays CEDEAO (Devises, taux d'inflation, fiscalité agricole de base).
- [`project/src/data/livestockGuides.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/data/livestockGuides.ts) — Guides techniques d'élevage (ratios d'alimentation, mortalité, aménagement).
- [`project/src/data/marketPrices.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/data/marketPrices.ts) — Prix de marché régionaux et locaux par culture.
- [`project/src/data/secondary_products.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/data/secondary_products.ts) — Catalogue des sous-produits revalorisables (paille, coques, sous-produits d'élevage).
- [`project/src/data/taxRegimes.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/data/taxRegimes.ts) — Régimes fiscaux et exonérations applicables.

---

### 🌐 F. Intégrations API Extérieures

- [`project/src/services/weatherApi.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/weatherApi.ts) — Intégration Open-Meteo (historique pluviométrique et températures par coordonnées GPS).
- [`project/src/lib/faostat.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/faostat.ts) — Client API FAOSTAT pour l'extraction des rendements nationaux historiques.
- [`project/src/services/soilApi.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/soilApi.ts) — Client API ISRIC / iSDAsoil pour les données de sol satellitaires.

---

### 📄 G. Utilitaires d'Exportation & Devises (`src/utils/`)

- [`project/src/utils/pdfGenerator.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/utils/pdfGenerator.ts) — Générateur du rapport d'Audit Expert complet en PDF (`jsPDF` + `html2canvas`).
- [`project/src/utils/excelGenerator.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/utils/excelGenerator.ts) — Générateur du Business Plan sous format Excel `.xlsx`.
- [`project/src/utils/businessPlanPDF.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/utils/businessPlanPDF.ts) — Exportation PDF spécifique du Business Plan.
- [`project/src/utils/businessPlanExcel.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/utils/businessPlanExcel.ts) — Exportation Excel spécifique du Business Plan.
- [`project/src/utils/currencyUtils.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/utils/currencyUtils.ts) — Formateur et convertisseur de monnaies (FCFA / USD / EUR).

---

### 🔑 H. Contexte, Authentification & Persistence Backend

- [`project/src/context/AuthContext.tsx`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/context/AuthContext.tsx) — Fournisseur de l'état d'authentification utilisateur et ID.
- [`project/src/hooks/useDirectory.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/hooks/useDirectory.ts) — Hook pour la recherche d'annuaire des prestataires.
- [`project/src/lib/pocketbase.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/pocketbase.ts) — Instance client PocketBase (collections `land_profiles`, `simulations`, `quotas`).

---

## 3. Arborescence Visuelle des Dépendances (Graph & Liens)

### 3.1 Diagramme Général des Inter-dépendances

```
                           [Simulator.tsx]
                                 │
         ┌───────────────────────┴───────────────────────┐
         ▼                                               ▼
[FreeSimulator.tsx] (Audit Simple)              [PremiumSimulator.tsx] (Audit Expert)
         │                                               │
         ├─► LocationPicker.tsx                          ├─► LocationPicker.tsx
         ├─► RecommendedProviders.tsx                    ├─► RecommendedProviders.tsx
         ├─► Logo.tsx                                    ├─► Logo.tsx
         ├─► agroServices.ts                             ├─► AlertsDisplay.tsx
         ├─► livestockViabilityService.ts                ├─► BiomassDisplay.tsx
         ├─► coldChainService.ts                         ├─► CoproductsSelector.tsx
         ├─► crops.ts (Data)                             ├─► BusinessPlanDashboard.tsx
         ├─► livestockGuides.ts (Data)                   │     ├─► ExecutiveSummary.tsx
         ├─► useDirectory.ts                             │     ├─► FinancialStatements.tsx
         └─► pocketbase.ts                               │     ├─► businessPlanService.ts
                                                         │     ├─► businessPlanPDF.ts
                                                         │     └─► businessPlanExcel.ts
                                                         │
                                                         ├─► calculationService.ts (MOTEUR CŒUR)
                                                         │     ├─► SimulationEngineV3 (lib/engine/)
                                                         │     ├─► agroServices.ts
                                                         │     ├─► employmentModelService.ts
                                                         │     ├─► crops_financial_data.ts
                                                         │     ├─► marketPrices.ts
                                                         │     ├─► secondary_products.ts
                                                         │     └─► faostat.ts
                                                         │
                                                         ├─► weatherApi.ts (Open-Meteo)
                                                         ├─► biomassService.ts
                                                         ├─► coproductsService.ts
                                                         ├─► alertService.ts
                                                         ├─► quotaService.ts
                                                         ├─► pdfGenerator.ts
                                                         ├─► excelGenerator.ts
                                                         ├─► countries.ts
                                                         └─► currencyUtils.ts
```

---

## 4. Matrice d'Impact lors d'une Modification (Où isoler les bugs)

Lorsqu'un bogue survient ou qu'une modification est effectuée dans le simulateur, utilisez cette matrice pour savoir **quels fichiers vérifier en chaîne** :

| Si vous modifiez ce fichier... | Fichiers impactés à vérifier obligatoirement | Nature du Risque / Type de Bogue fréquent |
| :--- | :--- | :--- |
| [`src/data/crops.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/data/crops.ts) | `FreeSimulator.tsx`, `PremiumSimulator.tsx`, `calculationService.ts`, `BusinessPlanDashboard.tsx`, `cropSoilClimateMatcher.ts` | **Bugs d'ID de culture ou de typage**. Si un `id` change ou si `category` est modifiée ('conventional' vs 'livestock'), la détection de l'élevage échoue ou les calculs de rendement retournent `NaN`. |
| [`src/data/crops_financial_data.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/data/crops_financial_data.ts) | `calculationService.ts`, `agroServices.ts`, `PremiumSimulator.tsx` | **Erreur sur le CAPEX**. Si une culture manque dans `cropsFinancialData`, le calcul d'investissement tombe sur des valeurs par défaut ou `undefined`. |
| [`src/services/calculationService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/calculationService.ts) | `PremiumSimulator.tsx`, `BusinessPlanDashboard.tsx`, `businessPlanService.ts`, `pdfGenerator.ts`, `excelGenerator.ts` | **Rupture du contrat `SimResult`**. Si une propriété est ajoutée, rénommée ou supprimée dans `SimResult`, les dashboards et les exports PDF/Excel peuvent planter. |
| [`src/services/agroServices.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/agroServices.ts) | `FreeSimulator.tsx`, `PremiumSimulator.tsx`, `calculationService.ts`, `businessPlanService.ts`, `cropSoilClimateMatcher.ts` | **Erreurs de parsing GPS ou de sol**. Si l'API satellitaire iSDAsoil échoue ou retourne une structure inattendue, le fallback de sol doit être valide. |
| [`src/lib/engine/*`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/lib/engine/) | `calculationService.ts`, `PremiumSimulator.tsx` | **Rupture des simulations pluri-annuelles (v3)**. Un changement dans `soil.ts` ou `climate.ts` altère les trajectoires de trésorerie sur 10 ans. |
| [`src/services/livestockViabilityService.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/services/livestockViabilityService.ts) | `FreeSimulator.tsx`, `PremiumSimulator.tsx` | **Dysfonctionnement des simulations Élevage**. Si la structure `LivestockViabilityInput` change, les formulaires d'élevage des 2 simulateurs doivent être synchronisés. |
| [`src/utils/pdfGenerator.ts`](file:///c:/Users/AWELEPAGE/Documents/BOLT/AGRORENTE%20AFRICA/project/src/utils/pdfGenerator.ts) | `PremiumSimulator.tsx` | **Échec du téléchargement PDF**. Dépend de l'état du composant DOM et des clés de `SimResult`. |

---

## 5. Checklist de Validation pour Toute Mise à Jour du Simulateur

Avant de déployer ou valider une modification du simulateur :

- [ ] **1. Test des 2 modes** : Vérifier que `FreeSimulator` et `PremiumSimulator` se chargent sans erreur depuis `Simulator.tsx`.
- [ ] **2. Test Cultures ET Élevages** : Exécuter une simulation pour une culture classique (ex: Maïs, Tomate), une culture pérenne (ex: Anacarde, Avocat) et un élevage (ex: Poulets de chair, Bovins).
- [ ] **3. Vérification du Passage de Données (Upgrade)** : Tester le bouton "Démarrer l'Audit Expert" depuis l'Audit Simple pour vérifier que les coordonnées GPS et la culture sélectionnée sont correctement réinjectées.
- [ ] **4. Validation des Exports** : Générer le PDF et l'Excel dans `PremiumSimulator.tsx` pour s'assurer qu'aucune propriété `undefined` ne bloque la génération.
- [ ] **5. Test sans GPS (Fallback)** : Saisir manuellement un pays et une région sans passer par le sélecteur GPS pour valider la robustesse des données par défaut.
