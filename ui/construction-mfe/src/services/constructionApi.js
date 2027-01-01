import { currencyDecimal } from "../utils/procurementAmounts.js"
import { currencyFromNumber } from "../utils/currencyInput.js"

const DEFAULT_CONSTRUCTION_API_URL = "http://127.0.0.1:8010"
const DEFAULT_ERP_API_URL = "http://127.0.0.1:8000"

const stripNonDigits = (value) => String(value ?? "").replace(/\D/g, "")

const toPercentView = (value) => (value != null ? String(value).replace(".", ",") : "")

export const toTerminationTermsView = (terms) => ({
  deductions: (terms?.deductions ?? []).map((deduction) => ({
    type: deduction.type,
    value: ["FIXED", "BROKERAGE"].includes(deduction.type)
      ? currencyFromNumber(deduction.value)
      : toPercentView(deduction.value),
    label: deduction.label ?? "",
  })),
  minimumRefundPercent: toPercentView(terms?.minimum_refund_percent),
  refundDeadlineDays: terms?.refund_deadline_days != null ? String(terms.refund_deadline_days) : "",
  hasSegregatedAssets: terms?.has_segregated_assets ?? null,
})

const toPercentNumber = (value) => {
  const parsed = Number(String(value ?? "").replace(",", "."))
  return Number.isFinite(parsed) ? parsed : 0
}

export const TERMINATION_TERMS_INCOMPLETE_MESSAGE = "Preencha o tipo e o valor de cada dedução ou remova a linha."

export const terminationTermsError = (terms) =>
  (terms?.deductions ?? []).some((deduction) => !deduction.type || !String(deduction.value ?? "").trim())
    ? TERMINATION_TERMS_INCOMPLETE_MESSAGE
    : null

export const toTerminationTermsPayload = (terms) => ({
  deductions: (terms?.deductions ?? [])
    .filter((deduction) => deduction.type && String(deduction.value ?? "").trim())
    .map((deduction) => ({
      type: deduction.type,
      value: ["FIXED", "BROKERAGE"].includes(deduction.type)
        ? currencyDecimal(deduction.value)
        : String(toPercentNumber(deduction.value)),
      label: String(deduction.label ?? "").trim() || null,
    })),
  minimum_refund_percent: toPercentNumber(terms?.minimumRefundPercent),
  refund_deadline_days: Number(terms?.refundDeadlineDays || 0),
})

const toProjectView = (project) => ({
  id: project.id,
  code: project.code,
  name: project.name,
  description: project.description ?? "",
  status: project.status,
  scheduleStatus: project.schedule_status ?? project.status,
  projectType: project.project_type,
  developmentType: project.development_type ?? "",
  customerPersonId: project.customer_person_id ?? null,
  responsiblePersonIds: project.responsible_person_ids ?? [],
  fiscalWorkCode: project.fiscal_work_code ?? null,
  nfseReceivableDueDays: project.nfse_receivable_due_days ?? null,
  cnpjSpe: project.cnpj_spe ?? "",
  address: project.address_json ?? null,
  estimatedCost: project.estimated_cost == null ? "" : currencyFromNumber(project.estimated_cost),
  plannedStartDate: project.planned_start_date ?? null,
  startDate: project.start_date ?? null,
  expectedEndDate: project.expected_end_date ?? null,
  actualEndDate: project.actual_end_date ?? null,
  syntheticCostCenterId: project.synthetic_cost_center_id ?? null,
  analyticCostCenterId: project.analytic_cost_center_id ?? null,
  receiptTemplateId: project.receipt_template_id ?? null,
  commissionReceiptTemplateId: project.commission_receipt_template_id ?? null,
  contractTemplateId: project.contract_template_id ?? null,
  lot: project.lot ?? "",
  registration: project.registration ?? "",
  landArea: project.land_area ?? null,
  terminationDefaults: toTerminationTermsView(project.termination_defaults),
  hasSegregatedAssets: Boolean(project.has_segregated_assets),
  createdAt: project.created_at ?? null,
  updatedAt: project.updated_at ?? null,
  buyerUnits: (project.buyer_units ?? []).map((unit) => ({
    unitId: unit.unit_id,
    code: unit.code,
    blockName: unit.block_name ?? null,
    status: unit.status,
    isSecondaryBuyer: Boolean(unit.is_secondary_buyer),
  })),
})

const toBlockView = (block) => ({
  id: block.id,
  companyId: block.company_id,
  projectId: block.project_id,
  code: block.code,
  name: block.name,
  status: block.status,
  floorsCount: block.floors_count ?? null,
  createdAt: block.created_at ?? null,
  updatedAt: block.updated_at ?? null,
})

const toSchedulePhaseView = (phase) => ({
  id: phase.id,
  companyId: phase.company_id,
  projectId: phase.project_id,
  name: phase.name,
  sequenceOrder: phase.sequence_order,
  status: phase.status,
  plannedStartDate: phase.planned_start_date ?? null,
  plannedEndDate: phase.planned_end_date ?? null,
  actualStartDate: phase.actual_start_date ?? null,
  actualEndDate: phase.actual_end_date ?? null,
  progressPercent: Number(phase.progress_percent ?? 0),
  createdAt: phase.created_at ?? null,
  updatedAt: phase.updated_at ?? null,
})

const toUnitView = (unit) => ({
  id: unit.id,
  companyId: unit.company_id,
  projectId: unit.project_id,
  blockId: unit.block_id ?? null,
  code: unit.code,
  description: unit.description ?? "",
  originalDescription: unit.original_description ?? null,
  unitType: unit.unit_type,
  typology: unit.typology ?? "",
  floor: unit.floor ?? "",
  idealFraction: unit.ideal_fraction ?? null,
  deliveredAt: unit.delivered_at ?? null,
  correspondent: unit.correspondent ?? null,
  correspondentDate: unit.correspondent_date ?? null,
  clientSituation: unit.client_situation ?? null,
  clientSituationDate: unit.client_situation_date ?? null,
  processStatus: unit.process_status ?? null,
  processStatusDate: unit.process_status_date ?? null,
  deliveryDate: unit.delivery_date ?? null,
  terminatedAt: unit.terminated_at ?? null,
  privateArea: unit.private_area ?? null,
  totalArea: unit.total_area ?? null,
  salePrice: unit.sale_price ?? null,
  discountAmount: unit.discount_amount ?? null,
  netSalePrice: unit.net_sale_price ?? null,
  buyerPersonId: unit.buyer_person_id ?? null,
  secondaryBuyerPersonId: unit.secondary_buyer_person_id ?? null,
  brokerPersonId: unit.broker_person_id ?? null,
  financingCompleted: unit.financing_completed ?? false,
  financingDate: unit.financing_date ?? null,
  contractSignatureDate: unit.contract_signature_date ?? null,
  saleNotes: unit.sale_notes ?? "",
  reservedAt: unit.reserved_at ?? null,
  reservationExpiresAt: unit.reservation_expires_at ?? null,
  soldAt: unit.sold_at ?? null,
  externalContractId: unit.external_contract_id ?? null,
  externalContractStatus: unit.external_contract_status ?? null,
  externalReceivableId: unit.external_receivable_id ?? null,
  externalReceivableStatus: unit.external_receivable_status ?? null,
  analyticCostCenterId: unit.analytic_cost_center_id ?? null,
  currentSaleId: unit.current_sale_id ?? null,
  status: unit.status,
  createdAt: unit.created_at ?? null,
  updatedAt: unit.updated_at ?? null,
})

const toServiceTemplateItemView = (item) => ({
  id: item.id,
  sectionId: item.section_id ?? null,
  sequenceNumber: item.sequence_number,
  description: item.description,
  verificationMethod: item.verification_method,
  requiresComment: item.requires_comment ?? false,
  requiresPhoto: item.requires_photo ?? false,
})

const toServiceTemplateAuditView = (audit) => ({
  id: audit.id,
  sequenceNumber: audit.sequence_number,
  event: audit.event,
  source: audit.source ?? "manual",
  actorUserId: audit.actor_user_id ?? null,
  actorName: audit.actor_name ?? "",
  serviceName: audit.service_template_name ?? "",
  summary: audit.summary ?? "",
  snapshot: audit.snapshot ?? null,
  createdAt: audit.created_at,
})

const toServiceTemplateView = (template) => ({
  id: template.id,
  companyId: template.company_id,
  name: template.name,
  productId: template.product_id ?? null,
  sourceFileName: template.source_file_name ?? "",
  isActive: template.is_active,
  createdByUserId: template.created_by_user_id ?? null,
  updatedByUserId: template.updated_by_user_id ?? null,
  deletedAt: template.deleted_at ?? null,
  sections: (template.sections ?? []).map((section) => ({
    id: section.id,
    sequenceNumber: section.sequence_number,
    name: section.name,
    items: (section.items ?? []).map(toServiceTemplateItemView),
  })),
  items: (template.items ?? []).map(toServiceTemplateItemView),
})

const toServiceTemplatePayload = (templateData) => ({
  name: toNullableString(templateData.name),
  product_id: templateData.productId || null,
  is_active: templateData.isActive ?? true,
  sections: (templateData.sections ?? []).map((section, sectionIndex) => ({
    sequence_number: sectionIndex + 1,
    name: section.name,
    items: (section.items ?? []).map((item, itemIndex) => ({
      sequence_number: itemIndex + 1,
      description: item.description,
      verification_method: item.verificationMethod,
      requires_comment: item.requiresComment ?? false,
      requires_photo: item.requiresPhoto ?? false,
    })),
  })),
})

const toDocumentationTypeView = (documentationType) => ({
  id: documentationType.id,
  companyId: documentationType.company_id,
  name: documentationType.name,
  systemCode: documentationType.system_code ?? null,
  isActive: documentationType.is_active,
})

const toMeasurementItemView = (item) => ({
  schedulePhaseId: item.schedule_phase_id ?? null,
  subcontractItemId: item.subcontract_item_id ?? null,
  quantity: item.quantity ?? null,
  contractSnapshot: item.contract_snapshot ?? null,
  id: item.id,
  companyId: item.company_id,
  measurementId: item.measurement_id,
  sequenceNumber: item.sequence_number,
  serviceTemplateId: item.service_template_id ?? null,
  serviceTemplateName: item.service_template_name ?? null,
  productId: item.product_id ?? null,
  productDescription: item.product_description ?? "",
  description: item.description,
  amount: item.amount ?? null,
  startDate: item.start_date ?? null,
  endDate: item.end_date ?? null,
  inspectorPersonId: item.inspector_person_id ?? null,
  inspectionStatus: item.inspection_status,
  createdByUserId: item.created_by_user_id ?? null,
  inspections: (item.inspections ?? []).map(toMeasurementInspectionView),
  occurrences: (item.occurrences ?? []).map(toMeasurementOccurrenceView),
})

const toInspectionRoundView = (round) => ({
  id: round.id,
  inspectionId: round.inspection_id,
  sequenceNumber: round.sequence_number,
  status: round.status,
  verifiedAt: round.verified_at,
  inspectedOn: round.inspected_on ?? null,
  inspectorPersonId: round.inspector_person_id ?? null,
  inspectorName: round.inspector_name ?? "",
  recordedByUserId: round.recorded_by_user_id ?? null,
  recordedByName: round.recorded_by_name ?? "",
  comment: round.comment ?? "",
  source: round.source ?? "manual",
  isInferred: round.is_inferred ?? false,
})

