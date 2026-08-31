import type { BluetoothDeviceLink } from '../entities/bluetooth-device-link';
import type { Trip, UpdateTripInput } from '../entities/trip';
import type { Vehicle } from '../entities/vehicle';
import { tripInputSchema } from '../schemas/trip.schema';

import { MIN_TRIP_KM, roundKm } from './trip-session';

/**
 * À qui revient un trajet.
 *
 * Toute la fonctionnalité tient dans cette question, et c'est la
 * réponse `ambiguous` qui en fait la difficulté : l'autoradio d'une
 * voiture ne désigne qu'elle, mais un intercom de moto suit son
 * propriétaire d'une machine à l'autre, et aucune information
 * supplémentaire ne permet de trancher depuis le téléphone. On demande
 * donc — mais seulement à l'arrivée, jamais au départ : personne ne
 * répond à une question posée pendant qu'il met son casque.
 */
export type TripAttribution =
  | { kind: 'resolved'; vehicleId: string }
  | { kind: 'ambiguous'; vehicleIds: string[] }
  /** L'appareil ne désigne aucun véhicule existant — la flotte entière est candidate. */
  | { kind: 'unknown' };

/**
 * Les candidats, filtrés par ce qui existe encore.
 *
 * Un appareil garde l'id d'un véhicule supprimé : la liaison est écrite
 * une fois et relue des mois plus tard. Croiser avec la flotte réelle
 * ici évite d'avoir à nettoyer les liaisons à chaque suppression, et
 * surtout évite de proposer à l'utilisateur un véhicule qu'il ne
 * possède plus.
 */
export function resolveCandidates(
  candidateVehicleIds: readonly string[],
  vehicles: readonly Vehicle[],
): Vehicle[] {
  const byId = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  return candidateVehicleIds
    .map((id) => byId.get(id))
    .filter((vehicle): vehicle is Vehicle => vehicle != null);
}

export function attributionFor(
  candidateVehicleIds: readonly string[],
  vehicles: readonly Vehicle[],
): TripAttribution {
  const candidates = resolveCandidates(candidateVehicleIds, vehicles);
  if (candidates.length === 0) return { kind: 'unknown' };
  if (candidates.length === 1) return { kind: 'resolved', vehicleId: candidates[0]!.id };
  return { kind: 'ambiguous', vehicleIds: candidates.map((vehicle) => vehicle.id) };
}

/**
 * Les véhicules qu'un appareil peut désigner, dans l'ordre de la flotte.
 * `null` pour un appareil inconnu, ce qui n'est pas la même chose qu'un
 * appareil connu sans véhicule.
 */
export function linkedVehicles(
  link: BluetoothDeviceLink | null,
  vehicles: readonly Vehicle[],
): Vehicle[] {
  if (!link) return [];
  return resolveCandidates(link.vehicleIds, vehicles);
}

export interface CloseTripInput {
  /** La liaison telle qu'elle est **maintenant** : c'est elle qui décide des candidats. */
  link: BluetoothDeviceLink | null;
  vehicles: readonly Vehicle[];
  /** La distance mesurée pendant la session, si elle diffère de celle déjà écrite. */
  distanceKm?: number;
  now?: Date;
}

/**
 * Ferme un trajet à la déconnexion, et décide de ce qu'il devient.
 *
 * L'attribution est calculée à la fermeture, pas à l'ouverture : entre
 * les deux, l'utilisateur a pu lier une deuxième moto à son intercom,
 * ou en délier une. Ce qu'il a sous les yeux en arrivant, c'est l'état
 * d'aujourd'hui.
 *
 * Un trajet trop court est écarté sans rien demander — voir
 * `MIN_TRIP_KM`. Il reste visible dans l'historique, parce qu'un trajet
 * qui disparaît est un trajet dont on se demande où il est passé.
 */
export function closeTrip(
  trip: Trip,
  { link, vehicles, distanceKm, now = new Date() }: CloseTripInput,
): UpdateTripInput {
  const distance = roundKm(distanceKm ?? trip.distanceKm);
  const base: UpdateTripInput = {
    ...toInput(trip),
    distanceKm: distance,
    endedAt: now.toISOString(),
  };

  if (distance < MIN_TRIP_KM) {
    return { ...base, status: 'discarded', vehicleId: null };
  }

  const candidateVehicleIds = link
    ? resolveCandidates(link.vehicleIds, vehicles).map((v) => v.id)
    : [];
  const attribution = attributionFor(candidateVehicleIds, vehicles);

  if (attribution.kind === 'resolved') {
    return {
      ...base,
      candidateVehicleIds,
      status: 'attributed',
      vehicleId: attribution.vehicleId,
      attributedAt: now.toISOString(),
    };
  }

  // `unknown` compris : l'appareil a été délié en route, mais les
  // kilomètres ont bien été parcourus. On les garde et on demande, la
  // flotte entière servant alors de liste de choix.
  return { ...base, candidateVehicleIds, status: 'pending', vehicleId: null };
}

/** Le choix de l'utilisateur, quand l'application a dû demander. */
export function attributeTrip(
  trip: Trip,
  vehicleId: string,
  now: Date = new Date(),
): UpdateTripInput {
  return {
    ...toInput(trip),
    vehicleId,
    status: 'attributed',
    attributedAt: now.toISOString(),
  };
}

/** « Ce n'était pas moi qui conduisais. » */
export function discardTrip(trip: Trip): UpdateTripInput {
  return { ...toInput(trip), vehicleId: null, status: 'discarded' };
}

/**
 * Un trajet déjà porté au compteur ne se réattribue plus.
 *
 * Le corriger voudrait dire retirer les kilomètres au premier véhicule,
 * or un compteur ne descend pas (voir `checkMileageReading`) : on
 * laisserait une fiche fausse derrière soi pour en réparer une autre.
 * L'utilisateur corrige le compteur des deux véhicules à la main, ce
 * que l'écran des trajets lui dit explicitement.
 */
export function canReattribute(trip: Trip): boolean {
  return trip.appliedMileage == null;
}

/**
 * Les champs éditables d'un trajet, sans son id ni ses horodatages
 * système. Passé par le schéma plutôt que par un `...rest`, comme
 * `withMileage` : c'est lui qui sait lesquels des champs de `Trip` sont
 * éditables, et il continuera de le savoir le jour où il en gagne un.
 */
function toInput(trip: Trip): UpdateTripInput {
  return tripInputSchema.parse(trip);
}
