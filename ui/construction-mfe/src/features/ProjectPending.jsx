import { useState } from "react"
import { brazilTodayISO, formatBusinessDate, getBusinessTimezone } from "../utils/brazilDate.js"
import { pendingDrafts, REVIEW_DAYS } from "./measurementDrafts.js"
import { canCreateContractPayable, canLinkPayable, newMeasurementPayablePath, openContractPayable } from "./measurementActions"
import { money } from "./sharedPayables/SharedPayableLinkModal"
import { pendingBudget, pendingMeasurements } from "./measurementSuggestions"
import page from "../App.module.css"
import styles from "./MeasurementDraftNotice.module.css"

export function ProjectPending({ bridge, projectId, companyId, units, rows, onOpen, onRefresh, onContracts, budget, busy }) {
  const [selection, setSelection] = useState("")
  const groups = pendingMeasurements(rows, companyId, projectId)
  const older = pendingDrafts(groups.drafts, companyId, projectId, brazilTodayISO(), getBusinessTimezone())
  const opened = new Map(older.map(({ row, opened }) => [row.id, opened]))
  const canBudget = bridge.canRead?.("construction_budget") && bridge.canRead?.("construction_schedule")
  const checks = budget?.execution_checks ?? []
  const { phases, realized, committed, unassigned } = pendingBudget(budget)
  const options = [
    ["drafts", "Rascunhos", groups.drafts.length],
    ["inspections", "FVS e ocorrências", groups.inspections.length],
    ["approvals", "Aguardam aprovação", groups.approvals.length],
    ["reviews", "Exceções a conferir", groups.reviews.length],
    ["payment", "Aprovadas sem título", groups.payment.length],
    ["budget", "Alertas da empreitada", checks.length],
    ["phases", "Etapas acima da verba", phases.length],
    ["unassigned", "Sem etapa", (realized > 0 || committed > 0) && money(unassigned)],
  ].filter(([, , count]) => count)
  if (!options.length) return null
  const unitCodes = new Map(units.filter((row) => row.companyId === companyId && row.projectId === projectId)
    .map((row) => [row.id, row.description ? row.code + " · " + row.description : row.code]))
  const selected = options.some(([id]) => id === selection) ? selection : ""
  const openPayment = (row) => {
    if (row.subcontractId) {
      openContractPayable(bridge, { projectId, subcontractId: row.subcontractId,
        supplierPersonId: row.supplierPersonId, measurementIds: [row.id] }, "overview", onRefresh)
    } else {
      const path = newMeasurementPayablePath(row, "overview")
      const launch = bridge.openPayable ?? bridge.navigate
      launch(path, { onSaved: onRefresh })
    }
  }
  return <section className={styles.notice} aria-label="Pendências da obra">
    <strong>Pendências da obra</strong>
    {older.length > 0 && <span role="status">
      {older.length} {older.length === 1 ? "rascunho aberto" : "rascunhos abertos"} há pelo menos {REVIEW_DAYS} dias.
      {" "}O mais antigo é de {formatBusinessDate(older[0].opened)}.
    </span>}
    <div className={styles.groups}>
      {options.map(([id, label, count]) => <button type="button" key={id}
        className={selected === id ? page.primaryButton : page.secondaryButton} aria-expanded={selected === id}
        onClick={() => setSelection(selected === id ? "" : id)}>{label} · {count}</button>)}
    </div>
    {selected && <ul className={styles.list}>
      {(groups[selected] ?? []).map((row) => {
        const canCreate = canCreateContractPayable(row, bridge) ||
          (canLinkPayable(row) && bridge.canUpdate?.("construction_measurements") && bridge.canCreate?.("accounts_payable") && (bridge.openPayable || bridge.navigate))
        return <li key={row.id}>
          <div className={styles.details}><strong>{row.code} · {unitCodes.get(row.unitId) || (row.unitId ? "Unidade vinculada" : "Sem unidade")}</strong>
            {row.status === "draft" && <span>
              {opened.has(row.id) && formatBusinessDate(opened.get(row.id)) + " · "}
              {row.subcontractId || row.globalContractId ? "Com empreitada" : "Sem empreitada"}
            </span>}
            <span>{row.description || "Sem descrição"}</span>
            {selected === "reviews" && <span>{row.executionReview.reason}</span>}
            {selected === "inspections" && <span>
              Pendentes {row.pendingInspectionsCount} · Não conformes {row.failedInspectionsCount} · Ocorrências abertas {row.openOccurrencesCount}
            </span>}
          </div>
          <button type="button" className={page.secondaryButton} disabled={busy}
            onClick={() => onOpen(row, row.itemsCount === 0 ? "data" : "items")}>
            {selected === "drafts" && bridge.canUpdate?.("construction_measurements") ? "Continuar" : "Conferir"}
          </button>
          {selected === "payment" && canCreate && <button type="button" disabled={busy}
            className={page.primaryButton} onClick={() => openPayment(row)}>Criar título desta OS</button>}
        </li>
      })}
      {selected === "budget" && checks.map((check, index) => <li key={index}>{check}</li>)}
      {selected === "phases" && phases.map((row) =>
        <li key={row.phase_id}>{row.label} · {money(row.excess)} acima da verba</li>)}
      {selected === "unassigned" && <li><div>
        <strong>Realizado {money(realized)} · Comprometido {money(committed)}</strong>
        <span>Esses valores já entram no total da obra. No orçamento, use “Conferir sem etapa” para localizar os documentos.</span>
      </div></li>}
    </ul>}
    {selected === "budget" && bridge.canRead?.("construction_measurements") &&
      <button className={page.secondaryButton} type="button" onClick={onContracts}>Conferir empreitada</button>}
    {["phases", "unassigned"].includes(selected) && canBudget && bridge.navigate &&
      <button className={page.secondaryButton} type="button"
        onClick={() => bridge.navigate("/construction-budgets?project=" + projectId)}>Conferir orçamento</button>}
  </section>
}
