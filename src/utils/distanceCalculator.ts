/**
 * Calcule la distance entre deux points géographiques en utilisant la formule de Haversine
 * @param lat1 Latitude du point 1
 * @param lon1 Longitude du point 1
 * @param lat2 Latitude du point 2
 * @param lon2 Longitude du point 2
 * @returns Distance en kilomètres
 */
export function calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
): number {
    const R = 6371; // Rayon de la Terre en km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return Math.round(distance);
}

function toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
}

/**
 * Formate la distance pour l'affichage
 * @param distanceKm Distance en kilomètres
 * @returns Texte formaté (ex: "45 km" ou "< 1 km")
 */
export function formatDistance(distanceKm: number): string {
    if (distanceKm < 1) {
        return '< 1 km';
    }
    if (distanceKm < 10) {
        return `${distanceKm.toFixed(1)} km`;
    }
    return `${Math.round(distanceKm)} km`;
}

/**
 * Détermine le badge de proximité
 * @param distanceKm Distance en kilomètres
 * @param sameCountry Si l'organisation est dans le même pays
 * @returns Type de badge à afficher
 */
export function getProximityBadge(
    distanceKm: number | null,
    sameCountry: boolean
): 'local' | 'regional' | 'international' {
    if (distanceKm === null) {
        return sameCountry ? 'local' : 'international';
    }

    if (distanceKm < 100) return 'local';
    if (distanceKm < 1000 && sameCountry) return 'local';
    if (sameCountry) return 'regional';
    return 'international';
}