// Ponte para uma API que ainda nao conhece rodadas: entre o restart da API e o
// build do MFE, `rounds` vem undefined e a ficha inteira apareceria como
// pendente. Reconstroi as rodadas a partir da dupla conferencia antiga.
const roundsFromLegacyChecks = (inspection) => {
  const rounds = []
  if (inspection.first_status && inspection.first_status !== "pending") {
    rounds.push({
      id: `${inspection.id}-1`,
      inspection_id: inspection.id,
      sequence_number: 1,
      status: inspection.first_status,
      verified_at: inspection.first_status_at,
      recorded_by_user_id: inspection.first_status_by_user_id,
    })
  }

  if (inspection.second_status && inspection.second_status !== "pending") {
    rounds.push({
      id: `${inspection.id}-2`,
      inspection_id: inspection.id,
      sequence_number: 2,
      status: inspection.second_status,
      verified_at: inspection.second_status_at,
      recorded_by_user_id: inspection.second_status_by_user_id,
    })
  }

  return rounds
}

const toMeasurementInspectionView = (inspection) => {
  const rawRounds = inspection.rounds ?? roundsFromLegacyChecks(inspection)
  const rounds = rawRounds.map(toInspectionRoundView)
  const lastRound = rounds.length ? rounds[rounds.length - 1] : null

  return {
    id: inspection.id,
    measurementItemId: inspection.measurement_item_id,
    sequenceNumber: inspection.sequence_number,
    description: inspection.description,
    verificationMethod: inspection.verification_method ?? "",
    startDate: inspection.start_date ?? null,
    endDate: inspection.end_date ?? null,
    inspectorPersonId: inspection.inspector_person_id ?? null,
    requiresComment: inspection.requires_comment ?? false,
    requiresPhoto: inspection.requires_photo ?? false,
    status: inspection.status ?? lastRound?.status ?? "pending",
    roundsCount: inspection.rounds_count ?? rounds.length,
    lastVerifiedAt: inspection.last_verified_at ?? lastRound?.verifiedAt ?? null,
    approvedAfterReinspection:
      inspection.approved_after_reinspection ?? (lastRound?.status === "compliant" && rounds.length > 1),
    rounds,
    lastRound,
  }
}

const toMeasurementOccurrenceView = (occurrence) => ({
  id: occurrence.id,
  measurementItemId: occurrence.measurement_item_id,
  inspectionId: occurrence.inspection_id ?? null,
  sequenceNumber: occurrence.sequence_number,
  problem: occurrence.problem,
  solution: occurrence.solution ?? "",
  status: occurrence.status,
  openedAt: occurrence.opened_at ?? null,
  closedAt: occurrence.closed_at ?? null,
  inspectorPersonId: occurrence.inspector_person_id ?? null,
  registeredByUserId: occurrence.registered_by_user_id ?? null,
})

const toMeasurementView = (measurement) => ({
  id: measurement.id,
  companyId: measurement.company_id,
  projectId: measurement.project_id,
  unitId: measurement.unit_id ?? null,
  schedulePhaseId: measurement.schedule_phase_id ?? null,
  effectivePhaseIds: measurement.effective_phase_ids ?? [],
  unassignedServices: measurement.unassigned_services ?? 0,
  code: measurement.code,
  sequenceNumber: measurement.sequence_number ?? null,
  competenceDate: measurement.competence_date ?? null,
  description: measurement.description ?? "",
  grossAmount: measurement.gross_amount ?? null,
  executionReview: measurement.execution_review ?? null,
  purpose: measurement.purpose ?? (measurement.subcontract_id ? "CONTRACT" : Number(measurement.gross_amount ?? measurement.measured_amount ?? 0) === 0 ? "CONTROL" : "SERVICE"),
  subcontractId: measurement.subcontract_id ?? null,
  subcontractVersionId: measurement.subcontract_version_id ?? null,
  globalContractId: measurement.global_contract_id ?? null,
  retentionDetails: measurement.retention_details ?? [],
  escrowAmount: measurement.escrow_amount ?? "0",
  escrowDueDate: measurement.escrow_due_date ?? null,
  directBillingAmount: measurement.direct_billing_amount ?? "0",
  reversalPending: measurement.reversal_pending ?? false,
  retentionsAmount: measurement.retentions_amount ?? null,
  netAmount: measurement.net_amount ?? null,
  measuredAmount: measurement.measured_amount,
  dueDate: measurement.due_date,
  supplierPersonId: measurement.supplier_person_id ?? null,
  documentType: measurement.document_type ?? null,
  documentNumber: measurement.document_number ?? null,
  status: measurement.status,
  rejectionReason: measurement.rejection_reason ?? null,
  approvedAt: measurement.approved_at ?? null,
  createdByUserId: measurement.created_by_user_id ?? null,
  submittedByUserId: measurement.submitted_by_user_id ?? null,
  submittedAt: measurement.submitted_at ?? null,
  approvedByUserId: measurement.approved_by_user_id ?? null,
  rejectedByUserId: measurement.rejected_by_user_id ?? null,
  rejectedAt: measurement.rejected_at ?? null,
  itemsTotalAmount: measurement.items_total_amount ?? null,
  itemsCount: measurement.items_count ?? null,
  pendingInspectionsCount: measurement.pending_inspections_count ?? null,
  failedInspectionsCount: measurement.non_compliant_inspections_count ?? null,
  openOccurrencesCount: measurement.open_occurrences_count ?? null,
  externalAccountsPayableId: measurement.external_accounts_payable_id ?? null,
  externalAccountsPayableShared: Boolean(measurement.external_accounts_payable_shared),
  createdAt: measurement.created_at ?? null,
  updatedAt: measurement.updated_at ?? null,
})

const toProcurementView = (procurementRequest) => ({
  id: procurementRequest.id,
  companyId: procurementRequest.company_id,
  projectId: procurementRequest.project_id,
  code: procurementRequest.code,
  title: procurementRequest.title,
  description: procurementRequest.description ?? "",
  estimatedAmount: procurementRequest.estimated_amount,
  discountAmount: procurementRequest.discount_amount ?? "0.00",
  items: (procurementRequest.items ?? []).map((item) => ({
    id: item.id,
    productId: item.product_id,
    productCode: item.product_code,
    productDescription: item.product_description,
    quantity: item.quantity,
    unitOfMeasure: item.unit_of_measure,
    unitPrice: item.unit_price,
    lineTotal: item.line_total,
    schedulePhaseId: item.schedule_phase_id ?? null,
    constructionUnitId: item.construction_unit_id ?? null,
  })),
  neededByDate: procurementRequest.needed_by_date ?? null,
  supplierPersonId: procurementRequest.supplier_person_id ?? null,
  status: procurementRequest.status,
  rejectionReason: procurementRequest.rejection_reason ?? null,
  approvedByUserId: procurementRequest.approved_by_user_id ?? null,
  approvedAt: procurementRequest.approved_at ?? null,
  externalProcurementId: procurementRequest.external_procurement_id ?? null,
  externalProcurementStatus: procurementRequest.external_procurement_status ?? null,
  externalOrderNumber: procurementRequest.external_order_number ?? null,
  externalOrderNumbers: procurementRequest.external_order_numbers ?? (procurementRequest.external_order_number ? [procurementRequest.external_order_number] : []),
  deliveryStatus: procurementRequest.delivery_status ?? "not_sent",
  externalItems: procurementRequest.external_items ?? [],
  externalOrders: procurementRequest.external_orders ?? [],
  createdAt: procurementRequest.created_at ?? null,
  updatedAt: procurementRequest.updated_at ?? null,
})

const toPersonSummaryView = (person) => ({
  id: person.id,
  name: person.name,
  document: person.document ?? null,
  primaryPhone: person.primary_phone ?? null,
  primaryEmail: person.primary_email ?? null,
  isActive: person.is_active !== false,
  // Campo opcional de proposito: um core que ainda nao o devolve deixa a tela
  // tratar como "none" em vez de quebrar. E a ordem de deploy e ERP primeiro.
  qualificationStatus: person.qualification_status ?? "none",
  qualificationExpiresAt: person.qualification_expires_at ?? null,
  qualificationCriterion: person.qualification_criterion ?? null,
  qualifiedAt: person.qualified_at ?? null,
  businessRoles: person.business_roles ?? [],
})

const toAddressView = (address) => ({
  zipCode: address.zip_code ?? "",
  street: address.street ?? "",
  district: address.neighborhood ?? "",
  city: address.city ?? "",
  state: address.state ?? "",
  ibge: address.ibge ?? "",
})

const toNullableString = (value) => {
  if (typeof value !== "string") {
    return null
  }

  const cleanedValue = value.trim()
  return cleanedValue.length ? cleanedValue : null
}

const toAddressPayload = (address) => {
  if (!address || typeof address !== "object") {
    return null
  }

  const entries = Object.entries(address)
    .map(([key, value]) => [key, typeof value === "string" ? value.trim() : value])
    .filter(([, value]) => value !== null && value !== undefined && value !== "")

  if (!entries.length) {
    return null
  }

  return Object.fromEntries(entries)
}

const toProjectPayload = (projectData = {}) => ({
  code: String(projectData.code ?? "").trim(),
  name: String(projectData.name ?? "").trim(),
  description: toNullableString(projectData.description),
  status: projectData.status,
  expected_updated_at: projectData.expectedUpdatedAt,
  project_type: projectData.projectType,
  development_type: toNullableString(projectData.developmentType),
  customer_person_id: toNullableString(projectData.customerPersonId),
  responsible_person_ids: projectData.responsiblePersonIds,
  fiscal_work_code: toNullableString(projectData.fiscalWorkCode),
  nfse_receivable_due_days: projectData.nfseReceivableDueDays,
  cnpj_spe: toNullableString(projectData.cnpjSpe),
  address_json: toAddressPayload(projectData.address),
  ...(projectData.estimatedCost !== undefined && {
    estimated_cost: projectData.estimatedCost ? currencyDecimal(projectData.estimatedCost) : null,
  }),
  ...(projectData.plannedStartDate !== undefined && {
    planned_start_date: toNullableString(projectData.plannedStartDate),
  }),
  start_date: toNullableString(projectData.startDate),
  expected_end_date: toNullableString(projectData.expectedEndDate),
  actual_end_date: projectData.actualEndDate === undefined ? undefined : toNullableString(projectData.actualEndDate),
  receipt_template_id: toNullableString(projectData.receiptTemplateId),
  commission_receipt_template_id: toNullableString(projectData.commissionReceiptTemplateId),
  contract_template_id: toNullableString(projectData.contractTemplateId),
  lot: toNullableString(projectData.lot),
  registration: toNullableString(projectData.registration),
  land_area: projectData.landArea ? Number(projectData.landArea) : null,
  has_segregated_assets: Boolean(projectData.hasSegregatedAssets),
  termination_defaults: projectData.terminationDefaults ? toTerminationTermsPayload(projectData.terminationDefaults) : null,
})

const toBlockPayload = (blockData = {}) => ({
  code: String(blockData.code ?? "").trim(),
  name: String(blockData.name ?? "").trim(),
  status: blockData.status,
  floors_count: blockData.floorsCount === "" || blockData.floorsCount === null ? null : Number(blockData.floorsCount),
})

const toSchedulePhasePayload = (phaseData = {}) => ({
  name: String(phaseData.name ?? "").trim(),
  sequence_order: Number(phaseData.sequenceOrder),
  status: phaseData.status,
  planned_start_date: toNullableString(phaseData.plannedStartDate),
  planned_end_date: toNullableString(phaseData.plannedEndDate),
  actual_start_date: toNullableString(phaseData.actualStartDate),
  actual_end_date: toNullableString(phaseData.actualEndDate),
  progress_percent:
    phaseData.progressPercent === "" || phaseData.progressPercent === null
      ? 0
      : Number(phaseData.progressPercent),
})

