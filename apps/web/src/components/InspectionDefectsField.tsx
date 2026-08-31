'use client';

import type { DefectCategory, DefectSeverity, InspectionDefect } from '@compagnon-meca/domain';
import {
  DEFECT_CATEGORIES,
  DEFECT_SEVERITIES,
  defectCategoryLabels,
  defectSeverityLabels,
  generateId,
} from '@compagnon-meca/domain';

import { Icon } from '@/components/ui/Icon';
import { fieldStyles } from '@/lib/ui';

/**
 * La liste des défaillances relevées, telle qu'on recopie un procès-verbal.
 *
 * Une ligne par défaillance, ajoutée à la demande : personne ne connaît le
 * nombre à l'avance, et un contrôle favorable n'en a souvent aucune. Le
 * libellé reste du texte libre — la nomenclature officielle compte
 * plusieurs centaines d'entrées, dont une liste déroulante ne montrerait
 * jamais la bonne — mais la fonction et la gravité sont fermées, parce que
 * ce sont elles qui décident de ce que l'application affiche ensuite.
 */
export function InspectionDefectsField({
  defects,
  onChange,
  issues = {},
}: {
  defects: InspectionDefect[];
  onChange: (defects: InspectionDefect[]) => void;
  /** Validation messages by row index — see `collectDefectIssues`. */
  issues?: Record<number, string>;
}) {
  function addDefect() {
    onChange([
      ...defects,
      {
        id: generateId(),
        category: 'other',
        severity: 'major',
        label: '',
        repaired: false,
      },
    ]);
  }

  function updateDefect(id: string, patch: Partial<InspectionDefect>) {
    onChange(defects.map((defect) => (defect.id === id ? { ...defect, ...patch } : defect)));
  }

  function removeDefect(id: string) {
    onChange(defects.filter((defect) => defect.id !== id));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <span className={fieldStyles.label}>Défaillances relevées</span>
        <span className="font-mono text-[11px] text-foreground-subtle">
          {defects.length === 0
            ? 'Aucune'
            : `${defects.length} ${defects.length > 1 ? 'points notés' : 'point noté'}`}
        </span>
      </div>

      {defects.length === 0 && (
        <p className="font-sans text-[13px] leading-relaxed text-foreground-subtle">
          Rien à signaler pour l&apos;instant. Ajoutez une ligne par point noté sur le
          procès-verbal, y compris les défaillances mineures : ce sont elles qui deviennent majeures
          au contrôle suivant.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {defects.map((defect, index) => (
          <li
            key={defect.id}
            className="flex flex-col gap-3 rounded-lg border border-line bg-surface-muted p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[10px] uppercase leading-none tracking-[0.12em] text-foreground-subtle">
                Défaillance {index + 1}
              </span>
              <button
                type="button"
                onClick={() => removeDefect(defect.id)}
                aria-label={`Retirer la défaillance ${index + 1}`}
                title="Retirer"
                className="grid h-8 w-8 place-items-center rounded-sm text-foreground-subtle transition-colors hover:bg-danger-soft hover:text-danger"
              >
                <Icon name="trash" size={15} />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className={fieldStyles.label}>Fonction contrôlée</span>
                <select
                  value={defect.category}
                  onChange={(event) =>
                    updateDefect(defect.id, { category: event.target.value as DefectCategory })
                  }
                  className={`${fieldStyles.input} font-sans`}
                >
                  {DEFECT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {defectCategoryLabels[category]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-2">
                <span className={fieldStyles.label}>Gravité</span>
                <select
                  value={defect.severity}
                  onChange={(event) =>
                    updateDefect(defect.id, { severity: event.target.value as DefectSeverity })
                  }
                  className={`${fieldStyles.input} font-sans`}
                >
                  {DEFECT_SEVERITIES.map((severity) => (
                    <option key={severity} value={severity}>
                      {defectSeverityLabels[severity]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-2">
              <span className={fieldStyles.label}>Libellé, tel qu&apos;il est écrit sur le PV</span>
              <input
                value={defect.label}
                onChange={(event) => updateDefect(defect.id, { label: event.target.value })}
                placeholder="Frein de service : efficacité globale insuffisante"
                className={`${fieldStyles.input} font-sans`}
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
              <label className="flex flex-col gap-2">
                <span className={fieldStyles.label}>Code (optionnel)</span>
                <input
                  value={defect.code ?? ''}
                  onChange={(event) =>
                    updateDefect(defect.id, { code: event.target.value || undefined })
                  }
                  placeholder="1.2.1.a.1"
                  className={fieldStyles.input}
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className={fieldStyles.label}>Notes (optionnel)</span>
                <input
                  value={defect.notes ?? ''}
                  onChange={(event) =>
                    updateDefect(defect.id, { notes: event.target.value || undefined })
                  }
                  placeholder="Plaquettes avant à changer avant la contre-visite"
                  className={`${fieldStyles.input} font-sans`}
                />
              </label>
            </div>

            <label className="flex w-fit items-center gap-2.5">
              <input
                type="checkbox"
                checked={defect.repaired}
                onChange={(event) => updateDefect(defect.id, { repaired: event.target.checked })}
                className="h-4 w-4 accent-[var(--cm-accent)]"
              />
              <span className="font-sans text-[13px] text-foreground-muted">Réparée depuis</span>
            </label>

            {issues[index] && <p className={fieldStyles.error}>{issues[index]}</p>}
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={addDefect}
        className="flex h-11 items-center justify-center gap-2 rounded-lg border-[1.5px] border-dashed border-line font-sans text-[13px] font-semibold text-foreground-subtle transition-colors hover:border-line-strong hover:text-foreground"
      >
        <Icon name="plus" size={14} />
        Ajouter une défaillance
      </button>
    </div>
  );
}
