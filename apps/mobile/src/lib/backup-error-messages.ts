import { InvalidBackupError } from '@compagnon-meca/domain';

/** Turns the domain's stable failure reasons into wording for the user. */
export function describeImportError(error: unknown): string {
  if (error instanceof InvalidBackupError) {
    switch (error.reason) {
      case 'not-json':
        return "Ce fichier n'est pas lisible. Choisissez un fichier .json exporté depuis compagnonMeca.";
      case 'not-a-backup':
        return 'Ce fichier ne semble pas être une sauvegarde compagnonMeca.';
      case 'unsupported-version':
        return 'Cette sauvegarde vient d’une version plus récente de l’application. Mettez à jour compagnonMeca pour la restaurer.';
    }
  }
  return "La restauration a échoué. Vos données actuelles n'ont pas été modifiées.";
}