const describeValidationErrors = (detail) => {
  if (!Array.isArray(detail) || !detail.length) {
    return null
  }

  const described = detail
    .map((item) => {
      const labels = { supplier_person_id: "Fornecedor", estimated_amount: "Total estimado", items: "Produtos", quantity: "Quantidade", unit_price: "Valor unitário", unit_of_measure: "Unidade", discount_amount: "Desconto", title: "Título", product_id: "Produto" }
      const field = (item?.loc ?? []).filter((part) => part !== "body").map((part) => labels[part] ?? part).join(" · ")
      const messages = { missing: "campo obrigatório", uuid_parsing: "selecione um cadastro válido", greater_than: "informe um valor maior que zero", greater_than_equal: "informe um valor igual ou maior que zero", decimal_parsing: "informe um número válido", string_too_long: "texto acima do limite permitido", too_short: "informe pelo menos um item", decimal_max_places: "número com mais casas decimais que o permitido", decimal_max_digits: "valor acima do limite permitido" }
      const message = messages[item?.type] ?? "valor inválido; confira o preenchimento"
      return field ? `${field}: ${message}` : message
    })
    .filter(Boolean)

  return described.length ? `Dados recusados pelo servidor - ${described.join("; ")}.` : null
}

const toNullableNumber = (value) => {
  if (value === "" || value === null || value === undefined) {
    return null
  }

  if (typeof value === "number") {
    return Number.isNaN(value) ? null : value
  }

  const valueText = String(value).trim()
  const normalizedValue = valueText.includes(",")
    ? valueText.replace(/\s+/g, "").replace(/\./g, "").replace(",", ".").replace(/[^0-9.-]/g, "")
    : valueText.replace(/[^0-9.-]/g, "")
  const parsedValue = Number(normalizedValue)
  return Number.isNaN(parsedValue) ? null : parsedValue
}

const toUnitPayload = (unitData = {}) => ({
  code: String(unitData.code ?? "").trim(),
  description: toNullableString(unitData.description),
  unit_type: String(unitData.unitType ?? "").trim(),
  typology: toNullableString(unitData.typology),
  block_id: toNullableString(unitData.blockId),
  floor: toNullableString(unitData.floor),
  ideal_fraction: toNullableString(unitData.idealFraction),
  private_area: toNullableNumber(unitData.privateArea),
  total_area: toNullableNumber(unitData.totalArea),
  sale_price: toNullableNumber(unitData.salePrice),
  status: unitData.status,
  ...(unitData.correspondent !== undefined ? { correspondent: toNullableString(unitData.correspondent) } : {}),
  ...(unitData.correspondentDate !== undefined ? { correspondent_date: toNullableString(unitData.correspondentDate) } : {}),
  ...(unitData.clientSituation !== undefined ? { client_situation: toNullableString(unitData.clientSituation) } : {}),
  ...(unitData.clientSituationDate !== undefined ? { client_situation_date: toNullableString(unitData.clientSituationDate) } : {}),
  ...(unitData.processStatus !== undefined ? { process_status: toNullableString(unitData.processStatus) } : {}),
  ...(unitData.processStatusDate !== undefined ? { process_status_date: toNullableString(unitData.processStatusDate) } : {}),
  ...(unitData.originalUpdatedAt ? { expected_updated_at: unitData.originalUpdatedAt } : {}),
  ...(unitData.status === "delivered"
    && (!unitData.originalUpdatedAt || unitData.deliveryDate !== unitData.originalDeliveryDate)
    ? { delivery_date: toNullableString(unitData.deliveryDate) } : {}),
})

const toMeasurementPayload = (measurementData = {}) => ({
  purpose: measurementData.purpose ?? null,
  subcontract_id: toNullableString(measurementData.subcontractId),
  retention_details: measurementData.retentionDetails ?? [],
  unit_id: toNullableString(measurementData.unitId),
  schedule_phase_id: toNullableString(measurementData.schedulePhaseId),
  competence_date: toNullableString(measurementData.competenceDate),
  description: toNullableString(measurementData.description),
  gross_amount: toNullableNumber(measurementData.grossAmount),
  retentions_amount: toNullableNumber(measurementData.retentionsAmount),
  net_amount: toNullableNumber(measurementData.netAmount),
  measured_amount: toNullableNumber(measurementData.measuredAmount),
  due_date: toNullableString(measurementData.dueDate),
  supplier_person_id: toNullableString(measurementData.supplierPersonId),
  document_type: toNullableString(measurementData.documentType),
  document_number: toNullableString(measurementData.documentNumber),
})

const toProcurementPayload = (procurementData = {}) => ({
  code: toNullableString(procurementData.code),
  title: String(procurementData.title ?? "").trim(),
  description: toNullableString(procurementData.description),
  items: (procurementData.items ?? []).map((item) => ({
    product_id: item.productId,
    quantity: String(item.quantity ?? ""),
    unit_of_measure: toNullableString(item.unitOfMeasure),
    unit_price: String(item.unitPrice ?? "").trim() ? currencyInputToDecimal(item.unitPrice) : null,
    schedule_phase_id: toNullableString(item.schedulePhaseId),
    construction_unit_id: toNullableString(item.constructionUnitId),
  })),
  discount_amount: currencyInputToDecimal(procurementData.discountAmount),
  needed_by_date: toNullableString(procurementData.neededByDate),
  supplier_person_id: toNullableString(procurementData.supplierPersonId),
})

export async function fetchCashRegisterOptions({ bridge, search, preferred = false, registerId = null }) {
  const params = new URLSearchParams({ authorized_only: "true", page: "1", page_size: "50" })
  if (search) params.set("search", search)
  const erpApiBaseUrl = bridge?.erpApiBaseUrl || import.meta.env.VITE_ERP_API_URL || DEFAULT_ERP_API_URL
  const path = registerId
    ? `/v1/cash-registers/${registerId}`
    : preferred
      ? "/v1/cash-registers/preferred"
      : `/v1/cash-registers?${params}`
  return requestJson({
    bridge,
    baseUrl: erpApiBaseUrl,
    path,
  })
}

function erpLookup(bridge, path) {
  return requestJson({
    bridge, path,
    baseUrl: bridge?.erpApiBaseUrl || import.meta.env.VITE_ERP_API_URL || DEFAULT_ERP_API_URL,
  })
}

export async function getProjectBudget(bridge, projectId) {
  const path = `/v1/construction-budgets/projects/${projectId}`
  const details = await erpLookup(bridge, path)
  const active = details.versions_summary?.active
  if (!active) return null
  const { version } = await erpLookup(bridge, `${path}?version_id=${active.id}`)
  if (version?.status !== "active") throw new Error("Atualize o orçamento vigente.")
  return { id: version.id, lines: version.data.lines.filter((line) => line.phase_id) }
}

export function getProjectBudgetControl(bridge, projectId) {
  return erpLookup(bridge, `/v1/construction-budgets/projects/${projectId}/control`)
}

export async function listConstructionUnitsOfMeasure({ bridge }) {
  const units = []
  for (let page = 1; ; page++) {
    const result = await erpLookup(bridge, `/v1/unit-of-measure?scope=all&page_size=200&page=${page}`)
    units.push(...result.items)
    if (page >= result.total_pages) return units
  }
}

export async function getConstructionProductUnit({ bridge, productId }) {
  const product = await erpLookup(bridge, `/v1/product/${productId}`)
  return product.unit_of_measure?.code
}

export async function searchConstructionProducts({ bridge, search }) {
  const query = new URLSearchParams({ active: "true", nature: "MATERIAL", page: "1", page_size: "30" })
  if (String(search ?? "").trim()) query.set("search", String(search).trim())
  const erpApiBaseUrl = bridge?.erpApiBaseUrl || import.meta.env.VITE_ERP_API_URL || DEFAULT_ERP_API_URL
  const payload = await requestJson({
    bridge,
    path: `/v1/product?${query.toString()}`,
    baseUrl: erpApiBaseUrl,
  })
  return (payload.items ?? []).map((product) => ({
    id: product.id,
    code: product.code,
    description: product.description,
    unitOfMeasure: product.unit_of_measure?.code ?? "UN",
    costPrice: product.cost_price ?? null,
  }))
}

const currencyInputToDecimal = currencyDecimal

const toMeasurementItemPayload = (itemData = {}) => ({
  subcontract_item_id: toNullableString(itemData.subcontractItemId),
  quantity: itemData.quantity || null,
  description: toNullableString(itemData.description),
  service_template_id: toNullableString(itemData.serviceTemplateId),
  amount: toNullableNumber(itemData.amount),
  product_id: toNullableString(itemData.productId),
  product_description: toNullableString(itemData.productDescription),
  start_date: toNullableString(itemData.startDate),
  end_date: toNullableString(itemData.endDate),
  inspector_person_id: toNullableString(itemData.inspectorPersonId),
  ...(itemData.confirmUnitDuplicate ? { confirm_unit_duplicate: true } : {}),
  ...(itemData.confirmUnusualAmount ? { confirm_unusual_amount: true } : {}),
})

const toSalePaymentSourcePayload = (paymentSource = {}) => ({
  source_type: String(paymentSource.sourceType ?? "").trim(),
  amount: toNullableNumber(paymentSource.amount),
  due_date: toNullableString(paymentSource.dueDate),
  installments: Number(paymentSource.installments || 1),
})

const toSaleDocumentationPayload = (documentation = {}) => ({
  documentation_type_id: toNullableString(documentation.documentationTypeId),
  name: toNullableString(documentation.name),
  amount: toNullableNumber(documentation.amountValue),
})

async function requestJson({ bridge, path, method = "GET", body = null, baseUrl = null, signal = undefined, responseType = "json" }) {
  const apiBaseUrl = baseUrl || bridge?.constructionApiBaseUrl || DEFAULT_CONSTRUCTION_API_URL
  const headers = {
    ...(bridge?.getAuthHeaders?.() ?? {}),
  }

  if (!headers.Authorization || !headers["X-Company-ID"]) {
    throw new Error("Contexto autenticado da empresa indisponível.")
  }

  const isForm = body instanceof FormData
  if (body !== null && !isForm) {
    headers["Content-Type"] = "application/json"
  }

  const execute = async (overrideHeaders = headers) =>
    fetch(`${apiBaseUrl}${path}`, {
      method,
      headers: overrideHeaders,
      body: body === null ? undefined : isForm ? body : JSON.stringify(body),
      signal,
    })

  let response = await execute()

  if (response.status === 401 && typeof bridge?.refreshToken === "function") {
    const refreshedSession = await bridge.refreshToken()
    const retryHeaders = {
      ...headers,
      ...(refreshedSession?.token ? { Authorization: `Bearer ${refreshedSession.token}` } : {}),
    }
    response = await execute(retryHeaders)
  }

  if (!response.ok) {
    const fallback = "Não foi possível concluir a requisição do módulo de obras."
    let errorMessage = fallback
    let errorCode = null
    try {
      const payload = await response.json()
      errorCode = payload?.detail?.error_code ?? null
      const payloadDetails = payload?.details
      errorMessage =
        payload?.detail?.message ||
        payload?.message ||
        (typeof payloadDetails === "string" ? payloadDetails : payloadDetails?.message) ||
        // `detail` como TEXTO puro e o que toda recusa de autorizacao produz:
        // `raise HTTPException(detail="Permissao insuficiente no modulo de
        // Obras")`. Nenhuma das chaves acima existe nesse corpo, e sem este
        // ramo o 403 chegava como "Nao foi possivel concluir a requisicao" --
        // indistinguivel de queda de rede justamente no caso em que o operador
        // precisa saber que o problema e permissao, e nao tentar de novo.
        (typeof payload?.detail === "string" ? payload.detail : null) ||
        // Um 422 do FastAPI traz `detail` como LISTA de erros de campo, e nenhuma
        // das chaves acima existe nele: sem este ramo, toda recusa de contrato
        // virava a mensagem generica e o operador nao sabia o que corrigir.
        describeValidationErrors(payload?.detail) ||
        fallback
    } catch {
      errorMessage = fallback
    }
    const requestError = new Error(errorMessage)
    requestError.status = response.status
    requestError.errorCode = errorCode
    throw requestError
  }

  if (response.status === 204) {
    return null
  }

  return responseType === "blob" ? response.blob() : response.json()
}

