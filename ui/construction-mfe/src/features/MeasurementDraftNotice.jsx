import { useMemo, useState } from "react"
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react"
import { brazilTodayISO, formatBusinessDate, getBusinessTimezone } from "../utils/brazilDate.js"
import { pendingDrafts, REVIEW_DAYS } from "./measurementDrafts.js"
import page from "../App.module.css"
import styles from "./MeasurementDraftNotice.module.css"

export function MeasurementDraftNotice({
  projectId, companyId, measurements, units, busy, error, onRetry, onExpand, onOpen, canEdit,
}) {
  const [expanded, setExpanded] = useState(false)
  const today = brazilTodayISO()
  const timezone = getBusinessTimezone()
  const drafts = useMemo(() => pendingDrafts(measurements, companyId, projectId, today, timezone),
    [measurements, companyId, projectId, today, timezone])
  if (error) {
    return (
      <div className={styles.notice} role="alert">
        <div className={styles.heading}>
          <strong>Não foi possível conferir as medições desta obra.</strong>
          <button type="button" className={page.secondaryButton} onClick={onRetry}>Tentar novamente</button>
        </div>
      </div>
    )
  }
  if (!drafts.length) return null

  const unitLabels = expanded && new Map(units
    .filter((unit) => unit.companyId === companyId && unit.projectId === projectId)
    .map((unit) => [unit.id, unit.description || unit.code]))
  const Icon = expanded ? ChevronUp : ChevronDown
  return (
    <section className={styles.notice} aria-label="Medições para revisar">
      <div className={styles.heading}>
        <div className={styles.message}>
          <AlertTriangle size={21} aria-hidden="true" />
          <div role="status">
            <strong>
              {drafts.length} {drafts.length === 1 ? "medição em rascunho" : "medições em rascunho"} há pelo menos{" "}
              {REVIEW_DAYS} dias
            </strong>
            <span>Mais antiga de {formatBusinessDate(drafts[0].opened)}. {canEdit
              ? "Confira os serviços executados antes de enviar para aprovação."
              : "Peça ao responsável pela obra que confira os serviços executados."}</span>
          </div>
        </div>
        <button type="button" className={page.primaryButton} aria-expanded={expanded} onClick={() => {
          if (!expanded) onExpand()
          setExpanded(!expanded)
        }}>
          {expanded ? "Recolher lista" : "Revisar rascunhos"} <Icon size={16} aria-hidden="true" />
        </button>
      </div>
      {expanded && (
        <ul className={styles.list} aria-label="Rascunhos mais antigos primeiro">
          {drafts.map(({ row, opened }) => (
            <li key={row.id}>
              <div>
                <strong>
                  {row.code} · {unitLabels.get(row.unitId) || (row.unitId ? "Unidade vinculada" : "Sem unidade")}
                </strong>
                <span>{formatBusinessDate(opened)} · {row.subcontractId || row.globalContractId
                  ? "Com empreitada" : "Sem empreitada"}</span>
              </div>
              <button type="button" className={page.secondaryButton} disabled={busy}
                aria-label={"Abrir lançamento " + row.code} onClick={() => onOpen(row)}>
                Abrir lançamento
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
