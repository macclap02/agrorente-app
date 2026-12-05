Vérifie la présence des tables suivantes dans Supabase :
- faostat_data (données officielles par culture/pays/année)
- land_crop_recommendations (recommandations par parcelle)

Les colonnes attendues sont celles du module livré (cf. migrations SQL précédentes).
Assure-toi que les politiques RLS autorisent l'utilisateur connecté à écrire/lire sur ces tables.