const pendingSubcontractReads = new WeakMap()

export const subcontractRequest = ({ bridge, path, method = "GET", body = null }) => {
  const send = () => requestJson({ bridge, path: `/v1/construction${path}`, method, body })
  if (!bridge) return send()
  if (method !== "GET") {
    pendingSubcontractReads.delete(bridge)
    return send()
  }
  let pending = pendingSubcontractReads.get(bridge)
  if (!pending) {
    pending = new Map()
    pendingSubcontractReads.set(bridge, pending)
  }
  if (!pending.has(path)) pending.set(path, send().finally(() => pending.delete(path)))
  return pending.get(path)
}

export function fetchProjectCoordinates({ bridge, projectId, address, signal }) {
  const projectPath = projectId ? `/${encodeURIComponent(projectId)}` : ""
  return requestJson({
    bridge,
    path: `/v1/construction/projects${projectPath}/geocode`,
    method: "POST",
    body: address,
    signal,
  })
}

export async function fetchConstructionAddressByZip({ bridge, zipCode }) {
  const normalizedZip = stripNonDigits(zipCode).slice(0, 8)
  if (normalizedZip.length !== 8) {
    throw new Error("Informe um CEP válido com 8 dígitos.")
  }

  const erpApiBaseUrl = bridge?.erpApiBaseUrl || import.meta.env.VITE_ERP_API_URL || DEFAULT_ERP_API_URL
  const payload = await requestJson({
    bridge,
    path: `/v1/address/${normalizedZip}`,
    baseUrl: erpApiBaseUrl,
  })

  return toAddressView(payload)
}

export async function listConstructionProjects({
  bridge,
  page = 1,
  pageSize = 20,
  search = "",
  status = "",
  developmentType = "",
  startDate = "",
  endDate = "",
  buyerPersonId = "",
  withoutDiaryToday = false,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  })

  if (search.trim()) {
    query.set("search", search.trim())
  }

  if (buyerPersonId) {
    query.set("buyer_person_id", buyerPersonId)
  }

  // Os filtros vao para o servidor porque a lista pagina no servidor: filtrar
  // no navegador olharia so a pagina aberta e esconderia obra que casa com o
  // filtro duas paginas adiante.
  if (status) {
    query.set("status", status)
  }

  if (developmentType) {
    query.set("development_type", developmentType)
  }

  if (startDate) {
    query.set("start_date_from", startDate)
  }

  if (endDate) {
    query.set("start_date_to", endDate)
  }

  if (withoutDiaryToday) {
    query.set("without_diary_today", "true")
  }

  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects?${query.toString()}`,
  })

  return {
    items: (payload.items ?? []).map(toProjectView),
    total: payload.total ?? 0,
    page: payload.page ?? page,
    pageSize: payload.page_size ?? pageSize,
    totalPages: payload.total_pages ?? 0,
  }
}

export async function listConstructionPersonSummaries({
  bridge,
  search = "",
  page = 1,
  pageSize = 50,
  personId = null,
  businessRole = null,
  constructionUnitBuyer = false,
  constructionProjectId = null,
  signal = null,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  })

  if (search.trim()) {
    query.set("search", search.trim())
  }

  if (constructionUnitBuyer) {
    query.set("construction_unit_buyer", "true")
    if (constructionProjectId) {
      query.set("construction_project_id", String(constructionProjectId))
    }
  }

  // Papel comercial: o campo Corretor listava as 3.116 pessoas da empresa.
  // Com o recorte lista as 9 que tem o papel `broker`.
  if (businessRole) {
    query.set("business_role", String(businessRole))
  }

  // Uma pessoa pelo id. O formulario usa isto para mostrar o comprador e o
  // corretor que a unidade JA tem: o cadastro passou de 3.117 pessoas com a
  // migracao, o servidor limita a pagina a 50, e o selecionado quase nunca
  // cabe nelas -- o campo aparecia vazio com o id gravado.
  if (personId) {
    query.set("person_id", String(personId))
  }

  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal?.addEventListener("abort", cancel, { once: true })
  if (signal?.aborted) cancel()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, 15000)
  let payload
  try {
    payload = await requestJson({
      bridge,
      path: `/v1/construction/person-summaries?${query.toString()}`,
      signal: controller.signal,
    })
  } catch (requestError) {
    if (timedOut) throw new Error("A busca de pessoas demorou mais que o esperado. Tente novamente.")
    throw requestError
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener("abort", cancel)
  }

  return {
    items: (payload.items ?? []).map(toPersonSummaryView),
    total: payload.total ?? 0,
    page: payload.page ?? page,
    pageSize: payload.page_size ?? pageSize,
    totalPages: payload.total_pages ?? 0,
  }
}

export async function getConstructionProject({ bridge, projectId, signal }) {
  return toProjectView(await requestJson({ bridge, path: "/v1/construction/projects/" + projectId, signal }))
}

function projectContractBody(contractDraft, projectData) {
  const body = new FormData()
  if (contractDraft.sourceFileId) body.append("source_file_id", contractDraft.sourceFileId)
  else body.append("file", contractDraft.file)
  if (projectData) body.append("project_data", JSON.stringify(toProjectPayload(projectData)))
  return body
}

export function previewProjectContract({ bridge, projectId, contractDraft, signal }) {
  const body = projectContractBody(contractDraft)
  body.append("kind", "contract")
  if (projectId) body.append("project_id", projectId)
  return requestJson({ bridge, path: "/v1/construction/project-documents/preview", method: "POST", body, signal })
}

export async function createConstructionProject({ bridge, projectData, contractDraft }) {
  const payload = await requestJson({
    bridge,
    path: contractDraft ? "/v1/construction/projects/from-contract" : "/v1/construction/projects",
    method: "POST",
    body: contractDraft ? projectContractBody(contractDraft, projectData) : toProjectPayload(projectData),
  })

  return toProjectView(payload)
}

export async function updateConstructionProject({ bridge, projectId, projectData, contractDraft }) {
  const path = `/v1/construction/projects/${projectId}`
  const payload = await requestJson({
    bridge,
    path: contractDraft ? `${path}/from-contract` : path,
    method: "PATCH",
    body: contractDraft ? projectContractBody(contractDraft, projectData) : toProjectPayload(projectData),
  })

  return toProjectView(payload)
}

export async function deleteConstructionProject({ bridge, projectId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}`,
    method: "DELETE",
  })
}

export async function listConstructionBlocks({ bridge, projectId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/blocks`,
  })

  return {
    items: (payload.items ?? []).map(toBlockView),
    total: payload.total ?? 0,
  }
}

export async function createConstructionBlock({ bridge, projectId, blockData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/blocks`,
    method: "POST",
    body: toBlockPayload(blockData),
  })

  return toBlockView(payload)
}

export async function updateConstructionBlock({ bridge, blockId, blockData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/blocks/${blockId}`,
    method: "PATCH",
    body: toBlockPayload(blockData),
  })

  return toBlockView(payload)
}

export async function deleteConstructionBlock({ bridge, blockId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/blocks/${blockId}`,
    method: "DELETE",
  })
}

export async function listConstructionSchedulePhases({ bridge, projectId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/schedule-phases`,
  })

  return {
    items: (payload.items ?? []).map(toSchedulePhaseView),
    total: payload.total ?? 0,
  }
}

export async function createConstructionSchedulePhase({ bridge, projectId, phaseData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/schedule-phases`,
    method: "POST",
    body: toSchedulePhasePayload(phaseData),
  })

  return toSchedulePhaseView(payload)
}

export async function updateConstructionSchedulePhase({ bridge, phaseId, phaseData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/schedule-phases/${phaseId}`,
    method: "PATCH",
    body: { ...toSchedulePhasePayload(phaseData), ...(phaseData.confirmPending ? { confirm_pending: true } : {}) },
  })

  return toSchedulePhaseView(payload)
}

export async function deleteConstructionSchedulePhase({ bridge, phaseId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/schedule-phases/${phaseId}`,
    method: "DELETE",
  })
}

export async function getConstructionUnit({ bridge, unitId }) {
  const payload = await requestJson({ bridge, path: `/v1/construction/units/${unitId}` })
  return toUnitView(payload)
}

export async function listConstructionUnits({ bridge, projectId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/units`,
  })

  return {
    items: (payload.items ?? []).map(toUnitView),
    total: payload.total ?? 0,
  }
}

export async function createConstructionUnit({ bridge, projectId, unitData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/units`,
    method: "POST",
    body: toUnitPayload(unitData),
  })

  return toUnitView(payload)
}

export async function updateConstructionUnit({ bridge, unitId, unitData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}`,
    method: "PATCH",
    body: toUnitPayload(unitData),
  })

  return toUnitView(payload)
}

export async function deleteConstructionUnit({ bridge, unitId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}`,
    method: "DELETE",
  })
}

export async function reserveConstructionUnit({ bridge, unitId, reserveData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/reserve`,
    method: "POST",
    body: {
      buyer_person_id: reserveData.buyerPersonId,
      reservation_expires_at: toNullableString(reserveData.reservationExpiresAt),
    },
  })

  return toUnitView(payload)
}

export async function releaseConstructionUnitReservation({ bridge, unitId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/release`,
    method: "POST",
  })

  return toUnitView(payload)
}

export async function listUnitSaleValueHistory({ bridge, unitId, page = 1, pageSize = 20, direction = "desc" }) {
  const query = new URLSearchParams({ page: String(page), page_size: String(pageSize), direction })
  return requestJson({ bridge, path: `/v1/construction/units/${unitId}/sale-value-history?${query}` })
}

export async function updateSaleFinancing({ bridge, unitId, saleId, expectedUpdatedAt, saleData }) {
  return requestJson({
    bridge, path: `/v1/construction/units/${unitId}/confirm-sale`, method: "POST",
    body: {
      sale_id: saleId, expected_updated_at: expectedUpdatedAt,
      financing_completed: Boolean(saleData.financingCompleted), financing_date: toNullableString(saleData.financingDate),
    },
  })
}

