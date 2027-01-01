export const measurementPurpose = (measurement) => measurement.subcontractId
  ? "CONTRACT"
  : measurement.purpose || (Number(measurement.grossAmount ?? measurement.measuredAmount ?? 0) === 0 ? "CONTROL" : "SERVICE")

export const measurementEditable = (measurement) => ["draft", "rejected"].includes(measurement.status)

export const measurementCancelled = (measurement) => measurement.status === "rejected" && !measurement.rejectedAt

export const measurementItemLabel = (item) =>
  item.serviceTemplateName && item.serviceTemplateName.toLowerCase() !== item.description.toLowerCase()
    ? `${item.serviceTemplateName} · ${item.description}`
    : item.description

export const inspectionEligibleForBulk = (inspection) => !inspection.roundsCount && !inspection.requiresComment

export const measurementInspectionBlockers = (measurement, items, unit = null, contractWork = false) => {
  const blockers = []
  if (unit && !unit.analyticCostCenterId) blockers.push("Vincule um centro de custo analítico à unidade antes de enviar.")
  if (!measurement.unitId) blockers.push("Selecione a unidade.")
  if (!measurement.schedulePhaseId) {
    if (contractWork && measurementPurpose(measurement) === "CONTROL") {
      const missingPhase = items.filter((item) => !item.schedulePhaseId)
      if (missingPhase.length) {
        const lines = missingPhase.map((item) => item.sequenceNumber).join(", ")
        const location = missingPhase.length === 1 ? `na linha ${lines}` : `nas linhas ${lines}`
        blockers.push(`Informe a etapa ${location} ou defina a etapa padrão da OS.`)
      }
    } else {
      blockers.push("Selecione a etapa.")
    }
  }
  if (!measurement.supplierPersonId) blockers.push("Informe o fornecedor antes de enviar.")
  if (!items.length) blockers.push("Inclua os serviços executados e suas inspeções.")
  const missing = items.filter((item) => !item.inspections?.length)
  if (missing.length) blockers.push(`Serviços sem FVS: ${missing.map(measurementItemLabel).join(", ")}.`)
  if (items.some((item) => item.inspections?.some((line) => !line.roundsCount || line.status === "non_compliant"))) {
    blockers.push("Conclua as verificações pendentes e reinspeções.")
  }
  if (contractWork && items.some((item) => !item.startDate || !item.endDate)) {
    blockers.push("Informe início e término de cada serviço em FVS e conclusão.")
  }
  if (contractWork && items.some((item) => item.occurrences?.some((row) => row.status === "open"))) {
    blockers.push("Resolva as ocorrências abertas.")
  }
  return blockers
}

export const effectivePhaseIds = (measurement) => measurement?.effectivePhaseIds?.length
  ? measurement.effectivePhaseIds
  : measurement?.schedulePhaseId ? [measurement.schedulePhaseId] : []

export function servicePhaseLabel(measurement, names) {
  const ids = effectivePhaseIds(measurement)
  const label = ids.length > 1 ? `${ids.length} etapas na OS` : names[ids[0]] ?? ""
  const missing = measurement.unassignedServices
  return [label, missing && `${missing} ${missing === 1 ? "serviço sem etapa" : "serviços sem etapa"}`].filter(Boolean).join(" · ") || "-"
}
