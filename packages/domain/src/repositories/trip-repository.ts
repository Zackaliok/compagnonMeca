import type { NewTripInput, Trip, UpdateTripInput } from '../entities/trip';

/**
 * Les trajets mesurés.
 *
 * Deux lectures ciblées en plus des habituelles, parce que ce sont
 * celles que l'application fait au démarrage, avant d'afficher quoi que
 * ce soit : les trajets restés ouverts (un téléphone tué en route) et
 * ceux qui attendent une réponse. Les autres écrans se contentent de
 * `listAll`, une flotte personnelle n'en produisant pas de quoi
 * justifier de la pagination.
 */
export interface TripRepository {
  listAll(): Promise<Trip[]>;
  listByVehicle(vehicleId: string): Promise<Trip[]>;
  /** Les trajets `active`, tous appareils confondus. */
  listActive(): Promise<Trip[]>;
  /** Les trajets `pending` — ceux dont l'application doit demander le véhicule. */
  listPending(): Promise<Trip[]>;
  getById(id: string): Promise<Trip | null>;
  create(input: NewTripInput): Promise<Trip>;
  update(id: string, input: UpdateTripInput): Promise<Trip>;
  delete(id: string): Promise<void>;
  /**
   * Appelée à la suppression d'un véhicule. Supprime les trajets qui
   * lui étaient attribués ; ceux qui ne faisaient que le proposer parmi
   * leurs candidats restent, la question étant recalculée à
   * l'affichage contre la flotte réelle (voir `resolveCandidates`).
   */
  deleteByVehicle(vehicleId: string): Promise<void>;
  /** Vide la collection et réécrit ces trajets tels quels. Restauration uniquement. */
  replaceAll(trips: readonly Trip[]): Promise<void>;
}
