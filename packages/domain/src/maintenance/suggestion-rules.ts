import type { VehicleType } from '../entities/vehicle-type';

/**
 * One recurring intervention, with the interval after which it comes back
 * around. Whichever of the two terms falls first wins — the usual "tous
 * les X km ou Y mois, au premier des deux termes" of a service schedule.
 */
export interface MaintenanceRule {
  /**
   * Stable technical key, unique within a vehicle type. Stored on the
   * milestones this rule produces, so renaming `label` is free but
   * renaming a key orphans everything already in the user's database.
   */
  key: string;
  /** What the milestone is called on screen. */
  label: string;
  intervalKm?: number;
  intervalMonths?: number;
  /**
   * Matched against the title of past maintenance records to work out when
   * this intervention was last done (accents and case are ignored — see
   * `matchesRule`). They have to be specific: a bare "frein" would make a
   * brake-fluid bleed count as a pad change.
   */
  keywords: readonly string[];
  /** One line of context shown next to the milestone. */
  advice?: string;
}

/**
 * Generic intervals, not a manufacturer's service book: the app has no
 * idea which engine is in front of it. They're the starting point that
 * makes the first suggestions plausible — every milestone is an estimate
 * the user can validate, push back or dismiss, and one real maintenance
 * record beats the whole table (the next projection is anchored on it).
 */
const carRules: readonly MaintenanceRule[] = [
  {
    key: 'oil-change',
    label: 'Vidange + filtre à huile',
    intervalKm: 15000,
    intervalMonths: 12,
    keywords: ['vidange', 'huile moteur', 'filtre a huile'],
    advice: "L'huile vieillit aussi à l'arrêt : le délai compte autant que le kilométrage.",
  },
  {
    key: 'air-filter',
    label: 'Filtre à air',
    intervalKm: 30000,
    intervalMonths: 24,
    keywords: ['filtre a air'],
  },
  {
    key: 'cabin-filter',
    label: "Filtre d'habitacle",
    intervalKm: 20000,
    intervalMonths: 12,
    keywords: ['habitacle', 'pollen'],
  },
  {
    key: 'brake-pads',
    label: 'Plaquettes de frein',
    intervalKm: 30000,
    intervalMonths: 36,
    keywords: ['plaquette', 'disque de frein'],
    advice: 'À contrôler plus tôt en conduite urbaine ou en montagne.',
  },
  {
    key: 'brake-fluid',
    label: 'Liquide de frein',
    intervalMonths: 24,
    keywords: ['liquide de frein', 'purge des freins', 'purge frein'],
    advice: 'Le liquide absorbe l’humidité avec le temps, indépendamment des kilomètres.',
  },
  {
    key: 'coolant',
    label: 'Liquide de refroidissement',
    intervalKm: 60000,
    intervalMonths: 48,
    keywords: ['refroidissement', 'antigel', 'liquide de refroidissement'],
  },
  {
    key: 'spark-plugs',
    label: 'Bougies',
    intervalKm: 40000,
    intervalMonths: 48,
    keywords: ['bougie'],
  },
  {
    key: 'timing-belt',
    label: 'Courroie de distribution',
    intervalKm: 120000,
    intervalMonths: 120,
    keywords: ['distribution', 'courroie'],
    advice: 'Intervalle très variable selon le moteur — vérifiez le carnet constructeur.',
  },
  {
    key: 'tyres',
    label: 'Pneus',
    intervalKm: 40000,
    intervalMonths: 60,
    keywords: ['pneu', 'pneumatique', 'train de pneus'],
  },
  {
    key: 'battery',
    label: 'Batterie',
    intervalMonths: 48,
    keywords: ['batterie'],
  },
  {
    key: 'technical-inspection',
    label: 'Contrôle technique',
    intervalMonths: 24,
    keywords: ['controle technique'],
    advice: 'Tous les 2 ans en France, à partir de 4 ans.',
  },
];