export async function updateDeliveredSale({ bridge, unitId, saleId, saleData }) {
  const salePrice = toNullableNumber(saleData.salePrice)
  return requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/confirm-sale`,
    method: "POST",
    body: {
      sale_id: saleId,
      change_reason: toNullableString(saleData.changeReason),
      expected_updated_at: saleData.expectedUpdatedAt ?? null,
      ...(salePrice != null ? { sale_price: salePrice } : {}),
      broker_person_id: toNullableString(saleData.brokerPersonId),
      discount_amount: toNullableNumber(saleData.discountAmount) ?? 0,
      contract_signature_date: toNullableString(saleData.contractSignatureDate),
      financing_completed: Boolean(saleData.financingCompleted),
      financing_date: toNullableString(saleData.financingDate),
      sale_notes: toNullableString(saleData.saleNotes),
      bank_sources: saleData.bankSources.map(toSalePaymentSourcePayload),
      documentations: saleData.documentations.map(toSaleDocumentationPayload),
      ...(saleData.terminationTerms ? { termination_terms: toTerminationTermsPayload(saleData.terminationTerms) } : {}),
    },
  })
}

export async function confirmConstructionUnitSale({ bridge, unitId, saleData }) {
  const paymentSources = (saleData.paymentSources ?? []).map(toSalePaymentSourcePayload)
  // first_due_date e a data do SALDO -- e com ela que o backend grava a fonte
  // BALANCE. A precedencia era invertida: havendo qualquer fonte, o vencimento
  // da primeira (a entrada, quase sempre) vinha na frente e o vencimento do
  // saldo que o usuario escolheu era descartado, ancorando as parcelas na data
  // errada. A fonte so serve de fallback para venda que nao tem saldo.
  const firstPaymentDueDate = saleData.firstDueDate || paymentSources[0]?.due_date
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/confirm-sale`,
    method: "POST",
    body: {
      expected_updated_at: saleData.expectedUpdatedAt ?? null,
      buyer_person_id: saleData.buyerPersonId,
      secondary_buyer_person_id: toNullableString(saleData.secondaryBuyerPersonId),
      broker_person_id: toNullableString(saleData.brokerPersonId),
      sale_price: toNullableNumber(saleData.salePrice),
      discount_amount: toNullableNumber(saleData.discountAmount),
      financing_completed: Boolean(saleData.financingCompleted),
      financing_date: toNullableString(saleData.financingDate),
      contract_signature_date: toNullableString(saleData.contractSignatureDate),
      sale_notes: toNullableString(saleData.saleNotes),
      first_due_date: firstPaymentDueDate,
      installments: Number(saleData.installments || paymentSources[0]?.installments || 1),
      payment_sources: paymentSources.length ? paymentSources : null,
      documentations: (saleData.documentations ?? []).map(toSaleDocumentationPayload),
      ...(saleData.terminationTerms ? { termination_terms: toTerminationTermsPayload(saleData.terminationTerms) } : {}),
    },
  })

  return toUnitView(payload)
}

const toUnitSaleView = (sale) => ({
  id: sale.id,
  sequence: sale.sequence,
  status: sale.status,
  source: sale.source,
  buyerPersonId: sale.buyer_person_id ?? null,
  secondaryBuyerPersonId: sale.secondary_buyer_person_id ?? null,
  brokerPersonId: sale.broker_person_id ?? null,
  salePrice: sale.sale_price ?? null,
  discountAmount: sale.discount_amount ?? null,
  soldAt: sale.sold_at ?? null,
  financingCompleted: sale.financing_completed ?? false,
  financingDate: sale.financing_date ?? null,
  contractSignatureDate: sale.contract_signature_date ?? null,
  terminationTerms: toTerminationTermsView(sale.termination_terms),
  terminatedAt: sale.terminated_at ?? null,
  terminationDate: sale.termination_date ?? null,
  terminationReason: sale.termination_reason ?? "",
  terminationNotes: sale.termination_notes ?? "",
  externalTerminationId: sale.external_termination_id ?? null,
  transferredAt: sale.transferred_at ?? null,
  transferredToUnitId: sale.transferred_to_unit_id ?? null,
  transferredFromSaleId: sale.transferred_from_sale_id ?? null,
  refundAmount: sale.refund_amount ?? null,
  paidAmount: sale.paid_amount ?? null,
})

export async function listConstructionUnitSales({ bridge, unitId }) {
  const payload = await requestJson({ bridge, path: `/v1/construction/units/${unitId}/sales` })
  return (payload?.items ?? []).map(toUnitSaleView)
}

const toTerminationPayload = (terminationData = {}) => ({
  termination_date: terminationData.terminationDate,
  reason: String(terminationData.reason ?? "").trim(),
  notes: toNullableString(terminationData.notes),
  additional_refund: currencyDecimal(terminationData.additionalRefund || "0"),
  preview_version: toNullableString(terminationData.previewVersion),
  refund:
    terminationData.destination === "refund"
      ? {
          first_due_date: terminationData.refundFirstDueDate,
          installments: Number(terminationData.refundInstallments || 1),
          payment_method: terminationData.refundPaymentMethod || "PIX",
          supplier_bank_account_id: toNullableString(terminationData.refundBankAccountId),
        }
      : null,
})

export async function previewConstructionUnitTermination({ bridge, unitId, terminationData }) {
  return requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/termination/preview`,
    method: "POST",
    body: toTerminationPayload(terminationData),
  })
}

export async function terminateConstructionUnit({ bridge, unitId, terminationData }) {
  return requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/termination`,
    method: "POST",
    body: toTerminationPayload(terminationData),
  })
}

export async function reactivateConstructionUnitTermination({ bridge, unitId, reason }) {
  return requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/termination/reactivate`,
    method: "POST",
    body: { reason: String(reason ?? "").trim() },
  })
}

export async function listConstructionUnitBuyerCredits({ bridge, unitId }) {
  return requestJson({ bridge, path: `/v1/construction/units/${unitId}/customer-credits` })
}

export async function offsetConstructionUnitInstallmentWithCredit({
  bridge,
  unitId,
  installmentNumber,
  receivableId = null,
  amount,
  paidAt,
  observation,
}) {
  return requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/installments/${installmentNumber}/credit-offset`,
    method: "POST",
    body: {
      receivable_id: toNullableString(receivableId),
      amount: currencyDecimal(amount),
      paid_at: paidAt,
      observation: toNullableString(observation),
    },
  })
}

export async function updateConstructionUnitInstallment({
  bridge,
  unitId,
  installmentNumber,
  changes,
  receivableId = null,
}) {
  return requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/installments/${installmentNumber}`,
    method: "PATCH",
    body: { ...changes, receivable_id: toNullableString(receivableId) },
  })
}

export async function createConstructionUnitInstallments({ bridge, unitId, installmentData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/installments`,
    method: "POST",
    body: {
      receivable_id: toNullableString(installmentData.receivableId),
      starting_number: Number(installmentData.startingNumber || 1),
      count: Number(installmentData.count || 1),
      first_due_date: toNullableString(installmentData.firstDueDate),
      amount: toNullableNumber(installmentData.amount),
    },
  })

  return (payload ?? []).map(toReceivableInstallmentView)
}

// A baixa e por N formas de recebimento, e o ERP so aceita quando a soma fecha o
// que ha para receber. Cada linha leva o DINHEIRO daquela forma -- o principal
// amortizado e derivado la, porque o extrato bancario nao traz principal.
export async function payConstructionUnitInstallment({
  bridge,
  unitId,
  installmentNumber,
  paymentData,
  receivableId = null,
}) {
  return requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/installments/${installmentNumber}/pay`,
    method: "POST",
    body: {
      receivable_id: toNullableString(receivableId),
      partial_payment: Boolean(paymentData.partialPayment),
      idempotency_key: paymentData.idempotencyKey,
      renegotiation: paymentData.renegotiation,
      payments: paymentData.payments.map((line) => ({
        payment_method: line.paymentMethod,
        cash_register_id: line.paymentMethod === "CASH" ? toNullableString(line.cashRegisterId) : null,
        company_bank_account_id: line.paymentMethod === "CASH" ? null : toNullableString(line.companyBankAccountId),
        amount: toNullableNumber(line.amount),
        paid_at: line.paidAt ? `${line.paidAt}T12:00:00` : null,
        document_number: toNullableString(line.documentNumber),
      })),
      // Sempre numero, nunca ausente: campo omitido faz o ERP herdar o juros e a
      // multa combinados na parcela, e o rodape da tela fecharia numa conta
      // enquanto o servidor recusa por outra.
      interest: toNullableNumber(paymentData.interest) ?? 0,
      fine: toNullableNumber(paymentData.fine) ?? 0,
      discount: toNullableNumber(paymentData.discount) ?? 0,
      observation: toNullableString(paymentData.observation),
    },
  })
}

// Estorno da baixa inteira. Nao ha estorno por linha aqui: com recibo emitido a
// parcela e imutavel, e derrubar a baixa toda cancela o recibo e queima o numero.
export async function reverseConstructionUnitInstallment({
  bridge,
  unitId,
  installmentNumber,
  receivableId = null,
}) {
  return requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/installments/${installmentNumber}/reverse`,
    method: "POST",
    body: { receivable_id: toNullableString(receivableId) },
  })
}

export async function listErpPaymentMethods({ bridge }) {
  const erpApiBaseUrl = bridge?.erpApiBaseUrl || import.meta.env.VITE_ERP_API_URL || DEFAULT_ERP_API_URL
  const payload = await requestJson({
    bridge,
    path: "/v1/finance/payment-methods",
    baseUrl: erpApiBaseUrl,
  })
  return Array.isArray(payload) ? payload : []
}

// A conta que recebeu cada forma decide a conta contabil de debito
// (BANK_CASH_{id}). Sem a lista aqui, PIX no Itau e TED no Bradesco debitariam o
// mesmo razao -- o defeito que a conta por linha existe para corrigir.
export async function listErpCompanyBankAccounts({ bridge, distinguishAccounts = false }) {
  const erpApiBaseUrl = bridge?.erpApiBaseUrl || import.meta.env.VITE_ERP_API_URL || DEFAULT_ERP_API_URL
  const companyId = bridge?.companyContext?.companyId
  if (!companyId) {
    return []
  }

  const payload = await requestJson({
    bridge,
    path: `/v1/company/${companyId}`,
    baseUrl: erpApiBaseUrl,
  })

  return (payload?.financial_accounts ?? [])
    .filter((account) => account?.is_active !== false)
    .map((account) => {
      const label = account.bank_name || account.account_number || "Conta sem nome"
      const ending = String(account.account_number || "").slice(-4)
      return { id: account.id, label: distinguishAccounts && ending ? label + " · final " + ending : label }
    })
}

export async function deleteConstructionUnitInstallment({
  bridge,
  unitId,
  installmentNumber,
  reason,
  receivableId = null,
  notificationBatchId = null,
}) {
  const params = new URLSearchParams({ reason })
  if (notificationBatchId) params.set("notification_batch_id", notificationBatchId)
  if (receivableId) {
    params.set("receivable_id", String(receivableId))
  }

  const query = params.toString()
  await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/installments/${installmentNumber}${query ? `?${query}` : ""}`,
    method: "DELETE",
  })

  return true
}

export async function deleteConstructionUnitAdjustment({ bridge, unitId, receivableId, reason }) {
  const params = new URLSearchParams({ reason })
  await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/adjustments/${receivableId}?${params.toString()}`,
    method: "DELETE",
  })

  return true
}

