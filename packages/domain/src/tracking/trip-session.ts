import type { NewTripInput } from '../entities/trip';

import { measureSegment, type GeoPoint, type SegmentRejection } from './distance';

/**
 * Un trajet en train de se faire.
 *
 * Volontairement une valeur immuable et non un objet vivant : c'est la
 * partie de la fonctionnalité qui tourne en tâche de fond, sur un
 * téléphone qui peut endormir l'application entre deux positions, et
 * une valeur se relit, se compare et se teste sans démarrer de GPS.
 * Toute la mécanique du comptage tient ici, en trois fonctions pures ;
 * les applications ne fournissent que les événements.
 */
export interface TripSession {
  deviceAddress: string;
  deviceName?: string;
  /** L'instant de la connexion Bluetooth, ISO 8601. */
  startedAt: string;
  distanceKm: number;
  /**
   * Le point depuis lequel se mesure le prochain segment. Il n'avance
   * que sur un segment compté : un relevé écarté pour bruit ne doit pas
   * déplacer l'origine, sinon la dérive qu'on refuse au détail se
   * reconstitue au fil des relevés.
   */
  anchor: GeoPoint | null;
  /** Combien de segments ont réellement compté, et pourquoi les autres ont sauté. */
  countedSegments: number;
  rejectedSegments: Readonly<Record<SegmentRejection, number>>;
}

export interface StartTripSessionInput {
  deviceAddress: string;
  deviceName?: string;
  now?: Date;
}

export function startTripSession({
  deviceAddress,
  deviceName,
  now = new Date(),
}: StartTripSessionInput): TripSession {
  return {
    deviceAddress,
    deviceName,
    startedAt: now.toISOString(),
    distanceKm: 0,
    anchor: null,
    countedSegments: 0,
    rejectedSegments: { accuracy: 0, jitter: 0, speed: 0 },
  };
}

/**
 * Prend en compte une position, et rend la session telle qu'elle est
 * ensuite.
 *
 * Le tout premier point sert d'origine sans rien compter — on ne sait
 * pas d'où on vient. Un point trop imprécis n'est pas même retenu comme
 * origine : partir d'un point faux, c'est se donner une fausse distance
 * au relevé suivant.
 */
export function recordPosition(session: TripSession, point: GeoPoint): TripSession {
  if (session.anchor === null) {
    const usable = point.accuracyM == null || point.accuracyM <= ACCEPTABLE_ANCHOR_ACCURACY_M;
    return usable
      ? { ...session, anchor: point }
      : { ...session, rejectedSegments: increment(session.rejectedSegments, 'accuracy') };
  }

  const verdict = measureSegment(session.anchor, point);
  if (!verdict.counted) {
    // L'origine ne bouge pas, y compris après un saut invraisemblable :
    // le temps continuant d'avancer, le relevé suivant finira par être
    // compatible avec une vitesse plausible et le comptage repart tout
    // seul — sans jamais avoir accepté le saut lui-même.
    return { ...session, rejectedSegments: increment(session.rejectedSegments, verdict.reason) };
  }

  return {
    ...session,
    distanceKm: session.distanceKm + verdict.km,
    anchor: point,
    countedSegments: session.countedSegments + 1,
  };
}

/**
 * Le même seuil que pour un segment : un premier point à cinq cents
 * mètres près ferait démarrer le trajet d'ailleurs.
 */
const ACCEPTABLE_ANCHOR_ACCURACY_M = 50;

function increment(
  counters: Readonly<Record<SegmentRejection, number>>,
  reason: SegmentRejection,
): Record<SegmentRejection, number> {
  return { ...counters, [reason]: counters[reason] + 1 };
}

/**
 * En dessous, ce n'est pas un trajet : c'est une connexion faite en
 * sortant la moto du garage, ou l'autoradio qui s'allume pendant qu'on
 * cherche ses gants. Un demi-kilomètre laisse passer le tour du pâté de
 * maisons et écarte le bruit.
 */
export const MIN_TRIP_KM = 0.5;

/**
 * Ce qu'il faut écrire pour ouvrir le trajet en base dès la connexion.
 *
 * Le trajet est enregistré `active` tout de suite, avant d'avoir
 * parcouru le moindre mètre, parce qu'un téléphone tué par le système
 * en route ne préviendra personne : au prochain lancement, un trajet
 * `active` d'hier est ce qui permet de savoir qu'il s'est passé quelque
 * chose plutôt que de l'avoir perdu.
 */
export function tripFromSession(
  session: TripSession,
  candidateVehicleIds: readonly string[],
): NewTripInput {
  return {
    deviceAddress: session.deviceAddress,
    deviceName: session.deviceName,
    vehicleId: null,
    candidateVehicleIds: [...candidateVehicleIds],
    startedAt: session.startedAt,
    distanceKm: roundKm(session.distanceKm),
    status: 'active',
    source: 'bluetooth',
  };
}

/**
 * Dix mètres près. La mesure ne vaut pas mieux que ça, et un
 * `12.34567890123 km` en base donne à croire à une précision qui
 * n'existe pas.
 */
export function roundKm(km: number): number {
  return Math.round(km * 100) / 100;
}
