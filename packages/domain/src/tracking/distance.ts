/**
 * Mesurer une distance à partir de points GPS, sans compter les
 * kilomètres que le GPS invente.
 *
 * C'est tout le problème du comptage automatique : un téléphone posé
 * immobile pendant vingt minutes dans un parking souterrain produit une
 * gerbe de positions à cinquante mètres les unes des autres, et une
 * somme naïve de segments transforme un arrêt en deux kilomètres. Trois
 * filtres, chacun contre une bêtise différente du capteur.
 */

/** Une position, telle que la rend l'API de géolocalisation de chaque plateforme. */
export interface GeoPoint {
  latitude: number;
  longitude: number;
  /** Rayon d'incertitude annoncé, en mètres. Absent = inconnu, donc accepté. */
  accuracyM?: number;
  /** Horodatage du relevé, en millisecondes depuis epoch. */
  timestamp: number;
}

/**
 * Au-delà, le point ne dit plus où on est mais dans quel quartier. Vingt
 * mètres est la précision d'un GPS à ciel ouvert, cinquante celle d'un
 * téléphone en ville entre deux immeubles ; plus loin, c'est le réseau
 * qui répond à la place du satellite.
 */
export const MAX_ACCURACY_M = 50;

/**
 * En dessous, on ne bouge pas : on dérive. Vingt mètres, c'est
 * exactement l'ordre de grandeur du bruit d'un GPS à l'arrêt, et c'est
 * moins que ce qu'un véhicule parcourt entre deux relevés dès qu'il
 * roule.
 */
export const MIN_STEP_KM = 0.02;

/**
 * Un saut plus rapide que ça n'est pas un déplacement, c'est le GPS qui
 * se rattrape après un tunnel. 300 km/h laisse passer l'autoroute et le
 * TGV (où l'intercom peut très bien être connecté), et écarte le point
 * qui téléporte de dix kilomètres en trois secondes.
 */
export const MAX_SPEED_KMH = 300;

const EARTH_RADIUS_KM = 6371.0088;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Distance orthodromique entre deux points, en kilomètres.
 *
 * La formule de haversine plutôt que Vincenty : à l'échelle d'un
 * segment de trajet, l'écart entre une Terre sphérique et l'ellipsoïde
 * réel se compte en mètres sur cent kilomètres, très loin derrière
 * l'incertitude du capteur lui-même.
 */
export function haversineKm(from: GeoPoint, to: GeoPoint): number {
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLon = toRadians(to.longitude - from.longitude);
  const fromLat = toRadians(from.latitude);
  const toLat = toRadians(to.latitude);

  const a =
    Math.sin(deltaLat / 2) ** 2 + Math.sin(deltaLon / 2) ** 2 * Math.cos(fromLat) * Math.cos(toLat);

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Pourquoi un segment n'a pas été compté — ce que les tests vérifient. */
export type SegmentRejection = 'accuracy' | 'jitter' | 'speed';

export type SegmentVerdict =
  { counted: true; km: number } | { counted: false; reason: SegmentRejection };

/**
 * Ce qu'il faut retenir du déplacement entre deux relevés.
 *
 * Un segment refusé pour cause de bruit (`jitter`) ne fait pas avancer
 * le point de référence — sinon vingt sauts de quinze mètres refusés un
 * par un finiraient quand même par déplacer l'origine de trois cents
 * mètres, ce qui est précisément la dérive qu'on voulait écarter. C'est
 * l'appelant (`trip-session.ts`) qui applique cette règle ; ici on ne
 * juge qu'un segment.
 */
export function measureSegment(from: GeoPoint, to: GeoPoint): SegmentVerdict {
  if (to.accuracyM != null && to.accuracyM > MAX_ACCURACY_M) {
    return { counted: false, reason: 'accuracy' };
  }

  const km = haversineKm(from, to);
  if (km < MIN_STEP_KM) return { counted: false, reason: 'jitter' };

  const hours = (to.timestamp - from.timestamp) / 3_600_000;
  // Un horodatage qui recule ou n'avance pas ne permet aucune vitesse :
  // deux relevés à la même milliseconde à dix kilomètres l'un de l'autre
  // sont un artefact, pas un déplacement.
  if (hours <= 0 || km / hours > MAX_SPEED_KMH) {
    return { counted: false, reason: 'speed' };
  }

  return { counted: true, km };
}