export async function getConstructionProjectSummary({ bridge, projectId }) {
  const results = await Promise.allSettled([
    requestJson({ bridge, path: `/v1/construction/projects/${projectId}/summary` }),
    bridge?.canRead?.("fiscal_documents")
      ? requestJson({ bridge, baseUrl: bridge?.erpApiBaseUrl || import.meta.env.VITE_ERP_API_URL || DEFAULT_ERP_API_URL,
        path: `/v1/construction-service-invoices/projects/${projectId}/summary` })
      : Promise.resolve(null),
  ])
  if (results[0].status === "rejected") throw results[0].reason
  const payload = results[0].value

  return {
    invoices: results[1].status === "fulfilled" ? results[1].value : null,
    invoicesError: results[1].status === "rejected"
      ? results[1].reason?.message || "Não foi possível consultar o faturamento da obra." : "",
    scheduleStatus: payload.schedule_status ?? null,
    estimatedCostAmount: payload.estimated_cost_amount ?? null,
    remainingEstimatedCostAmount: payload.remaining_estimated_cost_amount ?? null,
    unitsCount: payload.units_count ?? 0,
    unitsSoldCount: payload.units_sold_count ?? 0,
    unitsReservedCount: payload.units_reserved_count ?? 0,
    unitsAvailableCount: payload.units_available_count ?? 0,
    unitsTotalAmount: payload.units_total_amount ?? 0,
    unitsSoldAmount: payload.units_sold_amount ?? 0,
    discountAmount: payload.discount_amount ?? 0,
    plannedCostAmount: payload.planned_cost_amount ?? 0,
    approvedRequisitionAmount: payload.approved_requisition_amount,
    committedOrderAmount: payload.committed_order_amount,
    realizedAmount: payload.realized_amount,
    legacyUnknownAmount: payload.legacy_unknown_amount,
    purchasePhases: payload.purchase_phases ?? [],
    purchaseTotalsUnavailableReason: payload.purchase_totals_unavailable_reason,
    measuredCostAmount: payload.measured_cost_amount ?? 0,
    paidCostAmount: payload.paid_cost_amount ?? 0,
    measurementsCount: payload.measurements_count ?? 0,
    measurementsApprovedCount: payload.measurements_approved_count ?? 0,
    procurementRequestsCount: payload.procurement_requests_count ?? 0,
    procurementApprovedCount: payload.procurement_approved_count ?? 0,
    receivablesCount: payload.receivables_count ?? 0,
    receivableTotalAmount: payload.receivable_total_amount ?? 0,
    receivedAmount: payload.received_amount ?? 0,
    openAmount: payload.open_amount ?? 0,
    overdueAmount: payload.overdue_amount ?? 0,
    overdueCount: payload.overdue_count ?? 0,
    erpUnavailableReason: payload.erp_unavailable_reason ?? "",
  }
}

const toReceivableInstallmentView = (installment) => ({
  id: installment.id,
  installmentNumber: installment.installment_number,
  totalInstallments: installment.total_installments,
  dueDate: installment.due_date,
  amount: installment.amount ?? null,
  paidAmount: installment.paid_amount ?? null,
  outstandingAmount: installment.outstanding_amount ?? null,
  paymentDate: installment.payment_date ?? null,
  status: installment.status,
  documentNumber: installment.document_number ?? "",
  bankSlips: installment.bank_slips ?? [],
  observation: installment.observation ?? "",
  paymentMethod: installment.payment_method ?? "",
  interest: installment.interest ?? null,
  fine: installment.fine ?? null,
  discount: installment.discount ?? null,
  // Com recibo definitivo emitido a parcela e somente leitura: e o que faz o
  // diálogo abrir travado em vez de deixar o operador digitar e o ERP recusar.
  hasIssuedReceipt: Boolean(installment.has_issued_receipt),
  partialWithoutCharges: Boolean(installment.partial_without_charges),
  payments: (installment.payments ?? []).map((payment) => ({
    id: payment.id,
    sequenceNumber: payment.sequence_number,
    settlementId: payment.settlement_id,
    paymentMethod: payment.payment_method ?? "",
    amount: payment.amount ?? null,
    netAmount: payment.net_amount ?? null,
    paidAt: payment.paid_at ?? null,
    documentNumber: payment.document_number ?? "",
  })),
})

export async function getConstructionUnitPaymentPlan({ bridge, unitId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/payment-plan`,
  })

  const plan = payload.payment_plan ?? {}

  return {
    constructionUnitId: payload.construction_unit_id,
    unitCode: payload.unit_code,
    salePrice: payload.sale_price ?? null,
    discountAmount: payload.discount_amount ?? null,
    documentationTotal: payload.documentation_total ?? null,
    totalCharged: payload.total_charged ?? null,
    installmentTotal: payload.installment_total ?? null,
    balanceTotal: payload.balance_total ?? null,
    hasBalanceToCharge: payload.has_balance_to_charge ?? null,
    chargeAvailabilityError: payload.charge_availability_error ?? null,
    settlementTotal: payload.settlement_total ?? null,
    commissionTotal: payload.commission_total ?? null,
    commissionPaidTotal: payload.commission_paid_total ?? null,
    commissionOffset: payload.commission_offset ?? null,
    commissions: (payload.commissions ?? []).map(toUnitCommissionView),
    historicalCommissions: (payload.historical_commissions ?? []).map(toUnitCommissionView),
    externalReceivableId: payload.external_receivable_id ?? null,
    externalReceivableStatus: payload.external_receivable_status ?? null,
    documentations: (payload.documentations ?? []).map((documentation) => ({
      id: documentation.id,
      documentationTypeId: documentation.documentation_type_id,
      name: documentation.name,
      amount: documentation.amount ?? null,
      sequenceNumber: documentation.sequence_number ?? 1,
    })),
    sources: (payload.sources ?? []).map((source) => ({
      sourceType: source.source_type,
      label: source.label,
      amount: source.amount ?? null,
      dueDate: source.due_date ?? null,
      installments: source.installments ?? 1,
      generatesInstallments: Boolean(source.generates_installments),
    })),
    paymentPlan: {
      receivableId: plan.receivable_id ?? null,
      receivableStatus: plan.receivable_status ?? null,
      receivableDescription: plan.receivable_description ?? "",
      receivableTotalAmount: plan.receivable_total_amount ?? null,
      contractId: plan.contract_id ?? null,
      contractCode: plan.contract_code ?? "",
      contractStatus: plan.contract_status ?? "",
      contractContentHtml: plan.contract_content_html ?? "",
      installmentsTotal: plan.installments_total ?? 0,
      paidTotal: plan.paid_total ?? 0,
      openTotal: plan.open_total ?? 0,
      overdueCount: plan.overdue_count ?? 0,
      erpUnavailableReason: plan.erp_unavailable_reason ?? "",
      installments: (plan.installments ?? []).map(toReceivableInstallmentView),
      adjustments: (plan.adjustments ?? []).map((adjustment) => ({
        receivableId: adjustment.receivable_id,
        receivableStatus: adjustment.receivable_status ?? "",
        description: adjustment.description ?? "",
        totalAmount: adjustment.total_amount ?? null,
        reason: adjustment.reason ?? "",
        installmentsTotal: adjustment.installments_total ?? 0,
        paidTotal: adjustment.paid_total ?? 0,
        openTotal: adjustment.open_total ?? 0,
        overdueCount: adjustment.overdue_count ?? 0,
        installments: (adjustment.installments ?? []).map(toReceivableInstallmentView),
      })),
    },
  }
}

const toUnitCommissionView = (commission) => ({
  id: commission.id,
  unitId: commission.unit_id,
  beneficiaryPersonId: commission.beneficiary_person_id,
  sequenceNumber: commission.sequence_number,
  amount: commission.amount ?? null,
  dueDate: commission.due_date ?? null,
  paymentDate: commission.payment_date ?? null,
  paymentMethod: commission.payment_method ?? null,
  updatedAt: commission.updated_at,
  status: commission.status ?? null,
  composesSalePrice: Boolean(commission.composes_sale_price),
  receiptTemplateId: commission.receipt_template_id ?? null,
  documentNumber: commission.document_number ?? "",
  notes: commission.notes ?? "",
})

export async function listConstructionUnitCommissions({ bridge, unitId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/commissions`,
  })

  return {
    items: (payload.items ?? []).map(toUnitCommissionView),
    total: payload.total ?? 0,
  }
}

export async function createConstructionUnitCommissions({ bridge, unitId, commissionData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/commissions`,
    method: "POST",
    body: {
      beneficiary_person_id: commissionData.beneficiaryPersonId,
      amount: toNullableNumber(commissionData.amount),
      due_date: toNullableString(commissionData.dueDate),
      installments: Number(commissionData.installments || 1),
      document_number: toNullableString(commissionData.documentNumber),
      notes: toNullableString(commissionData.notes),
    },
  })

  return {
    items: (payload.items ?? []).map(toUnitCommissionView),
    total: payload.total ?? 0,
  }
}

export async function updateConstructionUnitCommission({ bridge, commissionId, commissionData, expectedUpdatedAt }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/commissions/${commissionId}`,
    method: "PATCH",
    body: {
      expected_updated_at: expectedUpdatedAt,
      beneficiary_person_id: toNullableString(commissionData.beneficiaryPersonId),
      amount: toNullableNumber(commissionData.amount),
      due_date: toNullableString(commissionData.dueDate),
      document_number: toNullableString(commissionData.documentNumber),
      notes: toNullableString(commissionData.notes),
    },
  })

  return toUnitCommissionView(payload)
}

export async function settleConstructionUnitCommission({ bridge, commissionId, paymentDate, paymentMethod, expectedUpdatedAt }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/commissions/${commissionId}/settle`,
    method: "POST",
    body: {
      payment_date: toNullableString(paymentDate),
      payment_method: toNullableString(paymentMethod),
      expected_updated_at: expectedUpdatedAt,
    },
  })

  return toUnitCommissionView(payload)
}

export async function completeConstructionUnitCommissionPaymentMethod({ bridge, commissionId, paymentMethod, expectedUpdatedAt }) {
  return requestJson({
    bridge,
    path: `/v1/construction/commissions/${commissionId}/payment-method`,
    method: "PATCH",
    body: { payment_method: paymentMethod, expected_updated_at: expectedUpdatedAt },
  })
}

export async function deleteConstructionUnitCommission({ bridge, commissionId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/commissions/${commissionId}`,
    method: "DELETE",
  })

  return true
}

export async function createConstructionUnitAdjustment({ bridge, unitId, adjustmentData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/units/${unitId}/adjustments`,
    method: "POST",
    body: {
      amount: toNullableNumber(adjustmentData.amount),
      installments: Number(adjustmentData.installments || 1),
      first_due_date: toNullableString(adjustmentData.firstDueDate),
      reason: toNullableString(adjustmentData.reason),
    },
  })

  return {
    constructionUnitId: payload.construction_unit_id ?? null,
    contractId: payload.contract_id ?? null,
    receivableId: payload.receivable_id ?? null,
    receivableStatus: payload.receivable_status ?? "",
    totalAmount: payload.total_amount ?? null,
    installments: payload.installments ?? 1,
  }
}

export async function listErpReceiptTemplates({ bridge }) {
  const erpApiBaseUrl = bridge?.erpApiBaseUrl || import.meta.env.VITE_ERP_API_URL || DEFAULT_ERP_API_URL
  const payload = await requestJson({
    bridge,
    path: "/v1/receipt-templates/?page=1&page_size=200",
    baseUrl: erpApiBaseUrl,
  })

  return {
    items: (payload.items ?? []).map((template) => ({
      id: template.id,
      name: template.name,
      isActive: template.is_active ?? true,
    })),
    total: payload.total ?? 0,
  }
}

// --- recibo da parcela ---
//
// Vai DIRETO ao ERP, com o token do operador -- o mesmo caminho de
// `listErpReceiptTemplates` e `listErpPaymentMethods`. Nao passa pelo Obras de
// proposito: o salto service-to-service usaria a chave do servico e apagaria as
// permissoes `receipt.*` de quem esta na tela. Emitir recibo e ato do operador,
// nao do modulo.
const erpBaseUrl = (bridge) =>
  bridge?.erpApiBaseUrl || import.meta.env.VITE_ERP_API_URL || DEFAULT_ERP_API_URL

const toReceiptView = (receipt) =>
  receipt
    ? {
        id: receipt.id,
        receiptNumber: receipt.receipt_number ?? "",
        status: receipt.status ?? "",
        totalPaid: receipt.total_paid ?? null,
        issueDate: receipt.issue_date ?? null,
        // Nulo enquanto o recibo existe so como registro: o PDF so nasce quando
        // o recibo deixa de ser provisorio.
        pdfPath: receipt.pdf_path ?? null,
        personName: receipt.person_name ?? null,
      }
    : null

export async function getErpReceiptByInstallment({ bridge, installmentId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/receipts/by-installment/${installmentId}`,
    baseUrl: erpBaseUrl(bridge),
  })
  return toReceiptView(payload)
}

