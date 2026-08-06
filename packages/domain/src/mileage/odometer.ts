import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { Vehicle } from '../entities/vehicle';
import type { VehicleType } from '../entities/vehicle-type';
import { daysBetween, formatIsoDate, isoDateOf, todayIsoDate, type IsoDate } from '../logic/date';
import { formatMileage } from '../logic/format';
import { estimateDailyMileage, projectedMileageOn } from '../maintenance/usage-rate';
import { vehicleInputSchema, type VehicleInput } from '../schemas/vehicle.schema';

/**
 * Relever le compteur — mettre à jour le kilométrage d'un véhicule sans
 * repasser par tout le formulaire.
 *
 * L'application ne garde pas d'historique de relevés : le compteur vit sur
 * la fiche, et `updatedAt` date le relevé (c'est déjà ce que lit
 * `estimateDailyMileage`). Un relevé est donc une édition de la fiche comme
 * une autre — ce module fournit ce qu'il faut autour : le plancher à
 * respecter, l'estimation à proposer, et les erreurs à afficher.
 */

/** Un chiffre de compteur connu, et d'où il vient. */
export interface OdometerReading {
  km: number;
  date: IsoDate;
  /** `fiche` = saisi sur le véhicule, `entretien` = relevé sur un entretien. */
  source: 'fiche' | 'entretien';
}

export interface MileageSuggestion {
  /** Ce que le compteur affiche probablement aujourd'hui. */
  km: number;
  kmPerDay: number;
  /** Jours écoulés depuis le dernier relevé connu. */
  sinceDays: number;
}

export type MileageIssueLevel = 'error' | 'warning';

export interface MileageIssue {
  level: MileageIssueLevel;
  message: string;
}

/** Au-delà, ce n'est plus un compteur, c'est une faute de frappe. */
const MAX_MILEAGE = 2_000_000;

/**
 * Un compteur ne prend pas 800 km par jour de moyenne. Le seuil est
 * volontairement plus haut que la borne de `usage-rate` (500 km/j, qui
 * sert à refuser une tendance) : ici il ne s'agit pas d'écarter une
 * estimation mais d'attraper le chiffre en trop — 32 000 tapé 320 000.
 */
const IMPLAUSIBLE_KM_PER_DAY = 800;

/**
 * Le dernier chiffre de compteur dont l'application peut répondre : celui
 * de la fiche, ou celui d'un entretien s'il est plus élevé.
 *
 * Le plus élevé, pas le plus récent : c'est le plancher qu'un nouveau
 * relevé doit dépasser, et un compteur ne descend pas. Un entretien saisi
 * avec un zéro de trop bloque donc les relevés suivants — le message dit
 * d'où vient le chiffre, ce qui est précisément ce qu'il faut savoir pour
 * aller le corriger.
 */
export function lastKnownMileage(
  vehicle: Vehicle,
  records: readonly MaintenanceRecord[] = [],
): OdometerReading {
  const readings: OdometerReading[] = [
    { km: vehicle.currentMileage, date: isoDateOf(vehicle.updatedAt), source: 'fiche' },
    ...records.map((record): OdometerReading => ({
      km: record.mileageAtService,
      date: record.date,
      source: 'entretien',
    })),
  ];

  return readings.reduce((highest, reading) =>
    reading.km > highest.km || (reading.km === highest.km && reading.date > highest.date)
      ? reading
      : highest,
  );
}

/**
 * Ce que le compteur affiche probablement aujourd'hui, à proposer d'un
 * geste plutôt qu'à faire taper.
 *
 * Uniquement quand la vitesse est mesurée sur l'historique de
 * l'utilisateur : la moyenne française par type de véhicule suffit à
 * placer un jalon dans la bonne saison, elle ne suffit pas à écrire un
 * chiffre que la fiche présentera ensuite comme un relevé. `null` aussi
 * quand la projection ne dirait rien de plus que ce qui est déjà connu.
 */
export function suggestMileageToday(
  vehicle: Vehicle,
  records: readonly MaintenanceRecord[] = [],
  today: IsoDate = todayIsoDate(),
): MileageSuggestion | null {
  const estimate = estimateDailyMileage(vehicle, records);
  if (estimate.source !== 'history') return null;

  const last = lastKnownMileage(vehicle, records);
  const km = Math.round(projectedMileageOn(vehicle, today, estimate.kmPerDay) / 10) * 10;
  if (km <= last.km + 10) return null;

  return {
    km,
    kmPerDay: estimate.kmPerDay,
    sinceDays: Math.max(0, daysBetween(last.date, today)),
  };
}

/**
 * Ce qui cloche dans un relevé saisi, s'il y a lieu. Une `error` interdit
 * l'enregistrement, une `warning` demande seulement à relire avant de
 * valider.
 */
export function checkMileageReading(
  km: number | undefined,
  last: OdometerReading,
  today: IsoDate = todayIsoDate(),
): MileageIssue | null {
  if (km == null || Number.isNaN(km)) {
    return { level: 'error', message: 'Entrez un kilométrage.' };
  }
  if (km < 0) {
    return { level: 'error', message: 'Le kilométrage doit être positif ou nul.' };
  }
  if (km > MAX_MILEAGE) {
    return { level: 'error', message: 'Ce kilométrage semble hors de proportion.' };
  }
  if (km < last.km) {
    return {
      level: 'error',
      message:
        last.source === 'entretien'
          ? `Un entretien du ${formatIsoDate(last.date)} relève déjà ${formatMileage(last.km)}.`
          : `La fiche est déjà à ${formatMileage(last.km)} (${formatIsoDate(last.date)}).`,
    };
  }

  const days = Math.max(1, daysBetween(last.date, today));
  if ((km - last.km) / days > IMPLAUSIBLE_KM_PER_DAY) {
    return {
      level: 'warning',
      message: `+${formatMileage(km - last.km)} depuis le ${formatIsoDate(last.date)} : relisez avant d'enregistrer.`,
    };
  }

  return null;
}

/**
 * Les incréments proposés à côté du champ, par ce qu'un véhicule de ce
 * type fait entre deux relevés. Ce sont eux qui font la différence entre
 * « éditer une fiche » et « relever un compteur en trois secondes ».
 */
export function mileageSteps(type: VehicleType): readonly number[] {
  switch (type) {
    case 'car':
      return [100, 500, 1000];
    case 'bicycle':
      return [10, 50, 100];
    default:
      return [50, 200, 500];
  }
}

/**
 * La fiche telle quelle, compteur mis à jour — `VehicleRepository.update`
 * prend l'ensemble des champs éditables, pas un patch (voir
 * `UpdateVehicleInput`).
 *
 * Passé par le schéma plutôt que par un `...rest` : c'est lui qui sait
 * lesquels des champs de `Vehicle` sont éditables, et il continuera de le
 * savoir le jour où la fiche en gagne un de plus.
 */
export function withMileage(vehicle: Vehicle, currentMileage: number): VehicleInput {
  return vehicleInputSchema.parse({ ...vehicle, currentMileage });
}
