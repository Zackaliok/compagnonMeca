'use client';

import type { TechnicalInspection } from '@compagnon-meca/domain';
import {
  defectCategoryLabels,
  defectSeverityLabels,
  formatCost,
  formatIsoDate,
  formatMileage,
  getInspectionReport,
  groupDefectsByCategory,
  inspectionKindLabels,
  inspectionResultCodes,
  inspectionResultLabels,
  sortDefectsBySeverity,
  sortInspectionsByDateDesc,
} from '@compagnon-meca/domain';
import Link from 'next/link';

import { InspectionReportLink } from '@/components/PdfLink';
import { Icon } from '@/components/ui/Icon';
import { SectionLabel } from '@/components/ui/Surface';
import { defectSeverityStyles, inspectionStatusStyles } from '@/lib/inspection-presentation';

/**
 * L'historique des contrôles d'un véhicule : un bloc par visite, chacun
 * dépliant ses défaillances regroupées par fonction.
 *
 * Les défaillances sont montrées en entier plutôt que comptées. C'est la
 * raison d'être de l'écran : un compteur « 3 défaillances » renvoie au
 * procès-verbal papier, ce que l'application est censée éviter.
 */
export function TechnicalInspectionList({
  vehicleId,
  inspections,
  onDelete,
}: {
  vehicleId: string;
  inspections: TechnicalInspection[];
  onDelete: (id: string) => void;
}) {
  if (inspections.length === 0) {
    return (
      <p className="font-sans text-[13.5px] leading-relaxed text-foreground-subtle">
        Aucun contrôle technique enregistré pour ce véhicule.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {sortInspectionsByDateDesc(inspections).map((inspection) => (
        <li key={inspection.id}>
          <TechnicalInspectionCard
            vehicleId={vehicleId}
            inspection={inspection}
            onDelete={onDelete}
          />
        </li>
      ))}
    </ul>
  );
}

export function TechnicalInspectionCard({
  vehicleId,
  inspection,
  onDelete,
}: {
  vehicleId: string;
  inspection: TechnicalInspection;
  onDelete: (id: string) => void;
}) {
  const report = getInspectionReport(inspection);
  const groups = groupDefectsByCategory(inspection.defects);
  const resultTone =
    inspection.result === 'pass'
      ? inspectionStatusStyles.valid.badge
      : inspection.result === 'major-failure'
        ? inspectionStatusStyles['counter-visit-due'].badge
        : inspectionStatusStyles['counter-visit-overdue'].badge;

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-display text-[15px] font-bold leading-none text-foreground">
              {inspectionKindLabels[inspection.kind]}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase leading-none tracking-[0.06em] ${resultTone}`}
            >
              {inspectionResultCodes[inspection.result]} ·{' '}
              {inspectionResultLabels[inspection.result]}
            </span>
          </div>

          <p className="font-mono text-[11.5px] leading-none text-foreground-subtle">
            {[
              formatIsoDate(inspection.date),
              formatMileage(inspection.mileage),
              inspection.centerName,
              inspection.cost != null ? formatCost(inspection.cost) : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Link
            href={`/vehicles/${vehicleId}/controle-technique/${inspection.id}/edit`}
            aria-label={`Modifier le contrôle du ${formatIsoDate(inspection.date)}`}
            title="Modifier"
            className="grid h-8 w-8 place-items-center rounded-sm text-foreground-subtle transition-colors hover:bg-surface-muted hover:text-foreground"
          >
            <Icon name="edit" size={15} />
          </Link>
          <button
            type="button"
            onClick={() => onDelete(inspection.id)}
            aria-label={`Supprimer le contrôle du ${formatIsoDate(inspection.date)}`}
            title="Supprimer"
            className="grid h-8 w-8 place-items-center rounded-sm text-foreground-subtle transition-colors hover:bg-danger-soft hover:text-danger"
          >
            <Icon name="trash" size={15} />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {inspection.validUntil && (
          <Fact label="Valable jusqu'au" value={formatIsoDate(inspection.validUntil)} />
        )}
        {inspection.counterVisitBefore && (
          <Fact
            label="Contre-visite avant le"
            value={formatIsoDate(inspection.counterVisitBefore)}
          />
        )}
        {inspection.reportNumber && <Fact label="N° de PV" value={inspection.reportNumber} />}
        {report && <InspectionReportLink report={report} />}
      </div>

      {groups.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <SectionLabel>
            {inspection.defects.length > 1
              ? `${inspection.defects.length} défaillances relevées`
              : '1 défaillance relevée'}
          </SectionLabel>

          {groups.map((group) => (
            <div key={group.category} className="flex flex-col gap-1.5">
              <h4 className="font-sans text-[13px] font-semibold text-foreground">
                {defectCategoryLabels[group.category]}
              </h4>
              <ul className="flex flex-col gap-1.5">
                {sortDefectsBySeverity(group.defects).map((defect) => (
                  <li key={defect.id} className="flex flex-wrap items-baseline gap-2">
                    <span
                      className={`inline-flex flex-none items-center rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase leading-[15px] tracking-[0.06em] ${defectSeverityStyles[defect.severity].badge}`}
                    >
                      {defectSeverityLabels[defect.severity]}
                    </span>
                    <span
                      className={`font-sans text-[13px] leading-snug ${defect.repaired ? 'text-foreground-subtle line-through' : 'text-foreground-muted'}`}
                    >
                      {defect.code && (
                        <span className="font-mono text-[11.5px] text-foreground-subtle">
                          {defect.code}{' '}
                        </span>
                      )}
                      {defect.label}
                      {defect.notes && (
                        <span className="text-foreground-subtle"> — {defect.notes}</span>
                      )}
                    </span>
                    {defect.repaired && (
                      <span className="font-mono text-[10px] uppercase leading-[15px] tracking-[0.06em] text-success">
                        Réparée
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {inspection.notes && (
        <p className="border-t border-line pt-4 font-sans text-[13px] leading-relaxed text-foreground-muted">
          {inspection.notes}
        </p>
      )}
    </article>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className="font-mono text-[10px] uppercase leading-none tracking-[0.1em] text-foreground-subtle">
        {label}
      </span>
      <span className="font-mono text-[12px] font-semibold leading-none text-foreground">
        {value}
      </span>
    </span>
  );
}
