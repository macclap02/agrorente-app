// FICHES TECHNIQUES COMPLÈTES POUR L'ÉLEVAGE
// Roadmaps détaillées pour chaque type d'animal

export interface Phase {
  week?: number;
  month?: number;
  title: string;
  tasks: string[];
  budget?: number; // en FCFA
  criticalPoints: string[];
}

export interface HealthCalendar {
  week: number;
  action: string;
  products: string[];
  cost: number;
}

export interface LivestockGuide {
  id: string;
  name: string;
  category: 'volaille' | 'ovin' | 'bovin';
  investmentLevel: 'low' | 'medium' | 'high';
  duration: string;
  roi: string;
  phases: Phase[];
  healthCalendar: HealthCalendar[];
  equipment: { item: string; quantity: string; price: number; essential: boolean }[];
  feeding: { age: string; type: string; quantity: string; frequency: string; costPerDay: number }[];
  marketing: { target: string; price: string; bestPeriod: string; channels: string[] }[];
  risks: { risk: string; probability: 'low' | 'medium' | 'high'; impact: string; prevention: string[] }[];
  dailyRoutine: { time: string; task: string; duration: string }[];
}

export const livestockGuides: LivestockGuide[] = [
  // ═══════════════════════════════════════════════════════════════════════════════
  // POULET DE CHAIR - Guide Complet
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    id: 'poulet_chair',
    name: 'Poulet de Chair',
    category: 'volaille',
    investmentLevel: 'medium',
    duration: '6-8 semaines',
    roi: '25-40%',
    
    phases: [
      {
        week: 1,
        title: 'Semaine 1 : Démarrage (Jour 1-7)',
        tasks: [
          'Réception des poussins de 1 jour (jour d\'arrivée)',
          'Température poulailler : 32-35°C (jours 1-3), puis 30°C (jours 4-7)',
          'Eau + glucose/electrolytes pendant 24h (pas de nourriture)',
          'Après 24h : démarrer aliment démarrage écrasé (30% protéines)',
          'Eclairage 23h/24 (1h noir pour repos)',
          'Litière en copeaux de bois propres (5-10cm)'
        ],
        budget: 500000,
        criticalPoints: [
          '⚠️ MORTALITÉ MAXIMALE : Surveiller refus de boire/manger',
          '⚠️ Coccidiose : Litière SÈCHE obligatoire',
          '✓ Comptage quotidien : attendre 48h pour nombre stable'
        ]
      },
      {
        week: 2,
        title: 'Semaine 2 : Croissance précoce (Jour 8-14)',
        tasks: [
          'Température : 28-30°C progressivement',
          'Aliment démarrage : libre-service, vérifier mangeoires pleines',
          'Première vaccination : Maladie de Newcastle (J10)',
          'Enlever litière souillée tous les 2 jours',
          'Début aération (air frais sans courant d\'air)'
        ],
        budget: 200000,
        criticalPoints: [
          '💉 Vaccination OBLIGATOIRE J10 - contacter vétérinaire',
          '🔥 Éviter surchauffe : poussins s\'écartent = trop chaud',
          '💧 Eau TOUJOURS propre, nettoyer abreuvoirs 2x/jour'
        ]
      },
      {
        week: 3,
        title: 'Semaine 3 : Transfert croissance (Jour 15-21)',
        tasks: [
          'Changement aliment : Démarrage → Croissance (20-22% protéines)',
          'Température : 25-27°C',
          'Second vaccin : Gamboro/Gumboro (J18-21)',
          'Élargir espace si densité > 20 poulets/m²',
          'Surveillance poids : peser échantillon (doit doubler)'
        ],
        budget: 180000,
        criticalPoints: [
          '⚖️ Si poids stagnent = problème alimentation ou maladie',
          '🦠 Isolement immédiat de tout poulet isolé ou létargique'
        ]
      },
      {
        week: 4,
        title: 'Semaine 4 : Développement (Jour 22-28)',
        tasks: [
          'Continuer aliment croissance à volonté',
          'Température : 22-24°C',
          'Troisième vaccin : Bronchite infectieuse si zone à risque',
          'Aération max sans courant d\'air',
          'Contrôle densité : max 15 poulets/m² maintenant'
        ],
        budget: 150000,
        criticalPoints: [
          '🌡️ Surveillance température extrême : >30°C = mortalité'
        ]
      },
      {
        week: 5,
        title: 'Semaine 5 : Engraissement (Jour 29-35)',
        tasks: [
          'Changement aliment : Croissance → Engraissement (18-20% protéines)',
          'Lumière naturelle ou réduire éclairage (14-16h)',
          'Température : 20-22°C',
          'Contrôle poids cible : 800-1000g à J35',
          'Surveillance maladies respiratoires'
        ],
        budget: 140000,
        criticalPoints: [
          '⚖️ Si poids <700g à J35 = cycle prolongé = moins rentable'
        ]
      },
      {
        week: 6,
        title: 'Semaine 6 : Pré-abattage (Jour 36-42)',
        tasks: [
          'Aliment engraissement jusqu\'à 2 jours avant vente',
          'Retrait aliment 8-12h avant transport (vide jabot)',
          'Eau maintenue jusqu\'au dernier moment',
          'Poids cible : 1.2-1.5kg',
          'Contacter acheteurs 1 semaine avant'
        ],
        budget: 30000,
        criticalPoints: [
          '📞 Réserver transport et abattoir AVANT J40',
          '💰 Négocier prix au kg VIVANT (pas abatté)',
          '🚛 Transport matinal frais, cages ventilées'
        ]
      }
    ],

    healthCalendar: [
      { week: 1, action: 'Vaccination Newcastle', products: ['Vaccin Hitchner B1'], cost: 15000 },
      { week: 2, action: 'Anticoccidiens démarrage', products: ['Amprolium ou Salinomycine'], cost: 25000 },
      { week: 3, action: 'Vaccination Gamboro (IBD)', products: ['Vaccin D78 ou Nobilis'], cost: 20000 },
      { week: 4, action: 'Vermifugation si nécessaire', products: ['Piperazine'], cost: 15000 },
      { week: 5, action: 'Vaccination Bronchite', products: ['Vaccin H120 si élevage >1000'], cost: 25000 }
    ],

    equipment: [
      { item: 'Abreuvoirs', quantity: '1 pour 50 poussins', price: 3000, essential: true },
      { item: 'Mangeoires', quantity: '1 pour 30 poussins', price: 2000, essential: true },
      { item: 'Chauffage infrarouge', quantity: '1 pour 300 poussins', price: 45000, essential: true },
      { item: 'Thermomètre/hygromètre', quantity: '2 unités', price: 8000, essential: true },
      { item: 'Balances (5kg)', quantity: '1', price: 15000, essential: false },
      { item: 'Lampes LED', quantity: 'éclairage 23h', price: 25000, essential: false }
    ],

    feeding: [
      { age: 'J1-J21', type: 'Aliment démarrage (30% prot)', quantity: '40g/jour/poulet', frequency: 'Libre-service', costPerDay: 40 },
      { age: 'J22-J35', type: 'Aliment croissance (22% prot)', quantity: '80g/jour/poulet', frequency: 'Libre-service', costPerDay: 80 },
      { age: 'J36-J42', type: 'Aliment engraissement (20% prot)', quantity: '120g/jour/poulet', frequency: '2x/jour', costPerDay: 120 }
    ],

    marketing: [
      { target: 'Restaurants maquis', price: '3500-4500 FCFA/tête', bestPeriod: 'Toute l\'année', channels: ['Démarchage direct', 'WhatsApp groupe'] },
      { target: 'Bouchers abattoir', price: '3000-4000 FCFA/tête', bestPeriod: 'Week-end (samedi)', channels: ['Abattoir central', 'Marché de gros'] },
      { target: 'Particuliers (Noël, Tabaski)', price: '5000-7000 FCFA/tête', bestPeriod: 'Fêtes religieuses', channels: ['Facebook local', 'Bouche-à-oreille'] }
    ],

    risks: [
      { risk: 'Maladie de Newcastle', probability: 'medium', impact: '80-100% mortalité', prevention: ['Vaccination J10 obligatoire', 'Quarantaine nouveaux animaux', 'Désinfection bâtiment'] },
      { risk: 'Coccidiose', probability: 'high', impact: '20-40% mortalité + retard croissance', prevention: ['Litière sèche permanente', 'Anticoccidiens aliment', 'Espace suffisant'] },
      { risk: 'Grippe aviaire H5N1', probability: 'low', impact: '100% saisie+abattage', prevention: ['Biosécurité stricte', 'Contrôle vétérinaire', 'Signalement immédiat'] },
      { risk: 'Flambée prix aliment', probability: 'high', impact: '-15% marge nette', prevention: ['Achat groupé avec autres éleveurs', 'Stock 1 mois en avance', 'Contrat fournisseur'] }
    ],

    dailyRoutine: [
      { time: '6h00', task: 'Inspection générale, comptage', duration: '30 min' },
      { time: '6h30', task: 'Nettoyage abreuvoirs, eau fraîche', duration: '45 min' },
      { time: '7h15', task: 'Remplissage mangeoires, contrôle aliment', duration: '30 min' },
      { time: '12h00', task: 'Contrôle température, aération', duration: '15 min' },
      { time: '18h00', task: 'Deuxième distribution aliment (si 2x/jour)', duration: '20 min' },
      { time: '20h00', task: 'Dernier contrôle, éclairage, sécurité', duration: '15 min' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // PINTADE - Guide Complet
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    id: 'pintade',
    name: 'Pintade',
    category: 'volaille',
    investmentLevel: 'medium',
    duration: '14-18 semaines',
    roi: '30-45%',
    
    phases: [
      {
        week: 1,
        title: 'Semaine 1 : Démarrage sensible (J1-7)',
        tasks: [
          'Réception pintadeaux (plus fragiles que poussins)',
          'Température : 34-35°C constant',
          'Aliment spécifique pintadeau (protéines >28%)',
          'Espace : min 30 pintadeaux/m² (plus d\'espace que poulets)',
          'Grillage très fin (5mm) car pintadeaux plus petits'
        ],
        budget: 600000,
        criticalPoints: [
          '⚠️ Pintadeaux TRÈS sensibles au froid : mortalité rapide <32°C',
          '⚠️ Évitez manipulations : stress = mortalité',
          '✓ Ne jamais mélanger avec poussins'
        ]
      },
      {
        month: 1,
        title: 'Mois 1 : Croissance lente (Semaine 2-4)',
        tasks: [
          'Baisse progressive température : -2°C/semaine',
          'Vaccination Newcastle (S2)',
          'Vaccination Gamboro (S3)',
          'Aliment croissance pintade (24-26% protéines)',
          'Introduction perchoirs bas (20cm)'
        ],
        budget: 350000,
        criticalPoints: [
          '💉 Vaccination critique : pintades très sensibles aux virus',
          '🌡️ Jamais <25°C avant 4 semaines'
        ]
      },
      {
        month: 2,
        title: 'Mois 2 : Développement (Semaine 5-8)',
        tasks: [
          'Température ambiante (22-25°C)',
          'Aliment standard volaille 20% protéines',
          'Espace élargi : 10 pintades/m² max',
          'Perchoirs plus hauts (40-60cm)',
          'Contrôle poids cible : 500-600g à 8 semaines'
        ],
        budget: 300000,
        criticalPoints: [
          '🦅 Pintades commencent à voler : fermeture hermétique toit'
        ]
      },
      {
        month: 3,
        title: 'Mois 3 : Engraissement (Semaine 9-12)',
        tasks: [
          'Aliment engraissement 18% protéines',
          'Espace : 5-6 pintades/m² (densité finale)',
          'Engraissement libre',
          'Contrôle poids : 1-1.2kg à 12 semaines'
        ],
        budget: 280000,
        criticalPoints: [
          '👥 Densité critique : surpopulation = stress = cannibalisme'
        ]
      },
      {
        month: 4,
        title: 'Mois 4 : Finition et vente (Semaine 13-16)',
        tasks: [
          'Continuer engraissement',
          'Poids final cible : 1.3-1.8kg',
          'Sélection des meilleures pour reproduction (optionnel)',
          'Contact acheteurs 2 semaines avant',
          'Vente au détail ou en gros'
        ],
        budget: 100000,
        criticalPoints: [
          '💰 Prix 40-60% supérieur au poulet : ne pas brader',
          '📅 Meilleures ventes : week-end et fêtes'
        ]
      }
    ],

    healthCalendar: [
      { week: 2, action: 'Vaccination Newcastle', products: ['Vaccin HB1'], cost: 20000 },
      { week: 3, action: 'Vaccination Gamboro', products: ['Vaccin IBD'], cost: 20000 },
      { week: 6, action: 'Vermifugation', products: ['Flubenvet'], cost: 25000 },
      { week: 10, action: 'Rappel Newcastle', products: ['Vaccin inactivé'], cost: 25000 }
    ],

    equipment: [
      { item: 'Grillage fin 5mm', quantity: 'Poulailler complet', price: 80000, essential: true },
      { item: 'Perchoirs', quantity: '15cm/animal', price: 15000, essential: true },
      { item: 'Chauffage', quantity: '1/200 pintadeaux', price: 45000, essential: true },
      { item: 'Mangeoires couvertes', quantity: 'Anti-gaspillage', price: 35000, essential: false }
    ],

    feeding: [
      { age: 'J1-J28', type: 'Démarrage pintade (28% prot)', quantity: '30g/j', frequency: 'Libre', costPerDay: 35 },
      { age: 'J29-J56', type: 'Croissance (22% prot)', quantity: '60g/j', frequency: 'Libre', costPerDay: 70 },
      { age: 'J57-J112', type: 'Engraissement (18% prot)', quantity: '90g/j', frequency: 'Libre', costPerDay: 95 }
    ],

    marketing: [
      { target: 'Restaurants haut de gamme', price: '8000-12000 FCFA/tête', bestPeriod: 'Toute l\'année', channels: ['Direct', 'Grossistes'] },
      { target: 'Mariages/événements', price: '10000-15000 FCFA/tête', bestPeriod: 'Saison mariages', channels: ['Traiteurs'] },
      { target: 'Marché live', price: '6000-9000 FCFA/tête', bestPeriod: 'Dimanche matin', channels: ['Marché local'] }
    ],

    risks: [
      { risk: 'Sensibilité au stress', probability: 'high', impact: 'Mortalité subite', prevention: ['Manipulations minimes', 'Environnement calme', 'Pas de bruits forts'] },
      { risk: 'Cannibalisme', probability: 'medium', impact: 'Baisse qualité', prevention: ['Densité respectée', 'Aliment protéines suffisant', 'Espace occupé'] },
      { risk: 'Vol', probability: 'high', impact: 'Pertes quotidiennes', prevention: ['Grillage toit', 'Filet de protection', 'Fermeture nocturne'] }
    ],

    dailyRoutine: [
      { time: '7h00', task: 'Ouverture, inspection, comptage', duration: '20 min' },
      { time: '7h30', task: 'Nettoyage abreuvoirs', duration: '30 min' },
      { time: '8h00', task: 'Distribution aliment', duration: '20 min' },
      { time: '18h00', task: 'Fermeture et comptage', duration: '15 min' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // CANARD DE BARBARIE - Guide Complet
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    id: 'canard',
    name: 'Canard de Barbarie',
    category: 'volaille',
    investmentLevel: 'low',
    duration: '16-20 semaines',
    roi: '25-35%',
    
    phases: [
      {
        week: 1,
        title: 'Semaine 1 : Canetons (J1-7)',
        tasks: [
          'Réception canetons (meilleure heure : matin frais)',
          'Température : 30-32°C',
          'Accès eau immédiat (canetons boivent beaucoup)',
          'Aliment démarrage canard broyé fin',
          'Zone sèche + zone avec bac d\'eau peu profond'
        ],
        budget: 400000,
        criticalPoints: [
          '💧 Canetons peuvent se noyer : eau peu profonde (3cm max)',
          '🌡️ Moins exigeants que poulets mais surveiller groupe'
        ]
      },
      {
        month: 1,
        title: 'Mois 1-2 : Croissance (Semaine 2-8)',
        tasks: [
          'Température ambiante progressive (25°C à S4)',
          'Accès bassin/bac plus profond',
          'Aliment croissance 18-20% protéines',
          'Canards peuvent aller dehors (semi-liberté)',
          'Apprentissage nage'
        ],
        budget: 350000,
        criticalPoints: [
          '🦆 Semi-liberté possible = économie aliment',
          '⚠️ Prédateurs aquatiques : surveillance bassin'
        ]
      },
      {
        month: 3,
        title: 'Mois 3-4 : Engraissement (Semaine 9-16)',
        tasks: [
          'Aliment enrichi pour engraissement',
          'Bassin de baignade quotidienne',
          'Complément fourrage vert (herbe, légumes)',
          'Poids cible : 2-2.5kg à 16 semaines'
        ],
        budget: 300000,
        criticalPoints: [
          '🌿 Fourrage vert réduit coût aliment de 20%',
          '🏊‍♂️ Baignade quotidienne = plumes de qualité'
        ]
      },
      {
        month: 5,
        title: 'Mois 5 : Finition (Semaine 17-20)',
        tasks: [
          'Engraissement final',
          'Poids final : 3-4kg',
          'Sélection pour reproduction (couples)',
          'Préparation vente (jeûn 8h avant transport)'
        ],
        budget: 150000,
        criticalPoints: [
          '💰 Canard = 2x prix poulet : bonne rentabilité'
        ]
      }
    ],

    healthCalendar: [
      { week: 1, action: 'Vaccination Duck Plague (Peste canard)', products: ['Vaccin peste canard'], cost: 15000 },
      { week: 4, action: 'Vermifugation', products: ['Levamisole'], cost: 10000 },
      { week: 8, action: 'Rappel peste canard', products: ['Rappel vaccin'], cost: 15000 }
    ],

    equipment: [
      { item: 'Bassin/Bac eau', quantity: '1m²/10 canards', price: 50000, essential: true },
      { item: 'Abreuvoirs canard', quantity: 'Spécial bec plat', price: 8000, essential: true },
      { item: 'Enclos grillagé', quantity: 'Protection nuit', price: 60000, essential: true },
      { item: 'Pompe évacuation eau', quantity: '1', price: 25000, essential: false }
    ],

    feeding: [
      { age: 'J1-J28', type: 'Démarrage (22% prot)', quantity: '50g/j', frequency: 'Libre', costPerDay: 50 },
      { age: 'J29-J84', type: 'Croissance (18% prot)', quantity: '120g/j', frequency: 'Libre + herbe', costPerDay: 100 },
      { age: 'J85-J140', type: 'Finition (16% prot)', quantity: '180g/j', frequency: '2x/jour', costPerDay: 150 }
    ],

    marketing: [
      { target: 'Restaurants asiatiques', price: '8000-12000 FCFA/tête', bestPeriod: 'Toute l\'année', channels: ['Grossistes'] },
      { target: 'Marché local (Noël)', price: '12000-18000 FCFA/tête', bestPeriod: 'Décembre', channels: ['Direct'] },
      { target: 'Reproduction (couples)', price: '15000-25000/couple', bestPeriod: 'Toute l\'année', channels: ['Annonces'] }
    ],

    risks: [
      { risk: 'Botulisme', probability: 'medium', impact: 'Mortalité massive', prevention: ['Eau propre toujours', 'Ramasser cadavres immédiatement', 'Vaccination'] },
      { risk: 'Prédateurs', probability: 'high', impact: 'Pertes nocturnes', prevention: ['Fermeture bâtiment nuit', 'Chiens de garde', 'Filets'] },
      { risk: 'Inondation bassin', probability: 'low', impact: 'Noyade', prevention: ['Bordures bassin', 'Surveillance jeunes'] }
    ],

    dailyRoutine: [
      { time: '6h00', task: 'Ouverture, nettoyage bassin', duration: '45 min' },
      { time: '7h00', task: 'Distribution aliment', duration: '30 min' },
      { time: '18h00', task: 'Fermeture bâtiment', duration: '20 min' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // MOUTON (DJALLÉ) - Guide Complet
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    id: 'mouton',
    name: 'Mouton (Djallé)',
    category: 'ovin',
    investmentLevel: 'medium',
    duration: '8-12 mois',
    roi: '35-50%',
    
    phases: [
      {
        month: 1,
        title: 'Mois 1 : Acquisition cheptel',
        tasks: [
          'Achat agneaux sevrés (3-4 mois, 15-20kg)',
          'Quarantaine 2 semaines (bâtiment séparé)',
          'Vermifugation complète',
          'Vaccination PPR + charbon',
          'Identification boucles auriculaires'
        ],
        budget: 2500000,
        criticalPoints: [
          '🔍 Choisir agneaux vigoureux : yeux vifs, bon aplomb',
          '💉 Quarantaine OBLIGATOIRE avant intégration troupeau'
        ]
      },
      {
        month: 2,
        title: 'Mois 2-4 : Engraissement intensif',
        tasks: [
          'Aliment concentré (maïs+soja+son)',
          'Foin de qualité ad libitum',
          'Enclos parcours limité (prévenir parasites)',
          'Gains de poids cible : 150-200g/jour',
          'Contrôle mensuel poids'
        ],
        budget: 600000,
        criticalPoints: [
          '⚖️ Pesée mensuelle obligatoire pour suivre croissance',
          '🌾 Foin sec (humidité <15%) sinon ballonnement'
        ]
      },
      {
        month: 5,
        title: 'Mois 5-8 : Croissance continue',
        tasks: [
          'Réduire concentré, augmenter fourrage',
          'Poids cible : 35-45kg',
          'Vermifugation mensuelle',
          'Surveillance santé (toux, diarrhée)'
        ],
        budget: 400000,
        criticalPoints: [
          '📈 Si gain <100g/jour = problème santé ou alimentation'
        ]
      },
      {
        month: 9,
        title: 'Mois 9-12 : Finition ou reproduction',
        tasks: [
          'Option A : Vente engraissement (40-50kg)',
          'Option B : Garder meilleurs pour reproduction',
          'Engraissement final intense si vente Tabaski',
          'Contact négociants 1 mois avant'
        ],
        budget: 300000,
        criticalPoints: [
          '💰 Tabaski = prix x2 ou x3 : anticiper 2-3 mois avant',
          '📞 Réserver transport bétaillère avant J-15'
        ]
      }
    ],

    healthCalendar: [
      { week: 1, action: 'Vaccination PPR', products: ['Vaccin peste petits ruminants'], cost: 5000 },
      { week: 1, action: 'Vaccination Charbon', products: ['Spore vaccine'], cost: 3000 },
      { week: 1, action: 'Vermifugation générale', products: ['Albendazole'], cost: 10000 },
      { week: 4, action: 'Rappel PPR', products: ['2ème dose'], cost: 5000 },
      { week: 8, action: 'Vermifugation', products: ['Ivermectine'], cost: 8000 },
      { week: 16, action: 'Vermifugation', products: ['Rotation vermifuge'], cost: 8000 },
      { week: 24, action: 'Surveillance avant Tabaski', products: ['Contrôle vétérinaire'], cost: 15000 }
    ],

    equipment: [
      { item: 'Clôture parcours', quantity: '100-200m', price: 150000, essential: true },
      { item: 'Mangeoire collective', quantity: '2-3m', price: 50000, essential: true },
      { item: 'Abreuvoir', quantity: '1/20 moutons', price: 25000, essential: true },
      { item: 'Balance bétail', quantity: '1', price: 80000, essential: false },
      { item: 'Abri enclos', quantity: '2m²/10 moutons', price: 200000, essential: true }
    ],

    feeding: [
      { age: '3-6 mois', type: 'Concentré + foin', quantity: '500g conc + foin', frequency: '2x/jour', costPerDay: 150 },
      { age: '6-10 mois', type: 'Foin majoritaire', quantity: '2kg foin', frequency: 'Libre + complément', costPerDay: 100 },
      { age: 'Finition', type: 'Engraissement intensif', quantity: '1kg conc + 1kg foin', frequency: '3x/jour', costPerDay: 250 }
    ],

    marketing: [
      { target: 'Tabaski (Aïd)', price: '150000-250000 FCFA/tête', bestPeriod: 'Aïd el-Kebir', channels: ['Négociants', 'Mosquées'] },
      { target: 'Marché hebdo', price: '80000-120000 FCFA/tête', bestPeriod: 'Samedi', channels: ['Foire'] },
      { target: 'Boucherie', price: '2500-3500 FCFA/kg', bestPeriod: 'Toute l\'année', channels: ['Contrat'] }
    ],

    risks: [
      { risk: 'Peste petits ruminants (PPR)', probability: 'medium', impact: '60-90% mortalité', prevention: ['Vaccination 2 doses', 'Quarantaine nouveaux', 'Signalement'] },
      { risk: 'Parasites internes', probability: 'high', impact: 'Maigreur, retard', prevention: ['Vermifugation mensuelle', 'Rotation pâturages', 'Foin propre'] },
      { risk: 'Ballonnement', probability: 'medium', impact: 'Mortalité subite', prevention: ['Aliment sec', 'Anti-mousse', 'Pas d\'eau immédiate après grains'] },
      { risk: 'Vol', probability: 'medium', 'impact': 'Pertes nocturnes', 'prevention': ['Clôture solide', 'Gardien', 'Chiens'] }
    ],

    dailyRoutine: [
      { time: '7h00', task: 'Sortie parcours, distribution matin', duration: '1h' },
      { time: '12h00', task: 'Contrôle eau, surveillance', duration: '30 min' },
      { time: '17h00', task: 'Rentrée enclos, distribution soir', duration: '1h' },
      { time: '20h00', task: 'Fermeture, comptage', duration: '15 min' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // CHÈVRE LOCALE - Guide Complet
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    id: 'chevre',
    name: 'Chèvre Locale',
    category: 'ovin',
    investmentLevel: 'low',
    duration: '6-10 mois',
    roi: '30-45%',
    
    phases: [
      {
        month: 1,
        title: 'Mois 1 : Démarrage accessible',
        tasks: [
          'Acheter 3-5 chèvres jeunes (6-8 mois) ou chèvres gestantes',
          'Bâtiment simple avec clôture basse (chèvres grimpeuses!)',
          'Vaccination PPR',
          'Vermifugation',
          'Identification'
        ],
        budget: 800000,
        criticalPoints: [
          '✅ Chèvres = moins de risque que moutons pour débutants',
          '⚠️ Clôture HAUTE nécessaire : chèvres escaladent!'
        ]
      },
      {
        month: 2,
        title: 'Mois 2-6 : Élevage extensif',
        tasks: [
          'Pâturage libre sur broussaille/herbes',
          'Complément concentré minimal (100-200g/jour)',
          'Surveillance mises bas si chèvres gestantes',
          'Sevrage chevreaux à 3-4 mois'
        ],
        budget: 200000,
        criticalPoints: [
          '🌿 Chèvres mangent tout : feuilles, broussaille = économie',
          '🍼 Si chèvreau abandonné : biberon 4x/jour'
        ]
      },
      {
        month: 7,
        title: 'Mois 7-10 : Reproduction ou vente',
        tasks: [
          'Option 1 : Vente chevreaux engraissement',
          'Option 2 : Garder femelles pour cheptel',
          'Reproduction : bouc 1 pour 30 chèvres',
          'Gestation 5 mois'
        ],
        budget: 100000,
        criticalPoints: [
          '♻️ Cheptel viable à partir de 10 chèvres minimum',
          '💰 Vente chevreaux Tabaski très rentable'
        ]
      }
    ],

    healthCalendar: [
      { week: 1, action: 'PPR vaccin', products: ['Vaccin'], cost: 3000 },
      { week: 2, action: 'Vermifuge', products: ['Albendazole'], cost: 5000 },
      { week: 20, action: 'Vermifuge', products: ['Ivermectine'], cost: 5000 },
      { week: 40, action: 'Contrôle gestation', products: ['Palpation'], cost: 5000 }
    ],

    equipment: [
      { item: 'Clôture grillage 1.5m', quantity: '50m', price: 75000, essential: true },
      { item: 'Abri 3 murs', quantity: '8m²', price: 100000, essential: true },
      { item: 'Mangeoire', quantity: '1', price: 15000, essential: false },
      { item: 'Biberon (si besoin)', quantity: '2', price: 3000, essential: false }
    ],

    feeding: [
      { age: 'Adulte', type: 'Pâturage + complément', quantity: 'Herbe libre + 150g conc', frequency: 'Quotidien', costPerDay: 50 },
      { age: 'Chevreau', type: 'Lait + démarrage', quantity: '500ml lait', frequency: '3x/jour', costPerDay: 100 }
    ],

    marketing: [
      { target: 'Tabaski jeunes', price: '40000-80000 FCFA', bestPeriod: 'Aïd', channels: ['Village'] },
      { target: 'Chèvre repro', price: '60000-120000 FCFA', bestPeriod: 'Toute l\'année', channels: ['Marché'] },
      { target: 'Lait frais', price: '500-800 FCFA/litre', bestPeriod: 'Quotidien', channels: ['Direct'] }
    ],

    risks: [
      { risk: 'Parasites', probability: 'high', impact: 'Maigreur', prevention: ['Vermifugation régulière', 'Éviter eaux stagnantes'] },
      { risk: 'Échappés', probability: 'high', impact: 'Pertes', prevention: ['Clôture 1.5m+ haute', 'Surveillance'] }
    ],

    dailyRoutine: [
      { time: '8h00', task: 'Sortie pâturage', duration: '15 min' },
      { time: '18h00', task: 'Rentrée, complément', duration: '30 min' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // BŒUF DE BOUCHERIE - Guide Complet
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    id: 'boeuf',
    name: 'Bœuf de Boucherie',
    category: 'bovin',
    investmentLevel: 'high',
    duration: '6-18 mois',
    roi: '40-60%',
    
    phases: [
      {
        month: 1,
        title: 'Mois 1 : Acquisition et quarantaine',
        tasks: [
          'Achat veaux de 6-12 mois (150-250kg) en zone rurale',
          'Quarantaine 3 semaines minimum',
          'Test tuberculose + fièvre aphteuse',
          'Marquage auriculaire',
          'Vermifugation + ectoparasites'
        ],
        budget: 8000000,
        criticalPoints: [
          '🔍 Acheter en zone pastorale = prix 30% moins cher',
          '💉 Quarantaine stricte : isoler complètement'
        ]
      },
      {
        month: 2,
        title: 'Mois 2-6 : Engraissement intensif',
        tasks: [
          'Aliment concentré riche (60-70% céréales)',
          'Foin/ensilage de qualité',
          'Gains 800-1200g/jour objectif',
          'Pesée mensuelle',
          'Stabulation en box ou parc'
        ],
        budget: 2500000,
        criticalPoints: [
          '⚖️ Pesée mensuelle obligatoire : peson ou balance',
          '🌾 Foin de qualité = base réussite engraissement'
        ]
      },
      {
        month: 7,
        title: 'Mois 7-12 : Continuité ou vente',
        tasks: [
          'Maintenir engraissement',
          'Poids cible : 350-450kg',
          'Réduire concentré si poids atteint',
          'Surveillance locomotion'
        ],
        budget: 2000000,
        criticalPoints: [
          '📊 Coût alimentaire ne doit pas dépasser 50% prix vente'
        ]
      },
      {
        month: 13,
        title: 'Mois 13-18 : Finition premium (optionnel)',
        tasks: [
          'Continuer engraissement lourd',
          'Poids final : 500-650kg',
          'Contact négociants export/abattoir',
          'Formalités sanitaires'
        ],
        budget: 1500000,
        criticalPoints: [
          '💰 Bœufs >400kg = prix/kg supérieur',
          '🚛 Transport bétaillère obligatoire >certificat sanitaire'
        ]
      }
    ],

    healthCalendar: [
      { week: 1, action: 'Vaccination Fièvre aphteuse', products: ['Vaccin FAO'], cost: 10000 },
      { week: 1, action: 'Vaccination Péripneumonie Contagieuse Bovine (PPCB)', products: ['Vaccin PPCB homologué (Peste bovine éradiquée depuis 2011)'], cost: 8000 },
      { week: 1, action: 'Vermifugation générale', products: ['Albendazole injectable'], cost: 15000 },
      { week: 1, action: 'Désinfection ectoparasites', products: ['Pour-on'], cost: 10000 },
      { week: 4, action: 'Rappel FA', products: ['Rappel vaccin'], cost: 10000 },
      { week: 12, action: 'Vermifugation', products: ['Ivermectine'], cost: 15000 },
      { week: 24, action: 'Rappel annuel FA', products: ['Rappel'], cost: 10000 },
      { week: 36, action: 'Test tuberculose', products: ['Intradermotuberculination'], cost: 25000 }
    ],

    equipment: [
      { item: 'Parc engraissement', quantity: '50m²/animal', price: 500000, essential: true },
      { item: 'Mangeoire linéaire', quantity: '50cm/animal', price: 150000, essential: true },
      { item: 'Abreuvoir automatique', quantity: '1/10 bêtes', price: 80000, essential: true },
      { item: 'Balance bétail 1000kg', quantity: '1', price: 250000, essential: true },
      { item: 'Sabotier', quantity: 'Visite trimestrielle', price: 50000, essential: false },
      { item: 'Stock foin', quantity: '10 tonnes', price: 600000, essential: true }
    ],

    feeding: [
      { age: '6-12 mois', type: 'Croissance', quantity: '4kg conc + 5kg foin', frequency: '2x/jour', costPerDay: 800 },
      { age: 'Engraissement', type: 'Intensif', quantity: '8kg conc + 3kg foin', frequency: '3x/jour', costPerDay: 1500 },
      { age: 'Finition', type: 'Standard', quantity: '5kg conc + 8kg foin', frequency: '2x/jour', costPerDay: 1200 }
    ],

    marketing: [
      { target: 'Abattoir industriel', price: '2000-3000 FCFA/kg', bestPeriod: 'Contrat régulier', channels: ['Abattoir zone industrielle'] },
      { target: 'Négociant export', price: '2500-3500 FCFA/kg', bestPeriod: 'Bœufs >400kg', channels: ['Export vers Ghana/Nigeria'] },
      { target: 'Boucherie traditionnelle', price: '3000-4500 FCFA/kg', bestPeriod: 'Week-end', channels: ['Grands marchés'] },
      { target: 'Tabaski', price: '3500-5000 FCFA/kg', bestPeriod: 'Aïd', channels: ['Commandes clientèle'] }
    ],

    risks: [
      { risk: 'Fièvre aphteuse', probability: 'low', impact: 'Saisie totale', prevention: ['Vaccination semestrielle OBLIGATOIRE', 'Contrôle vétérinaire', 'Certificat sanitaire'] },
      { risk: 'Tuberculose', probability: 'low', impact: 'Abattage obligatoire', prevention: ['Test annuel', 'Achat animaux certifiés', 'Isolement suspects'] },
      { risk: 'Abaissement cours', probability: 'medium', impact: '-20% chiffre affaires', prevention: ['Contrat long terme', 'Vente programmée', 'Export'] },
      { risk: 'Vol organisé', probability: 'medium', impact: 'Pertes majeures', prevention: ['Gardien permanent', 'Chiens', 'Clôture électrique', 'Assurance'] }
    ],

    dailyRoutine: [
      { time: '6h00', task: 'Distribution matin, contrôle nuit', duration: '1h30' },
      { time: '10h00', task: 'Renouvellement eau, nettoyage', duration: '1h' },
      { time: '14h00', task: 'Distribution après-midi', duration: '1h' },
      { time: '18h00', task: 'Distribution soir, surveillance', duration: '1h30' },
      { time: '21h00', task: 'Ronde sécurité', duration: '15 min' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // VEAU DE LAIT - Guide Complet
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    id: 'veau_laitier',
    name: 'Veau de Lait',
    category: 'bovin',
    investmentLevel: 'high',
    duration: '4-6 mois',
    roi: '50-70%',
    
    phases: [
      {
        week: 1,
        title: 'Semaine 1 : Acquisition veaux nouveau-nés',
        tasks: [
          'Acheter veaux 1-7 jours (mâles de laiterie ou élevage laitier)',
          'Vérifier colostrum reçu (critique pour immunité)',
          'Installation box individuel chauffé',
          'Désinfection ombilic',
          'Contrôle température'
        ],
        budget: 3000000,
        criticalPoints: [
          '⚠️ SANS colostrum = mortalité 80% : vérifier avec vendeur!',
          '🌡️ Température box : 20-22°C obligatoire'
        ]
      },
      {
        month: 1,
        title: 'Mois 1 : Phase liquide intensive',
        tasks: [
          'Lait entier ou poudre lactée riche (25% matière grasse)',
          '6-8 litres/jour répartis en 3 repas',
          'Biberons stérilisés entre chaque utilisation',
          'Début aliment démarrage solide (J15)',
          'Contrôle diarrhées quotidien'
        ],
        budget: 800000,
        criticalPoints: [
          '🍼 Qualité lait = succès : pas de lait avarié',
          '💩 Diarrhée = urgence : risque déshydratation mortelle'
        ]
      },
      {
        month: 2,
        title: 'Mois 2-3 : Sevrage progressif',
        tasks: [
          'Réduction lait progressive (sevrage à 8-10 semaines)',
          'Aliment concentré veau 18-20% protéines',
          'Foin de qualité proposé',
          'Gains 800-1000g/jour',
          'Poids cible 3 mois : 100-120kg'
        ],
        budget: 700000,
        criticalPoints: [
          '📉 Réduire lait GRADUELLEMENT : choc = maladie',
          '⚖️ Si poids <80kg à 3 mois = retard irrécupérable'
        ]
      },
      {
        month: 4,
        title: 'Mois 4-6 : Engraissement final',
        tasks: [
          'Aliment uniquement concentré et foin',
          'Poids final cible : 180-220kg',
          'Viande rose tendre recherchée',
          'Contact restaurants haut de gamme 3 semaines avant'
        ],
        budget: 500000,
        criticalPoints: [
          '💰 Viande rose premium : prix 40% supérieur au bœuf adulte',
          '🍽️ Marché cible : restaurants, hôtels 4-5 étoiles'
        ]
      }
    ],

    healthCalendar: [
      { week: 1, action: 'Colostrum + désinfection ombilic', products: ['Bétadine'], cost: 5000 },
      { week: 1, action: 'Vaccination gangrène gazeuse', products: ['Vaccin'], cost: 8000 },
      { week: 2, action: 'Déparasitage interne', products: ['Albendazole'], cost: 5000 },
      { week: 4, action: 'Vaccination pulmonaire', products: ['Vaccin Respi'], cost: 8000 },
      { week: 6, action: 'Traitement coccidiose préventif', products: ['Anticoccidiens'], cost: 10000 },
      { week: 10, action: 'Vermifugation avant finition', products: ['Ivermectine'], cost: 8000 }
    ],

    equipment: [
      { item: 'Box individuel', quantity: '1.5m x 2m /veau', price: 150000, essential: true },
      { item: 'Chauffage box', quantity: '1/box', price: 45000, essential: true },
      { item: 'Biberon 3L', quantity: '3x nombre veaux', price: 5000, essential: true },
      { item: 'Stérilisateur', quantity: '1', price: 35000, essential: true },
      { item: 'Balance 300kg', quantity: '1', price: 120000, essential: true },
      { item: 'Thermomètre rectal', quantity: '2', price: 8000, essential: true }
    ],

    feeding: [
      { age: 'J1-J21', type: 'Lait entier/poudre', quantity: '6-8L/jour', frequency: '3x/jour', costPerDay: 600 },
      { age: 'J22-J56', type: 'Lait + démarrage', quantity: '6L + 200g conc', frequency: '3x lait', costPerDay: 550 },
      { age: 'J57-J120', type: 'Concentré + foin', quantity: '2kg conc + foin', frequency: '2x/jour', costPerDay: 400 },
      { age: 'Finition', type: 'Engraissement', quantity: '3kg conc + 1kg foin', frequency: '2x/jour', costPerDay: 550 }
    ],

    marketing: [
      { target: 'Restaurants gastronomiques', price: '500000-800000 FCFA/tête', bestPeriod: 'Toute l\'année', channels: ['Direct'] },
      { target: 'Hôtels 5 étoiles', price: '450000-700000 FCFA/tête', bestPeriod: 'Saison touristique', channels: ['Contrat'] },
      { target: 'Bouchers premium', price: '400000-600000 FCFA/tête', bestPeriod: 'Week-end', channels: ['Abattoir spécialisé'] }
    ],

    risks: [
      { risk: 'Diarrhée néonatale', probability: 'high', impact: '70% mortalité', prevention: ['Hygiène stricte biberons', 'Colostrum immédiat', 'Chaleur box', 'Traitement rapide'] },
      { risk: 'Déshydratation', probability: 'high', impact: 'Mortalité 24-48h', prevention: ['Electrolytes eau', 'Traitement diarrhée J0', 'Vétérinaire urgence'] },
      { risk: 'Coccidiose', probability: 'medium', impact: 'Retard croissance', prevention: ['Litière sèche', 'Anticoccidiens aliment', 'Box nettoyé'] },
      { risk: 'Coût lait élevé', probability: 'high', impact: 'Marge réduite', prevention: ['Achat poudre en gros', 'Contrat laiterie locale', 'Optimisation alimentation'] }
    ],

    dailyRoutine: [
      { time: '6h00', task: 'Premier repas lait, nettoyage nuit', duration: '1h' },
      { time: '10h00', task: 'Deuxième repas, contrôle santé', duration: '45 min' },
      { time: '14h00', task: 'Troisième repas, litière', duration: '45 min' },
      { time: '18h00', task: 'Soin dernier repas, température', duration: '1h' },
      { time: '21h00', task: 'Contrôle final, chaleur nuit', duration: '15 min' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // DINDE LOCALE - Guide Complet
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    id: 'dinde',
    name: 'Dinde Locale',
    category: 'volaille',
    investmentLevel: 'medium',
    duration: '20-28 semaines',
    roi: '40-60%',
    
    phases: [
      {
        week: 1,
        title: 'Semaine 1 : Dindonneaux (J1-7)',
        tasks: [
          'Réception dindonneaux 1 jour',
          'Température : 35-38°C (très sensible au froid!)',
          'Espace 40 dindonneaux/m² max',
          'Aliment démarrage dinde 28% protéines',
          'Eau + vitamines démarrage'
        ],
        budget: 500000,
        criticalPoints: [
          '⚠️ TRÈS sensibles au froid : mortalité rapide <33°C',
          '⚠️ TRÈS sensibles à l\'humidité : litière sèche absolue'
        ]
      },
      {
        month: 1,
        title: 'Mois 1-2 : Croissance (Semaine 2-8)',
        tasks: [
          'Baisse température progressive (2°C/semaine)',
          'Vaccination Newcastle (S2, S6)',
          'Aliment croissance 22% protéines',
          'Introduction perchoirs bas',
          'Espace élargi : 10/m²'
        ],
        budget: 450000,
        criticalPoints: [
          '💉 Newcastle OBLIGATOIRE : dinde très sensible',
          '🦅 Commencent à s\'envoler : volière nécessaire'
        ]
      },
      {
        month: 3,
        title: 'Mois 3-5 : Développement (Semaine 9-20)',
        tasks: [
          'Température ambiante',
          'Aliment standard 18-20% protéines',
          'Espace 5/m²',
          'Perchoirs hauts',
          'Poids cible : mâle 4kg, femelle 3kg à 20 semaines'
        ],
        budget: 500000,
        criticalPoints: [
          '👥 Densité faible obligatoire : stress = retard',
          '🦃 Mâles beaucoup plus lourds que femelles'
        ]
      },
      {
        month: 6,
        title: 'Mois 6-7 : Finition (Semaine 21-28)',
        tasks: [
          'Engraissement final',
          'Poids final mâle : 7-10kg, femelle : 5-7kg',
          'Contact clients 1 mois avant (Noël/Tabaski)',
          'Préparation transport'
        ],
        budget: 200000,
        criticalPoints: [
          '💰 Fêtes de fin d\'année = prix x2-3',
          '📅 Commander 2-3 mois à l\'avance pour Noël'
        ]
      }
    ],

    healthCalendar: [
      { week: 2, action: 'Newcastle première', products: ['Vaccin HB1'], cost: 20000 },
      { week: 6, action: 'Newcastle rappel', products: ['Rappel'], cost: 20000 },
      { week: 10, action: 'Vermifugation', products: ['Flubenvet'], cost: 20000 },
      { week: 18, action: 'Blackhead prévention', products: ['Histostat'], cost: 25000 }
    ],

    equipment: [
      { item: 'Volière complète', quantity: '2.5m hauteur', price: 200000, essential: true },
      { item: 'Chauffage puissant', quantity: '1/100 dindonneaux', price: 60000, essential: true },
      { item: 'Perchoirs larges', quantity: '30cm/animal', price: 25000, essential: true },
      { item: 'Mangeoires profondes', quantity: 'Anti-gaspillage', price: 30000, essential: false }
    ],

    feeding: [
      { age: 'J1-J21', type: 'Démarrage dinde (28% prot)', quantity: '35g/j', frequency: 'Libre', costPerDay: 40 },
      { age: 'J22-J56', type: 'Croissance (22% prot)', quantity: '80g/j', frequency: 'Libre', costPerDay: 90 },
      { age: 'J57-J140', type: 'Développement (18% prot)', quantity: '150g/j', frequency: 'Libre', costPerDay: 160 },
      { age: 'J141-J196', type: 'Finition (16% prot)', quantity: '200g/j', frequency: '2x/jour', costPerDay: 200 }
    ],

    marketing: [
      { target: 'Noël traditionnel', price: '15000-25000 FCFA/tête', bestPeriod: '20-25 Décembre', channels: ['Commandes avance', 'Familles'] },
      { target: 'Mariages', price: '20000-30000 FCFA/tête', bestPeriod: 'Saison mariage', channels: ['Traiteurs'] },
      { target: 'Gastronomie haut de gamme', price: '25000-40000 FCFA/tête', bestPeriod: 'Toute l\'année', channels: ['Restaurants'] }
    ],

    risks: [
      { risk: 'Sensibilité extrême', probability: 'high', impact: 'Mortalité démarrage', prevention: ['Chaleur 35°C+', 'Pas de courant air', 'Silence', 'Manipulations minimes'] },
      { risk: 'Blackhead', probability: 'medium', impact: 'Mortalité progressive', prevention: ['Histostat aliment', 'Rotation parcours', 'Hygiène'] },
      { risk: 'Vol', probability: 'high', impact: 'Pertes régulières', prevention: ['Volière complète', 'Filet haut', 'Fermeture nuit'] }
    ],

    dailyRoutine: [
      { time: '7h00', task: 'Ouverture, inspection, comptage', duration: '30 min' },
      { time: '8h00', task: 'Distribution aliment', duration: '30 min' },
      { time: '17h00', task: 'Deuxième distribution', duration: '20 min' },
      { time: '19h00', task: 'Fermeture volière', duration: '15 min' }
    ]
  }
];

export default livestockGuides;

// Fonctions utilitaires
export const getGuideById = (id: string): LivestockGuide | undefined => {
  return livestockGuides.find(g => g.id === id);
};

export const getGuidesByCategory = (category: 'volaille' | 'ovin' | 'bovin'): LivestockGuide[] => {
  return livestockGuides.filter(g => g.category === category);
};

export const getInvestmentEstimate = (guideId: string): number => {
  const guide = getGuideById(guideId);
  if (!guide) return 0;
  
  // Investissement initial + phases de démarrage
  const baseInvestment = guide.phases[0].budget || 0;
  const equipmentTotal = guide.equipment
    .filter(e => e.essential)
    .reduce((sum, e) => sum + e.price, 0);
  
  return baseInvestment + equipmentTotal;
};

export const getDailyFeedCost = (guideId: string, age: string): number => {
  const guide = getGuideById(guideId);
  if (!guide) return 0;
  
  const feed = guide.feeding.find(f => f.age === age);
  return feed?.costPerDay || 0;
};

export const getVaccinationSchedule = (guideId: string): { week: number; action: string; cost: number }[] => {
  const guide = getGuideById(guideId);
  if (!guide) return [];
  
  return guide.healthCalendar.map(h => ({
    week: h.week,
    action: h.action,
    cost: h.cost
  }));
};

export const getBestMarketPeriod = (guideId: string): string => {
  const guide = getGuideById(guideId);
  if (!guide) return '';
  
  const bestMarketing = guide.marketing.reduce((best, current) => {
    const bestPrice = parseInt(best.price.replace(/\D/g, ''));
    const currentPrice = parseInt(current.price.replace(/\D/g, ''));
    return currentPrice > bestPrice ? current : best;
  });
  
  return `${bestMarketing.bestPeriod} (${bestMarketing.price})`;
};

export const calculateROI = (
  guideId: string,
  quantity: number,
  salePrice: number,
  duration: number
): { totalInvestment: number; totalRevenue: number; netProfit: number; roi: string } => {
  const guide = getGuideById(guideId);
  if (!guide) return { totalInvestment: 0, totalRevenue: 0, netProfit: 0, roi: '0%' };
  
  // Investissement initial
  const initialInvestment = getInvestmentEstimate(guideId);
  
  // Coûts récurrents (alimentation)
  const avgDailyFeedCost = guide.feeding.reduce((sum, f) => sum + f.costPerDay, 0) / guide.feeding.length;
  const feedingCost = avgDailyFeedCost * duration * quantity;
  
  // Vaccins et soins
  const healthCost = guide.healthCalendar.reduce((sum, h) => sum + h.cost, 0) * (quantity / 10);
  
  const totalInvestment = initialInvestment + feedingCost + healthCost;
  const totalRevenue = salePrice * quantity;
  const netProfit = totalRevenue - totalInvestment;
  const roi = ((netProfit / totalInvestment) * 100).toFixed(1);
  
  return {
    totalInvestment,
    totalRevenue,
    netProfit,
    roi: `${roi}%`
  };
};