export const listErpInstallmentReceipts = ({ bridge, installmentId, page = 1 }) => requestJson({
  bridge, baseUrl: erpBaseUrl(bridge),
  path: `/v1/receipts/search?installment_id=${installmentId}&status=ISSUED&page=${page}&page_size=20`,
})

export async function generateErpReceiptForInstallment({ bridge, installmentId }) {
  const payload = await requestJson({
    bridge,
    method: "POST",
    path: `/v1/receipts/generate-for-installment/${installmentId}`,
    baseUrl: erpBaseUrl(bridge),
  })
  return toReceiptView(payload)
}

// O PDF nao passa por `requestJson`: aquela funcao sempre faz `.json()` e
// engasgaria no binario. Repete o minimo -- cabecalhos, retry de 401 e a
// mensagem de erro -- para nao mexer no caminho que todas as outras usam.
export async function downloadErpPdf({ bridge, path, fallbackMessage }) {
  const headers = { ...(bridge?.getAuthHeaders?.() ?? {}) }
  if (!headers.Authorization || !headers["X-Company-ID"]) {
    throw new Error("Contexto autenticado da empresa indisponível.")
  }

  const url = `${erpBaseUrl(bridge)}${path}`
  let response = await fetch(url, { headers })

  if (response.status === 401 && typeof bridge?.refreshToken === "function") {
    const refreshed = await bridge.refreshToken()
    response = await fetch(url, {
      headers: {
        ...headers,
        ...(refreshed?.token ? { Authorization: `Bearer ${refreshed.token}` } : {}),
      },
    })
  }

  if (!response.ok) {
    let mensagem = fallbackMessage
    try {
      const payload = await response.json()
      mensagem = payload?.detail?.message || payload?.message || payload?.detail || mensagem
    } catch {
      // corpo vazio ou binario: fica a mensagem padrao
    }
    throw new Error(typeof mensagem === "string" ? mensagem : fallbackMessage)
  }

  return response.blob()
}

export const downloadErpReceiptPdf = ({ bridge, receiptId }) => downloadErpPdf({
  bridge, path: `/v1/receipts/${receiptId}/pdf`, fallbackMessage: "Não foi possível baixar o PDF do recibo.",
})

export const printErpBankSlips = ({ bridge, ids, unitId, layout = "FULL_PAGE" }) => requestJson({
  bridge, baseUrl: erpBaseUrl(bridge), path: "/v1/bank-slips/print", method: "POST", body: { bank_slip_ids: ids, construction_unit_id: unitId, layout },
})

export async function listConstructionDocumentationTypes({ bridge, search = null, onlyActive = true } = {}) {
  const params = new URLSearchParams()
  if (search) {
    params.set("search", search)
  }

  params.set("only_active", onlyActive ? "true" : "false")

  const payload = await requestJson({
    bridge,
    path: `/v1/construction/documentation-types?${params.toString()}`,
  })

  return {
    items: (payload.items ?? []).map(toDocumentationTypeView),
    total: payload.total ?? 0,
  }
}

export async function listConstructionServiceTemplates({
  bridge,
  search = null,
  onlyActive = true,
  onlyDeleted = false,
  projectId = null,
} = {}) {
  const params = new URLSearchParams()
  if (search) {
    params.set("search", search)
  }

  params.set("only_active", onlyActive ? "true" : "false")
  params.set("only_deleted", onlyDeleted ? "true" : "false")
  if (projectId) {
    params.set("project_id", projectId)
  }

  const payload = await requestJson({
    bridge,
    path: `/v1/construction/service-templates?${params.toString()}`,
  })

  return {
    items: (payload.items ?? []).map(toServiceTemplateView),
    total: payload.total ?? 0,
    restrictedToProject: Boolean(payload.restricted_to_project),
  }
}

export async function listConstructionProjectServices({ bridge, projectId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/service-templates`,
  })

  return {
    items: (payload.items ?? []).map(toServiceTemplateView),
    total: payload.total ?? 0,
  }
}

export async function replaceConstructionProjectServices({ bridge, projectId, serviceTemplateIds }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/service-templates`,
    method: "PUT",
    body: { service_template_ids: serviceTemplateIds },
  })

  return {
    items: (payload.items ?? []).map(toServiceTemplateView),
    total: payload.total ?? 0,
  }
}

export async function listConstructionServiceTemplateAudits({ bridge, serviceTemplateId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/service-templates/${serviceTemplateId}/audits`,
  })

  return {
    items: (payload.items ?? []).map(toServiceTemplateAuditView),
    total: payload.total ?? 0,
  }
}

export async function createConstructionServiceTemplate({ bridge, templateData }) {
  const payload = await requestJson({
    bridge,
    path: "/v1/construction/service-templates",
    method: "POST",
    body: toServiceTemplatePayload(templateData),
  })

  return toServiceTemplateView(payload)
}

export async function replaceConstructionServiceTemplate({ bridge, serviceTemplateId, templateData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/service-templates/${serviceTemplateId}`,
    method: "PUT",
    body: toServiceTemplatePayload(templateData),
  })

  return toServiceTemplateView(payload)
}

export async function updateConstructionServiceTemplate({ bridge, serviceTemplateId, templateData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/service-templates/${serviceTemplateId}`,
    method: "PATCH",
    body: {
      name: toNullableString(templateData.name),
      product_id: templateData.productId || null,
      is_active: templateData.isActive,
    },
  })

  return toServiceTemplateView(payload)
}

export async function deleteConstructionServiceTemplate({ bridge, serviceTemplateId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/service-templates/${serviceTemplateId}`,
    method: "DELETE",
  })
}

export async function downloadConstructionServiceTemplateExample({ bridge }) {
  const apiBaseUrl = bridge?.constructionApiBaseUrl || DEFAULT_CONSTRUCTION_API_URL
  const headers = { ...(bridge?.getAuthHeaders?.() ?? {}) }

  if (!headers.Authorization || !headers["X-Company-ID"]) {
    throw new Error("Contexto autenticado da empresa indisponível.")
  }

  const response = await fetch(`${apiBaseUrl}/v1/construction/service-templates/example`, { headers })

  if (!response.ok) {
    throw new Error("Não foi possível baixar o modelo da planilha.")
  }

  return response.blob()
}

export async function importConstructionServiceTemplates({ bridge, files, mode = "create", revisions = {} }) {
  return uploadServiceTemplateFiles({ bridge, files, revisions, path: `/v1/construction/service-templates/import?mode=${mode}` })
}

export async function importConstructionProjectServices({ bridge, projectId, files }) {
  return uploadServiceTemplateFiles({
    bridge,
    files,
    path: `/v1/construction/projects/${projectId}/service-templates/import`,
  })
}

async function uploadServiceTemplateFiles({ bridge, files, path, revisions = {} }) {
  const apiBaseUrl = bridge?.constructionApiBaseUrl || DEFAULT_CONSTRUCTION_API_URL
  const headers = { ...(bridge?.getAuthHeaders?.() ?? {}) }

  if (!headers.Authorization || !headers["X-Company-ID"]) {
    throw new Error("Contexto autenticado da empresa indisponível.")
  }

  const formData = new FormData()
  formData.append("expected_revisions", JSON.stringify(revisions))
  for (const file of files) {
    formData.append("files", file, file.name)
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    headers,
    body: formData,
  })

  if (!response.ok) {
    let errorMessage = "Não foi possível importar a planilha de serviços."
    try {
      const payload = await response.json()
      errorMessage = payload?.detail?.message || payload?.detail || payload?.message || errorMessage
    } catch {
      // resposta sem corpo JSON mantém a mensagem padrão
    }
    throw new Error(typeof errorMessage === "string" ? errorMessage : "Falha ao importar a planilha.")
  }

  const payload = await response.json()

  return {
    results: (payload.results ?? []).map((result) => ({
      revisionToken: result.revision_token ?? null,
      changes: result.changes ?? [],
      existingItemsCount: result.existing_items_count ?? 0,
      fileName: result.file_name,
      status: result.status,
      serviceTemplateId: result.service_template_id ?? null,
      serviceName: result.service_name ?? "",
      itemsCount: result.items_count ?? 0,
      sectionsCount: result.sections_count ?? 0,
      message: result.message ?? "",
      linked: result.linked ?? null,
    })),
    created: payload.created ?? 0,
    updated: payload.updated ?? 0,
    skipped: payload.skipped ?? 0,
    failed: payload.failed ?? 0,
  }
}

export async function submitConstructionMeasurement({ bridge, measurementId, reason }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurements/${measurementId}/submit`,
    method: "POST",
    ...(reason ? { body: { reason } } : {}),
  })

  return toMeasurementView(payload)
}

export async function listConstructionMeasurementItems({ bridge, measurementId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurements/${measurementId}/items`,
  })

  return {
    items: (payload.items ?? []).map(toMeasurementItemView),
    total: payload.total ?? 0,
    totalAmount: payload.total_amount ?? 0,
  }
}

export async function createConstructionMeasurementItem({ bridge, measurementId, itemData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurements/${measurementId}/items`,
    method: "POST",
    body: toMeasurementItemPayload(itemData),
  })

  return toMeasurementItemView(payload)
}

export async function reviewConstructionChecklist({ bridge, measurementId, inspectionIds, startDate, endDate }) {
  await requestJson({
    bridge, path: `/v1/construction/measurements/${measurementId}/checklist-review`, method: "POST",
    body: { inspection_ids: inspectionIds, start_date: startDate, end_date: endDate },
  })
}

export async function createConstructionMeasurementItems({ bridge, measurementId, items }) {
  const payload = await requestJson({ bridge,
    path: `/v1/construction/measurements/${measurementId}/items`, method: "POST",
    body: items.map(toMeasurementItemPayload),
  })
  return { items: (payload.items ?? []).map(toMeasurementItemView), total: payload.total ?? 0 }
}

export async function updateConstructionMeasurementItem({ bridge, itemId, itemData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurement-items/${itemId}`,
    method: "PATCH",
    body: toMeasurementItemPayload(itemData),
  })

  return toMeasurementItemView(payload)
}

export async function updateConstructionMeasurementItemPeriod({
  bridge, itemId, schedulePhaseId, startDate, endDate, amount, confirmUnusualAmount,
}) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurement-items/${itemId}`,
    method: "PATCH",
    body: {
      ...(schedulePhaseId !== undefined ? { schedule_phase_id: toNullableString(schedulePhaseId) } : {}),
      ...(startDate !== undefined ? { start_date: toNullableString(startDate) } : {}),
      ...(endDate !== undefined ? { end_date: toNullableString(endDate) } : {}),
      ...(amount !== undefined ? { amount: toNullableNumber(amount) } : {}),
      ...(confirmUnusualAmount ? { confirm_unusual_amount: true } : {}),
    },
  })
  return toMeasurementItemView(payload)
}

export async function deleteConstructionMeasurementItem({ bridge, itemId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/measurement-items/${itemId}`,
    method: "DELETE",
  })
}

