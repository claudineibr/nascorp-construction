import { businessDateKey } from "../utils/brazilDate.js"

export const REVIEW_DAYS = 7

export function pendingDrafts(measurements, companyId, projectId, today, timezone) {
  const businessDateISO = businessDateKey(timezone)
  const limit = new Date(today)
  limit.setUTCDate(limit.getUTCDate() - REVIEW_DAYS)
  const cutoff = limit.toISOString().slice(0, 10)
  return measurements
    .filter((row) => row.companyId === companyId && row.projectId === projectId && row.status === "draft"
      && !row.externalAccountsPayableId && !row.reversalPending)
    .map((row) => ({ row, opened: businessDateISO(row.createdAt) }))
    .filter(({ opened }) => opened && opened <= cutoff)
    .sort((a, b) => a.opened.localeCompare(b.opened) || a.row.code.localeCompare(b.row.code))
}
