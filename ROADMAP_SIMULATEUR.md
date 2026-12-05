# Feuille de Route : Évolution du Simulateur Agrorente Africa

## 1. Vue d'ensemble
L'objectif est de scinder l'expérience utilisateur en deux simulateurs distincts pour mieux valoriser l'offre Premium tout en apportant une valeur immédiate via une version Gratuite.

---

## 2. Simulateur Gratuit (Le "Teaser" Intelligent)

### Expérience Utilisateur
*   **Entrée** : Interface carte (Google Maps/Mapbox/Leaflet) où l'utilisateur place un point.
    *   *Action* : "Sélectionnez votre terrain".
    *   *Input additionnel* : Une seule culture souhaitée (ex: "Je veux faire du Maïs").
*   **Traitement (Invisible)** :
    *   Récupération des coordonnées (Lat/Lon).
    *   Interrogation API `isdasoil` (simulée ou réelle) pour obtenir : pH, Carbone organique, N/P/K.
    *   Comparaison rapide avec les exigences de la culture demandée.
*   **Sortie (Résultat Concis)** :
    *   Feu bicolore : "Favorable" ou "Risqué".
    *   Données affichées : Pluviométrie estimée (basique), Type de sol général (ex: "Sol sableux").
    *   **Limitation** : Ne donne pas les détails précis (taux exacts de nutriments).
    *   **Call-to-Action** : "Pour une analyse détaillée des nutriments (Azote, Phosphore...) et une liste complète des cultures alternatives, passez au Premium."

### Tâches Techniques
1.  Intégrer une librairie de carte (ex: `react-leaflet`) pour la sélection GPS visuelle.
2.  Créer un service `SoilAnalysisService` qui prend (Lat, Lon) et retourne des données agronomiques (mockées pour le moment ou connectées à isdasoil).
3.  Design de la page de résultat "Freemium" avec blocs floutés/verrouillés.

---

## 3. Simulateur Premium (L'Audit Agronomique & Financier Complet)

### Expérience Utilisateur
*   **Entrée** :
    *   GPS (via carte ou import).
    *   Formulaire d'affinage poussé :
        *   Historique des cultures précédentes (rotation).
        *   Méthode d'irrigation envisagée.
        *   Budget disponible.
        *   Main d'œuvre disponible.
*   **Traitement (Audit Avancé)** :
    *   **Analyse Sol (isdasoil)** : pH, CEC, Texture, Profondeur, N, P, K.
    *   **Analyse Marché (APIs)** : World Bank (tendances macro), AfDB (prix régionaux), PAFO.
    *   **Algorithme de Matrice de Culture** : Croise les données sol avec une base de données de 50+ cultures pour trouver le "Perfect Match".
*   **Sortie (Rapport Exhaustif)** :
    *   **Audit de Sol Complet** : Graphiques radars des nutriments.
    *   **Recommandations de Cultures** :
        *   Liste exhaustive des cultures "Optimales" (Top 5).
        *   Liste des cultures "Possibles avec amendements".
        *   Liste des cultures "Non Recommandées" (avec explications, ex: "Sol trop acide pour le Cacao").
    *   **Projection Financière** : coût détaillé, ROI, marge nette.

### Tâches Techniques
1.  Développer `AdvancedSimulationForm` avec étapes multiples.
2.  Étendre le moteur de calcul pour inclure les références API externes.
3.  Créer des vues de données complexes : Tableaux comparatifs, Graphiques de fertilité.

---

## 4. Architecture des Données & APIs

### Intégration iSDAsoil (Open Data)
*   Endpoint : `https://api.isda-africa.com/v1/attributes` (Nécessite Lat/Lon).
*   Données clés à extraire :
    *   `ph_h2o` (Acidité).
    *   `org_c` (Carbone Organique).
    *   `n_tot` (Azote Total).
    *   `p_extract` (Phosphore assimilable).
    *   `k_extract` (Potassium).
    *   `texture_class` (Classe texturale).

### Autres Sources (Conceptualisation)
*   **World Bank** : Indices de prix des commodités agricoles.
*   **FIDA/PAFO** : Rapports pdf/text (à ingérer manuellement ou via scraping pour les alertes sanitaires).

---

## 5. Étapes de Mise en Œuvre (Priorités)

1.  **Phase 1 : Refonte UI "Split"**
    *   Créer une page d'atterrissage du simulateur qui propose "Simulation Rapide" vs "Audit Expert".
2.  **Phase 2 : Le composant Carte (Map Picker)**
    *   Permettre à l'utilisateur de cliquer sur une carte pour remplir automatiquement le champ GPS.
3.  **Phase 3 : Connexion isdasoil (Service)**
    *   Implémenter la logique de requête vers isdasoil sur le backend (ou via fonction edge) pour protéger les clés si besoin, ou directement en client si open.
4.  **Phase 4 : Algorithme de Recommandation**
    *   Coder la logique : `Si pH < 5.5 ALORS Cacao = "Non recommandé"`.

## 6. Prochaine Action Immédiate
*   Créer la page de choix (Free vs Premium).
*   Implémenter le sélecteur de carte pour le simulateur gratuit.
