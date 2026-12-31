export const countLinkedPayables = (measurements) =>
  new Set(measurements.map((row) => row.externalAccountsPayableId).filter(Boolean)).size

export const isZeroValueMeasurement = (measurement) =>
  !(Number(measurement.netAmount ?? measurement.measuredAmount ?? 0) > 0)

export const getMeasurementApprovalActions = (measurement) => ({
  canApprove: ["submitted", "in_approval"].includes(measurement.status),
})

const readyForPayable = (measurement) =>
  measurement.status === "approved" &&
  !measurement.globalContractId &&
  !measurement.externalAccountsPayableId &&
  !measurement.reversalPending &&
  Boolean(measurement.supplierPersonId) &&
  !isZeroValueMeasurement(measurement)

export const canLinkPayable = (measurement) =>
  readyForPayable(measurement) && !measurement.subcontractId

export const canCreateContractPayable = (measurement, bridge) =>
  readyForPayable(measurement) && Boolean(measurement.subcontractId &&
    bridge?.canUpdate?.("construction_measurements") && bridge.canRead?.("construction_projects") &&
    bridge.canCreate?.("accounts_payable") && (bridge.openPayable ?? bridge.navigate))

export const openContractPayable = (bridge, { projectId, subcontractId, supplierPersonId, measurementIds }, tab, onSaved) => {
  const launch = bridge.openPayable ?? bridge.navigate
  launch("/accounts-payable/new?" + new URLSearchParams({
    project_id: projectId,
    return_to: "/construction?" + new URLSearchParams({ project_id: projectId, tab }),
  }), {
    onSaved,
    state: { constructionPayable: {
      companyId: bridge.companyContext?.companyId,
      projectId,
      subcontractId,
      supplierPersonId,
      measurementIds,
    } },
  })
}

export const newMeasurementPayablePath = (measurement, tab = "units") =>
  "/accounts-payable/new?" +
  new URLSearchParams({
    measurement_id: measurement.id,
    return_to: "/construction?" + new URLSearchParams({ project_id: measurement.projectId, tab }),
  })

const PAYABLE_STATUS_LABELS = {
  OPEN: "Em aberto",
  PAID: "Pago",
  PARTIALLY_PAID: "Parcial",
  CANCELED: "Cancelado",
  ARCHIVED: "Arquivado",
  DELETED: "Excluído",
}

export const payableStatusLabel = (status) => PAYABLE_STATUS_LABELS[status] ?? status ?? "-"

export const measurementPayableBadge = (measurement) => {
  if (measurement.externalAccountsPayableId) {
    return {
      tone: "success",
      label: "Vinculado",
      detail: measurement.externalAccountsPayableShared ? "Título da empreitada" : null,
    }
  }
  if (["draft", "rejected", "submitted", "in_approval"].includes(measurement.status)) {
    return { tone: "muted", label: "Sem título", detail: null }
  }
  if (measurement.status === "approved" && measurement.globalContractId) {
    return {
      tone: "muted",
      label: "Pendente",
      detail: "Título no contrato global",
      title: "OS de contrato por valor global: vincule o título no próprio contrato, na aba Empreitada da obra, em Pagamentos da empreitada.",
    }
  }
  if (measurement.status === "approved" && !measurement.subcontractId && isZeroValueMeasurement(measurement)) {
    return {
      tone: "muted",
      label: "Sem valor",
      detail: "vincule na aba Empreitada",
      title: "Medição de controle sem valor: vincule o título que paga a empreitada na aba Empreitada da obra.",
    }
  }
  if (measurement.status === "approved" && measurement.subcontractId) {
    return {
      tone: "muted",
      label: "Pendente",
      detail: "Título na aba Empreitada",
      title: "Para pagar só esta OS, use Criar título desta OS em Ações. Para agrupar OS ou vincular um título, use a aba Empreitada.",
    }
  }
  return { tone: "muted", label: "Pendente", detail: null }
}

export const canApproveMeasurementInDialog = (measurement, bridge) => {
  if (!measurement || measurement.reversalPending || !bridge?.canUpdate?.("construction_measurements")) return false
  const selfApproval = Boolean(bridge.canUpdate("construction_measurement_self_approval"))
  if (["draft", "rejected"].includes(measurement.status)) return selfApproval
  if (!["submitted", "in_approval"].includes(measurement.status)) return false
  if (selfApproval) return true
  const userId = bridge.user?.id
  return Boolean(userId) && ![measurement.createdByUserId, measurement.submittedByUserId].includes(userId)
}
