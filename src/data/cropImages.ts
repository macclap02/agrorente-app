import { resolveAssetUrl } from '../utils/assetsUrl';

/**
 * Map unifiée de toutes les images de spéculations (format WebP optimisé).
 * Compatible automatiquement avec Vercel (/assets/crops/*) et GitHub/jsDelivr via VITE_ASSETS_BASE_URL.
 */
const img = (file: string) => resolveAssetUrl(`/assets/crops/${encodeURIComponent(file)}`);

const cropImages: Record<string, string> = {
  // ── Céréales & Légumineuses ──
  riz: img('riz.webp'),
  mais: img('mais.webp'),
  sorgho: img('sorgho.webp'),
  mil: img('mil.webp'),
  fonio: img('fonio.webp'),
  soja: img('soja.webp'),
  niebe: img('niebe.webp'),
  arachide: img('Arachide-.png'),
  pois_angole: img('pois_angole.webp'),
  pois_chiche: img('pois chiche.jpg'),
  sesame: img('sesame.webp'),
  coton: img('coton.webp'),
  ble_tropical: img('mais.webp'),

  // ── Tubercules & Racines ──
  igname: img('igname.webp'),
  manioc: img('manioc.webp'),
  taro: img('taro.webp'),
  patate_douce_orange: img('patate-douce-orange.webp'),
  'patate-douce-orange': img('patate-douce-orange.webp'),
  pomme_de_terre: img('pomme_de_terre.webp'),
  pommeDeTerre: img('pomme_de_terre.webp'),
  patate_feuille: img('patate_feuille.webp'),
  feuille_manioc: img('manioc.webp'),

  // ── Fruits & Pérennes ──
  ananas: img('ananas.webp'),
  mangue: img('mangue.webp'),
  'mangue-contre-saison': img('mangue.webp'),
  banane: img('banane.webp'),
  banane_plantain: img('banane plantain.webp'),
  papaye_solo: img('papaye solo.jpg'),
  cacao: img('cacao.jpg'),
  cafe: img('cafe.jpg'),
  hevea: img('hevea.jpg'),
  avocat: img('avocat.webp'),
  fraise: img('fraise.webp'),
  raisin: img('raisin.webp'),
  pitaya: img('pitaya.webp'),
  passion_fruit: img('passion_fruit.webp'),
  anacarde: img('anacarde.webp'),
  anacarde_benin: img('anacarde.webp'),
  macadamia: img('anacarde.webp'),
  palmier_huile: img('anacarde.webp'),
  canne_sucre: img('mais.webp'),

  // ── Légumes & Maraîchage ──
  tomate: img('tomate.webp'),
  'tomate-contre-saison': img('tomate.webp'),
  oignon: img('oignon.webp'),
  'oignon-contre-saison': img('oignon.webp'),
  ail: img('ail.webp'),
  'ail-contre-saison': img('ail.webp'),
  gombo: img('gombo.webp'),
  piment: img('piment.webp'),
  melon_charentais: img('melon_charentais.webp'),
  pasteque: img('pasteque-.jpg'),
  aubergine_africaine: img('aubergine africaine.webp'),
  amarante: img('amarante.webp'),
  grande_morelle: img('grande_morelle.webp'),
  ndole: img('ndole.webp'),
  oseille_guinee: img('oseille_guinee.webp'),
  bobimbi: img('bobimbi.webp'),
  corete: img('ndole.webp'),

  // ── Épices & Aromatiques ──
  gingembre: img('gingembre.webp'),
  curcuma: img('curcuma.webp'),
  pebe: img('pebe.webp'),
  poivre_de_selim: img('poivre_de_selim.webp'),
  'poivre de selim': img('poivre_de_selim.webp'),
  poivredeguinee: img('poivredeguinee.webp'),
  'poivredeguinée': img('poivredeguinee.webp'),
  poivre_noir: img('poivre-noir.webp'),
  njansan: img('njansan.webp'),

  // ── Plantes à vertus / alternatives ──
  moringa: img('moringa.webp'),
  ricin: img('ricin.webp'),
  jatropha: img('ricin.webp'),
  jacynthe_deau: img('jacynthe_deau.webp'),
  mushrooms: img('mushrooms.webp'),
  champignon_paris: img('champignon_de_paris.webp'),
  spiruline: img('spiruline.webp'),
  apiculture: img('moringa.webp'),

  // ── Élevage - Volailles ──
  poulet: img('poulet_chair.webp'),
  poulet_chair: img('poulet_chair.webp'),
  poules_pondeuses: img('poules_pondeuses.jpg'),
  pintade: img('pintade.webp'),
  canard: img('canard.webp'),
  dinde: img('dinde.webp'),
  porciculture: img('porciculture.jpg'),
  cuniculture: img('cuniculture.jpg'),
  heliciculture: img('Héliciculture.jpg'),
  mouches_soldats_noires: img('mouches soldats noires.jpg'),

  // ── Élevage - Ruminants ──
  mouton: img('mouton.webp'),
  chevre: img('mouton.webp'),
  boeuf: img('boeuf.webp'),
  boeuf_de_boucherie: img('boeuf.webp'),
  veau_laitier: img('boeuf.webp'),

  // ── Pisciculture ──
  tilapia: img('tilapia.webp'),
  poisson_chat: img('poisson_chat.webp'),
};

export function getCropImageUrl(cropId: string): string {
  if (!cropId) return '/leaf.svg';
  return (
    cropImages[cropId] ??
    cropImages[cropId.toLowerCase()] ??
    cropImages[cropId.replace(/-/g, '_')] ??
    '/leaf.svg'
  );
}

export function hasCropImage(cropId: string): boolean {
  return cropId in cropImages || cropId.replace(/-/g, '_') in cropImages;
}

export const cropImageIds = Object.keys(cropImages);

export default cropImages;
