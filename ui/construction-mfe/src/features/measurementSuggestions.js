export function suggestedDueDate(day, days) {
  if (!day || !Number.isInteger(days) || days < 0) return ""
  const date = new Date(day + "T00:00:00Z")
  if (Number.isNaN(date.getTime())) return ""
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export const searchKey = (label) => String(label ?? "").normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()

export function serviceOptions(rows, search) {
  const value = searchKey(search)
  if (!value) return []
  return rows.flatMap((contract) => (contract.services ?? [])
    .filter((item) => searchKey(item.label).includes(value))
    .map((item) => ({ ...item, contract }))).slice(0, 8)
}

export function pendingMeasurements(rows, companyId, projectId) {
  const result = { drafts: [], inspections: [], approvals: [], payment: [], reviews: [] }
  for (const row of rows) {
    if (row.companyId !== companyId || row.projectId !== projectId || row.reversalPending ||
        row.externalAccountsPayableId) continue
    if (row.status === "draft") {
      result.drafts.push(row)
      if (row.pendingInspectionsCount || row.failedInspectionsCount || row.openOccurrencesCount) {
        result.inspections.push(row)
      }
    }
    if (["submitted", "in_approval"].includes(row.status)) {
      result.approvals.push(row)
      if (row.executionReview?.warnings?.length) result.reviews.push(row)
    }
    if (row.status === "approved" && !row.globalContractId && Number(row.netAmount ?? row.measuredAmount) > 0) result.payment.push(row)
  }
  result.drafts.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
  return result
}

const unit = (value) => searchKey(value).replaceAll("²", "2").replaceAll("³", "3")
const number = (value) => searchKey(value).match(/^\d+(?:\.\d+)+(?=\s|$|[-:])/)?.[0]

export function budgetSuggestion(item, lines) {
  const label = searchKey(item.description)
  if (!label || !unit(item.unit_of_measure)) return null
  const code = number(label)
  const matches = (lines ?? []).filter((line) => line.phase_id && line.id &&
    (!item.schedule_phase_id || line.phase_id === item.schedule_phase_id) &&
    unit(item.unit_of_measure) === unit(line.unit) &&
    (label === searchKey(line.label) || (code && code === (number(line.element) || number(line.label)))))
  return matches.length === 1 ? matches[0] : null
}

export function pendingBudget(budget) {
  const realized = Number(budget?.unassigned_realized ?? 0)
  const committed = Number(budget?.unassigned_commitments ?? 0)
  const phases = (budget?.phases ?? []).filter((row) => row.phase_id && Number(row.excess) > 0)
  return { phases, realized, committed, unassigned: realized + committed }
}