export async function createConstructionMeasurementInspection({ bridge, itemId, inspectionData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurement-items/${itemId}/inspections`,
    method: "POST",
    body: {
      description: inspectionData.description,
      verification_method: toNullableString(inspectionData.verificationMethod),
      start_date: toNullableString(inspectionData.startDate),
      end_date: toNullableString(inspectionData.endDate),
      inspector_person_id: toNullableString(inspectionData.inspectorPersonId),
    },
  })

  return toMeasurementInspectionView(payload)
}

export async function verifyConstructionMeasurementInspection({
  bridge,
  inspectionId,
  status,
  comment = "",
  inspectorPersonId = null,
  inspectedOn = null,
  openOccurrence = false,
}) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurement-inspections/${inspectionId}/verify`,
    method: "POST",
    body: {
      status,
      comment: comment || null,
      inspector_person_id: inspectorPersonId || null,
      inspected_on: inspectedOn || null,
      open_occurrence: openOccurrence,
    },
  })

  return toMeasurementInspectionView(payload)
}

export async function listConstructionInspectionRounds({ bridge, inspectionId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurement-inspections/${inspectionId}/rounds`,
  })

  return {
    items: (payload.items ?? []).map(toInspectionRoundView),
    total: payload.total ?? 0,
  }
}

export async function deleteConstructionMeasurementInspection({ bridge, inspectionId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/measurement-inspections/${inspectionId}`,
    method: "DELETE",
  })
}

export async function createConstructionMeasurementOccurrence({ bridge, itemId, occurrenceData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurement-items/${itemId}/occurrences`,
    method: "POST",
    body: {
      problem: occurrenceData.problem,
      solution: toNullableString(occurrenceData.solution),
      opened_at: toNullableString(occurrenceData.openedAt),
      inspector_person_id: toNullableString(occurrenceData.inspectorPersonId),
    },
  })

  return toMeasurementOccurrenceView(payload)
}

export async function updateConstructionMeasurementOccurrence({ bridge, occurrenceId, occurrenceData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurement-occurrences/${occurrenceId}`,
    method: "PATCH",
    body: {
      problem: toNullableString(occurrenceData.problem),
      solution: toNullableString(occurrenceData.solution),
      status: toNullableString(occurrenceData.status),
      closed_at: toNullableString(occurrenceData.closedAt),
    },
  })

  return toMeasurementOccurrenceView(payload)
}

export async function deleteConstructionMeasurementOccurrence({ bridge, occurrenceId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/measurement-occurrences/${occurrenceId}`,
    method: "DELETE",
  })
}

export async function listConstructionMeasurements({ bridge, projectId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/measurements`,
  })

  return {
    items: (payload.items ?? []).map(toMeasurementView),
    total: payload.total ?? 0,
  }
}

export async function createConstructionMeasurement({ bridge, projectId, measurementData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/measurements`,
    method: "POST",
    body: toMeasurementPayload(measurementData),
  })

  return toMeasurementView(payload)
}

export async function updateConstructionMeasurement({ bridge, measurementId, measurementData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurements/${measurementId}`,
    method: "PATCH",
    body: toMeasurementPayload(measurementData),
  })

  return toMeasurementView(payload)
}

export async function approveConstructionMeasurement({ bridge, measurementId, reason }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurements/${measurementId}/approve`,
    method: "POST",
    ...(reason ? { body: { reason } } : {}),
  })

  return toMeasurementView(payload)
}

export async function listMeasurementPayableCandidates({ bridge, measurementId, search = "" }) {
  const params = new URLSearchParams()
  if (search) {
    params.set("search", search)
  }

  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurements/${measurementId}/payable-candidates?${params.toString()}`,
  })

  return (payload.items ?? []).map((item) => ({
    id: item.id,
    documentNumber: item.document_number ?? null,
    description: item.description ?? "",
    documentTypeLabel: item.document_type_label ?? "",
    issueDate: item.issue_date ?? null,
    totalAmount: item.total_amount ?? null,
    status: item.status ?? "",
  }))
}

const toPayableDocumentView = (item) => ({
  id: item.id,
  documentNumber: item.document_number ?? null,
  description: item.description ?? "",
  documentTypeLabel: item.document_type_label ?? "",
  issueDate: item.issue_date ?? null,
  totalAmount: item.total_amount ?? null,
  status: item.status ?? "",
  coveredCount: Number(item.covered_count ?? 0),
  coveredAmount: Number(item.covered_amount ?? 0),
  contractCoveredCount: Number(item.contract_covered_count ?? 0),
  globalCoveredCount: Number(item.global_covered_count ?? 0),
  netAmount: item.net_amount ?? item.total_amount ?? null,
  personId: item.person_id ?? null,
  personName: item.person_name ?? "",
})

const zeroValueQuery = (filters = {}) => {
  const params = new URLSearchParams()
  const keys = {
    supplierPersonId: "supplier_person_id",
    payableDocumentId: "payable_document_id",
    blockId: "block_id",
    unitSearch: "unit_search",
    dueFrom: "due_from",
    dueTo: "due_to",
    search: "search",
    subcontractId: "subcontract_id",
    schedulePhaseId: "schedule_phase_id",
    competenceFrom: "competence_from",
    competenceTo: "competence_to",
  }
  for (const [key, param] of Object.entries(keys)) {
    if (filters[key]) {
      params.set(param, filters[key])
    }
  }
  return params
}

export async function listZeroValueSuppliers({ bridge, projectId }) {
  const payload = await requestJson({ bridge, path: `/v1/construction/projects/${projectId}/zero-value-suppliers` })
  return (payload ?? []).map((item) => ({ supplierPersonId: item.supplier_person_id, openCount: item.open_count }))
}

export async function listZeroValueMeasurements({ bridge, projectId, filters, page = 1, pageSize = 50 }) {
  const params = zeroValueQuery(filters)
  params.set("page", String(page))
  params.set("page_size", String(pageSize))
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/zero-value-measurements?${params.toString()}`,
  })
  return {
    items: (payload.items ?? []).map((item) => ({
      id: item.id,
      code: item.code,
      sequenceNumber: item.sequence_number ?? null,
      unitId: item.unit_id ?? null,
      unitCode: item.unit_code ?? "",
      unitDescription: item.unit_description ?? "",
      blockId: item.block_id ?? null,
      blockName: item.block_name ?? "",
      dueDate: item.due_date ?? null,
      competenceDate: item.competence_date ?? null,
      description: item.description ?? "",
      netAmount: item.net_amount ?? null,
    })),
    total: payload.total ?? 0,
    page: payload.page ?? page,
    pageSize: payload.page_size ?? pageSize,
    totalPages: payload.total_pages ?? 0,
  }
}

export async function listZeroValueMeasurementIds({ bridge, projectId, filters }) {
  const params = zeroValueQuery(filters)
  return requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/zero-value-measurements/ids?${params.toString()}`,
  })
}

export async function listSharedPayables({ bridge, projectId, subcontractId = "", withoutContract = false }) {
  const params = new URLSearchParams()
  if (subcontractId) params.set("subcontract_id", subcontractId)
  if (withoutContract) params.set("without_contract", "true")
  const query = params.size ? `?${params}` : ""
  const payload = await requestJson({ bridge, path: `/v1/construction/projects/${projectId}/shared-payables${query}` })
  return (payload.items ?? []).map(toPayableDocumentView)
}

export async function listSharedPayableCandidates({ bridge, projectId, supplierPersonId, search = "" }) {
  const params = new URLSearchParams({ supplier_person_id: supplierPersonId })
  if (search) {
    params.set("search", search)
  }
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/shared-payable-candidates?${params.toString()}`,
  })
  return (payload.items ?? []).map(toPayableDocumentView)
}

export async function linkSharedPayable({ bridge, projectId, payableDocumentId, measurementIds, subcontractId = null }) {
  return requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/shared-payables/${payableDocumentId}/measurements`,
    method: "POST",
    body: { measurement_ids: measurementIds, ...(subcontractId ? { subcontract_id: subcontractId } : {}) },
  })
}

export async function getConstructionMeasurement({ bridge, measurementId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurements/${measurementId}`,
  })

  return toMeasurementView(payload)
}

export async function linkMeasurementPayable({ bridge, measurementId, payableDocumentId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurements/${measurementId}/link-payable`,
    method: "POST",
    body: { payable_document_id: payableDocumentId },
  })

  return toMeasurementView(payload)
}

export async function rejectConstructionMeasurement({ bridge, measurementId, reason }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/measurements/${measurementId}/reject`,
    method: "POST",
    body: {
      reason: toNullableString(reason),
    },
  })

  return toMeasurementView(payload)
}

export async function deleteConstructionMeasurement({ bridge, measurementId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/measurements/${measurementId}`,
    method: "DELETE",
  })
}

export async function listConstructionProcurementRequests({ bridge, projectId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/procurement-requests`,
  })

  return {
    items: (payload.items ?? []).map(toProcurementView),
    total: payload.total ?? 0,
  }
}

export async function createConstructionProcurementRequest({ bridge, projectId, procurementData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/projects/${projectId}/procurement-requests`,
    method: "POST",
    body: toProcurementPayload(procurementData),
  })

  return toProcurementView(payload)
}

export async function updateConstructionProcurementRequest({ bridge, procurementRequestId, procurementData }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/procurement-requests/${procurementRequestId}`,
    method: "PATCH",
    body: toProcurementPayload(procurementData),
  })

  return toProcurementView(payload)
}

export async function submitConstructionProcurementRequest({ bridge, procurementRequestId }) {
  const payload = await requestJson({
    bridge,
    path: `/v1/construction/procurement-requests/${procurementRequestId}/submit`,
    method: "POST",
  })

  return toProcurementView(payload)
}

export async function deleteConstructionProcurementRequest({ bridge, procurementRequestId }) {
  await requestJson({
    bridge,
    path: `/v1/construction/procurement-requests/${procurementRequestId}`,
    method: "DELETE",
  })
}

export {
  requestJson,
  toBlockPayload,
  toProcurementPayload,
  toProjectPayload,
  toProjectView,
  toSchedulePhasePayload,
  toMeasurementPayload,
  toUnitPayload,
}

export const bankSlipErpOperation = ({ bridge, path, method = "POST", body = null }) =>
  requestJson({ bridge, baseUrl: erpBaseUrl(bridge), path: `/v1/bank-slips${path}`, method, body })

export const downloadErpCommissionReceiptPdf = ({ bridge, commissionId, unitId }) => downloadErpPdf({
  bridge, path: `/v1/receipts/construction-commissions/${commissionId}/pdf?unit_id=${encodeURIComponent(unitId)}`,
  fallbackMessage: "Não foi possível baixar o recibo do sinal.",
})

export function searchUnitTransferTargets({ bridge, unitId, search }) {
  const query = new URLSearchParams({ page_size: "50" })
  if (search?.trim().length >= 4) query.set("search", search.trim())
  return requestJson({ bridge, path: `/v1/construction/units/${unitId}/transfer-targets?${query}` })
}

export function previewUnitTransfer({ bridge, unitId, data }) {
  return requestJson({ bridge, path: `/v1/construction/units/${unitId}/transfer/preview`, method: "POST", body: data })
}

export function applyUnitTransfer({ bridge, unitId, data }) {
  return requestJson({ bridge, path: `/v1/construction/units/${unitId}/transfer`, method: "POST", body: data })
}

export function listUnitTransfers({ bridge, unitId }) {
  return requestJson({ bridge, path: `/v1/construction/units/${unitId}/transfers` })
}

export function retryUnitTransfer({ bridge, unitId, transferId }) {
  return requestJson({ bridge, path: `/v1/construction/units/${unitId}/transfers/${transferId}/retry`, method: "POST" })
}

export function listUnitBuyerHistory({ bridge, unitId }) {
  return requestJson({ bridge, path: `/v1/construction/units/${unitId}/buyer-history` })
}