const motorcycleRules: readonly MaintenanceRule[] = [
  {
    key: 'chain-care',
    label: 'Nettoyage + graissage de chaîne',
    intervalKm: 1000,
    intervalMonths: 2,
    keywords: ['graissage', 'graissage de chaine', 'entretien chaine', 'nettoyage chaine'],
    advice: 'Plus souvent par temps de pluie.',
  },
  {
    key: 'oil-change',
    label: 'Vidange + filtre à huile',
    intervalKm: 6000,
    intervalMonths: 12,
    keywords: ['vidange', 'huile moteur', 'filtre a huile'],
  },
  {
    key: 'air-filter',
    label: 'Filtre à air',
    intervalKm: 12000,
    intervalMonths: 24,
    keywords: ['filtre a air'],
  },
  {
    key: 'brake-pads',
    label: 'Plaquettes de frein',
    intervalKm: 15000,
    intervalMonths: 24,
    keywords: ['plaquette', 'disque de frein'],
  },
  {
    key: 'brake-fluid',
    label: 'Liquide de frein',
    intervalMonths: 24,
    keywords: ['liquide de frein', 'purge des freins', 'purge frein'],
  },
  {
    key: 'spark-plugs',
    label: 'Bougies',
    intervalKm: 12000,
    intervalMonths: 24,
    keywords: ['bougie'],
  },
  {
    key: 'coolant',
    label: 'Liquide de refroidissement',
    intervalMonths: 24,
    keywords: ['refroidissement', 'antigel', 'liquide de refroidissement'],
  },
  {
    key: 'valve-clearance',
    label: 'Contrôle du jeu aux soupapes',
    intervalKm: 24000,
    keywords: ['soupape', 'jeu aux soupapes', 'culbuteur'],
    advice: 'Intervalle typique d’un twin ; à confirmer sur la revue technique du modèle.',
  },
  {
    key: 'chain-kit',
    label: 'Kit chaîne (chaîne + couronne + pignon)',
    intervalKm: 25000,
    keywords: ['kit chaine', 'couronne', 'pignon'],
  },
  {
    key: 'tyres',
    label: 'Pneus',
    intervalKm: 15000,
    intervalMonths: 60,
    keywords: ['pneu', 'pneumatique', 'train de pneus'],
    advice: 'La gomme durcit avec l’âge, même peu roulée.',
  },
  {
    key: 'fork-oil',
    label: 'Huile de fourche',
    intervalKm: 30000,
    intervalMonths: 48,
    keywords: ['fourche', 'huile de fourche'],
  },
  {
    key: 'battery',
    label: 'Batterie',
    intervalMonths: 48,
    keywords: ['batterie'],
  },
  {
    key: 'technical-inspection',
    label: 'Contrôle technique',
    intervalMonths: 24,
    keywords: ['controle technique'],
    advice: 'Obligatoire pour les deux-roues motorisés depuis 2024.',
  },
];

const bicycleRules: readonly MaintenanceRule[] = [
  {
    key: 'chain-care',
    label: 'Nettoyage + lubrification de la transmission',
    intervalKm: 300,
    intervalMonths: 2,
    keywords: ['lubrification', 'nettoyage chaine', 'entretien chaine', 'degraissage'],
  },
  {
    key: 'brake-pads',
    label: 'Patins / plaquettes de frein',
    intervalKm: 2000,
    intervalMonths: 12,
    keywords: ['patin', 'plaquette'],
  },
  {
    key: 'chain-wear',
    label: 'Chaîne (usure)',
    intervalKm: 3000,
    intervalMonths: 24,
    keywords: ['chaine neuve', 'changement de chaine', 'usure chaine'],
    advice: 'Une chaîne remplacée à temps épargne la cassette et les plateaux.',
  },
  {
    key: 'tyres',
    label: 'Pneus',
    intervalKm: 4000,
    intervalMonths: 36,
    keywords: ['pneu', 'pneumatique'],
  },
  {
    key: 'cables',
    label: 'Câbles et gaines',
    intervalKm: 5000,
    intervalMonths: 24,
    keywords: ['cable', 'gaine'],
  },
  {
    key: 'full-service',
    label: 'Révision complète',
    intervalKm: 3000,
    intervalMonths: 12,
    keywords: ['revision', 'entretien complet'],
  },
];

const otherRules: readonly MaintenanceRule[] = [
  {
    key: 'general-service',
    label: 'Révision générale',
    intervalMonths: 12,
    keywords: ['revision', 'entretien', 'controle general'],
    advice: 'Repère annuel générique — planifiez un entretien daté pour être plus précis.',
  },
];

const rulesByVehicleType: Record<VehicleType, readonly MaintenanceRule[]> = {
  car: carRules,
  motorcycle: motorcycleRules,
  bicycle: bicycleRules,
  other: otherRules,
};

export function rulesForVehicleType(type: VehicleType): readonly MaintenanceRule[] {
  return rulesByVehicleType[type];
}

export function findRule(type: VehicleType, key: string): MaintenanceRule | undefined {
  return rulesByVehicleType[type].find((rule) => rule.key === key);
}

/**
 * Accents and case out, one space between words: users type "Vidange",
 * "vidange moteur" or "Filtre à Air" and all three have to land on the
 * same rule. The keyword lists above are written pre-normalized.
 */
export function normalizeTitle(text: string): string {
  return ` ${text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;
}

/**
 * Whether a maintenance record's title says this rule's job was done.
 * Keywords match on a word start rather than a whole word, so "plaquette"
 * still recognizes "Plaquettes avant + disques".
 */
export function matchesRule(rule: MaintenanceRule, title: string): boolean {
  const normalized = normalizeTitle(title);
  return rule.keywords.some((keyword) => normalized.includes(normalizeTitle(keyword).trimEnd()));
}

/** `Tous les 6 000 km ou 12 mois` — the interval, said out loud. */
export function describeInterval(rule: MaintenanceRule): string {
  const km = rule.intervalKm ? `${rule.intervalKm.toLocaleString('fr-FR')} km` : null;
  const months =
    rule.intervalMonths != null
      ? rule.intervalMonths % 12 === 0 && rule.intervalMonths >= 12
        ? `${rule.intervalMonths / 12} an${rule.intervalMonths >= 24 ? 's' : ''}`
        : `${rule.intervalMonths} mois`
      : null;

  if (km && months) return `Tous les ${km} ou ${months}`;
  return `Tous les ${km ?? months}`;
}
