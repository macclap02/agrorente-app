# Hébergement des Images sur GitHub

Ce document explique comment configurer l'application pour héberger les images sur GitHub au lieu du stockage local.

## Pourquoi GitHub ?

- **Espace de stockage** : Git offre un stockage illimité pour les fichiers versionnés
- **Facilité de mise à jour** : Pas besoin de redéployer l'application pour changer une image
- **Gestion de versions** : Historique complet des modifications d'images
- **Performance** : GitHub Raw URLs sont servis via CDN (CloudFlare)
- **Coût** : Gratuit pour les repos publics

## Architecture du Système d'Images

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Application   │────▶│  imageService.ts │────▶│  imageConfig.ts │
│                 │     │  (logique URL)   │     │ (configuration) │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                              │                           │
                              ▼                           ▼
                        ┌──────────────┐        ┌──────────────┐
                        │   LOCAL      │        │   GITHUB     │
                        │ /assets/crops│        │ raw.githubusercontent.com
                        └──────────────┘        └──────────────┘
```

## Configuration

### Étape 1 : Créer un Repo GitHub pour les Images

1. Créez un nouveau repository sur GitHub (ex: `agrorente-images`)
2. Rendez-le **public** (pour accès gratuit)
3. Créez un dossier `crops` à la racine
4. Copiez-y toutes vos images (même noms que dans `/public/assets/crops/`)

```
agrorente-images/
├── crops/
│   ├── ananas.jpg
│   ├── fraise.jpg
│   ├── gingembre.webp
│   ├── poulet.jpg
│   └── ...
└── README.md
```

### Étape 2 : Obtenir l'URL Raw

L'URL raw GitHub suit ce pattern :

```
https://raw.githubusercontent.com/[USERNAME]/[REPO]/[BRANCH]/[CHEMIN]
```

Exemple :

```
https://raw.githubusercontent.com/votre-username/agrorente-images/main/crops/ananas.jpg
```

### Étape 3 : Modifier la Configuration

Ouvrez `src/data/imageConfig.ts` et modifiez :

```typescript
export const imageConfig: ImageConfig = {
  // Changez 'local' en 'github'
  source: 'github',
  
  github: {
    // Remplacez par votre URL
    baseUrl: 'https://raw.githubusercontent.com/votre-username/agrorente-images/main',
    branch: 'main',
    imagesPath: 'crops',
  },
  
  local: {
    basePath: '/assets/crops',
  },
};
```

### Étape 4 : Redémarrer l'Application

```bash
npm run dev
```

Vos images seront maintenant chargées depuis GitHub !

## Commandes Utilitaires

### Vérifier la Configuration Actuelle

Dans la console du navigateur :

```javascript
import { logImageConfig } from './src/services/imageService';
logImageConfig();
```

### Basculer Dynamiquement (Debug)

```javascript
import { setImageSource } from './src/data/imageConfig';

// Passer en mode GitHub
setImageSource('github');

// Revenir en local
setImageSource('local');
```

## Gestion des Formats

Les formats supportés sont définis dans `cropImages.ts` :

```typescript
const cropExtensions: Record<string, string> = {
  gingembre: 'webp',
  ricin: 'webp',
  coton: 'webp',
  jacynthe_deau: 'webp',
  mil: 'webp',
  anacarde: 'webp',
  tomate: 'png',
  // Le reste est en jpg par défaut
};
```

Assurez-vous que les mêmes extensions sont utilisées sur GitHub.

## Workflow Recommandé

### 1. Développement Local

```typescript
// imageConfig.ts
source: 'local'  // Utilise /public/assets/crops/
```

Testez avec vos images locales.

### 2. Mise à jour des Images

```bash
# Ajouter une nouvelle image
cp nouvelle-culture.jpg public/assets/crops/

# Commit et push sur GitHub (si en mode GitHub)
git add crops/nouvelle-culture.jpg
git commit -m "Ajout image nouvelle culture"
git push origin main
```

### 3. Production

```typescript
// imageConfig.ts
source: 'github'  // Utilise GitHub
```

## Fallback Automatique

Le système supporte un fallback automatique vers les images locales si GitHub n'est pas disponible :

```typescript
import { getCropImageWithFallback } from './src/services/imageService';

const imageUrl = await getCropImageWithFallback('ananas');
// Essaye d'abord GitHub, sinon retourne l'URL locale
```

## API du Système d'Images

### Fonctions Disponibles

```typescript
// Récupérer l'URL d'une image
getCropImage(cropId: string): string
getCropImageUrl(cropId: string, extension?: string): string

// Vérifier si une culture a une image
hasCropImage(cropId: string): boolean

// Configuration
isGitHubSource(): boolean
isLocalSource(): boolean
setImageSource(source: 'local' | 'github'): void
buildImageUrl(filename: string): string
```

### Exemple d'Utilisation dans un Composant

```typescript
import { getCropImage } from '../services/imageService';

function CropCard({ crop }) {
  return (
    <img 
      src={getCropImage(crop.id)} 
      alt={crop.name}
      onError={(e) => {
        // Fallback vers placeholder si l'image ne charge pas
        e.currentTarget.src = '/assets/placeholder-crop.jpg';
      }}
    />
  );
}
```

## Limites de GitHub

- **Taille de repo** : 5GB maximum (dépassement = warning)
- **Taille de fichier** : 100MB maximum par fichier
- **Bande passante** : 100GB/mois pour les repos publics (très généreux)
- **Rate limiting** : 5000 requêtes/heure par IP (transparent pour une app web)

Pour un usage intensif, envisagez :
- Cloudinary (optimisation auto)
- AWS S3 + CloudFront
- Imgur (gratuit mais sans contrôle)

## Dépannage

### Images ne chargent pas depuis GitHub

1. Vérifiez que le repo est **public**
2. Vérifiez l'URL dans la console navigateur
3. Testez l'URL directement dans le navigateur
4. Vérifiez les CORS (normalement pas de problème avec raw.githubusercontent.com)

### Erreur 404

- Vérifiez le nom du fichier (sensible à la casse)
- Vérifiez l'extension (doit correspondre à cropExtensions)
- Vérifiez le chemin (imagesPath dans config)

### Images lentes

- GitHub utilise CloudFlare, normalement rapide
- Si trop lent, envisagez un CDN dédié comme Cloudinary

## Conclusion

Le système est conçu pour être **flexible** :
- Un seul changement de `source: 'local'` à `source: 'github'` suffit
- Les extensions sont gérées automatiquement
- Le code existant continue de fonctionner sans modification
- Possibilité de fallback en cas d'indisponibilité

Pour toute question, vérifiez la console du navigateur pour les logs du `[ImageService]`.
