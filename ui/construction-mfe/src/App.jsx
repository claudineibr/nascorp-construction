import { canRestoreProjectTab } from "./features/initialProjectTab.js"
import {
  useUnitBankSlipOperations,
  UnitBankSlipOperationDialogs,
  bankSlipGenerationReason,
  cancelableBankSlip,
  reconcilableBankSlip,
  retryableBankSlip,
} from "./features/UnitBankSlipOperations.jsx"
import { UnitTrackingFields } from "./features/UnitTrackingFields.jsx"
import { CashRegisterPicker } from "./components/CashRegisterPicker.jsx"
import { DeleteInstallmentsDialog } from "./features/DeleteInstallmentsDialog.jsx"
import { InstallmentDueDateDialog } from "./features/InstallmentDueDateDialog.jsx"
import { InstallmentReceiptsDialog } from "./features/InstallmentReceiptsDialog.jsx"
import { UnitBankSlipDialogFrame, UnitBankSlipsDialog } from "./features/UnitBankSlipsDialog.jsx"
import {
  useUnitBankSlips,
  UnitBankSlipDialogs,
  bankSlipStatusLabel,
  SelectPageCheckbox,
  toggleSelectionPage,
  BANK_SLIP_BATCH_STATUS_LABELS,
} from "./features/UnitBankSlips.jsx"
import {
  buildInstallmentRows,
  buildInstallmentActions,
  hasObservation,
  installmentOutstanding,
  installmentDeletionReason,
  observationEditHint,
  INSTALLMENT_COLUMNS,
  bankSlipSelectionMode,
  canCreateUnitCharge,
} from "./features/unitInstallments.js"
import { InstallmentObservationModal } from "./features/InstallmentObservationModal.jsx"
import { formatUnitType, unitTypeOptions } from "./features/unitTypes.js"
import { commissionStatusLabel } from "./features/unitCommissions.js"
import { BankRepassBatches, UnitBankRepasses } from "./features/BankRepasses.jsx"
import { CostAbcReport } from "./features/CostAbcReport.jsx"
import { UnitFinancialSummary } from "./features/UnitFinancialSummary.jsx"
import { ProjectPending } from "./features/ProjectPending.jsx"
import { MeasurementDraftNotice } from "./features/MeasurementDraftNotice.jsx"
import { ProjectSummaryDashboard } from "./features/ProjectSummaryDashboard.jsx"
import { brazilTodayISO, setBusinessTimezone, formatBusinessDate } from "./utils/brazilDate.js"
import { Pagination as StandalonePagination } from "./components/Pagination.jsx"
import {
  canLinkPayable,
  canCreateContractPayable,
  openContractPayable,
  getMeasurementApprovalActions,
  canApproveMeasurementInDialog,
  measurementPayableBadge,
  countLinkedPayables,
  newMeasurementPayablePath,
} from "./features/measurementActions.js"
import { MeasurementPayableLinkModal } from "./features/measurementPayable/MeasurementPayableLinkModal.jsx"
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import {
  BarChart3,
  Building2,
  ChevronDown,
  ChevronLeft,
  CheckCircle,
  ClipboardList,
  Clock,
  FileText,
  HandCoins,
  History,
  Info,
  CircleX,
  MessageSquareText,
  Home,
  ListChecks,
  NotebookPen,
  PackageSearch,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Route,
  Send,
  ShieldCheck,
  Upload,
  ShoppingCart,
  Trash2,
  Unlock,
  Link2,
  ExternalLink,
  FilePlus2,
} from "lucide-react"
import styles from "./App.module.css"
import serviceFormStyles from "./features/measurementServiceForm.module.css"
import installmentStyles from "./features/UnitInstallmentsPanel.module.css"
import CreatableCombobox from "./components/CreatableCombobox.jsx"
import { PersonPicker } from "./components/PersonPicker.jsx"
import { ProjectResponsiblesField } from "./features/projectResponsibles/ProjectResponsiblesField.jsx"
import { diaryDateLabel, usePhasesDiary, useProjectsDiary } from "./features/useProjectDiary.js"
import { InfoTip } from "./components/InfoTip.jsx"
import { ProcurementDetailsDialog } from "./features/ProcurementDetailsDialog.jsx"
import { effectivePhaseIds, servicePhaseLabel, measurementPurpose, measurementEditable, measurementCancelled, inspectionEligibleForBulk, measurementInspectionBlockers } from "./features/measurementWorkflow.js"
import { ProductPicker } from "./components/ProductPicker.jsx"
import { currencyCents, procurementLineCents, procurementSubtotalCents, quantityUnits } from "./utils/procurementAmounts.js"
import { BridgeProvider, useBridge } from "./components/bridgeContext.js"
import { InspectionChecklist } from "./features/measurementInspections/InspectionChecklist"
import {
  countBlockingLines,
  countPendingLines,
  itemStatusLabel,
} from "./features/measurementInspections/inspectionVocabulary"
import { AssistancePanel } from "./features/assistance/AssistancePanel.jsx"
import { UnitTerminationModal } from "./features/unitTermination/UnitTerminationModal.jsx"
import { UnitTransferModal } from "./features/unitTransfer/UnitTransfer.jsx"
import { UnitSalesHistory } from "./features/unitTermination/UnitSalesHistory.jsx"
import { TerminationTermsEditor, emptyTerminationTerms } from "./features/unitTermination/TerminationTermsEditor.jsx"
import { CreditOffsetModal } from "./features/unitTermination/CreditOffsetModal.jsx"
import { ServiceTemplatesPanel } from "./features/serviceTemplates/ServiceTemplatesPanel.jsx"
import { ProjectServicesPanel } from "./features/projectServices/ProjectServicesPanel.jsx"
import { ProjectFilesPanel } from "./features/projectFiles/ProjectFilesPanel.jsx"
import { ScheduleStageImport } from "./features/projectDocuments/ScheduleStageImport.jsx"
import { phaseDeadline, ProjectScheduleSummary } from "./features/projectDocuments/ProjectDocuments.jsx"
import { ProjectContractSection } from "./features/projectDocuments/ProjectContractSection.jsx"
import { getProjectBudgetControl } from "./services/constructionApi"
import { SubcontractsCardTitle, SubcontractsPanel } from "./features/subcontracts/SubcontractsPanel.jsx"
import { ContractMeasurementFields } from "./features/subcontracts/ContractMeasurementFields.jsx"
import { UnitContractPanel } from "./features/unitContracts/UnitContractPanel.jsx"
import { UnitTermPanel } from "./features/unitContracts/UnitTermPanel.jsx"
import { ContractTemplateField } from "./features/unitContracts/ContractTemplateField.jsx"
import { ContractMeasureItems } from "./features/subcontracts/ContractMeasureItems.jsx"
import { formatSheetQuantity, sheetLabel } from "./features/subcontracts/SubcontractItemsTable.jsx"
import { MeasurementFinancialPanel } from "./features/subcontracts/MeasurementFinancialPanel.jsx"
import { useProjectGeocoding } from "./features/useProjectGeocoding.js"
import { resolveConstructionBridge } from "./bridge/constructionBridge.js"
import {
  approveConstructionMeasurement,
  confirmConstructionUnitSale,
  updateDeliveredSale,
  updateSaleFinancing,
  listConstructionUnitSales,
  terminationTermsError,
  createConstructionBlock,
  createConstructionMeasurement,
  createConstructionMeasurementInspection,
  createConstructionMeasurementItem,
  createConstructionMeasurementItems,
  createConstructionMeasurementOccurrence,
  createConstructionProcurementRequest,
  createConstructionProject,
  getConstructionProject,
  getConstructionUnit,
  createConstructionSchedulePhase,
  createConstructionUnit,
  createConstructionUnitAdjustment,
  createConstructionUnitCommissions,
  updateConstructionUnitCommission,
  createConstructionUnitInstallments,
  deleteConstructionUnitAdjustment,
  deleteConstructionBlock,
  deleteConstructionMeasurement,
  deleteConstructionMeasurementInspection,
  deleteConstructionMeasurementItem,
  updateConstructionMeasurementItemPeriod,
  deleteConstructionMeasurementOccurrence,
  deleteConstructionProcurementRequest,
  deleteConstructionProject,
  deleteConstructionSchedulePhase,
  deleteConstructionUnit,
  deleteConstructionUnitCommission,
  fetchConstructionAddressByZip,
  listConstructionBlocks,
  listConstructionDocumentationTypes,
  getConstructionProjectSummary,
  getConstructionUnitPaymentPlan,
  listErpCompanyBankAccounts,
  listErpPaymentMethods,
  reverseConstructionUnitInstallment,
  updateConstructionUnitInstallment,
  importConstructionProjectServices,
  importConstructionServiceTemplates,
  listConstructionMeasurementItems,
  listConstructionMeasurements,
  listConstructionPersonSummaries,
  listConstructionProcurementRequests,
  listConstructionProjects,
  listConstructionSchedulePhases,
  listConstructionServiceTemplates,
  listConstructionUnits,
  listErpReceiptTemplates,
  payConstructionUnitInstallment,
  listConstructionUnitBuyerCredits,
  rejectConstructionMeasurement,
  releaseConstructionUnitReservation,
  reserveConstructionUnit,
  settleConstructionUnitCommission,
  completeConstructionUnitCommissionPaymentMethod,
  submitConstructionMeasurement,
  submitConstructionProcurementRequest,
  updateConstructionBlock,
  updateConstructionMeasurement,
  updateConstructionMeasurementOccurrence,
  updateConstructionProcurementRequest,
  verifyConstructionMeasurementInspection,
  updateConstructionProject,
  updateConstructionSchedulePhase,
  updateConstructionUnit,
  getErpReceiptByInstallment,
  generateErpReceiptForInstallment,
  downloadErpPdf,
  downloadErpReceiptPdf,
  downloadErpCommissionReceiptPdf,
} from "./services/constructionApi.js"

const defaultFilters = {
  search: "",
  buyerPersonId: "",
  developmentType: "",
  status: "",
  startDate: "",
  endDate: "",
  withoutDiaryToday: false,
}

// O teto e 100 porque e o `le=100` do `page_size` na rota; oferecer 200 aqui
// devolveria 422 do servidor.
const projectPageSizeOptions = [10, 20, 50, 100]
const defaultProjectPageSize = 100

const projectSituation = (project) => project.scheduleStatus || project.status
const isProjectDelayed = (project) => projectSituation(project) === "delayed"
const projectSituationClass = (situation) => ({
  delayed: styles.projectDelayed,
  on_time: styles.projectActive,
  not_started: styles.statusdraft,
  no_deadline: styles.statusdraft,
}[situation] || styles[`status${situation}`] || "")

const statusLabel = {
  draft: "Rascunho",
  active: "Ativa",
  paused: "Pausada",
  completed: "Concluída",
  cancelled: "Cancelada",
  canceled: "Cancelada",
}

const projectSituationLabel = {
  ...statusLabel,
  delayed: "Atrasada",
  not_started: "Não iniciada",
  on_time: "No prazo",
  no_deadline: "Sem previsão de término",
}

const projectTypeOptions = [
  { value: "residential_vertical", label: "Residencial vertical" },
  { value: "residential_horizontal", label: "Residencial horizontal" },
  { value: "commercial", label: "Comercial" },
  { value: "mixed_use", label: "Uso misto" },
  { value: "infrastructure", label: "Infraestrutura" },
  { value: "industrial", label: "Industrial" },
]

const blockStatusOptions = [
  { value: "active", label: "Ativo" },
  { value: "inactive", label: "Inativo" },
]

const scheduleStatusOptions = [
  { value: "planned", label: "Planejada" },
  { value: "in_progress", label: "Em andamento" },
  { value: "completed", label: "Concluída" },
  { value: "cancelled", label: "Cancelada" },
]

const scheduleStatusLabel = Object.fromEntries(scheduleStatusOptions.map((option) => [option.value, option.label]))

const unitStatusOptions = [
  { value: "available", label: "Disponível" },
  { value: "reserved", label: "Reservada" },
  { value: "sold", label: "Vendida" },
  { value: "delivered", label: "Entregue" },
  { value: "terminated", label: "Distratada" },
  { value: "unavailable", label: "Indisponível" },
]

const unitStatusLabel = Object.fromEntries(unitStatusOptions.map((option) => [option.value, option.label]))
const buyerHoldingUnitStatuses = ["reserved", "sold", "delivered"]
const canEditUnitSale = (unit) =>
  (unit.status === "sold" && Boolean(unit.analyticCostCenterId)) ||
  (unit.status === "delivered" && Boolean(unit.currentSaleId))

const measurementStatusOptions = [
  { value: "draft", label: "Rascunho" },
  { value: "submitted", label: "Enviada" },
  { value: "in_approval", label: "Em aprovação" },
  { value: "approved", label: "Aprovada" },
  { value: "rejected", label: "Rejeitada" },
  { value: "paid", label: "Paga" },
]

const measurementStatusLabel = Object.fromEntries(measurementStatusOptions.map((option) => [option.value, option.label]))

const procurementStatusOptions = [
  { value: "draft", label: "Rascunho" },
  { value: "pending_approval", label: "Aguardando aprovação" },
  { value: "approved", label: "Aprovada" },
  { value: "rejected", label: "Rejeitada" },
  { value: "sent_to_erp", label: "Pedido gerado" },
  { value: "closed", label: "Encerrada" },
]

const procurementStatusLabel = Object.fromEntries(procurementStatusOptions.map((option) => [option.value, option.label]))

const erpProcurementStatusLabel = {
  PENDING_APPROVAL: "Aguardando aprovação",
  APPROVED: "Aprovada",
  REJECTED: "Rejeitada",
  PARTIALLY_ORDERED: "Pedido gerado parcialmente",
  ORDERED: "Pedido gerado",
  CLOSED: "Encerrada",
  ORDER_CREATED: "Pedido gerado",
  PENDING_REVIEW: "Envio anterior; aguardando atualização",
}

const projectDetailTabs = [
  { id: "overview", label: "Visão geral", icon: Building2 },
  { id: "diary", label: "Diário", icon: NotebookPen },
  { id: "blocks", label: "Blocos/Torres", icon: Route },
  { id: "units", label: "Unidades", icon: Home },
  { id: "schedule", label: "Cronograma", icon: ListChecks },
  { id: "services", label: "Serviços", icon: ClipboardList },
  { id: "procurement", label: "Requisições", icon: PackageSearch },
  { id: "purchaseOrders", label: "Compras", icon: ShoppingCart },
  { id: "accountsPayable", label: "Contas a pagar", icon: HandCoins },
  { id: "accountsReceivable", label: "Contas a receber", icon: HandCoins },
  { id: "serviceInvoices", label: "Notas fiscais", icon: FileText },
  { id: "subcontracts", label: "Empreitada", icon: FileText },
  { id: "files", label: "Arquivos", icon: Paperclip },
  { id: "reports", label: "Relatórios", icon: BarChart3 },
]

const unitDetailTabs = [
  { id: "summary", label: "Resumo", icon: Home },
  { id: "assistance", label: "Assistência técnica", icon: ClipboardList },
  { id: "installments", label: "Parcelas", icon: ShoppingCart },
  { id: "commissions", label: "Sinal", icon: HandCoins },
  { id: "measurements", label: "Medições", icon: HandCoins },
  { id: "contract", label: "Contrato", icon: FileText },
  { id: "delivery_term", label: "Termo Entrega", icon: FileText },
  { id: "debt_confession", label: "T.C.D", icon: FileText },
  { id: "sales", label: "Histórico", icon: History },
]

const revealActiveTab = (node) => {
  const list = node?.parentElement
  if (!list || list.scrollWidth <= list.clientWidth) return
  const listBox = list.getBoundingClientRect()
  const box = node.getBoundingClientRect()
  if (box.left < listBox.left || box.right > listBox.right) list.scrollLeft += box.left - listBox.left
}

const statusOptions = Object.entries(statusLabel)
  .filter(([value]) => value !== "canceled")
  .map(([value, label]) => ({ value, label }))

const moneyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })

const stripNonDigits = (value) => String(value ?? "").replace(/\D/g, "")

const formatCurrencyInput = (value = "") => {
  const digits = stripNonDigits(value)
  if (!digits) {
    return ""
  }

  const cents = Number.parseInt(digits.replace(/^0+/, "") || "0", 10)
  if (Number.isNaN(cents)) {
    return ""
  }

  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const parseCurrencyToNumber = (value) => {
  const digits = stripNonDigits(value)
  return digits ? Number.parseInt(digits, 10) / 100 : 0
}

const formatCurrencyFromNumber = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return ""
  }

  return Number(value).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const maskZip = (value) => {
  const digits = stripNonDigits(value).slice(0, 8)
  if (digits.length <= 5) {
    return digits
  }

  return `${digits.slice(0, 5)}-${digits.slice(5)}`
}

const normalizeZip = (value) => stripNonDigits(value).slice(0, 8)

const maskSpeCnpj = (value) => {
  const characters = value.toUpperCase().replace(/[^A-Z0-9]/g, "")
  const base = characters.slice(0, 12)
  const checkDigits = stripNonDigits(characters.slice(12)).slice(0, 2)
  return [base.slice(0, 2), base.slice(2, 5), base.slice(5, 8)]
    .filter(Boolean).join(".") + (base.length > 8 ? `/${base.slice(8)}` : "") + (checkDigits ? `-${checkDigits}` : "")
}

const projectAddressFields = new Set([
  "addressZipCode", "addressStreet", "addressNumber", "addressDistrict", "addressCity", "addressState",
])

const matchesPostalMunicipality = (address, city, state) =>
  city.trim().localeCompare(address.city.trim(), "pt-BR", { sensitivity: "base" }) === 0
    && state.trim().toUpperCase() === address.state.trim().toUpperCase()

const parseProjectCoordinate = (value) => {
  const normalized = value.trim().replace(",", ".")
  if (!normalized) return null
  return /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(normalized) ? Number(normalized) : NaN
}

const defaultProjectForm = {
  code: "",
  fiscalWorkCode: "",
  autoNfseReceivable: false,
  nfseReceivableDueDays: "",
  name: "",
  description: "",
  status: "draft",
  projectType: "residential_vertical",
  developmentType: "INCORPORATION",
  customerPersonId: "",
  responsiblePersonIds: [],
  originalResponsiblePersonIds: [],
  cnpjSpe: "",
  originalCnpjSpe: "",
  estimatedCost: "",
  plannedStartDate: "",
  startDate: "",
  expectedEndDate: "",
  actualEndDate: "",
  addressStreet: "",
  addressNumber: "",
  addressDistrict: "",
  addressCity: "",
  addressState: "",
  addressZipCode: "",
  addressIbge: "",
  addressLatitude: "",
  addressLongitude: "",
  originalAddress: null,
  receiptTemplateId: "",
  commissionReceiptTemplateId: "",
  contractTemplateId: "",
  lot: "",
  registration: "",
  landArea: "",
  hasSegregatedAssets: false,
  terminationDefaults: emptyTerminationTerms(),
}

const defaultBlockForm = {
  code: "",
  name: "",
  status: "active",
  floorsCount: "",
}

const defaultSchedulePhaseForm = {
  name: "",
  sequenceOrder: "",
  status: "planned",
  plannedStartDate: "",
  plannedEndDate: "",
  actualStartDate: "",
  actualEndDate: "",
  progressPercent: "0",
}

const DEFAULT_UNIT_DESCRIPTION = "UNIDADE"
const MAX_UNIT_BATCH_SIZE = 200

const defaultUnitForm = {
  code: "",
  description: DEFAULT_UNIT_DESCRIPTION,
  quantity: "1",
  unitType: "",
  typology: "",
  blockId: "",
  floor: "",
  idealFraction: "",
  privateArea: "",
  totalArea: "",
  salePrice: "",
  deliveryDate: "",
  status: "available",
}

const defaultReserveUnitForm = {
  buyerPersonId: "",
  reservationExpiresAt: "",
}

const defaultCommissionForm = {
  beneficiaryPersonId: "",
  amount: "",
  dueDate: "",
  installments: "1",
  documentNumber: "",
  notes: "",
}

const defaultAdjustmentForm = {
  amount: "",
  installments: "1",
  firstDueDate: "",
  reason: "",
}

const defaultCreateInstallmentForm = {
  receivableId: "",
  startingNumber: "1",
  count: "1",
  firstDueDate: "",
  amount: "",
}

// Um diálogo so por parcela: a baixa por N formas absorveu os campos que o
// "Editar parcela" tinha (numero do documento e observacao).
const defaultPayInstallmentForm = {
  lines: [],
  newDueDate: "",
  renegotiationReason: "",
  idempotencyKey: "",
  interest: "",
  fine: "",
  discount: "",
  observation: "",
  documentNumber: "",
}

let installmentLineSeq = 0
const newInstallmentLine = (defaults = {}) => ({
  key: `installment-line-${(installmentLineSeq += 1)}`,
  paymentMethod: defaults.paymentMethod ?? "",
  amount: defaults.amount ?? "",
  paidAt: defaults.paidAt || brazilTodayISO(),
  documentNumber: "",
  companyBankAccountId: defaults.companyBankAccountId ?? "",
  cashRegisterId: "",
})

// O rodape da regra da tela: o que foi lancado, o que ha para receber e o que
// falta. O botao so destrava quando falta zero -- e o servidor refaz a mesma
// conta sob lock, entao a tela nunca e a autoridade.
const installmentClosing = (installment, form) => {
  const posted = (form.lines ?? []).reduce(
    (total, line) => total + parseCurrencyToNumber(line.amount),
    0,
  )
  const withoutCharges = installment?.partialWithoutCharges || (posted > 0
    && posted < installmentOutstanding(installment) - parseCurrencyToNumber(form.discount) - 0.005)
  const due = Math.max(0, installmentOutstanding(installment)
    + (withoutCharges ? 0 : parseCurrencyToNumber(form.interest) + parseCurrencyToNumber(form.fine))
    - parseCurrencyToNumber(form.discount))
  return { posted, due, missing: due - posted, closes: Math.abs(due - posted) < 0.005, withoutCharges }
}

const defaultSaleUnitForm = {
  buyerPersonId: "",
  secondaryBuyerPersonId: "",
  brokerPersonId: "",
  salePrice: "",
  discountAmount: "",
  financingCompleted: false,
  financingDate: "",
  contractSignatureDate: "",
  saleNotes: "",
  changeReason: "",
  downPaymentAmount: "",
  downPaymentDueDate: "",
  downPaymentInstallments: "1",
  firstDueDate: "",
  installments: "1",
  governmentSubsidyAmount: "",
  governmentSubsidyDueDate: "",
  governmentSubsidyInstallments: "1",
  fgtsAmount: "",
  fgtsDueDate: "",
  fgtsInstallments: "1",
  financingAmount: "",
  financingDueDate: "",
  financingInstallments: "1",
  documentations: [],
  terminationTerms: null,
}

// Das fontes informadas, so a entrada vira parcela. O saldo tambem parcela,
// mas nao esta aqui porque nao e digitado: ele e o que sobra do preco.
const SALE_INSTALLMENT_SOURCE_TYPES = ["down_payment"]

// O saldo nao tem campo de valor: ele e calculado. Do que veio gravado
// aproveitamos so as parcelas e o primeiro vencimento que o usuario escolheu.
const SALE_BALANCE_SOURCE_TYPES = ["balance", "direct_builder"]

const NOTHING_LEFT_TO_CHARGE =
  "Não há saldo sem cobrança lançada. O valor da venda já está coberto por pagamentos ou cobranças."

function getChargeDisabledReason(plan) {
  if (plan?.hasBalanceToCharge === true) return undefined
  if (plan?.hasBalanceToCharge === false) return NOTHING_LEFT_TO_CHARGE
  return plan?.chargeAvailabilityError ?? "Não foi possível verificar o saldo para cobrança."
}

// A ancora do saldo sai das fontes gravadas. Venda antiga nao tem fonte
// nenhuma -- a tabela so passou a ser preenchida depois que elas foram
// confirmadas -- e ai o unico registro do plano que sobrou sao as proprias
// parcelas do contas a receber. Sem esse fallback o formulario reabre zerado,
// e como a secao some na edicao ninguem ve que zerou: salvar refaz o plano
// inteiro em silencio.
function saleFormFieldsFromPlan(plan) {
  const fields = saleFormFieldsFromSources(plan?.sources)
  if (String(fields.firstDueDate ?? "").trim()) {
    return fields
  }

  const dated = (plan?.paymentPlan?.installments ?? []).filter((installment) =>
    String(installment.dueDate ?? "").trim(),
  )
  if (!dated.length) {
    return fields
  }

  // Preferimos as em aberto: sao elas que serao refeitas, entao e a data da
  // primeira delas que o usuario reconhece como "o proximo vencimento".
  const open = dated.filter((installment) => installment.status !== "PAID")
  const anchor = open.length ? open : dated
  const ordered = [...anchor].sort((first, second) =>
    String(first.dueDate).localeCompare(String(second.dueDate)),
  )

  return { ...fields, firstDueDate: ordered[0].dueDate, installments: String(ordered.length) }
}

// Soma meses numa data ISO sem passar por fuso: "2026-11-10" + 5 = "2027-04-10".
// Dia que nao existe no mes de destino cai no ultimo dia dele (31/01 + 1 = 28/02),
// que e como o parcelamento do ERP trata a virada.
function addMonthsToIsoDate(value, months) {
  const [year, month, day] = String(value ?? "")
    .split("-")
    .map(Number)
  if (!year || !month || !day) {
    return ""
  }

  const target = new Date(Date.UTC(year, month - 1 + months, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))

  return target.toISOString().slice(0, 10)
}

// O saldo so comeca a ser cobrado depois que a entrada termina -- cobrar os dois
// no mesmo mes dobraria a prestacao do comprador. Sem entrada, o saldo comeca um
// mes depois da ultima previsao de liberacao do banco, que e quando a construtora
// sabe o quanto sobrou para financiar direto.
function suggestBalanceDueDate(formSale) {
  const downPaymentAmount = parseCurrencyFormValue(formSale.downPaymentAmount)
  const downPaymentDueDate = String(formSale.downPaymentDueDate ?? "").trim()
  if (downPaymentAmount > 0 && downPaymentDueDate) {
    const installments = Math.max(Number(formSale.downPaymentInstallments || 1), 1)
    return addMonthsToIsoDate(downPaymentDueDate, installments)
  }

  const settlementDueDates = salePaymentSourceDefinitions
    .filter((definition) => !SALE_INSTALLMENT_SOURCE_TYPES.includes(definition.sourceType))
    .filter((definition) => parseCurrencyFormValue(formSale[definition.amountField]) > 0)
    .map((definition) => String(formSale[definition.dueDateField] ?? "").trim())
    .filter(Boolean)
    .sort()

  if (settlementDueDates.length) {
    return addMonthsToIsoDate(settlementDueDates[settlementDueDates.length - 1], 1)
  }

  return ""
}

// O vencimento do saldo saiu da tela: ninguém digita mais. Ele é derivado da
// data que a venda já tem, e quem quiser outro plano usa Refazer plano de
// pagamento depois -- que é onde parcelas e vencimento continuam editáveis.
function resolveBalanceDueDate(formSale) {
  const informed = String(formSale.firstDueDate ?? "").trim()
  if (informed) {
    return informed
  }

  const suggested = suggestBalanceDueDate(formSale)
  if (suggested) {
    return suggested
  }

  const signatureDate = String(formSale.contractSignatureDate ?? "").trim()
  if (signatureDate) {
    return addMonthsToIsoDate(signatureDate, 1)
  }

  return ""
}

function saleFormFieldsFromSources(sources) {
  const fields = {}

  for (const source of sources ?? []) {
    if (SALE_BALANCE_SOURCE_TYPES.includes(source.sourceType)) {
      fields.installments = String(source.installments ?? 1)
      fields.firstDueDate = source.dueDate ?? ""
      continue
    }

    const definition = salePaymentSourceDefinitions.find(
      (candidate) => candidate.sourceType === source.sourceType,
    )
    if (!definition) {
      continue
    }

    fields[definition.amountField] = formatCurrencyFromNumber(source.amount)
    fields[definition.dueDateField] = source.dueDate ?? ""
    fields[definition.installmentsField] = String(source.installments ?? 1)
  }

  return fields
}

const salePaymentSourceDefinitions = [
  {
    sourceType: "down_payment",
    label: "Entrada",
    amountField: "downPaymentAmount",
    dueDateField: "downPaymentDueDate",
    installmentsField: "downPaymentInstallments",
  },
  {
    sourceType: "government_subsidy",
    label: "Subsídio",
    amountField: "governmentSubsidyAmount",
    dueDateField: "governmentSubsidyDueDate",
    installmentsField: "governmentSubsidyInstallments",
  },
  {
    sourceType: "fgts",
    label: "FGTS",
    amountField: "fgtsAmount",
    dueDateField: "fgtsDueDate",
    installmentsField: "fgtsInstallments",
  },
  {
    sourceType: "financing",
    label: "Financiamento",
    amountField: "financingAmount",
    dueDateField: "financingDueDate",
    installmentsField: "financingInstallments",
  },
]

// O ERP responde com os status em maiúsculas e em inglês (ACTIVE, OPEN...).
// Sem estes mapas eles chegavam crus à tela.
const erpContractStatusLabel = {
  DRAFT: "Rascunho",
  ACTIVE: "Ativo",
  SUSPENDED: "Suspenso",
  FINISHED: "Encerrado",
  CANCELED: "Cancelado",
  CANCELLED: "Cancelado",
}

function translateErpStatus(labels, value, fallback = "") {
  if (!value) {
    return fallback
  }

  return labels[String(value).toUpperCase()] ?? value
}

const occurrenceStatusLabel = {
  open: "Aberta",
  resolved: "Resolvida",
  cancelled: "Cancelada",
}

const defaultMeasurementItemForm = {
  subcontractItemId: "",
  quantity: "",
  serviceTemplateId: "",
  description: "",
  amount: "",
  productDescription: "",
  startDate: "",
  endDate: "",
  inspectorPersonId: "",
}

const defaultOccurrenceForm = {
  problem: "",
  solution: "",
}

const defaultMeasurementForm = {
  purpose: "SERVICE",
  subcontractId: "",
  subcontractVersionId: "",
  retentionDetails: [],
  code: "",
  unitId: "",
  schedulePhaseId: "",
  sequenceNumber: "",
  competenceDate: "",
  description: "",
  grossAmount: "",
  retentionsAmount: "0,00",
  netAmount: "",
  measuredAmount: "",
  dueDate: "",
  supplierPersonId: "",
  documentType: "NFS-e",
  documentNumber: "",
}

const defaultMeasurementRejectForm = {
  reason: "",
}

// Enviada sem confirmação do ERP: fica travada até o sync ou o reenvio.
function isUnconfirmedProcurement(procurementRequest) {
  return procurementRequest.status === "pending_approval" && !procurementRequest.externalProcurementId
}

const defaultProcurementForm = {
  code: "",
  title: "",
  description: "",
  items: [],
  discountAmount: "0,00",
  neededByDate: "",
  supplierPersonId: "",
}

function toFormProject(project) {
  const status = project.status ?? "draft"
  const actualEndDate = project.actualEndDate ? String(project.actualEndDate).slice(0, 10) : ""

  return {
    code: project.code ?? "",
    fiscalWorkCode: project.fiscalWorkCode ?? "",
    autoNfseReceivable: project.nfseReceivableDueDays != null,
    nfseReceivableDueDays: project.nfseReceivableDueDays == null ? "" : String(project.nfseReceivableDueDays),
    name: project.name ?? "",
    description: project.description ?? "",
    status,
    originalStatus: status,
    originalUpdatedAt: project.updatedAt,
    projectType: project.projectType ?? "residential_vertical",
    developmentType: project.developmentType ?? "",
    customerPersonId: project.customerPersonId ?? "",
    responsiblePersonIds: project.responsiblePersonIds ?? [],
    originalResponsiblePersonIds: project.responsiblePersonIds ?? [],
    cnpjSpe: project.cnpjSpe ?? "",
    originalCnpjSpe: project.cnpjSpe ?? "",
    estimatedCost: project.estimatedCost ?? "",
    plannedStartDate: project.plannedStartDate ?? "",
    startDate: project.startDate ? String(project.startDate).slice(0, 10) : "",
    expectedEndDate: project.expectedEndDate ? String(project.expectedEndDate).slice(0, 10) : "",
    actualEndDate,
    originalActualEndDate: actualEndDate,
    addressStreet: project.address?.street ?? "",
    addressNumber: project.address?.number ?? "",
    addressDistrict: project.address?.district ?? "",
    addressCity: project.address?.city ?? "",
    addressState: project.address?.state ?? "",
    addressZipCode: maskZip(project.address?.zip_code ?? ""),
    addressIbge: String(project.address?.ibge ?? ""),
    addressLatitude: String(project.address?.latitude ?? ""),
    addressLongitude: String(project.address?.longitude ?? ""),
    originalAddress: project.address,
    receiptTemplateId: project.receiptTemplateId ?? "",
    commissionReceiptTemplateId: project.commissionReceiptTemplateId ?? "",
    contractTemplateId: project.contractTemplateId ?? "",
    lot: project.lot ?? "",
    registration: project.registration ?? "",
    landArea: project.landArea ?? "",
    hasSegregatedAssets: Boolean(project.hasSegregatedAssets),
    terminationDefaults: project.terminationDefaults ?? emptyTerminationTerms(),
  }
}

function toFormBlock(block) {
  return {
    code: block.code ?? "",
    name: block.name ?? "",
    status: block.status ?? "active",
    floorsCount: block.floorsCount === null || block.floorsCount === undefined ? "" : String(block.floorsCount),
  }
}

function toFormSchedulePhase(phase) {
  return {
    name: phase.name ?? "",
    sequenceOrder: String(phase.sequenceOrder ?? ""),
    status: phase.status ?? "planned",
    plannedStartDate: phase.plannedStartDate ? String(phase.plannedStartDate).slice(0, 10) : "",
    plannedEndDate: phase.plannedEndDate ? String(phase.plannedEndDate).slice(0, 10) : "",
    actualStartDate: phase.actualStartDate ? String(phase.actualStartDate).slice(0, 10) : "",
    actualEndDate: phase.actualEndDate ? String(phase.actualEndDate).slice(0, 10) : "",
    progressPercent:
      phase.progressPercent === null || phase.progressPercent === undefined ? "0" : String(phase.progressPercent),
  }
}

function toFormUnit(unit) {
  return {
    code: unit.code ?? "",
    description: unit.originalDescription ?? unit.description ?? "",
    quantity: "1",
    unitType: unit.unitType ?? "",
    typology: unit.typology ?? "",
    blockId: unit.blockId ?? "",
    floor: unit.floor ?? "",
    idealFraction: unit.idealFraction == null ? "" : String(unit.idealFraction),
    privateArea: unit.privateArea === null || unit.privateArea === undefined ? "" : String(unit.privateArea),
    totalArea: unit.totalArea === null || unit.totalArea === undefined ? "" : String(unit.totalArea),
    salePrice: formatCurrencyFromNumber(unit.salePrice),
    deliveryDate: unit.deliveryDate ?? "",
    correspondent: unit.correspondent ?? "",
    correspondentDate: unit.correspondentDate ?? "",
    clientSituation: unit.clientSituation ?? "",
    clientSituationDate: unit.clientSituationDate ?? "",
    processStatus: unit.processStatus ?? "",
    processStatusDate: unit.processStatusDate ?? "",
    originalDeliveryDate: unit.deliveryDate ?? "",
    originalUpdatedAt: unit.updatedAt,
    status: unit.status ?? "available",
  }
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function getNextUnitSequence(unitDescription, currentUnits) {
  const escapedDescription = escapeRegExp(unitDescription)
  const sequencePattern = new RegExp(`^${escapedDescription}\\s*-\\s*(\\d+)$`, "i")
  const highestSequence = currentUnits.reduce((highestValue, unit) => {
    const unitLabel = unit.description || unit.code || ""
    const match = String(unitLabel).match(sequencePattern)
    if (!match) {
      return highestValue
    }

    const sequenceNumber = Number(match[1])
    return Number.isInteger(sequenceNumber) ? Math.max(highestValue, sequenceNumber) : highestValue
  }, 0)

  return highestSequence + 1
}

function buildUnitCreateForms(formUnit, currentUnits) {
  const unitQuantity = Number(formUnit.quantity)
  const unitDescription = String(formUnit.description || DEFAULT_UNIT_DESCRIPTION).trim()
  const firstSequence = getNextUnitSequence(unitDescription, currentUnits)

  return Array.from({ length: unitQuantity }, (_, index) => {
    const generatedDescription = `${unitDescription} - ${firstSequence + index}`

    return {
      ...formUnit,
      code: generatedDescription,
      description: generatedDescription,
    }
  })
}

function changedResponsiblePersonIds({ responsiblePersonIds, originalResponsiblePersonIds }) {
  const unchanged = responsiblePersonIds.length === originalResponsiblePersonIds.length
    && responsiblePersonIds.every((personId) => originalResponsiblePersonIds.includes(personId))
  return unchanged ? undefined : responsiblePersonIds
}

function toApiProject(formProject) {
  return {
    code: formProject.code,
    fiscalWorkCode: formProject.fiscalWorkCode,
    name: formProject.name,
    description: formProject.description,
    status: formProject.status,
    projectType: formProject.projectType,
    developmentType: formProject.developmentType,
    customerPersonId: formProject.customerPersonId,
    responsiblePersonIds: changedResponsiblePersonIds(formProject),
    cnpjSpe: formProject.cnpjSpe,
    estimatedCost: formProject.estimatedCost,
    plannedStartDate: formProject.plannedStartDate,
    startDate: formProject.startDate,
    expectedEndDate: formProject.expectedEndDate,
    actualEndDate: formProject.actualEndDate,
    address: {
      ...formProject.originalAddress,
      street: formProject.addressStreet,
      number: formProject.addressNumber,
      district: formProject.addressDistrict,
      city: formProject.addressCity,
      state: formProject.addressState,
      zip_code: normalizeZip(formProject.addressZipCode),
      ibge: formProject.addressIbge,
      latitude: parseProjectCoordinate(formProject.addressLatitude),
      longitude: parseProjectCoordinate(formProject.addressLongitude),
    },
    receiptTemplateId: formProject.receiptTemplateId,
    commissionReceiptTemplateId: formProject.commissionReceiptTemplateId,
    contractTemplateId: formProject.contractTemplateId,
    lot: formProject.lot,
    registration: formProject.registration,
    landArea: formProject.landArea,
    hasSegregatedAssets: formProject.hasSegregatedAssets,
    terminationDefaults: formProject.terminationDefaults,
  }
}

function toFormProcurement(procurementRequest) {
  return {
    code: procurementRequest.code ?? "",
    title: procurementRequest.title ?? "",
    description: procurementRequest.description ?? "",
    items: (procurementRequest.items ?? []).map((item, index) => ({
      key: item.id ?? `item-${index}`,
      productId: item.productId,
      productCode: item.productCode,
      productDescription: item.productDescription,
      quantity: String(item.quantity ?? "1"),
      unitOfMeasure: item.unitOfMeasure ?? "UN",
      unitPrice: formatCurrencyFromNumber(item.unitPrice),
      schedulePhaseId: item.schedulePhaseId ?? "",
      constructionUnitId: item.constructionUnitId ?? "",
    })),
    discountAmount: formatCurrencyFromNumber(procurementRequest.discountAmount ?? 0),
    neededByDate: procurementRequest.neededByDate ? String(procurementRequest.neededByDate).slice(0, 10) : "",
    supplierPersonId: procurementRequest.supplierPersonId ?? "",
  }
}

function requiredProjectFieldError(formProject) {
  if (!String(formProject.code ?? "").trim()) {
    return "Informe o código da obra."
  }

  if (!String(formProject.name ?? "").trim()) {
    return "Informe o nome da obra."
  }

  if (!formProject.status) {
    return "Selecione um status para a obra."
  }

  if (!formProject.projectType) {
    return "Selecione o tipo da obra."
  }

  const { cnpjSpe, originalCnpjSpe, addressIbge, addressLatitude, addressLongitude } = formProject
  if (cnpjSpe && cnpjSpe !== originalCnpjSpe && !/^[A-Z0-9]{2}\.[A-Z0-9]{3}\.[A-Z0-9]{3}\/[A-Z0-9]{4}-\d{2}$/.test(cnpjSpe)) {
    return "Informe o CNPJ SPE completo, com os dois dígitos verificadores."
  }
  if (addressIbge && !/^\d{7}$/.test(addressIbge)) return "Informe um código IBGE com 7 dígitos."
  const latitude = parseProjectCoordinate(addressLatitude)
  const longitude = parseProjectCoordinate(addressLongitude)
  if ((latitude === null) !== (longitude === null)) return "Informe Latitude e Longitude juntas."
  if (latitude !== null && !(Math.abs(latitude) <= 90)) return "Informe Latitude em graus decimais entre -90 e 90."
  if (longitude !== null && !(Math.abs(longitude) <= 180)) return "Informe Longitude em graus decimais entre -180 e 180."

  return null
}

function requiredBlockFieldError(formBlock) {
  if (!String(formBlock.code ?? "").trim()) {
    return "Informe o código do bloco."
  }

  if (!String(formBlock.name ?? "").trim()) {
    return "Informe o nome do bloco."
  }

  if (!formBlock.status) {
    return "Selecione o status do bloco."
  }

  return null
}

function requiredScheduleFieldError(formPhase) {
  if (!String(formPhase.name ?? "").trim()) {
    return "Informe o nome da fase."
  }

  const sequenceOrder = Number(formPhase.sequenceOrder)
  if (!Number.isInteger(sequenceOrder) || sequenceOrder <= 0) {
    return "Informe uma ordem válida para a fase."
  }

  const progress = Number(formPhase.progressPercent)
  if (Number.isNaN(progress) || progress < 0 || progress > 100) {
    return "O progresso deve estar entre 0 e 100."
  }

  return null
}

function requiredUnitFieldError(formUnit, mode) {
  if (mode === "create") {
    const unitQuantity = Number(formUnit.quantity)
    if (!Number.isInteger(unitQuantity) || unitQuantity < 1 || unitQuantity > MAX_UNIT_BATCH_SIZE) {
      return `Informe uma quantidade entre 1 e ${MAX_UNIT_BATCH_SIZE}.`
    }

    if (!String(formUnit.description ?? "").trim()) {
      return "Informe a descrição base das unidades."
    }
  } else if (!String(formUnit.code ?? "").trim()) {
    return "Informe o código da unidade."
  }

  if (!String(formUnit.unitType ?? "").trim()) {
    return "Informe o tipo da unidade."
  }

  if (!formUnit.status) {
    return "Selecione o status da unidade."
  }

  return null
}

function requiredReserveFieldError(formReserve) {
  if (!String(formReserve.buyerPersonId ?? "").trim()) {
    return "Informe a pessoa compradora para reservar."
  }

  return null
}

function parseCurrencyFormValue(value) {
  if (value === "" || value === null || value === undefined) {
    return 0
  }

  const valueText = String(value).trim()
  const normalizedValue = valueText.includes(",")
    ? valueText.replace(/\s+/g, "").replace(/\./g, "").replace(",", ".").replace(/[^0-9.-]/g, "")
    : valueText.replace(/[^0-9.-]/g, "")
  const parsedValue = Number(normalizedValue)
  return Number.isNaN(parsedValue) ? 0 : parsedValue
}

let saleDocumentationKeySequence = 0

function nextSaleDocumentationKey() {
  saleDocumentationKeySequence += 1
  return `doc-${saleDocumentationKeySequence}`
}

function makeSaleDocumentationRow() {
  return {
    key: nextSaleDocumentationKey(),
    documentationTypeId: "",
    documentationTypeName: "",
    amount: "",
  }
}

// Mesma normalização do backend (colapsa espaços e sobe a caixa): é ela que
// decide se duas linhas são o mesmo tipo.
function normalizeDocumentationName(value) {
  return String(value ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ")
    .toUpperCase()
}

function buildSaleDocumentationsFromForm(formSale) {
  return (formSale.documentations ?? [])
    .map((documentation) => ({
      documentationTypeId: String(documentation.documentationTypeId ?? "").trim(),
      name: String(documentation.documentationTypeName ?? "").trim(),
      amountValue: parseCurrencyFormValue(documentation.amount),
    }))
    .filter((documentation) => documentation.amountValue > 0)
}

function sumSaleDocumentations(documentations) {
  return documentations.reduce((total, documentation) => total + documentation.amountValue, 0)
}

function buildSalePaymentSourcesFromForm(formSale) {
  return salePaymentSourceDefinitions
    .map((definition) => ({
      sourceType: definition.sourceType,
      amount: formSale[definition.amountField],
      amountValue: parseCurrencyFormValue(formSale[definition.amountField]),
      dueDate: formSale[definition.dueDateField],
      installments: formSale[definition.installmentsField] || "1",
      label: definition.label,
    }))
    .filter((paymentSource) => paymentSource.amountValue > 0)
}

function saleDocumentationError(formSale) {
  const seenDocumentationKeys = new Set()
  for (const documentationRow of formSale.documentations ?? []) {
    const rowTypeName = String(documentationRow.documentationTypeName ?? "").trim()
    const rowTypeId = String(documentationRow.documentationTypeId ?? "").trim()
    const rowAmount = parseCurrencyFormValue(documentationRow.amount)

    // Gravar é replace-all: uma linha com tipo e sem valor sairia da lista em
    // silêncio e apagaria a documentação que já estava na venda.
    if ((rowTypeId || rowTypeName) && rowAmount <= 0) {
      return `Informe o valor da documentação '${rowTypeName || "selecionada"}' ou remova a linha.`
    }

    if (rowAmount <= 0) {
      continue
    }

    if (!rowTypeId && !rowTypeName) {
      return "Informe o tipo da documentação."
    }

    const documentationKey = rowTypeId || normalizeDocumentationName(rowTypeName)
    if (seenDocumentationKeys.has(documentationKey)) {
      return `A documentação '${rowTypeName || "informada"}' está informada mais de uma vez.`
    }

    seenDocumentationKeys.add(documentationKey)
  }
  return null
}

export function requiredSaleFieldError(formSale, allowCompositionDifference = false) {
  if (!String(formSale.buyerPersonId ?? "").trim()) {
    return "Informe a pessoa compradora para confirmar a venda."
  }

  const secondaryBuyerPersonId = String(formSale.secondaryBuyerPersonId ?? "").trim()
  if (secondaryBuyerPersonId && secondaryBuyerPersonId === String(formSale.buyerPersonId ?? "").trim()) {
    return "O comprador secundário deve ser diferente do comprador principal."
  }

  const grossSalePrice = parseCurrencyFormValue(formSale.salePrice)
  const discountAmount = parseCurrencyFormValue(formSale.discountAmount)
  if (discountAmount < 0) {
    return "O desconto não pode ser negativo."
  }

  if (grossSalePrice > 0 && discountAmount >= grossSalePrice) {
    return "O desconto deve ser menor que o preço da venda."
  }

  const documentationError = saleDocumentationError(formSale)
  if (documentationError) return documentationError
  const documentationTotal = sumSaleDocumentations(buildSaleDocumentationsFromForm(formSale))

  const paymentSources = buildSalePaymentSourcesFromForm(formSale)
  for (const paymentSource of paymentSources) {
    if (!String(paymentSource.dueDate ?? "").trim()) {
      return `Informe o vencimento de ${paymentSource.label}.`
    }

    const sourceInstallments = Number(paymentSource.installments)
    if (!Number.isInteger(sourceInstallments) || sourceInstallments <= 0 || sourceInstallments > 120) {
      return `Parcelas de ${paymentSource.label} devem estar entre 1 e 120.`
    }

    if (
      !SALE_INSTALLMENT_SOURCE_TYPES.includes(paymentSource.sourceType) &&
      Number(paymentSource.installments) > 1
    ) {
      return `${paymentSource.label} depende de liberação do banco e não pode ser parcelado.`
    }
  }

  const sourcesTotal = paymentSources.reduce((total, paymentSource) => total + paymentSource.amountValue, 0)
  // O que sobra do preço é o saldo, e o saldo é o que vira parcela. Só é erro
  // quando as fontes informadas passam do preço, nunca quando sobra.
  const balance = grossSalePrice + documentationTotal - discountAmount - sourcesTotal
  if (!allowCompositionDifference && grossSalePrice > 0 && balance < -0.01) {
    return `A composição somada ao desconto excede o preço da venda mais a documentação em ${formatMoney(Math.abs(balance))}.`
  }

  const downPaymentTotal = paymentSources
    .filter((paymentSource) => SALE_INSTALLMENT_SOURCE_TYPES.includes(paymentSource.sourceType))
    .reduce((total, paymentSource) => total + paymentSource.amountValue, 0)
  if (!allowCompositionDifference && grossSalePrice > 0 && downPaymentTotal + Math.max(balance, 0) <= 0.01) {
    return "Não sobrou nada para cobrar do comprador: entrada, desconto e liberações do banco já cobrem o preço mais a documentação."
  }

  // O saldo é validado sempre que existe, e não só quando nenhuma fonte foi
  // informada. Antes o retorno era antecipado assim que havia qualquer fonte,
  // e por isso venda com entrada era gravada sem que o vencimento do saldo
  // fosse conferido -- o saldo ia para o banco com a data da entrada junto.
  if (balance <= 0.01) {
    return null
  }

  // O vencimento do saldo não tem campo na tela: ele é derivado em
  // resolveBalanceDueDate e só falta aqui se a venda não tiver nenhuma data de
  // onde partir, o que exige refazer o plano.
  if (!String(formSale.firstDueDate ?? "").trim() && !resolveBalanceDueDate(formSale)) {
    return "Esta venda não tem nenhuma data de onde partir o parcelamento. Informe o vencimento da entrada ou das liberações do banco."
  }

  return null
}

function requiredMeasurementFieldError(formMeasurement, contractWork) {
  if (!String(formMeasurement.unitId ?? "").trim()) {
    return "Informe a unidade da medição."
  }

  if (!(contractWork && formMeasurement.purpose === "CONTROL") && !String(formMeasurement.schedulePhaseId ?? "").trim()) {
    return "Informe a etapa da medição."
  }

  if (!String(formMeasurement.dueDate ?? "").trim()) {
    return "Informe a data de vencimento."
  }

  return null
}

function requiredProcurementFieldError(formProcurement) {
  if (!String(formProcurement.title ?? "").trim()) {
    return "Informe o título da requisição."
  }

  if (!formProcurement.items?.length) {
    return "Adicione pelo menos um produto à requisição."
  }
  if (formProcurement.items.some((item) => quantityUnits(item.quantity) === null)) {
    return "Informe quantidade positiva com até quatro casas decimais em cada produto."
  }
  const subtotalCents = procurementSubtotalCents(formProcurement.items)
  const discountCents = currencyCents(formProcurement.discountAmount)
  if (subtotalCents - discountCents < 0n) {
    return "O desconto não pode ser maior que o total informado dos produtos."
  }

  return null
}

export default function ConstructionApp({ bridge: providedBridge } = {}) {
  const bridge = useMemo(() => providedBridge ?? resolveConstructionBridge(), [providedBridge])
  const companyId = bridge.companyContext?.companyId
  const [companyClock, setCompanyClock] = useState(null)
  const configuredTimezone = bridge.companyContext?.timezone
  useEffect(() => {
    if (configuredTimezone || !companyId) return undefined
    let active = true
    fetch(`${bridge.erpApiBaseUrl}/v1/company/${companyId}`, { headers: bridge.getAuthHeaders() })
      .then(async (response) => {
        if (!response.ok) throw new Error("Não foi possível carregar o fuso horário da empresa.")
        return response.json()
      })
      .then((company) => { if (active) setCompanyClock({ companyId, timezone: company.timezone }) })
      .catch((error) => {
        if (active) {
          setCompanyClock({ companyId, error: error.message })
          bridge.feedback?.error?.(error.message)
        }
      })
    return () => { active = false }
  }, [bridge, companyId, configuredTimezone])
  const timezone = configuredTimezone || (companyClock?.companyId === companyId ? companyClock.timezone : null)
  setBusinessTimezone(timezone)
  if (companyId && !timezone) {
    const error = companyClock?.companyId === companyId ? companyClock.error : null
    return <p className={styles.emptyState} role={error ? "alert" : "status"}>
      {error || "Carregando configuração da empresa..."}
    </p>
  }
  return bridge.assistanceView
    ? <AssistancePanel key={companyId} bridge={bridge} />
    : <ConstructionWorkspace key={companyId} bridge={bridge} />
}

function ConstructionWorkspace({ bridge: providedBridge }) {
  const bridge = useMemo(() => providedBridge ?? resolveConstructionBridge(), [providedBridge])
  const companyId = bridge.companyContext?.companyId
  const ProjectPagination = bridge.components?.Pagination ?? StandalonePagination
  const ProjectPurchaseOrders = bridge.canRead?.("purchase_orders") ? bridge.components?.ProjectPurchaseOrders ?? null : null
  const ProjectServiceInvoices = bridge.canRead?.("fiscal_documents") ? bridge.components?.ProjectServiceInvoices : null
  const ProjectAccountsPayable = bridge.canRead?.("accounts_payable") && bridge.canRead?.("construction_projects") ? bridge.components?.ProjectAccountsPayable ?? null : null
  const ProjectAccountsReceivable = bridge.canRead?.("receivable") && bridge.canRead?.("construction_projects") ? bridge.components?.ProjectAccountsReceivable ?? null : null
  const canReadDiary = Boolean(bridge.canRead?.("construction_diary"))
  const ProjectDiary = canReadDiary ? bridge.components?.ProjectDiary ?? null : null
  const ProjectDiarySummary = bridge.components?.ProjectDiarySummary ?? null
  const [restoredProject, setRestoredProject] = useState(null)
  const [viewMode, setViewMode] = useState("projects")
  const [projectDetailTab, setProjectDetailTab] = useState("overview")
  const [diaryView, setDiaryView] = useState({ revision: 0, phaseId: "", startRegister: false })
  const openProjectDiary = useCallback(({ phaseId = "", startRegister = false } = {}) => {
    setDiaryView((current) => ({ revision: current.revision + 1, phaseId, startRegister }))
    setProjectDetailTab("diary")
  }, [])
  const refreshProjectDiary = useCallback(() => {
    setDiaryView((current) => ({ ...current, revision: current.revision + 1, startRegister: false }))
  }, [])
  const [activeProjectId, setActiveProjectId] = useState(null)
  const projectDetailRequest = useRef(null)
  const dismissedInitialProjectId = useRef(null)
  const restoredInitialRoute = useRef(null)
  const initialProjectId = bridge.initialProjectId
  useEffect(() => () => projectDetailRequest.current?.abort(), [activeProjectId])

  const [activeUnitId, updateActiveUnitId] = useState(null)
  const activeUnitIdRef = useRef(null)
  const unitPaymentPlanRequest = useRef(0)
  const setActiveUnitId = useCallback((unitId) => {
    if (activeUnitIdRef.current !== unitId) {
      activeUnitIdRef.current = unitId
      unitPaymentPlanRequest.current += 1
    }
    updateActiveUnitId(unitId)
  }, [])
  useEffect(() => () => {
    activeUnitIdRef.current = null
    unitPaymentPlanRequest.current += 1
  }, [])
  const [unitBuyerFilter, setUnitBuyerFilter] = useState({ projectId: null, personId: "" })
  const [unitDetailTab, setUnitDetailTab] = useState("summary")
  const [downloadingUnitSummary, setDownloadingUnitSummary] = useState(false)

  const [filters, setFilters] = useState(defaultFilters)
  const [projects, setProjects] = useState([])
  const projectLoadRequest = useRef(0)
  const pendingBuyerNavigation = useRef("")
  const buyerUnitNavigator = useRef(null)
  const [totalProjects, setTotalProjects] = useState(0)
  const [projectPage, setProjectPage] = useState(1)
  const [projectPageSize, setProjectPageSize] = useState(defaultProjectPageSize)
  const [projectTotalPages, setProjectTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false)
  const [contractDraft, setContractDraft] = useState(null)
  const [contractReading, setContractReading] = useState(false)
  const [focusContractImport, setFocusContractImport] = useState(false)
  const [projectModalMode, setProjectModalMode] = useState("create")
  const [projectDetailRevision, setProjectDetailRevision] = useState(0)
  const [editingProjectId, setEditingProjectId] = useState(null)
  const [projectForm, setProjectForm] = useState(defaultProjectForm)
  const projectZipRequest = useRef(0)
  const [submittingProject, setSubmittingProject] = useState(false)
  const [projectZipLookup, setProjectZipLookup] = useState({ loading: false, error: null })
  const lookupProjectCoordinates = useProjectGeocoding({ bridge, projectId: editingProjectId })

  const [blocks, setBlocks] = useState([])
  const [loadingBlocks, setLoadingBlocks] = useState(false)
  const [blockError, setBlockError] = useState(null)
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false)
  const [blockModalMode, setBlockModalMode] = useState("create")
  const [editingBlockId, setEditingBlockId] = useState(null)
  const [blockForm, setBlockForm] = useState(defaultBlockForm)
  const [submittingBlock, setSubmittingBlock] = useState(false)

  const [schedulePhases, setSchedulePhases] = useState([])
  const [loadingSchedule, setLoadingSchedule] = useState(false)
  const [scheduleError, setScheduleError] = useState(null)
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)
  const [scheduleModalMode, setScheduleModalMode] = useState("create")
  const [editingPhaseId, setEditingPhaseId] = useState(null)
  const [schedulePhaseForm, setSchedulePhaseForm] = useState(defaultSchedulePhaseForm)
  const [submittingSchedule, setSubmittingSchedule] = useState(false)

  const [units, setUnits] = useState([])
  const unitLoadRequest = useRef(0)
  const [loadedUnitsProjectId, setLoadedUnitsProjectId] = useState(null)
  const [loadingUnits, setLoadingUnits] = useState(false)
  const [unitError, setUnitError] = useState(null)
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false)
  const [unitModalMode, setUnitModalMode] = useState("create")
  const [editingUnitId, setEditingUnitId] = useState(null)
  const [unitForm, setUnitForm] = useState(defaultUnitForm)
  const [submittingUnit, setSubmittingUnit] = useState(false)

  const [isReserveModalOpen, setIsReserveModalOpen] = useState(false)
  const [reserveUnitForm, setReserveUnitForm] = useState(defaultReserveUnitForm)
  const [reserveTargetUnit, setReserveTargetUnit] = useState(null)
  const [submittingReserve, setSubmittingReserve] = useState(false)

  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false)
  // Estado da carga da composição gravada. "failed" trava o salvar de
  // propósito: sem ela o payload iria sem entrada nem saldo, e o backend
  // recomporia o plano por cima das parcelas em aberto.
  const [saleComposition, setSaleComposition] = useState({
    status: "ready",
    receivableTotal: null,
    commissionOffset: 0,
  })

  const [isRebuildPlanModalOpen, setIsRebuildPlanModalOpen] = useState(false)
  const [rebuildPlanUnit, setRebuildPlanUnit] = useState(null)
  const [rebuildPlanForm, setRebuildPlanForm] = useState(defaultSaleUnitForm)
  const [rebuildPlanComposition, setRebuildPlanComposition] = useState({
    balance: 0,
    paidTotal: 0,
    paidCount: 0,
  })
  const [submittingRebuildPlan, setSubmittingRebuildPlan] = useState(false)
  const [itemsTargetMeasurement, setItemsTargetMeasurement] = useState(null)
  const measurementItemsRequest = useRef(0)
  const [measurementItems, setMeasurementItems] = useState([])
  const [loadingMeasurementItems, setLoadingMeasurementItems] = useState(false)
  const [measurementItemsError, setMeasurementItemsError] = useState(null)
  const [savingMeasurementItem, setSavingMeasurementItem] = useState(false)
  const [serviceTemplates, setServiceTemplates] = useState([])
  const [serviceTemplatesRestricted, setServiceTemplatesRestricted] = useState(false)
  const [loadingServiceTemplates, setLoadingServiceTemplates] = useState(false)
  const [importingServiceTemplates, setImportingServiceTemplates] = useState(false)
  const projectSummaryRequest = useRef(0)
  const projectSummaryContext = useRef(null)
  projectSummaryContext.current = `${companyId}:${activeProjectId}`
  const [projectSummary, setProjectSummary] = useState(null)
  const [loadingProjectSummary, setLoadingProjectSummary] = useState(false)
  const [projectSummaryError, setProjectSummaryError] = useState(null)
  const [unitPaymentPlan, setUnitPaymentPlan] = useState(null)
  const [loadingUnitPaymentPlan, setLoadingUnitPaymentPlan] = useState(false)
  const [unitPaymentPlanError, setUnitPaymentPlanError] = useState(null)
  const [saleUnitForm, setSaleUnitForm] = useState(defaultSaleUnitForm)
  const [saleTargetUnit, setSaleTargetUnit] = useState(null)
  const [saleRepassRevision, setSaleRepassRevision] = useState(0)
  const saleEditorRequest = useRef(null)
  const [originalSaleFields, setOriginalSaleFields] = useState({})
  const changedSaleFields = Object.keys(originalSaleFields).filter((key) =>
    JSON.stringify(originalSaleFields[key]) !== JSON.stringify(saleUnitForm[key]))
  const financingOnly = Boolean(saleTargetUnit?.currentSaleId) &&
    ("financingCompleted" in originalSaleFields || "financingDate" in originalSaleFields) &&
    changedSaleFields.every((key) => key === "financingCompleted" || key === "financingDate")
  const forecastChanged = salePaymentSourceDefinitions.some((source) =>
    !SALE_INSTALLMENT_SOURCE_TYPES.includes(source.sourceType) && changedSaleFields.includes(source.amountField))
  const [terminationUnit, setTerminationUnit] = useState(null)
  const [transferUnit, setTransferUnit] = useState(null)
  const canConfigureNfseReceivables = Boolean(bridge?.canCreate?.("receivable") && bridge?.canRead?.("fiscal_documents"))
  const canTransferUnits = Boolean(bridge?.canUpdate?.("construction_units") && bridge?.canUpdate?.("receivable"))
  const canTerminateUnits = Boolean(bridge?.canCreate?.("construction_unit_termination"))
  const [documentationTypes, setDocumentationTypes] = useState([])
  const [loadingDocumentationTypes, setLoadingDocumentationTypes] = useState(false)
  const [submittingSale, setSubmittingSale] = useState(false)
  const [paymentMethodOptions, setPaymentMethodOptions] = useState([])
  const [companyBankAccounts, setCompanyBankAccounts] = useState([])
  const [confirmRequest, setConfirmRequest] = useState(null)
  const [confirmRunning, setConfirmRunning] = useState(false)
  const [isCommissionModalOpen, setIsCommissionModalOpen] = useState(false)
  const [editingCommission, setEditingCommission] = useState(null)
  const [commissionForm, setCommissionForm] = useState(defaultCommissionForm)
  const [submittingCommission, setSubmittingCommission] = useState(false)
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false)
  const [adjustmentForm, setAdjustmentForm] = useState(defaultAdjustmentForm)
  const [submittingAdjustment, setSubmittingAdjustment] = useState(false)
  const [receiptTemplates, setReceiptTemplates] = useState([])
  const [receiptTemplatesError, setReceiptTemplatesError] = useState(null)
  const [payingInstallment, setPayingInstallment] = useState(null)
  const [unitDeletionRequest, setUnitDeletionRequest] = useState(null)
  const [settlementReceipt, setSettlementReceipt] = useState(null)
  const [downloadingSettlementReceipt, setDownloadingSettlementReceipt] = useState(false)
  const [payInstallmentForm, setPayInstallmentForm] = useState(defaultPayInstallmentForm)
  const [submittingInstallmentPayment, setSubmittingInstallmentPayment] = useState(false)
  const [isCreateInstallmentOpen, setIsCreateInstallmentOpen] = useState(false)
  const [createInstallmentForm, setCreateInstallmentForm] = useState(defaultCreateInstallmentForm)
  const [submittingCreateInstallment, setSubmittingCreateInstallment] = useState(false)
  const [deletingAdjustment, setDeletingAdjustment] = useState(null)
  const [deleteAdjustmentReason, setDeleteAdjustmentReason] = useState("")
  const [submittingAdjustmentDelete, setSubmittingAdjustmentDelete] = useState(false)

  const canReadMeasurements = bridge.canRead?.("construction_measurements") ?? bridge.version === "standalone"
  const measurementRequest = useRef(0)
  const measurementProject = useRef(null)
  const [measurements, setMeasurements] = useState([])
  const [loadingMeasurements, setLoadingMeasurements] = useState(false)
  const [measurementError, setMeasurementError] = useState(null)
  const [isMeasurementModalOpen, setIsMeasurementModalOpen] = useState(false)
  const [measurementTab, setMeasurementTab] = useState("data")
  const [measurementDataDirty, setMeasurementDataDirty] = useState(false)
  const measurementFormRef = useRef(null)
  const [measurementModalMode, setMeasurementModalMode] = useState("create")
  const [editingMeasurementId, setEditingMeasurementId] = useState(null)
  const [measurementForm, setMeasurementForm] = useState(defaultMeasurementForm)
  const [submittingMeasurement, setSubmittingMeasurement] = useState(false)
  const [rejectMeasurementTarget, setRejectMeasurementTarget] = useState(null)
  const [rejectMeasurementForm, setRejectMeasurementForm] = useState(defaultMeasurementRejectForm)
  const [submittingMeasurementReject, setSubmittingMeasurementReject] = useState(false)

  const [procurementRequests, setProcurementRequests] = useState([])
  const [loadingProcurement, setLoadingProcurement] = useState(false)
  const [procurementError, setProcurementError] = useState(null)
  const [isProcurementModalOpen, setIsProcurementModalOpen] = useState(false)
  const [procurementModalMode, setProcurementModalMode] = useState("create")
  const [editingProcurementId, setEditingProcurementId] = useState(null)
  const [procurementForm, setProcurementForm] = useState(defaultProcurementForm)
  const [submittingProcurement, setSubmittingProcurement] = useState(false)

  const [personSummaries, setPersonSummaries] = useState([])
  const [viewingProcurementOrderId, setViewingProcurementOrderId] = useState(null)
  // Qual parcela esta gerando/baixando recibo. Um por vez: o PDF nasce no
  // servidor e dois cliques seguidos na mesma linha pediriam duas vezes.
  const [receiptBusyId, setReceiptBusyId] = useState(null)
  const [receiptInstallment, setReceiptInstallment] = useState(null)
  const [settlingCommission, setSettlingCommission] = useState(null)
  const [submittingCommissionSettlement, setSubmittingCommissionSettlement] = useState(false)
  // A lista vista de dentro do callback, sem ele depender dela: com
  // `personSummaries` na dependencia, cada pessoa acrescentada recriava o
  // callback e o efeito disparava de novo.
  const personSummariesRef = useRef(personSummaries)
  personSummariesRef.current = personSummaries
  const [loadingPersonSummaries, setLoadingPersonSummaries] = useState(false)
  const [personLookupError, setPersonLookupError] = useState(null)

  const loadProjects = useCallback(async () => {
    const requestId = ++projectLoadRequest.current
    setLoading(true)
    setError(null)
    try {
      const result = await listConstructionProjects({
        bridge,
        page: projectPage,
        pageSize: projectPageSize,
        search: filters.search,
        status: filters.status,
        developmentType: filters.developmentType,
        startDate: filters.startDate,
        endDate: filters.endDate,
        buyerPersonId: filters.buyerPersonId,
        withoutDiaryToday: filters.withoutDiaryToday,
      })
      if (requestId !== projectLoadRequest.current) return
      setProjects(result.items)
      setTotalProjects(result.total)
      setProjectTotalPages(result.totalPages)

      // Apagar obras ou apertar o filtro encurta a lista, e a pagina aberta
      // pode deixar de existir: sem isto a tela fica vazia sem dizer por que.
      if (result.totalPages > 0 && projectPage > result.totalPages) {
        setProjectPage(result.totalPages)
      }
      if (filters.buyerPersonId && pendingBuyerNavigation.current === filters.buyerPersonId) {
        pendingBuyerNavigation.current = ""
        const project = result.total === 1 ? result.items[0] : null
        if (project?.buyerUnits.length === 1 && bridge.canRead?.("construction_units")) {
          await buyerUnitNavigator.current?.({
            unitId: project.buyerUnits[0].unitId, personId: filters.buyerPersonId, requestId, project,
          })
        }
      }
    } catch (requestError) {
      if (requestId === projectLoadRequest.current) {
        setError(requestError?.message ?? "Não foi possível carregar as obras.")
      }
    } finally {
      if (requestId === projectLoadRequest.current) setLoading(false)
    }
  }, [
    bridge,
    filters.search,
    filters.status,
    filters.developmentType,
    filters.startDate,
    filters.endDate,
    filters.buyerPersonId,
    filters.withoutDiaryToday,
    projectPage,
    projectPageSize,
  ])

  useEffect(() => {
    void loadProjects()
    return () => { projectLoadRequest.current += 1 }
  }, [loadProjects])

  const projectsDiary = useProjectsDiary(bridge, projects, canReadDiary && viewMode === "projects")
  const phasesDiary = usePhasesDiary(bridge, activeProjectId,
    canReadDiary && viewMode === "projectDetail" && projectDetailTab === "schedule"
      && Boolean(bridge.canRead?.("construction_schedule")), diaryView.revision)

  useEffect(() => {
    if (!projects.length && !restoredProject) {
      setActiveProjectId(null)
      setActiveUnitId(null)
      setViewMode("projects")
      return
    }

    const projectExists = activeProjectId && (restoredProject?.id === activeProjectId || projects.some((project) => project.id === activeProjectId))
    if (activeProjectId && !projectExists) {
      setActiveProjectId(null)
      setActiveUnitId(null)
      setViewMode("projects")
    }
  }, [activeProjectId, projects, restoredProject, setActiveUnitId])

  useEffect(() => {
    if (!activeUnitId) {
      return
    }

    const unitExists = units.some((unit) => unit.id === activeUnitId)
    if (!unitExists) {
      setActiveUnitId(null)
      setUnitDetailTab("summary")
    }
  }, [activeUnitId, units, setActiveUnitId])

  const selectedProject = useMemo(
    () => restoredProject?.id === activeProjectId
      ? restoredProject
      : projects.find((project) => project.id === activeProjectId) ?? null,
    [activeProjectId, projects, restoredProject]
  )
  const contractWork = selectedProject?.developmentType === "CONTRACT_WORK"
  const [budgetState, setBudgetState] = useState(null)
  const budgetKey = [companyId, activeProjectId, projectDetailTab, projectDetailRevision].join(":")
  const mayReadBudget = ["construction_budget", "construction_projects", "construction_schedule",
    "construction_procurement", "construction_measurements", "purchase_orders", "accounts_payable"]
    .every((feature) => bridge.canRead?.(feature))
  const budgetControl = mayReadBudget && budgetState?.key === budgetKey ? budgetState.value : null
  useEffect(() => {
    if (!activeProjectId || !mayReadBudget || viewMode !== "projectDetail" ||
        !(projectDetailTab === "schedule" || (contractWork && ["reports", "overview"].includes(projectDetailTab)))) return
    let active = true
    getProjectBudgetControl(bridge, activeProjectId).then((value) => {
      if (active) setBudgetState({ key: budgetKey, value })
    }).catch(() => {
      if (active) setBudgetState({ key: budgetKey, value: { failed: true } })
    })
    return () => { active = false }
  }, [activeProjectId, bridge, budgetKey, contractWork, mayReadBudget, projectDetailTab, viewMode])

  const selectedUnit = useMemo(
    () => units.find((unit) => unit.id === activeUnitId) ?? null,
    [activeUnitId, units]
  )

  const unitBuyerPersonId = !contractWork && unitBuyerFilter.projectId === activeProjectId ? unitBuyerFilter.personId : ""

  const visibleUnits = useMemo(() => {
    if (!unitBuyerPersonId) {
      return units
    }
    return units.filter(
      (unit) =>
        buyerHoldingUnitStatuses.includes(unit.status) &&
        (unit.buyerPersonId === unitBuyerPersonId || unit.secondaryBuyerPersonId === unitBuyerPersonId)
    )
  }, [unitBuyerPersonId, units])

  const selectedUnitMeasurements = useMemo(
    () => measurements.filter((measurement) => measurement.unitId === activeUnitId),
    [activeUnitId, measurements]
  )

  const hasActiveFilters = Object.values(filters).some(Boolean)

  const summaryItems = useMemo(() => {
    const onTimeProjects = projects.filter((project) => projectSituation(project) === "on_time").length
    const notStartedProjects = projects.filter((project) => projectSituation(project) === "not_started").length
    const delayedProjects = projects.filter(isProjectDelayed).length
    const completedProjects = projects.filter((project) => projectSituation(project) === "completed").length

    return [
      {
        label: "Obras",
        value: totalProjects,
        icon: Building2,
        tone: "muted",
      },
      {
        label: "No prazo",
        value: onTimeProjects,
        icon: CheckCircle,
        tone: "projectActiveMetric",
      },
      {
        label: "Não iniciadas",
        value: notStartedProjects,
        icon: Clock,
        tone: "muted",
      },
      {
        label: "Obras em atraso",
        value: delayedProjects,
        icon: Clock,
        tone: "projectDelayedMetric",
      },
      {
        label: "Concluídas",
        value: completedProjects,
        icon: CheckCircle,
        tone: "success",
      },
    ]
  }, [projects, totalProjects])

  const scheduleProgress = useMemo(() => {
    if (!schedulePhases.length) {
      return 0
    }

    const totalProgress = schedulePhases.reduce((sum, phase) => sum + Number(phase.progressPercent ?? 0), 0)
    return Number((totalProgress / schedulePhases.length).toFixed(1))
  }, [schedulePhases])

  const loadBlocks = useCallback(async () => {
    if (!activeProjectId) {
      setBlocks([])
      return
    }

    setLoadingBlocks(true)
    setBlockError(null)
    try {
      const result = await listConstructionBlocks({
        bridge,
        projectId: activeProjectId,
      })
      setBlocks(result.items)
    } catch (requestError) {
      setBlockError(requestError?.message ?? "Não foi possível carregar os blocos.")
    } finally {
      setLoadingBlocks(false)
    }
  }, [activeProjectId, bridge])

  const loadSchedulePhases = useCallback(async () => {
    if (!activeProjectId) {
      setSchedulePhases([])
      return
    }

    setLoadingSchedule(true)
    setScheduleError(null)
    try {
      const result = await listConstructionSchedulePhases({
        bridge,
        projectId: activeProjectId,
      })
      setSchedulePhases(result.items)
    } catch (requestError) {
      setScheduleError(requestError?.message ?? "Não foi possível carregar o cronograma.")
    } finally {
      setLoadingSchedule(false)
    }
  }, [activeProjectId, bridge])

  const loadUnits = useCallback(async () => {
    const requestId = ++unitLoadRequest.current
    if (!activeProjectId) {
      setUnits([])
      return
    }

    setLoadingUnits(true)
    setUnitError(null)
    try {
      const result = await listConstructionUnits({
        bridge,
        projectId: activeProjectId,
      })
      if (requestId === unitLoadRequest.current) {
        setUnits(result.items)
        setLoadedUnitsProjectId(activeProjectId)
      }
    } catch (requestError) {
      if (requestId === unitLoadRequest.current) {
        setUnitError(requestError?.message ?? "Não foi possível carregar as unidades.")
      }
    } finally {
      if (requestId === unitLoadRequest.current) setLoadingUnits(false)
    }
  }, [activeProjectId, bridge])

  const loadMeasurements = useCallback(async () => {
    if (!activeProjectId || !canReadMeasurements) return

    const requestId = ++measurementRequest.current
    measurementProject.current = activeProjectId

    setLoadingMeasurements(true)
    setMeasurementError(null)
    try {
      const result = await listConstructionMeasurements({
        bridge,
        projectId: activeProjectId,
      })
      if (requestId !== measurementRequest.current) return
      setMeasurements(result.items)
      setItemsTargetMeasurement((current) => current
        ? result.items.find((item) => item.id === current.id) ?? current
        : current)
    } catch (requestError) {
      if (requestId === measurementRequest.current) {
        setMeasurementError(requestError?.message ?? "Não foi possível carregar as medições.")
      }
    } finally {
      if (requestId === measurementRequest.current) setLoadingMeasurements(false)
    }
  }, [activeProjectId, bridge, canReadMeasurements])

  useEffect(() => {
    ++measurementRequest.current
    measurementProject.current = null
    setMeasurements([])
    setMeasurementError(null)
    setLoadingMeasurements(false)
  }, [activeProjectId, canReadMeasurements])

  useEffect(() => {
    if (viewMode !== "projectDetail" || !activeProjectId || !canReadMeasurements) return
    if (measurementProject.current !== activeProjectId || ["overview", "reports", "units", "subcontracts", "schedule"].includes(projectDetailTab)) {
      void loadMeasurements()
    }
  }, [activeProjectId, canReadMeasurements, loadMeasurements, projectDetailTab, viewMode])

  const loadProjectSummary = useCallback(
    async (projectId) => {
      const contextKey = `${companyId}:${projectId}`
      if (!projectId || contextKey !== projectSummaryContext.current) {
        return
      }

      const requestId = ++projectSummaryRequest.current
      setLoadingProjectSummary(true)
      setProjectSummary(null)
      setProjectSummaryError(null)
      try {
        const result = await getConstructionProjectSummary({ bridge, projectId })
        if (requestId === projectSummaryRequest.current && contextKey === projectSummaryContext.current) {
          setProjectSummary({ ...result, projectId, companyId })
        }
      } catch (requestError) {
        if (requestId === projectSummaryRequest.current && contextKey === projectSummaryContext.current) {
          setProjectSummaryError(requestError?.message ?? "Não foi possível carregar o resumo da obra.")
        }
      } finally {
        if (requestId === projectSummaryRequest.current && contextKey === projectSummaryContext.current) {
          setLoadingProjectSummary(false)
        }
      }
    },
    [bridge, companyId]
  )

  useEffect(() => {
    ++projectSummaryRequest.current
    setProjectSummary(null)
    setProjectSummaryError(null)
    setLoadingProjectSummary(false)
  }, [activeProjectId, companyId])

  const refreshExecution = (reload) => {
    if (projectSummaryContext.current !== `${companyId}:${activeProjectId}`) return
    if (contractWork) {
      setProjectDetailRevision((value) => value + 1)
      if (projectDetailTab === "overview") void loadProjectSummary(activeProjectId)
    }
    return reload?.()
  }

  const loadProcurementRequests = useCallback(async () => {
    if (!activeProjectId) {
      setProcurementRequests([])
      return
    }

    setLoadingProcurement(true)
    setProcurementError(null)
    try {
      const result = await listConstructionProcurementRequests({
        bridge,
        projectId: activeProjectId,
      })
      setProcurementRequests(result.items)
    } catch (requestError) {
      setProcurementError(requestError?.message ?? "Não foi possível carregar as requisições.")
    } finally {
      setLoadingProcurement(false)
    }
  }, [activeProjectId, bridge])

  // O catálogo inteiro é carregado uma vez por abertura do modal de venda: são
  // poucos tipos por empresa, e o combobox filtra localmente. Buscar por
  // combobox faria um GET por linha de documentação.
  const loadDocumentationTypes = useCallback(async () => {
    setLoadingDocumentationTypes(true)
    try {
      const result = await listConstructionDocumentationTypes({ bridge })
      setDocumentationTypes(result.items)
    } catch {
      setDocumentationTypes([])
    } finally {
      setLoadingDocumentationTypes(false)
    }
  }, [bridge])

  const loadPersonSummaries = useCallback(
    async (search = "") => {
      setLoadingPersonSummaries(true)
      setPersonLookupError(null)
      try {
        const result = await listConstructionPersonSummaries({
          bridge,
          search,
          page: 1,
          pageSize: 50,
        })
        setPersonSummaries(result.items)
      } catch (requestError) {
        setPersonLookupError(requestError?.message ?? "Não foi possível carregar o cadastro de pessoas.")
      } finally {
        setLoadingPersonSummaries(false)
      }
    },
    [bridge]
  )

  // Completa a lista com pessoas ESPECIFICAS, pelo id.
  //
  // `loadPersonSummaries` traz a primeira pagina, e o servidor limita a pagina
  // a 50. Com a migracao o cadastro passou de 3.117 pessoas: o comprador e o
  // corretor de uma unidade praticamente nunca estao entre as 50 primeiras, e
  // os campos de "Editar venda" apareciam VAZIOS com o id gravado na unidade.
  //
  // Busca so o que falta, e acrescenta -- nunca substitui a lista, senao a
  // proxima digitacao de busca perderia o selecionado de novo.
  const ensurePeopleLoaded = useCallback(
    async (ids) => {
      const faltando = [...new Set((ids ?? []).filter(Boolean))].filter(
        (id) => !personSummariesRef.current.some((person) => person.id === id)
      )
      if (!faltando.length) {
        return
      }

      const encontrados = []
      for (const id of faltando) {
        try {
          const result = await listConstructionPersonSummaries({ bridge, personId: id, pageSize: 1 })
          encontrados.push(...(result.items ?? []))
        } catch {
          // Pessoa apagada ou sem permissao: o campo segue mostrando o id, que
          // ja era o comportamento. Falhar a tela inteira por causa de um nome
          // seria pior.
        }
      }
      if (encontrados.length) {
        setPersonSummaries((atual) => {
          const conhecidos = new Set(atual.map((person) => person.id))
          return [...atual, ...encontrados.filter((person) => !conhecidos.has(person.id))]
        })
      }
    },
    [bridge]
  )

  useEffect(() => {
    if (!selectedUnit) {
      return
    }

    void ensurePeopleLoaded([
      selectedUnit.buyerPersonId,
      selectedUnit.secondaryBuyerPersonId,
      selectedUnit.brokerPersonId,
    ])
  }, [ensurePeopleLoaded, selectedUnit])

  useEffect(() => {
    void ensurePeopleLoaded(selectedUnitMeasurements.map((measurement) => measurement.supplierPersonId))
  }, [ensurePeopleLoaded, selectedUnitMeasurements])

  useEffect(() => {
    if (viewMode !== "projectDetail" || projectDetailTab !== "blocks") {
      return
    }

    void loadBlocks()
  }, [projectDetailTab, loadBlocks, viewMode])

  useEffect(() => {
    if (viewMode !== "projectDetail" || !["schedule", "subcontracts"].includes(projectDetailTab)) {
      return
    }

    void loadSchedulePhases()
  }, [projectDetailTab, loadSchedulePhases, viewMode])

  useEffect(() => {
    if (viewMode === "projectDetail" && projectDetailTab === "subcontracts" && activeProjectId
        && loadedUnitsProjectId !== activeProjectId && bridge.canRead?.("construction_units")) {
      void loadUnits()
    }
  }, [activeProjectId, bridge, loadedUnitsProjectId, loadUnits, projectDetailTab, viewMode])

  useEffect(() => {
    if (viewMode !== "projectDetail" || projectDetailTab !== "units") {
      return
    }

    void loadUnits()
    void loadBlocks()
    void loadSchedulePhases()
  }, [projectDetailTab, loadBlocks, loadSchedulePhases, loadUnits, viewMode])

  useEffect(() => {
    if (viewMode !== "projectDetail" || projectDetailTab !== "procurement") {
      return
    }

    void loadProcurementRequests()
    if (!personSummaries.length) {
      void loadPersonSummaries()
    }
  }, [loadPersonSummaries, loadProcurementRequests, personSummaries.length, projectDetailTab, viewMode])

  useEffect(() => {
    if (viewMode !== "projectDetail" || projectDetailTab !== "units") {
      return
    }

    if (!personSummaries.length) {
      void loadPersonSummaries()
    }
  }, [loadPersonSummaries, personSummaries.length, projectDetailTab, viewMode])

  useEffect(() => {
    if (viewMode !== "projectDetail" || !["overview", "reports"].includes(projectDetailTab)) {
      return
    }

    if (!activeProjectId) {
      return
    }

    void Promise.all([
      loadBlocks(),
      loadSchedulePhases(),
      loadUnits(),
      loadProcurementRequests(),
      loadProjectSummary(activeProjectId),
    ])
  }, [
    activeProjectId,
    loadBlocks,
    loadProjectSummary,
    loadProcurementRequests,
    loadSchedulePhases,
    loadUnits,
    projectDetailTab,
    viewMode,
  ])

  const handleFilterChange = (field, value) => {
    ++projectLoadRequest.current
    pendingBuyerNavigation.current = field === "buyerPersonId" ? value : ""
    setFilters((currentFilters) => {
      const next = { ...currentFilters, [field]: value }
      if (field === "withoutDiaryToday" && value) next.status = "active"
      if (field === "status" && value !== "active") next.withoutDiaryToday = false
      return next
    })
    // Filtrar estando na pagina 5 cairia numa faixa que o novo filtro talvez
    // nem tenha.
    setProjectPage(1)
  }

  const handleProjectPageSizeChange = (value) => {
    setProjectPageSize(Number(value) || defaultProjectPageSize)
    setProjectPage(1)
  }

  const clearFilters = () => {
    ++projectLoadRequest.current
    pendingBuyerNavigation.current = ""
    setFilters(defaultFilters)
    setProjectPage(1)
  }

  const openProjectDetail = (project) => {
    dismissedInitialProjectId.current = initialProjectId
    projectDetailRequest.current?.abort()
    setRestoredProject(project)
    setActiveProjectId(project.id)
    setUnitBuyerFilter({ projectId: project.id, personId: filters.buyerPersonId })
    setProjectDetailTab("overview")
    setActiveUnitId(null)
    setUnitDetailTab("summary")
    setViewMode("projectDetail")
  }

  const clearProjectDetail = useCallback(() => {
    dismissedInitialProjectId.current = initialProjectId
    projectDetailRequest.current?.abort()
    ++unitLoadRequest.current
    setUnitBuyerFilter({ projectId: null, personId: "" })
    setActiveProjectId(null)
    setRestoredProject(null)
    setProjectDetailTab("overview")
    setActiveUnitId(null)
    setUnitDetailTab("summary")
    setUnits([])
    setLoadedUnitsProjectId(null)
    setLoadingUnits(false)
    setUnitPaymentPlan(null)
    setUnitPaymentPlanError(null)
    setViewMode("projects")
  }, [initialProjectId, setActiveUnitId])

  const closeProjectDetail = () => {
    clearFilters()
    clearProjectDetail()
  }

  const openUnitDetail = (unit) => {
    // A aba de sinal mostra o corretor pelo nome, e o nome vem daqui: sem as
    // pessoas carregadas a tabela exibiria o UUID do favorecido.
    if (!personSummaries.length) {
      void loadPersonSummaries()
    }

    setActiveUnitId(unit.id)
    setUnitDetailTab("summary")
    setUnitPaymentPlan(null)
    setUnitPaymentPlanError(null)
    void loadUnitPaymentPlan(unit.id)
  }

  const closeUnitDetail = () => {
    setSettlingCommission(null)
    setActiveUnitId(null)
    setUnitDetailTab("summary")
    setUnitPaymentPlan(null)
    setUnitPaymentPlanError(null)
  }

  const reloadProjectDetail = async () => {
    if (!selectedProject) return

    refreshProjectDiary()
    projectDetailRequest.current?.abort()
    const controller = new AbortController()
    projectDetailRequest.current = controller
    const projectId = selectedProject.id

    try {
      const project = await getConstructionProject({ bridge, projectId, signal: controller.signal })
      if (controller.signal.aborted) return

      setRestoredProject((current) => current === selectedProject ? project : current)
    } catch (error) {
      if (controller.signal.aborted) return

      if (handleProjectDetailError(error, projectId)) return
    }

    setProjectDetailRevision((value) => value + 1)
    await Promise.all([
      loadProjectSummary(projectId),
      loadProjects(),
      loadBlocks(),
      loadSchedulePhases(),
      loadUnits(),
      loadMeasurements(),
      loadProcurementRequests(),
    ])
  }

  const openCreateProject = (fromContract = false) => {
    if (!personSummaries.length) {
      void loadPersonSummaries()
    }

    void loadReceiptTemplates()
    setProjectModalMode("create")
    setContractDraft(null)
    setContractReading(false)
    setFocusContractImport(fromContract)
    setEditingProjectId(null)
    projectZipRequest.current += 1
    setProjectForm(fromContract ? { ...defaultProjectForm, developmentType: "CONTRACT_WORK" } : defaultProjectForm)
    setProjectZipLookup({ loading: false, error: null })
    setIsProjectModalOpen(true)
  }

  const canEditProject = bridge?.canUpdate?.("construction_projects") ?? true
  const openEditProject = (project) => {
    if (!personSummaries.length) {
      void loadPersonSummaries()
    }

    void loadReceiptTemplates()
    setProjectModalMode("edit")
    setContractDraft(null)
    setContractReading(false)
    setFocusContractImport(false)
    setEditingProjectId(project.id)
    projectZipRequest.current += 1
    setProjectForm(toFormProject(project))
    setProjectZipLookup({ loading: false, error: null })
    setIsProjectModalOpen(true)
  }

  const resetProjectModal = useCallback(() => {
    setIsProjectModalOpen(false)
    setContractDraft(null)
    setContractReading(false)
    setEditingProjectId(null)
    projectZipRequest.current += 1
    setProjectForm(defaultProjectForm)
    setProjectZipLookup({ loading: false, error: null })
  }, [])

  const handleProjectDetailError = useCallback((error, projectId) => {
    const unavailable = error.status === 403 || error.status === 404
    if (unavailable) {
      setProjects((current) => current.filter((project) => project.id !== projectId))
      resetProjectModal()
      clearProjectDetail()
      void loadProjects()
    }

    bridge.feedback?.error?.(error.message ?? "Não foi possível carregar a obra.")
    return unavailable
  }, [bridge, clearProjectDetail, loadProjects, resetProjectModal])

  useEffect(() => {
    const routeKey = `${companyId}:${initialProjectId}:${bridge.initialProjectTab ?? ""}`
    if (!initialProjectId || dismissedInitialProjectId.current === initialProjectId
      || restoredInitialRoute.current === routeKey) return

    projectDetailRequest.current?.abort()
    const controller = new AbortController()
    projectDetailRequest.current = controller
    getConstructionProject({ bridge, projectId: initialProjectId, signal: controller.signal }).then((project) => {
      if (controller.signal.aborted) return

      setRestoredProject(project)
      setActiveProjectId(project.id)
      setViewMode("projectDetail")
      const requestedTab = bridge.initialProjectTab
      const canRestoreTab = canRestoreProjectTab(requestedTab, bridge, {
        diary: ProjectDiary,
        serviceInvoices: ProjectServiceInvoices,
        purchaseOrders: ProjectPurchaseOrders,
        accountsPayable: ProjectAccountsPayable,
        accountsReceivable: ProjectAccountsReceivable,
      })
      if (canRestoreTab || !requestedTab || requestedTab === "overview") restoredInitialRoute.current = routeKey
      if (canRestoreTab && requestedTab === "diary") openProjectDiary()
      else setProjectDetailTab(canRestoreTab ? requestedTab : "overview")
    }).catch((error) => {
      if (!controller.signal.aborted) handleProjectDetailError(error, initialProjectId)
    })

    return () => controller.abort()
  }, [
    bridge,
    handleProjectDetailError,
    initialProjectId,
    openProjectDiary,
    ProjectDiary,
    ProjectAccountsPayable,
    ProjectAccountsReceivable,
    ProjectPurchaseOrders,
  ])

  const closeProjectModal = () => {
    if (!submittingProject) resetProjectModal()
  }

  const handleProjectFieldChange = (field, value) => {
    let nextValue = value
    if (field === "addressZipCode") nextValue = maskZip(value)
    if (field === "addressIbge") nextValue = stripNonDigits(value).slice(0, 7)
    if (field === "cnpjSpe") nextValue = maskSpeCnpj(value)
    if (projectForm[field] === nextValue) return

    if (field === "developmentType" && nextValue !== "CONTRACT_WORK") {
      setContractDraft(null)
      setContractReading(false)
    }
    if (field === "addressZipCode") {
      projectZipRequest.current += 1
      setProjectZipLookup({ loading: false, error: null })
    }

    setProjectForm((current) => {
      const next = { ...current, [field]: nextValue }
      if (field === "addressZipCode") next.addressIbge = ""
      if (field === "addressCity" || field === "addressState") {
        const postalAddress = projectZipLookup.address
        const matchesLookup = postalAddress && projectZipLookup.zipCode === normalizeZip(next.addressZipCode)
          && matchesPostalMunicipality(postalAddress, next.addressCity, next.addressState)
        next.addressIbge = matchesLookup ? postalAddress.ibge : ""
      }""
      if (projectAddressFields.has(field)) {
        next.addressLatitude = ""
        next.addressLongitude = ""
      }
      return next
    })
  }

  const handleProjectZipLookup = async () => {
    if (projectForm.addressIbge || projectZipLookup.loading) return null
    const normalizedZip = normalizeZip(projectForm.addressZipCode)
    if (normalizedZip === projectZipLookup.zipCode) return null
    if (!normalizedZip) {
      setProjectZipLookup({ loading: false, error: null })
      return
    }

    if (normalizedZip.length !== 8) {
      setProjectZipLookup({ loading: false, error: "Informe um CEP válido com 8 dígitos." })
      return
    }

    const requestId = ++projectZipRequest.current
    setProjectZipLookup({ loading: true, error: null })
    try {
      const address = await fetchConstructionAddressByZip({ bridge, zipCode: normalizedZip })
      if (requestId !== projectZipRequest.current) return null

      const samePostalCode = normalizeZip(projectForm.originalAddress?.zip_code) === normalizedZip
      const postalIbge = /^\d{7}$/.test(address.ibge) ? String(address.ibge) : ""
      const addressChanges = (current) => {
        const valueFor = (field, fromZip) => {
          const value = current[field]
          if (value !== projectForm[field] || (samePostalCode && value)) return value
          return fromZip || value
        }
        const addressCity = valueFor("addressCity", address.city)
        const addressState = valueFor("addressState", address.state)
        if (!matchesPostalMunicipality(address, addressCity, addressState)) return null

        return {
          addressStreet: valueFor("addressStreet", address.street),
          addressDistrict: valueFor("addressDistrict", address.district),
          addressCity,
          addressState,
          addressIbge: current.addressIbge || postalIbge,
        }
      }

      setProjectForm((current) => normalizeZip(current.addressZipCode) === normalizedZip
        ? { ...current, ...addressChanges(current) }
        : current)
      setProjectZipLookup({
        loading: false,
        error: null,
        zipCode: normalizedZip,
        address: { ...address, ibge: postalIbge },
      })
      return addressChanges(projectForm)
    } catch (requestError) {
      if (requestId === projectZipRequest.current) {
        setProjectZipLookup({
          loading: false,
          error: requestError?.message ?? "Não foi possível buscar o CEP.",
        })
      }
      return null
    }
  }

  const handleProjectSubmit = async (event) => {
    event.preventDefault()
    if (submittingProject || projectZipLookup.loading || contractReading) return

    const validationError = requiredProjectFieldError(projectForm) ?? terminationTermsError(projectForm.terminationDefaults)
    if (validationError) {
      bridge?.feedback?.warning?.(validationError)
      return
    }

    setSubmittingProject(true)
    try {
      const zipCode = normalizeZip(projectForm.addressZipCode)
      const lookup = zipCode.length === 8 && zipCode !== projectZipLookup.zipCode && !projectZipLookup.error
        ? await handleProjectZipLookup()
        : null
      const formWithAddress = { ...projectForm, ...lookup }
      const geocoding = await lookupProjectCoordinates(formWithAddress)
      const projectData = toApiProject({ ...formWithAddress, ...geocoding?.fields })
      if (canConfigureNfseReceivables) {
        projectData.nfseReceivableDueDays = projectForm.autoNfseReceivable ? Number(projectForm.nfseReceivableDueDays) : null
      }
      const coordinateNotice = geocoding?.notice ? ` ${geocoding.notice}` : ""
      if (projectModalMode === "create") {
        const createdProject = await createConstructionProject({ bridge, projectData, contractDraft })
        setProjects((currentProjects) => [
          createdProject,
          ...currentProjects.filter((project) => project.id !== createdProject.id),
        ])
        setRestoredProject(createdProject)
        setActiveProjectId(createdProject.id)
        setProjectDetailTab("overview")
        setViewMode("projectDetail")
        bridge?.feedback?.success?.(`Obra criada com sucesso.${coordinateNotice}`)
      } else if (editingProjectId) {
        const statusChanged = projectData.status !== projectForm.originalStatus
        const actualEndDateChanged = projectData.actualEndDate !== projectForm.originalActualEndDate
        const updatedProject = await updateConstructionProject({
          bridge,
          projectId: editingProjectId,
          contractDraft,
          projectData: {
            ...projectData,
            status: statusChanged ? projectData.status : undefined,
            expectedUpdatedAt: statusChanged || actualEndDateChanged || contractDraft ? projectForm.originalUpdatedAt : undefined,
            actualEndDate: actualEndDateChanged ? projectData.actualEndDate : undefined,
          },
        })
        setRestoredProject((current) => current?.id === updatedProject.id ? updatedProject : current)
        refreshProjectDiary()
        if (contractDraft) setProjectDetailRevision((value) => value + 1)
        if (activeProjectId === updatedProject.id) await loadProjectSummary(updatedProject.id)
        bridge?.feedback?.success?.(`Obra atualizada com sucesso.${coordinateNotice}`)
      }

      closeProjectModal()
      await loadProjects()
    } catch (requestError) {
      if (requestError?.name !== "AbortError") {
        bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível salvar a obra.")
      }
    } finally {
      setSubmittingProject(false)
    }
  }

  const handleDeleteProject = (project) => {
    setConfirmRequest({
      title: `Remover a obra ${project.code}`,
      message: `${project.name} sai da lista, junto com o que estiver pendurado nela.`,
      confirmLabel: "Remover obra",
      run: () => runDeleteProject(project),
    })
  }

  const runDeleteProject = async (project) => {
    try {
      await deleteConstructionProject({ bridge, projectId: project.id })
      bridge?.feedback?.success?.("Obra removida com sucesso.")
      if (activeProjectId === project.id) clearProjectDetail()
      await loadProjects()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível remover a obra.")
    }
  }

  const openCreateBlock = () => {
    if (!activeProjectId) {
      bridge?.feedback?.warning?.("Abra uma obra antes de criar blocos.")
      return
    }

    setBlockModalMode("create")
    setEditingBlockId(null)
    setBlockForm(defaultBlockForm)
    setIsBlockModalOpen(true)
  }

  const openEditBlock = (block) => {
    setBlockModalMode("edit")
    setEditingBlockId(block.id)
    setBlockForm(toFormBlock(block))
    setIsBlockModalOpen(true)
  }

  const closeBlockModal = () => {
    if (submittingBlock) {
      return
    }

    setIsBlockModalOpen(false)
    setEditingBlockId(null)
    setBlockForm(defaultBlockForm)
  }

  const handleBlockFieldChange = (field, value) => {
    setBlockForm((currentBlockForm) => ({ ...currentBlockForm, [field]: value }))
  }

  const handleBlockSubmit = async (event) => {
    event.preventDefault()

    const validationError = requiredBlockFieldError(blockForm)
    if (validationError) {
      bridge?.feedback?.warning?.(validationError)
      return
    }

    if (!activeProjectId) {
      bridge?.feedback?.warning?.("Abra uma obra antes de salvar blocos.")
      return
    }

    setSubmittingBlock(true)
    try {
      if (blockModalMode === "create") {
        await createConstructionBlock({
          bridge,
          projectId: activeProjectId,
          blockData: blockForm,
        })
        bridge?.feedback?.success?.("Bloco criado com sucesso.")
      } else if (editingBlockId) {
        await updateConstructionBlock({
          bridge,
          blockId: editingBlockId,
          blockData: blockForm,
        })
        bridge?.feedback?.success?.("Bloco atualizado com sucesso.")
      }

      closeBlockModal()
      await loadBlocks()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível salvar o bloco.")
    } finally {
      setSubmittingBlock(false)
    }
  }

  const handleDeleteBlock = (block) => {
    setConfirmRequest({
      title: `Remover o bloco ${block.code}`,
      message: `${block.name} sai da obra.`,
      confirmLabel: "Remover bloco",
      run: () => runDeleteBlock(block),
    })
  }

  const runDeleteBlock = async (block) => {
    try {
      await deleteConstructionBlock({ bridge, blockId: block.id })
      bridge?.feedback?.success?.("Bloco removido com sucesso.")
      await loadBlocks()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível remover o bloco.")
    }
  }

  const openCreateSchedulePhase = () => {
    if (!activeProjectId) {
      bridge?.feedback?.warning?.("Abra uma obra antes de criar fases.")
      return
    }

    const nextSequenceOrder = schedulePhases.length
      ? Math.max(...schedulePhases.map((phase) => phase.sequenceOrder || 0)) + 1
      : 1

    setScheduleModalMode("create")
    setEditingPhaseId(null)
    setSchedulePhaseForm({
      ...defaultSchedulePhaseForm,
      sequenceOrder: String(nextSequenceOrder),
    })
    setIsScheduleModalOpen(true)
  }

  const openEditSchedulePhase = (phase) => {
    setScheduleModalMode("edit")
    setEditingPhaseId(phase.id)
    setSchedulePhaseForm(toFormSchedulePhase(phase))
    setIsScheduleModalOpen(true)
  }

  const closeScheduleModal = () => {
    if (submittingSchedule) {
      return
    }

    setIsScheduleModalOpen(false)
    setEditingPhaseId(null)
    setSchedulePhaseForm(defaultSchedulePhaseForm)
  }

  const handleSchedulePhaseFieldChange = (field, value) => {
    setSchedulePhaseForm((currentPhaseForm) => ({ ...currentPhaseForm, [field]: value }))
  }

  const handleSchedulePhaseSubmit = async (event, confirmPending = false) => {
    event?.preventDefault()

    const validationError = requiredScheduleFieldError(schedulePhaseForm)
    if (validationError) {
      bridge?.feedback?.warning?.(validationError)
      return
    }

    if (!activeProjectId) {
      bridge?.feedback?.warning?.("Abra uma obra antes de salvar fases.")
      return
    }

    setSubmittingSchedule(true)
    try {
      if (scheduleModalMode === "create") {
        await createConstructionSchedulePhase({
          bridge,
          projectId: activeProjectId,
          phaseData: schedulePhaseForm,
        })
        bridge?.feedback?.success?.("Fase criada com sucesso.")
      } else if (editingPhaseId) {
        await updateConstructionSchedulePhase({
          bridge,
          phaseId: editingPhaseId,
          phaseData: { ...schedulePhaseForm, confirmPending },
        })
        bridge?.feedback?.success?.("Fase atualizada com sucesso.")
      }

      closeScheduleModal()
      await loadSchedulePhases()
    } catch (requestError) {
      if (requestError?.errorCode === "CONSTRUCTION_PHASE_PENDING") {
        setConfirmRequest({
          title: "Conferir pendências da etapa",
          message: requestError.message,
          confirmLabel: "Concluir etapa",
          danger: false,
          run: () => handleSchedulePhaseSubmit(null, true),
        })
        return
      }
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível salvar a fase.")
    } finally {
      setSubmittingSchedule(false)
    }
  }

  const handleDeleteSchedulePhase = (phase) => {
    setConfirmRequest({
      title: "Remover fase do cronograma",
      message: `A fase "${phase.name}" sai do cronograma da obra.`,
      confirmLabel: "Remover fase",
      run: () => runDeleteSchedulePhase(phase),
    })
  }

  const runDeleteSchedulePhase = async (phase) => {
    try {
      await deleteConstructionSchedulePhase({ bridge, phaseId: phase.id })
      bridge?.feedback?.success?.("Fase removida com sucesso.")
      await loadSchedulePhases()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível remover a fase.")
    }
  }

  const openCreateUnit = () => {
    if (!activeProjectId) {
      bridge?.feedback?.warning?.("Abra uma obra antes de criar unidades.")
      return
    }

    setUnitModalMode("create")
    setEditingUnitId(null)
    setUnitForm(defaultUnitForm)
    setIsUnitModalOpen(true)
  }

  const openEditUnit = (unit) => {
    setUnitModalMode("edit")
    setEditingUnitId(unit.id)
    setUnitForm(toFormUnit(unit))
    setIsUnitModalOpen(true)
  }

  const closeUnitModal = () => {
    if (submittingUnit) {
      return
    }

    setIsUnitModalOpen(false)
    setEditingUnitId(null)
    setUnitForm(defaultUnitForm)
  }

  const handleUnitFieldChange = (field, value) => {
    setUnitForm((currentUnitForm) => ({ ...currentUnitForm, [field]: value }))
  }

  const handleUnitSubmit = async (event) => {
    event.preventDefault()

    const validationError = requiredUnitFieldError(unitForm, unitModalMode)
    if (validationError) {
      bridge?.feedback?.warning?.(validationError)
      return
    }

    if (!activeProjectId) {
      bridge?.feedback?.warning?.("Abra uma obra antes de salvar unidades.")
      return
    }

    setSubmittingUnit(true)
    try {
      if (unitModalMode === "create") {
        const unitCreateForms = buildUnitCreateForms(unitForm, units)
        const oversizedUnit = unitCreateForms.find((unitCreateForm) => unitCreateForm.code.length > 50)
        if (oversizedUnit) {
          bridge?.feedback?.warning?.("A descrição gerada deve ter até 50 caracteres.")
          return
        }

        for (const unitCreateForm of unitCreateForms) {
          await createConstructionUnit({
            bridge,
            projectId: activeProjectId,
            unitData: unitCreateForm,
          })
        }

        bridge?.feedback?.success?.(
          unitCreateForms.length === 1
            ? "Unidade criada com sucesso."
            : `${unitCreateForms.length} unidades criadas com sucesso.`
        )
      } else if (editingUnitId) {
        await updateConstructionUnit({
          bridge,
          unitId: editingUnitId,
          unitData: unitForm,
        })
        bridge?.feedback?.success?.("Unidade atualizada com sucesso.")
      }

      closeUnitModal()
      await loadUnits()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível salvar a unidade.")
    } finally {
      setSubmittingUnit(false)
    }
  }

  const handleDeleteUnit = (unit) => {
    setConfirmRequest({
      title: `Remover a unidade ${unit.code}`,
      message: "A unidade sai da obra, junto com o que estiver ligado a ela.",
      confirmLabel: "Remover unidade",
      run: () => runDeleteUnit(unit),
    })
  }

  const runDeleteUnit = async (unit) => {
    try {
      await deleteConstructionUnit({
        bridge,
        unitId: unit.id,
      })
      bridge?.feedback?.success?.("Unidade removida com sucesso.")
      await loadUnits()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível remover a unidade.")
    }
  }

  const openReserveUnitModal = (unit) => {
    if (!personSummaries.length) {
      void loadPersonSummaries()
    }

    setReserveTargetUnit(unit)
    setReserveUnitForm({
      ...defaultReserveUnitForm,
      buyerPersonId: unit.buyerPersonId ?? "",
      reservationExpiresAt: unit.reservationExpiresAt ? String(unit.reservationExpiresAt).slice(0, 10) : "",
    })
    setIsReserveModalOpen(true)
  }

  const closeReserveUnitModal = () => {
    if (submittingReserve) {
      return
    }

    setReserveTargetUnit(null)
    setReserveUnitForm(defaultReserveUnitForm)
    setIsReserveModalOpen(false)
  }

  const handleReserveUnitChange = (field, value) => {
    setReserveUnitForm((currentForm) => ({ ...currentForm, [field]: value }))
  }

  const handleReserveUnitSubmit = async (event) => {
    event.preventDefault()

    if (!reserveTargetUnit) {
      return
    }

    const validationError = requiredReserveFieldError(reserveUnitForm)
    if (validationError) {
      bridge?.feedback?.warning?.(validationError)
      return
    }

    setSubmittingReserve(true)
    try {
      await reserveConstructionUnit({
        bridge,
        unitId: reserveTargetUnit.id,
        reserveData: reserveUnitForm,
      })
      bridge?.feedback?.success?.("Unidade reservada com sucesso.")
      closeReserveUnitModal()
      await loadUnits()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível reservar a unidade.")
    } finally {
      setSubmittingReserve(false)
    }
  }

  const handleReleaseUnit = (unit) => {
    setConfirmRequest({
      title: `Liberar a reserva da unidade ${unit.code}`,
      message: "A unidade volta a ficar disponível e o interessado perde a reserva.",
      confirmLabel: "Liberar reserva",
      run: () => runReleaseUnit(unit),
    })
  }

  const runReleaseUnit = async (unit) => {
    try {
      await releaseConstructionUnitReservation({
        bridge,
        unitId: unit.id,
      })
      bridge?.feedback?.success?.("Reserva liberada com sucesso.")
      await loadUnits()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível liberar a reserva da unidade.")
    }
  }

  const openSaleUnitModal = async (unit) => {
    if (!personSummaries.length) {
      void loadPersonSummaries()
    }

    void loadDocumentationTypes()
    const request = Symbol()
    saleEditorRequest.current = request
    setOriginalSaleFields({})
    if (unit.status === "delivered") {
      try {
        unit = await getConstructionUnit({ bridge, unitId: unit.id })
      } catch (error) {
        bridge?.feedback?.error?.(error.message ?? "Não foi possível carregar os dados atuais da moradia.")
        return
      }
      if (saleEditorRequest.current !== request) return
    }
    setSaleTargetUnit(unit)
    setSaleUnitForm({
      ...defaultSaleUnitForm,
      buyerPersonId: unit.buyerPersonId ?? "",
      secondaryBuyerPersonId: unit.secondaryBuyerPersonId ?? "",
      brokerPersonId: unit.brokerPersonId ?? "",
      salePrice: formatCurrencyFromNumber(unit.salePrice),
      discountAmount: formatCurrencyFromNumber(unit.discountAmount),
      financingCompleted: unit.financingCompleted ?? false,
      financingDate: unit.financingDate ?? "",
      contractSignatureDate: unit.contractSignatureDate ?? "",
      saleNotes: unit.saleNotes ?? "",
      terminationTerms: unit.currentSaleId ? null : selectedProject?.terminationDefaults ?? emptyTerminationTerms(),
    })
    setIsSaleModalOpen(true)
    if (unit.currentSaleId) {
      listConstructionUnitSales({ bridge, unitId: unit.id })
        .then((sales) => {
          if (saleEditorRequest.current !== request) return
          const current = sales.find((sale) => sale.id === unit.currentSaleId)
          if (current) setSaleUnitForm((form) => ({ ...form, terminationTerms: current.terminationTerms }))
        })
        .catch((requestError) => {
          if (saleEditorRequest.current !== request) return
          bridge?.feedback?.warning?.(requestError?.message ?? "Não foi possível carregar as regras de rescisão da venda.")
        })
    }

    if (unit.status !== "sold" && unit.status !== "delivered") {
      setSaleComposition({ status: "ready", receivableTotal: null, commissionOffset: 0 })
      return
    }

    // Venda já confirmada: o formulário tem de abrir com a composição que está
    // valendo, senão editar o comprador zeraria os valores sem avisar. Enquanto
    // ela não chega o salvar fica travado -- na edição a composição não tem
    // campo visível, então um form pela metade passaria despercebido.
    setSaleComposition({ status: "loading", receivableTotal: null, commissionOffset: 0 })
    try {
      const plan = await getConstructionUnitPaymentPlan({ bridge, unitId: unit.id })
      if (saleEditorRequest.current !== request) return
      setSaleUnitForm((current) => ({
        ...current,
        ...saleFormFieldsFromPlan(plan),
        documentations: (plan.documentations ?? []).map((documentation) => ({
          key: nextSaleDocumentationKey(),
          documentationTypeId: documentation.documentationTypeId ?? "",
          documentationTypeName: documentation.name ?? "",
          amount: formatCurrencyFromNumber(documentation.amount),
        })),
      }))
      setSaleComposition({
        status: "ready",
        receivableTotal: plan.paymentPlan?.receivableTotalAmount ?? null,
        commissionOffset: Number(plan.commissionOffset ?? 0),
      })
    } catch (requestError) {
      if (saleEditorRequest.current !== request) return
      setSaleComposition({ status: "failed", receivableTotal: null, commissionOffset: 0 })
      bridge?.feedback?.warning?.(
        requestError?.message ?? "Não foi possível carregar a composição atual da venda.",
      )
    }
  }

  const openRebuildPlanModal = async (unit) => {
    setRebuildPlanUnit(unit)
    setRebuildPlanForm(defaultSaleUnitForm)
    setRebuildPlanComposition({ balance: 0, paidTotal: 0, paidCount: 0 })
    setIsRebuildPlanModalOpen(true)

    try {
      const plan = await getConstructionUnitPaymentPlan({ bridge, unitId: unit.id })
      const planFields = saleFormFieldsFromPlan(plan)

      // O que ja foi pago e historico e nao entra no plano novo. O formulario
      // trabalha sobre o RESTANTE -- e o numero que interessa a quem esta
      // reparcelando --, e o submit recompoe o total antes de enviar: o
      // confirm-sale continua recebendo a venda inteira, senao ela encolheria
      // a cada reparcelamento.
      const paidInstallments = (plan.paymentPlan?.installments ?? []).filter(
        (installment) => installment.status === "PAID",
      )
      const paidTotal = paidInstallments.reduce(
        (total, installment) => total + Number(installment.paidAmount ?? installment.amount ?? 0),
        0,
      )
      const paidCount = paidInstallments.length
      const remainingFields = paidCount
        ? {
            downPaymentAmount: formatCurrencyFromNumber(
              Math.max(parseCurrencyFormValue(planFields.downPaymentAmount) - paidTotal, 0),
            ),
            downPaymentInstallments: String(
              Math.max(Number(planFields.downPaymentInstallments || 1) - paidCount, 1),
            ),
          }
        : {}

      // Refazer o plano reenvia a venda inteira pelo confirm-sale: o que nao se
      // edita aqui precisa ir junto exatamente como esta gravado, senao some.
      setRebuildPlanForm({
        ...defaultSaleUnitForm,
        buyerPersonId: unit.buyerPersonId ?? "",
        secondaryBuyerPersonId: unit.secondaryBuyerPersonId ?? "",
        brokerPersonId: unit.brokerPersonId ?? "",
        salePrice: formatCurrencyFromNumber(unit.salePrice),
        discountAmount: formatCurrencyFromNumber(unit.discountAmount),
        financingCompleted: unit.financingCompleted ?? false,
        financingDate: unit.financingDate ?? "",
        contractSignatureDate: unit.contractSignatureDate ?? "",
        saleNotes: unit.saleNotes ?? "",
        ...planFields,
        ...remainingFields,
        documentations: (plan.documentations ?? []).map((documentation) => ({
          key: nextSaleDocumentationKey(),
          documentationTypeId: documentation.documentationTypeId ?? "",
          documentationTypeName: documentation.name ?? "",
          amount: formatCurrencyFromNumber(documentation.amount),
        })),
      })
      // Mesma conta do backend, menos a entrada -- que é editável aqui e sai do
      // formulário: preço + documentação - desconto - banco - sinal que compõe.
      setRebuildPlanComposition({
        balance:
          Number(plan.totalCharged ?? 0) -
          Number(plan.settlementTotal ?? 0) -
          Number(plan.commissionOffset ?? 0),
        paidTotal,
        paidCount,
      })
    } catch (requestError) {
      setIsRebuildPlanModalOpen(false)
      setRebuildPlanUnit(null)
      bridge?.feedback?.error?.(
        requestError?.message ?? "Não foi possível carregar a composição atual da venda.",
      )
    }
  }

  const closeRebuildPlanModal = () => {
    if (submittingRebuildPlan) {
      return
    }

    setIsRebuildPlanModalOpen(false)
    setRebuildPlanUnit(null)
    setRebuildPlanForm(defaultSaleUnitForm)
    setRebuildPlanComposition({ balance: 0, paidTotal: 0, paidCount: 0 })
  }

  const handleRebuildPlanChange = (field, value) => {
    setRebuildPlanForm((currentForm) => ({ ...currentForm, [field]: value }))
  }

  const handleRebuildPlanSubmit = async (event) => {
    event.preventDefault()

    if (!rebuildPlanUnit) {
      return
    }

    // O formulario mostra o restante; o confirm-sale espera a venda inteira. As
    // parcelas pagas voltam para o total aqui -- o backend as reconhece pela
    // posicao e recria so o que vem depois delas.
    const { paidTotal, paidCount } = rebuildPlanComposition
    const saleForm = paidCount
      ? {
          ...rebuildPlanForm,
          downPaymentAmount: formatCurrencyFromNumber(
            parseCurrencyFormValue(rebuildPlanForm.downPaymentAmount) + Number(paidTotal ?? 0),
          ),
          downPaymentInstallments: String(
            Math.max(Number(rebuildPlanForm.downPaymentInstallments || 1), 1) + Number(paidCount),
          ),
        }
      : rebuildPlanForm

    const validationError = requiredSaleFieldError(saleForm)
    if (validationError) {
      bridge?.feedback?.warning?.(validationError)
      return
    }

    setSubmittingRebuildPlan(true)
    try {
      await confirmConstructionUnitSale({
        bridge,
        unitId: rebuildPlanUnit.id,
        saleData: {
          ...saleForm,
          expectedUpdatedAt: rebuildPlanUnit.updatedAt,
          firstDueDate: resolveBalanceDueDate(saleForm),
          paymentSources: buildSalePaymentSourcesFromForm(saleForm),
          documentations: buildSaleDocumentationsFromForm(saleForm),
        },
      })
      bridge?.feedback?.success?.("Plano de pagamento refeito.")
      setIsRebuildPlanModalOpen(false)
      setRebuildPlanUnit(null)
      setRebuildPlanForm(defaultSaleUnitForm)
      await loadUnitPaymentPlan(rebuildPlanUnit.id)
    } catch (requestError) {
      bridge?.feedback?.error?.(
        requestError?.message ?? "Não foi possível refazer o plano de pagamento.",
      )
    } finally {
      setSubmittingRebuildPlan(false)
    }
  }

  const handleOpenCreateInstallment = (series) => {
    // O numero ja sugerido e o proximo livre da serie: o usuario pode trocar,
    // e o ERP recusa se colidir com uma parcela que ja existe.
    const rows = series?.installments ?? []
    const nextNumber = rows.reduce((highest, row) => Math.max(highest, Number(row.installmentNumber || 0)), 0) + 1
    setCreateInstallmentForm({
      ...defaultCreateInstallmentForm,
      receivableId: series?.receivableId ?? "",
      startingNumber: String(nextNumber),
      firstDueDate: brazilTodayISO(),
    })
    setIsCreateInstallmentOpen(true)
  }

  const closeCreateInstallmentModal = () => {
    if (submittingCreateInstallment) {
      return
    }

    setIsCreateInstallmentOpen(false)
    setCreateInstallmentForm(defaultCreateInstallmentForm)
  }

  const handleCreateInstallmentChange = (field, value) => {
    setCreateInstallmentForm((current) => ({ ...current, [field]: value }))
  }

  const handleSubmitCreateInstallment = async (event) => {
    event.preventDefault()

    if (!selectedUnit) {
      return
    }

    setSubmittingCreateInstallment(true)
    try {
      await createConstructionUnitInstallments({
        bridge,
        unitId: selectedUnit.id,
        installmentData: createInstallmentForm,
      })
      bridge?.feedback?.success?.("Parcela incluída.")
      setIsCreateInstallmentOpen(false)
      setCreateInstallmentForm(defaultCreateInstallmentForm)
      await loadUnitPaymentPlan(selectedUnit.id)
    } catch (requestError) {
      if (requestError?.status >= 500 || requestError instanceof TypeError || requestError instanceof SyntaxError) {
        setIsCreateInstallmentOpen(false)
        setCreateInstallmentForm(defaultCreateInstallmentForm)
        bridge?.feedback?.warning?.("Não foi possível confirmar a inclusão. Confira as parcelas antes de enviar novamente.")
        await loadUnitPaymentPlan(selectedUnit.id)
      } else {
        bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível incluir a parcela.")
      }
    } finally {
      setSubmittingCreateInstallment(false)
    }
  }

  const handleOpenPayInstallment = (installment) => {
    if (!paymentMethodOptions.length) {
      void loadSettlementOptions()
    }
    setPayingInstallment(installment)
    const hasPayments = (installment.payments?.length ?? 0) > 0
    const agreedExtras = hasPayments
      ? 0
      : (Number(installment.interest) || 0)
        + (Number(installment.fine) || 0)
        - (Number(installment.discount) || 0)
    const outstanding = installmentOutstanding(installment) + agreedExtras
    setPayInstallmentForm({
      ...defaultPayInstallmentForm,
      idempotencyKey: crypto.randomUUID(),
      // Uma linha ja semeada com o saldo: a baixa de uma forma so fica a um
      // clique, e quem recebeu em duas divide a partir dai.
      lines:
        outstanding > 0
          ? [
              newInstallmentLine({
                paymentMethod: installment.paymentMethod || "",
                amount: formatCurrencyFromNumber(outstanding),
              }),
            ]
          : [],
      // O combinado da parcela so vale no PRIMEIRO recebimento -- e a mesma
      // regra do servidor. Com recebimento anterior, os campos nascem vazios.
      interest: hasPayments ? "" : formatCurrencyFromNumber(installment.interest) || "",
      fine: hasPayments ? "" : formatCurrencyFromNumber(installment.fine) || "",
      discount: hasPayments ? "" : formatCurrencyFromNumber(installment.discount) || "",
      documentNumber: installment.documentNumber ?? "",
      observation: installment.observation ?? "",
    })
  }

  const handlePayInstallmentLineChange = (key, field, value) => {
    setPayInstallmentForm((current) => ({
      ...current,
      lines: current.lines.map((line) => (line.key === key ? { ...line, [field]: value } : line)),
    }))
  }

  const handleAddPayInstallmentLine = () => {
    setPayInstallmentForm((current) => {
      // A linha nova herda a data da anterior: dinheiro que chega em duas formas
      // costuma chegar no mesmo dia, e quando nao chega o operador troca o campo.
      const previous = current.lines[current.lines.length - 1]
      const { missing } = installmentClosing(payingInstallment, current)
      return {
        ...current,
        lines: [
          ...current.lines,
          // A linha nova herda data E conta da anterior: dinheiro que chega em
          // duas formas costuma chegar no mesmo dia e no mesmo banco.
          newInstallmentLine({
            paidAt: previous?.paidAt,
            companyBankAccountId: previous?.companyBankAccountId,
            amount: missing > 0 ? formatCurrencyFromNumber(missing) : "",
          }),
        ],
      }
    })
  }

  const handleRemovePayInstallmentLine = (key) => {
    setPayInstallmentForm((current) => ({
      ...current,
      lines: current.lines.filter((line) => line.key !== key),
    }))
  }

  // O diálogo fundido guarda o que o "Editar parcela" guardava. Sem esta porta,
  // corrigir o numero do documento de uma parcela em aberto exigiria baixa-la.
  const handleSaveInstallmentData = async () => {
    if (!payingInstallment || !selectedUnit) {
      return
    }

    // So viaja o que o usuario mexeu: o PATCH do ERP trata ausente como
    // "mantem", e mandar o valor atual de volta marcaria a parcela como
    // alterada na auditoria sem nada ter mudado.
    const changes = {}
    if (payInstallmentForm.documentNumber !== (payingInstallment.documentNumber ?? "")) {
      changes.document_number = payInstallmentForm.documentNumber
    }
    if (payInstallmentForm.observation !== (payingInstallment.observation ?? "")) {
      changes.observation = payInstallmentForm.observation
    }

    if (!Object.keys(changes).length) {
      bridge?.feedback?.warning?.(
        "Documento e observação não foram alterados. Para registrar o valor recebido, use Registrar recebimento parcial ou Baixar parcela.",
      )
      return
    }

    setSubmittingInstallmentPayment(true)
    try {
      await updateConstructionUnitInstallment({
        bridge,
        unitId: selectedUnit.id,
        installmentNumber: payingInstallment.installmentNumber,
        receivableId: payingInstallment.receivableId ?? null,
        changes,
      })
      bridge?.feedback?.success?.("Parcela atualizada.")
      setPayingInstallment(null)
      setPayInstallmentForm(defaultPayInstallmentForm)
      await loadUnitPaymentPlan(selectedUnit.id)
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível editar a parcela.")
    } finally {
      setSubmittingInstallmentPayment(false)
    }
  }

  const handleReverseInstallment = (installment) => {
    if (!selectedUnit) {
      return
    }

    setConfirmRequest({
      title: `Estornar baixa da parcela ${installment.installmentNumber}`,
      message:
        "Todos os recebimentos da parcela são apagados e ela volta a ficar em aberto. Os "
        + "lançamentos contábeis saem junto.",
      confirmLabel: "Estornar baixa",
      run: async () => {
        try {
          await reverseConstructionUnitInstallment({
            bridge,
            unitId: selectedUnit.id,
            installmentNumber: installment.installmentNumber,
            receivableId: installment.receivableId ?? null,
          })
          bridge?.feedback?.success?.("Baixa estornada. A parcela voltou a ficar em aberto.")
          await loadUnitPaymentPlan(selectedUnit.id)
        } catch (requestError) {
          bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível estornar a baixa.")
        }
      },
    })
  }

  const closePayInstallmentModal = () => {
    if (submittingInstallmentPayment) {
      return
    }

    setPayingInstallment(null)
    setPayInstallmentForm(defaultPayInstallmentForm)
  }

  const handlePayInstallmentChange = (field, value) => {
    setPayInstallmentForm((current) => ({ ...current, [field]: value }))
  }

  const installmentRenegotiation = () => payInstallmentForm.newDueDate ? {
    due_date: payInstallmentForm.newDueDate,
    expected_due_date: payingInstallment.dueDate,
    expected_outstanding_amount: installmentOutstanding(payingInstallment),
    reason: payInstallmentForm.renegotiationReason.trim(),
  } : undefined

  const handleRenegotiateInstallment = () => {
    const renegotiation = installmentRenegotiation()
    if (!renegotiation) return
    setConfirmRequest({ title: "Alterar vencimento",
      message: `Alterar o vencimento do saldo de ${formatMoney(installmentOutstanding(payingInstallment))} para ${formatDate(renegotiation.due_date)}?`,
      confirmLabel: "Alterar vencimento",
      run: async () => {
        setSubmittingInstallmentPayment(true)
        try {
          await updateConstructionUnitInstallment({ bridge, unitId: selectedUnit.id,
            installmentNumber: payingInstallment.installmentNumber,
            receivableId: payingInstallment.receivableId, changes: { renegotiation } })
          bridge?.feedback?.success?.("Vencimento renegociado.")
          setPayingInstallment(null)
          await loadUnitPaymentPlan(selectedUnit.id)
        } catch (error) { bridge?.feedback?.error?.(error.message) }
        finally { setSubmittingInstallmentPayment(false) }
      },
    })
  }

  const handleSubmitPayInstallment = async (event) => {
    event.preventDefault()
    const partial = event.nativeEvent.submitter?.value === "partial"
    const { posted, missing, closes } = installmentClosing(payingInstallment, payInstallmentForm)
    if (partial && posted > 0 && missing > 0.005
      && posted < installmentOutstanding(payingInstallment)
        - parseCurrencyToNumber(payInstallmentForm.discount) - 0.005) {
      setConfirmRequest({ title: "Registrar recebimento parcial",
        message: `Receber ${formatMoney(posted)} e manter ${formatMoney(missing)} em aberto? Sem juros ou multa.${payInstallmentForm.newDueDate ? ` Novo vencimento: ${formatDate(payInstallmentForm.newDueDate)}.` : ""}`,
        confirmLabel: "Registrar recebimento parcial", run: () => submitPayInstallment(true) })
    } else if (!partial && closes) {
      await submitPayInstallment(false)
    }
  }

  const submitPayInstallment = async (partialPayment) => {

    if (!payingInstallment || !selectedUnit) {
      return
    }

    const { closes } = installmentClosing(payingInstallment, payInstallmentForm)
    if (!partialPayment && !closes) {
      bridge?.feedback?.warning?.(
        "A soma das formas de recebimento precisa fechar o valor a receber.",
      )
      return
    }

    setSubmittingInstallmentPayment(true)
    try {
      const paidInstallment = await payConstructionUnitInstallment({
        bridge,
        unitId: selectedUnit.id,
        installmentNumber: payingInstallment.installmentNumber,
        receivableId: payingInstallment.receivableId ?? null,
        paymentData: {
          ...payInstallmentForm,
          partialPayment,
          interest: partialPayment || payingInstallment.partialWithoutCharges ? "0" : payInstallmentForm.interest,
          fine: partialPayment || payingInstallment.partialWithoutCharges ? "0" : payInstallmentForm.fine,
          renegotiation: installmentRenegotiation(),
          payments: payInstallmentForm.lines.map((line) => ({
            paymentMethod: line.paymentMethod,
            amount: line.amount,
            paidAt: line.paidAt,
            documentNumber: line.documentNumber || payInstallmentForm.documentNumber,
            companyBankAccountId: line.companyBankAccountId,
            cashRegisterId: line.cashRegisterId,
          })),
        },
      })
      if (!paidInstallment.receipt_id || !bridge?.canRead?.("receipt")) {
        bridge?.feedback?.success?.(partialPayment ? "Recebimento parcial registrado. O saldo continua em aberto." : "Parcela baixada.")
      }
      setPayingInstallment(null)
      setPayInstallmentForm(defaultPayInstallmentForm)
      await loadUnitPaymentPlan(selectedUnit.id)
      if (paidInstallment.receipt_id && bridge?.canRead?.("receipt")) {
        setSettlementReceipt({ id: paidInstallment.receipt_id, installmentNumber: payingInstallment.installmentNumber })
      }
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível baixar a parcela.")
    } finally {
      setSubmittingInstallmentPayment(false)
    }
  }

  const downloadSettlementReceipt = async () => {
    if (!settlementReceipt || downloadingSettlementReceipt) return
    setDownloadingSettlementReceipt(true)
    try {
      const blob = await downloadErpReceiptPdf({ bridge, receiptId: settlementReceipt.id })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `recibo-parcela-${settlementReceipt.installmentNumber}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
      setSettlementReceipt(null)
    } catch (error) { bridge?.feedback?.error?.(error.message ?? "Não foi possível baixar o recibo.") }
    finally { setDownloadingSettlementReceipt(false) }
  }

  const runConfirmedAction = async () => {
    if (!confirmRequest || confirmRunning) {
      return
    }

    setConfirmRunning(true)
    try {
      await confirmRequest.run()
    } finally {
      setConfirmRunning(false)
      setConfirmRequest(null)
    }
  }

  const handleDeleteInstallments = (installments) => {
    if (!selectedUnit || !installments.length) return
    setUnitDeletionRequest({ unitId: selectedUnit.id, installments })
  }

  const handleDeleteInstallment = (installment) => handleDeleteInstallments([installment])

  const handleDownloadUnitSummary = async (unit) => {
    if (!unit.currentSaleId || unit.id !== activeUnitIdRef.current || downloadingUnitSummary) return
    const fallbackMessage = "Não foi possível baixar o resumo da unidade."
    setDownloadingUnitSummary(true)
    try {
      const blob = await downloadErpPdf({
        bridge,
        path: `/v1/reports/units/${unit.id}/sales/${unit.currentSaleId}/summary.pdf`,
        fallbackMessage,
      })
      if (unit.id !== activeUnitIdRef.current) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `resumo-da-unidade-${unit.code}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (error) {
      if (unit.id === activeUnitIdRef.current) bridge.feedback?.error?.(error?.message || fallbackMessage)
    } finally {
      setDownloadingUnitSummary(false)
    }
  }

  // Recibo da parcela.
  //
  // Vai direto ao ERP com o token do operador, e e o MESMO recibo da tela de
  // Contas a Receber -- nao um segundo documento. Ja existe, baixa; parcela
  // paga e sem recibo, emite e baixa. A ordem importa: `generate` promove um
  // provisorio se houver, entao consultar antes evita queimar numeracao.
  const handleCommissionReceipt = async (commission) => {
    const unitId = selectedUnit?.id
    if (!unitId || unitId !== commission.unitId || unitId !== activeUnitIdRef.current || receiptBusyId) return
    setReceiptBusyId(commission.id)
    try {
      const blob = await downloadErpCommissionReceiptPdf({ bridge, commissionId: commission.id, unitId })
      if (activeUnitIdRef.current !== unitId) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = selectedUnit?.code
        ? `recibo-sinal-${selectedUnit.code}-${commission.sequenceNumber}.pdf`
        : `recibo-sinal-${commission.sequenceNumber}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (requestError) {
      if (activeUnitIdRef.current === unitId) {
        bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível baixar o recibo do sinal.")
      }
    } finally {
      setReceiptBusyId(null)
    }
  }

  const handleInstallmentReceipt = async (installment) => {
    if (installment.payments?.some((payment) => payment.settlementId)) {
      setReceiptInstallment(installment)
      return
    }
    if (receiptBusyId) {
      return
    }

    setReceiptBusyId(installment.id)
    try {
      let receipt = await getErpReceiptByInstallment({ bridge, installmentId: installment.id })

      if (!receipt || !receipt.pdfPath) {
        receipt = await generateErpReceiptForInstallment({ bridge, installmentId: installment.id })
        bridge?.feedback?.success?.(`Recibo ${receipt?.receiptNumber ?? ""} emitido.`)
      }

      const blob = await downloadErpReceiptPdf({ bridge, receiptId: receipt.id })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `recibo-${String(receipt.receiptNumber ?? receipt.id).replace("/", "-")}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      // O recibo emitido TRANCA a parcela (D11). Recarregar o plano faz o
      // cadeado aparecer agora, e nao so no proximo F5.
      if (selectedUnit) {
        await loadUnitPaymentPlan(selectedUnit.id)
      }
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível gerar o recibo.")
    } finally {
      setReceiptBusyId(null)
    }
  }

  const handleOpenDeleteAdjustment = (adjustment) => {
    setDeletingAdjustment(adjustment)
    setDeleteAdjustmentReason("")
  }

  const closeDeleteAdjustmentModal = () => {
    if (submittingAdjustmentDelete) {
      return
    }

    setDeletingAdjustment(null)
    setDeleteAdjustmentReason("")
  }

  const handleSubmitDeleteAdjustment = async (event) => {
    event.preventDefault()

    if (!deletingAdjustment || !selectedUnit) {
      return
    }

    setSubmittingAdjustmentDelete(true)
    try {
      await deleteConstructionUnitAdjustment({
        bridge,
        unitId: selectedUnit.id,
        receivableId: deletingAdjustment.receivableId,
        reason: deleteAdjustmentReason.trim(),
      })
      bridge?.feedback?.success?.("Aditivo excluído.")
      setDeletingAdjustment(null)
      setDeleteAdjustmentReason("")
      await loadUnitPaymentPlan(selectedUnit.id)
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível excluir o aditivo.")
    } finally {
      setSubmittingAdjustmentDelete(false)
    }
  }

  const openEditCommission = (commission) => {
    if (!bridge?.canUpdate?.("construction_units") || commission.historical || selectedUnit?.id !== commission.unitId) return
    if (!personSummaries.length) void loadPersonSummaries()
    setEditingCommission(commission)
    setCommissionForm({
      beneficiaryPersonId: commission.beneficiaryPersonId,
      amount: formatCurrencyFromNumber(commission.amount),
      dueDate: commission.dueDate,
      documentNumber: commission.documentNumber ?? "",
      notes: commission.notes ?? "",
    })
    setIsCommissionModalOpen(true)
  }

  const openCommissionModal = () => {
    setEditingCommission(null)
    if (!personSummaries.length) {
      void loadPersonSummaries()
    }

    setCommissionForm(defaultCommissionForm)
    setIsCommissionModalOpen(true)
  }

  const closeCommissionModal = () => {
    if (submittingCommission) {
      return
    }

    setIsCommissionModalOpen(false)
    setEditingCommission(null)
    setCommissionForm(defaultCommissionForm)
  }

  const handleCommissionFormChange = (field, value) => {
    setCommissionForm((current) => ({ ...current, [field]: value }))
  }

  const handleSubmitCommission = async (event) => {
    event.preventDefault()

    if (!selectedUnit) {
      return
    }

    if (editingCommission && (!bridge?.canUpdate?.("construction_units") || editingCommission.unitId !== selectedUnit.id)) return

    if (!commissionForm.beneficiaryPersonId) {
      bridge?.feedback?.warning?.("Informe o corretor favorecido do sinal.")
      return
    }

    setSubmittingCommission(true)
    try {
      if (editingCommission) {
        await updateConstructionUnitCommission({
          bridge,
          commissionId: editingCommission.id,
          commissionData: commissionForm,
          expectedUpdatedAt: editingCommission.updatedAt,
        })
      } else {
        await createConstructionUnitCommissions({
          bridge,
          unitId: selectedUnit.id,
          commissionData: commissionForm,
        })
      }
      bridge?.feedback?.success?.(editingCommission ? "Sinal atualizado." : "Sinal lançado.")
      setEditingCommission(null)
      setIsCommissionModalOpen(false)
      setCommissionForm(defaultCommissionForm)
      await loadUnitPaymentPlan(selectedUnit.id)
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível salvar o sinal.")
    } finally {
      setSubmittingCommission(false)
    }
  }

  const handleSettleCommission = async (commission, paymentDate, paymentMethod, complete = false) => {
    if (selectedUnit?.id !== commission.unitId || submittingCommissionSettlement) return

    setSubmittingCommissionSettlement(true)
    try {
      const options = {
        bridge,
        commissionId: commission.id,
        paymentMethod,
        expectedUpdatedAt: commission.updatedAt,
      }
      if (complete) {
        await completeConstructionUnitCommissionPaymentMethod(options)
      } else {
        await settleConstructionUnitCommission({ ...options, paymentDate })
      }
      const message = complete
        ? "Forma de recebimento registrada."
        : paymentDate ? "Sinal baixado." : "Baixa do sinal estornada."
      bridge?.feedback?.success?.(message)
      setSettlingCommission(null)
      await loadUnitPaymentPlan(commission.unitId)
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível salvar a baixa do sinal.")
    } finally {
      setSubmittingCommissionSettlement(false)
    }
  }

  const handleDeleteCommission = (commission) => {
    if (!selectedUnit) {
      return
    }

    // Sem confirmação um clique em "Excluir" -- vizinho de "Baixar sinal" no
    // mesmo menu -- destruía o lançamento na hora, e o sinal não tem de onde
    // ser recuperado.
    setConfirmRequest({
      title: `Excluir sinal ${commission.sequenceNumber ?? ""}`.trim(),
      message:
        "O sinal compõe o valor da venda: excluir devolve esse valor ao saldo devedor da unidade.",
      confirmLabel: "Excluir sinal",
      run: async () => {
        try {
          await deleteConstructionUnitCommission({ bridge, commissionId: commission.id })
          bridge?.feedback?.success?.("Sinal removido.")
          await loadUnitPaymentPlan(selectedUnit.id)
        } catch (requestError) {
          bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível remover o sinal.")
        }
      },
    })
  }

  const openAdjustmentModal = () => {
    setAdjustmentForm(defaultAdjustmentForm)
    setIsAdjustmentModalOpen(true)
  }

  const closeAdjustmentModal = () => {
    if (submittingAdjustment) {
      return
    }

    setIsAdjustmentModalOpen(false)
    setAdjustmentForm(defaultAdjustmentForm)
  }

  const handleAdjustmentFormChange = (field, value) => {
    setAdjustmentForm((current) => ({ ...current, [field]: value }))
  }

  const handleSubmitAdjustment = async (event) => {
    event.preventDefault()

    if (!selectedUnit) {
      return
    }

    setSubmittingAdjustment(true)
    try {
      await createConstructionUnitAdjustment({
        bridge,
        unitId: selectedUnit.id,
        adjustmentData: adjustmentForm,
      })
      bridge?.feedback?.success?.("Aditivo lançado no contas a receber.")
      setIsAdjustmentModalOpen(false)
      setAdjustmentForm(defaultAdjustmentForm)
      await loadUnitPaymentPlan(selectedUnit.id)
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível incluir o aditivo.")
    } finally {
      setSubmittingAdjustment(false)
    }
  }

  const closeSaleUnitModal = () => {
    if (submittingSale) {
      return
    }

    saleEditorRequest.current = null
    setSaleTargetUnit(null)
    setSaleUnitForm(defaultSaleUnitForm)
    setSaleComposition({ status: "ready", receivableTotal: null, commissionOffset: 0 })
    setIsSaleModalOpen(false)
  }

  const handleSaleUnitChange = (field, value) => {
    setOriginalSaleFields((fields) => field in fields ? fields : { ...fields, [field]: saleUnitForm[field] })
    setSaleUnitForm((currentForm) => ({ ...currentForm, [field]: value }))
  }

  const handleSaleUnitSubmit = async (event) => {
    event.preventDefault()

    if (!saleTargetUnit || submittingSale) {
      return
    }

    const isDelivered = saleTargetUnit.status === "delivered"
    if (saleComposition.status === "loading") {
      bridge?.feedback?.warning?.("Aguarde: a composição atual da venda ainda está carregando.")
      return
    }

    if (saleComposition.status === "failed") {
      bridge?.feedback?.error?.(
        "A composição atual da venda não foi carregada. Feche e abra a edição novamente.",
      )
      return
    }

    const deliveredPriceChanged = isDelivered &&
      saleUnitForm.salePrice !== formatCurrencyFromNumber(saleTargetUnit.salePrice)
    if (deliveredPriceChanged && parseCurrencyFormValue(saleUnitForm.salePrice) <= 0) {
      bridge?.feedback?.warning?.("Informe um preço de venda maior que zero.")
      return
    }

    const validationError = financingOnly ? null : (isDelivered
      ? saleDocumentationError(saleUnitForm)
      : requiredSaleFieldError(saleUnitForm, saleTargetUnit.status === "sold"))
      ?? terminationTermsError(saleUnitForm.terminationTerms)
    if (validationError) {
      bridge?.feedback?.warning?.(validationError)
      return
    }

    setSubmittingSale(true)
    try {
      const documentations = buildSaleDocumentationsFromForm(saleUnitForm)
      const paymentSources = buildSalePaymentSourcesFromForm(saleUnitForm)
      if (financingOnly) {
        await updateSaleFinancing({
          bridge, unitId: saleTargetUnit.id, saleId: saleTargetUnit.currentSaleId,
          expectedUpdatedAt: saleTargetUnit.updatedAt, saleData: saleUnitForm,
        })
        bridge?.feedback?.success?.("Financiamento atualizado.")
      } else if (isDelivered) {
        const updatedSale = await updateDeliveredSale({
          bridge,
          unitId: saleTargetUnit.id,
          saleId: saleTargetUnit.currentSaleId,
          saleData: {
            ...saleUnitForm,
            salePrice: deliveredPriceChanged ? saleUnitForm.salePrice : null,
            expectedUpdatedAt: saleTargetUnit.updatedAt,
            bankSources: paymentSources.filter((source) => !SALE_INSTALLMENT_SOURCE_TYPES.includes(source.sourceType)),
            documentations,
          },
        })
        setUnits((current) => current.map((unit) =>
          unit.id === saleTargetUnit.id ? { ...unit, salePrice: updatedSale.sale_price } : unit,
        ))
        bridge?.feedback?.success?.("Venda atualizada. A unidade está Entregue.")
      } else {
        await confirmConstructionUnitSale({
          bridge,
          unitId: saleTargetUnit.id,
          saleData: {
            ...saleUnitForm,
            expectedUpdatedAt: saleTargetUnit.updatedAt,
            firstDueDate: resolveBalanceDueDate(saleUnitForm),
            paymentSources,
            documentations,
          },
        })
        bridge?.feedback?.success?.(saleTargetUnit.status === "sold"
          ? "Venda atualizada: contrato e parcelas em aberto refeitos."
          : "Venda confirmada com sucesso.")
      }
      // Os tipos criados digitando no combobox só existem depois do confirm:
      // recarregar deixa o próximo lançamento achá-los na lista.
      void loadDocumentationTypes()
      closeSaleUnitModal()
      await loadUnits()

      // A aba de parcelas e a de contrato leem o plano do ERP: sem recarregar,
      // a tela continuaria mostrando a cobrança antiga.
      if (selectedUnit?.id === saleTargetUnit.id) {
        await loadUnitPaymentPlan(saleTargetUnit.id)
      }
    } catch (requestError) {
      bridge?.feedback?.error?.(
        requestError?.message ?? "Não foi possível salvar a venda da unidade.",
      )
    } finally {
      setSubmittingSale(false)
    }
  }

  const loadMeasurementItems = useCallback(
    async (measurementId) => {
      if (!measurementId) {
        return
      }

      const requestId = ++measurementItemsRequest.current
      setLoadingMeasurementItems(true)
      setMeasurementItemsError(null)
      try {
        const result = await listConstructionMeasurementItems({ bridge, measurementId })
        if (requestId !== measurementItemsRequest.current) return
        setMeasurementItems(result.items)
        const checks = result.items.flatMap((item) => item.inspections ?? [])
        const counts = {
          itemsCount: result.items.length,
          pendingInspectionsCount: checks.filter((line) => line.status === "pending").length +
            result.items.filter((item) => !item.inspections?.length).length,
          failedInspectionsCount: checks.filter((line) => line.status === "non_compliant").length,
          openOccurrencesCount: result.items.flatMap((item) => item.occurrences ?? []).filter((row) => row.status === "open").length,
        }
        setMeasurements((current) => current.map((row) =>
          row.id === measurementId && row.status === "draft" ? { ...row, ...counts } : row))
      } catch (requestError) {
        if (requestId !== measurementItemsRequest.current) return
        setMeasurementItems([])
        setMeasurementItemsError(requestError?.message ?? "Não foi possível carregar os itens da medição.")
      } finally {
        if (requestId === measurementItemsRequest.current) setLoadingMeasurementItems(false)
      }
    },
    [bridge]
  )

  const openUnitById = async (unitId, { buyerPersonId = "", isCurrent = () => true, projectHint = null } = {}) => {
    const destination = await getConstructionUnit({ bridge, unitId })
    if (!isCurrent()) return
    if (buyerPersonId && (!buyerHoldingUnitStatuses.includes(destination.status)
      || ![destination.buyerPersonId, destination.secondaryBuyerPersonId].includes(buyerPersonId))) {
      throw new Error("A unidade não está mais vinculada a esse comprador. Atualize a busca.")
    }
    const sameProject = destination.projectId === activeProjectId
    const knownProject = projectHint?.id === destination.projectId ? projectHint : sameProject ? selectedProject : null
    const project = knownProject ?? await getConstructionProject({ bridge, projectId: destination.projectId })
    if (!isCurrent()) return
    ++unitLoadRequest.current
    setRestoredProject(project)
    setActiveProjectId(destination.projectId)
    setUnitBuyerFilter({ projectId: destination.projectId, personId: buyerPersonId })
    setUnits((current) => sameProject
      ? [...current.filter((item) => item.id !== destination.id), destination]
      : [destination])
    setUnitError(null)
    setLoadingUnits(false)
    setProjectDetailTab("units")
    setViewMode("projectDetail")
    openUnitDetail(destination)
    if (sameProject) void loadUnits()
  }

  const openTransferredUnit = async (transfer) => {
    await openUnitById(transfer.target_unit_id)
    setTransferUnit(null)
  }

  const openBuyerUnit = async ({ unitId, personId, requestId = ++projectLoadRequest.current, project }) => {
    pendingBuyerNavigation.current = ""
    try {
      await openUnitById(unitId, {
        buyerPersonId: personId, projectHint: project, isCurrent: () => requestId === projectLoadRequest.current,
      })
    } catch (requestError) {
      if (requestId === projectLoadRequest.current) {
        bridge?.feedback?.error?.(requestError.message ?? "Não foi possível abrir a unidade do comprador.")
      }
    }
  }
  buyerUnitNavigator.current = openBuyerUnit

  const reloadUnitAfterTermination = async () => {
    await loadUnits()
    if (selectedUnit) {
      await loadUnitPaymentPlan(selectedUnit.id)
    }
  }

  const loadUnitPaymentPlan = useCallback(
    async (unitId) => {
      if (!unitId || unitId !== activeUnitIdRef.current) return

      const requestId = ++unitPaymentPlanRequest.current
      const isCurrent = () => requestId === unitPaymentPlanRequest.current && unitId === activeUnitIdRef.current
      setLoadingUnitPaymentPlan(true)
      setUnitPaymentPlanError(null)
      try {
        const plan = await getConstructionUnitPaymentPlan({ bridge, unitId })
        if (!isCurrent()) return
        if (plan.constructionUnitId !== unitId) {
          throw new Error("As parcelas recebidas não pertencem à unidade aberta.")
        }
        setUnitPaymentPlan(plan)
      } catch (requestError) {
        if (!isCurrent()) return
        setUnitPaymentPlan(null)
        setUnitPaymentPlanError(requestError?.message ?? "Não foi possível carregar as parcelas da unidade.")
      } finally {
        if (isCurrent()) setLoadingUnitPaymentPlan(false)
      }
    },
    [bridge]
  )

  // As formas de recebimento e as contas bancarias vem do financeiro: enquanto a
  // lista de formas morava aqui, uma forma nova so aparecia na tela com deploy do
  // MFE — e com o rótulo escrito de novo, livre para divergir do recibo.
  //
  // Carregadas na primeira abertura do diálogo, nao na montagem do modulo: quem
  // nunca baixa parcela nao paga por elas.
  const loadSettlementOptions = useCallback(async () => {
    const [methods, accounts] = await Promise.all([
      listErpPaymentMethods({ bridge }).catch(() => []),
      listErpCompanyBankAccounts({ bridge }).catch(() => []),
    ])
    setPaymentMethodOptions(methods)
    setCompanyBankAccounts(accounts)
  }, [bridge])

  const loadReceiptTemplates = useCallback(async () => {
    setReceiptTemplatesError(null)
    try {
      const result = await listErpReceiptTemplates({ bridge })
      setReceiptTemplates(result.items)
    } catch (requestError) {
      setReceiptTemplates([])
      setReceiptTemplatesError(
        requestError?.message ?? "Não foi possível carregar os modelos de recibo do ERP.",
      )
    }
  }, [bridge])

  const loadServiceTemplates = useCallback(async (projectId = null) => {
    setLoadingServiceTemplates(true)
    try {
      const result = await listConstructionServiceTemplates({ bridge, projectId })
      setServiceTemplates(result.items)
      setServiceTemplatesRestricted(result.restrictedToProject)
    } catch (requestError) {
      setServiceTemplates([])
      setServiceTemplatesRestricted(false)
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível carregar o catálogo de serviços.")
    } finally {
      setLoadingServiceTemplates(false)
    }
  }, [bridge])

  const handleImportServiceTemplates = async (fileList) => {
    const files = Array.from(fileList ?? [])
    if (!files.length) {
      return
    }

    const projectId = itemsTargetMeasurement?.projectId ?? null
    const canUpdateProject =
      typeof bridge?.canUpdate === "function" ? bridge.canUpdate("construction_projects") : true
    const linkToProject = Boolean(serviceTemplatesRestricted && projectId && canUpdateProject)

    setImportingServiceTemplates(true)
    try {
      const result = linkToProject
        ? await importConstructionProjectServices({ bridge, projectId, files })
        : await importConstructionServiceTemplates({ bridge, files })
      const summary = [
        result.created ? `${result.created} serviço(s) criado(s)` : "",
        result.updated ? `${result.updated} atualizado(s)` : "",
        result.skipped ? `${result.skipped} já cadastrado(s)` : "",
        result.failed ? `${result.failed} com erro` : "",
      ]
        .filter(Boolean)
        .join(", ")

      if (result.failed) {
        const failures = result.results
          .filter((item) => item.status === "failed")
          .map((item) => `${item.fileName}: ${item.message}`)
          .join(" | ")
        bridge?.feedback?.warning?.(`${summary}. ${failures}`)
      } else if (serviceTemplatesRestricted && !linkToProject) {
        bridge?.feedback?.warning?.(
          `Importação concluída: ${summary}. O serviço foi para o catálogo; peça para incluí-lo na aba Serviços da obra.`,
        )
      } else {
        bridge?.feedback?.success?.(
          linkToProject
            ? `Importação concluída: ${summary}. O serviço entrou na lista desta obra.`
            : `Importação concluída: ${summary}.`,
        )
      }

      await loadServiceTemplates(projectId)
      return result.results
        .filter((item) => item.status !== "failed" && item.serviceTemplateId && (!linkToProject || item.linked))
        .map((item) => item.serviceTemplateId)
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível importar a planilha de serviços.")
      return []
    } finally {
      setImportingServiceTemplates(false)
    }
  }

  const saveMeasurementItemWithChecks = async (save, confirmations = {}) => {
    try {
      await save(confirmations)
      return true
    } catch (error) {
      const amountAlert = error?.errorCode === "CONSTRUCTION_MEASUREMENT_UNUSUAL_AMOUNT"
      const duplicate = error?.errorCode === "CONSTRUCTION_MEASUREMENT_ITEM_DUPLICATE_IN_UNIT"
      const flag = amountAlert ? "confirmUnusualAmount" : "confirmUnitDuplicate"
      if ((!amountAlert && !duplicate) || confirmations[flag]) throw error

      const confirmed = await new Promise((resolve) => {
        setConfirmRequest({
          title: amountAlert ? "Confira o valor do serviço" : "Serviço já lançado nesta unidade",
          message: amountAlert ? <MeasurementAmountWarning message={error.message} /> : error.message,
          confirmLabel: amountAlert ? "Confirmar valor" : "Incluir mesmo assim",
          cancelLabel: amountAlert ? "Revisar" : "Cancelar",
          danger: false,
          run: async () => resolve(true),
          onCancel: () => resolve(false),
        })
      })
      if (!confirmed) return false
      return saveMeasurementItemWithChecks(save, { ...confirmations, [flag]: true })
    }
  }

  const handleCreateMeasurementItem = async (itemForm) => {
    if (!itemsTargetMeasurement) {
      return false
    }

    if (!String(itemForm.serviceTemplateId ?? "").trim() && !String(itemForm.description ?? "").trim()) {
      bridge?.feedback?.warning?.("Escolha o serviço do catálogo ou informe a descrição.")
      return false
    }

    if (measurementPurpose(itemsTargetMeasurement) === "SERVICE" && parseCurrencyFormValue(itemForm.amount) <= 0) {
      bridge?.feedback?.warning?.("Informe o valor do serviço medido.")
      return false
    }

    const targetMeasurement = itemsTargetMeasurement
    setSavingMeasurementItem(true)
    try {
      const saved = await saveMeasurementItemWithChecks((confirmations) =>
        createConstructionMeasurementItem({
          bridge,
          measurementId: targetMeasurement.id,
          itemData: { ...itemForm, ...confirmations },
        })
      )
      if (!saved) return false
      bridge?.feedback?.success?.("Item de serviço adicionado.")
      await loadMeasurementItems(targetMeasurement.id)
      await loadMeasurements()
      return true
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível adicionar o item de serviço.")
      return false
    } finally {
      setSavingMeasurementItem(false)
    }
  }

  const handleSaveMeasurementItemPeriod = async (item, period) => {
    if (!itemsTargetMeasurement || savingMeasurementItem) return false
    setSavingMeasurementItem(true)
    try {
      const saved = await saveMeasurementItemWithChecks((confirmations) =>
        updateConstructionMeasurementItemPeriod({ bridge, itemId: item.id, ...period, ...confirmations })
      )
      if (!saved) return false
      if (period.schedulePhaseId !== undefined) {
        setMeasurementItems((current) => current.map((row) =>
          row.id === item.id ? { ...row, schedulePhaseId: period.schedulePhaseId } : row))
      } else {
        await loadMeasurementItems(itemsTargetMeasurement.id)
      }
      await loadMeasurements()
      if (period.schedulePhaseId !== undefined) return true
      bridge?.feedback?.success?.(period.amount !== undefined
        ? "Serviço atualizado e total da medição recalculado."
        : period.endDate ? "Conclusão do serviço registrada." : "Período do serviço atualizado.")
      return true
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível atualizar o serviço.")
      return false
    } finally {
      setSavingMeasurementItem(false)
    }
  }

  const handleCreateContractMeasurementItems = async (rows) => {
    if (!itemsTargetMeasurement || !rows.length) {
      return false
    }

    setSavingMeasurementItem(true)
    try {
      await createConstructionMeasurementItems({ bridge, measurementId: itemsTargetMeasurement.id, items: rows })
      await Promise.all([loadMeasurementItems(itemsTargetMeasurement.id), loadMeasurements()])
      const created = rows.length
      bridge?.feedback?.success?.(
        created > 1 ? `${created} itens do contrato adicionados à medição.` : "Item do contrato adicionado à medição."
      )
      return true
    } catch (requestError) {
      const message = requestError?.message ?? "Não foi possível adicionar o item do contrato."
      bridge?.feedback?.error?.(
        `${message} Confira a lista antes de reenviar; as linhas são gravadas em conjunto.`
      )
      await Promise.all([loadMeasurementItems(itemsTargetMeasurement.id), loadMeasurements()])
      return false
    } finally {
      setSavingMeasurementItem(false)
    }
  }

  const handleDeleteMeasurementItem = (item) => {
    if (!itemsTargetMeasurement || savingMeasurementItem || confirmRequest) {
      return
    }

    const measurementId = itemsTargetMeasurement.id
    setConfirmRequest({
      title: "Excluir item de serviço",
      message: `Confirma a exclusão do item ${item.sequenceNumber} — ${item.description}?`,
      confirmLabel: "Excluir item",
      danger: true,
      run: async () => {
        setSavingMeasurementItem(true)
        try {
          await deleteConstructionMeasurementItem({ bridge, itemId: item.id })
          bridge?.feedback?.success?.("Item de serviço removido.")
          await loadMeasurementItems(measurementId)
          await loadMeasurements()
        } catch (requestError) {
          bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível remover o item de serviço.")
        } finally {
          setSavingMeasurementItem(false)
        }
      },
    })
  }

  const handleCreateInspection = async (itemId, inspectionForm) => {
    if (!String(inspectionForm.description ?? "").trim()) {
      bridge?.feedback?.warning?.("Informe o que será verificado.")
      return false
    }

    setSavingMeasurementItem(true)
    try {
      await createConstructionMeasurementInspection({ bridge, itemId, inspectionData: inspectionForm })
      bridge?.feedback?.success?.("Item de inspeção adicionado.")
      await loadMeasurementItems(itemsTargetMeasurement.id)
      return true
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível adicionar o item de inspeção.")
      return false
    } finally {
      setSavingMeasurementItem(false)
    }
  }

  const handleVerifyInspection = async (inspection, { status, comment, inspectorPersonId, openOccurrence }) => {
    setSavingMeasurementItem(true)
    try {
      await verifyConstructionMeasurementInspection({
        bridge,
        inspectionId: inspection.id,
        status,
        comment,
        inspectorPersonId,
        openOccurrence,
      })
      await loadMeasurementItems(itemsTargetMeasurement.id)
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível registrar a verificação.")
    } finally {
      setSavingMeasurementItem(false)
    }
  }

  // Um unico recarregamento no fim. Recarregar a lista a cada linha faria a
  // ficha inteira piscar por varios segundos no 3G da obra.
  const handleVerifyAllPendingInspections = async (item, { inspectorPersonId }) => {
    const pending = (item.inspections ?? []).filter(inspectionEligibleForBulk)
    if (pending.length === 0) {
      return
    }

    setSavingMeasurementItem(true)
    try {
      for (const inspection of pending) {
        await verifyConstructionMeasurementInspection({
          bridge,
          inspectionId: inspection.id,
          status: "compliant",
          inspectorPersonId,
        })
      }
      await loadMeasurementItems(itemsTargetMeasurement.id)
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível registrar as verificações.")
      await loadMeasurementItems(itemsTargetMeasurement.id)
    } finally {
      setSavingMeasurementItem(false)
    }
  }

  const handleDeleteInspection = async (inspection) => {
    setSavingMeasurementItem(true)
    try {
      await deleteConstructionMeasurementInspection({ bridge, inspectionId: inspection.id })
      await loadMeasurementItems(itemsTargetMeasurement.id)
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível remover o item de inspeção.")
    } finally {
      setSavingMeasurementItem(false)
    }
  }

  const handleCreateOccurrence = async (itemId, occurrenceForm) => {
    if (!String(occurrenceForm.problem ?? "").trim()) {
      bridge?.feedback?.warning?.("Descreva o problema encontrado.")
      return false
    }

    setSavingMeasurementItem(true)
    try {
      await createConstructionMeasurementOccurrence({ bridge, itemId, occurrenceData: occurrenceForm })
      bridge?.feedback?.success?.("Ocorrência registrada.")
      await loadMeasurementItems(itemsTargetMeasurement.id)
      return true
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível registrar a ocorrência.")
      return false
    } finally {
      setSavingMeasurementItem(false)
    }
  }

  const handleResolveOccurrence = async (occurrence, solution) => {
    if (!String(solution ?? "").trim()) {
      bridge?.feedback?.warning?.("Descreva a solução antes de resolver a ocorrência.")
      return false
    }

    setSavingMeasurementItem(true)
    try {
      await updateConstructionMeasurementOccurrence({
        bridge,
        occurrenceId: occurrence.id,
        occurrenceData: { status: "resolved", solution },
      })
      bridge?.feedback?.success?.("Ocorrência resolvida.")
      await loadMeasurementItems(itemsTargetMeasurement.id)
      return true
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível resolver a ocorrência.")
      return false
    } finally {
      setSavingMeasurementItem(false)
    }
  }

  const handleDeleteOccurrence = async (occurrence) => {
    setSavingMeasurementItem(true)
    try {
      await deleteConstructionMeasurementOccurrence({ bridge, occurrenceId: occurrence.id })
      await loadMeasurementItems(itemsTargetMeasurement.id)
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível remover a ocorrência.")
    } finally {
      setSavingMeasurementItem(false)
    }
  }

  const [reviewPrompt, setReviewPrompt] = useState(null)
  useEffect(() => { setReviewPrompt(null) }, [activeProjectId, companyId])
  const requestReview = (error, measurement, retry) => {
    if (error?.errorCode !== "CONSTRUCTION_MEASUREMENT_REVIEW_REQUIRED") return false
    setReviewPrompt({ message: error.message, measurement, retry, companyId, projectId: activeProjectId })
    return true
  }

  const handleSubmitMeasurement = async (measurement, reason) => {
    if (submittingMeasurement) return
    setSubmittingMeasurement(true)
    try {
      const result = await listConstructionMeasurementItems({ bridge, measurementId: measurement.id })
      const blockers = measurementInspectionBlockers(measurement, result.items,
        units.find((unit) => unit.id === measurement.unitId), contractWork)
      if (blockers.length) {
        bridge?.feedback?.warning?.(blockers.join(" "))
        return
      }
      await submitConstructionMeasurement({ bridge, measurementId: measurement.id, reason })
      bridge?.feedback?.success?.("Medição enviada para aprovação.")
      await loadMeasurements()
    } catch (requestError) {
      if (requestReview(requestError, measurement, (text) => handleSubmitMeasurement(measurement, text))) return
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível enviar a medição para aprovação.")
    } finally {
      setSubmittingMeasurement(false)
    }
  }

  const openCreateMeasurement = (unit = null) => {
    if (!activeProjectId) {
      bridge?.feedback?.warning?.("Abra uma obra antes de criar medições.")
      return
    }

    if (!personSummaries.length) {
      void loadPersonSummaries()
    }

    setMeasurementTab("data")
    setMeasurementDataDirty(false)
    setItemsTargetMeasurement(null)
    setMeasurementItems([])
    setMeasurementModalMode("create")
    setEditingMeasurementId(null)
    setMeasurementForm({
      ...defaultMeasurementForm,
      unitId: unit?.id ?? selectedUnit?.id ?? units[0]?.id ?? "",
      schedulePhaseId: schedulePhases.length === 1 ? schedulePhases[0].id : "",
    })
    setIsMeasurementModalOpen(true)
  }

  const openEditMeasurement = (measurement, tab = "data", justCreated = false) => {
    if (!personSummaries.length) {
      void loadPersonSummaries()
    }

    setMeasurementTab(tab)
    setMeasurementDataDirty(false)
    if (itemsTargetMeasurement?.id !== measurement.id) {
      setMeasurementItems([])
    }
    setItemsTargetMeasurement(measurement)
    if (!justCreated) void loadMeasurementItems(measurement.id)
    void loadServiceTemplates(measurement.projectId ?? null)
    setMeasurementModalMode("edit")
    setEditingMeasurementId(measurement.id)
    setMeasurementForm({
      purpose: measurementPurpose(measurement),
      code: measurement.code ?? "",
      unitId: measurement.unitId ?? "",
      schedulePhaseId: measurement.schedulePhaseId ?? "",
      sequenceNumber: measurement.sequenceNumber === null || measurement.sequenceNumber === undefined
        ? ""
        : String(measurement.sequenceNumber),
      competenceDate: measurement.competenceDate ? String(measurement.competenceDate).slice(0, 10) : "",
      description: measurement.description ?? "",
      grossAmount: formatCurrencyFromNumber(measurement.grossAmount),
      retentionsAmount:
        measurement.retentionsAmount === null || measurement.retentionsAmount === undefined
          ? "0,00"
          : formatCurrencyFromNumber(measurement.retentionsAmount),
      netAmount: formatCurrencyFromNumber(measurement.netAmount),
      measuredAmount:
        measurement.measuredAmount === null || measurement.measuredAmount === undefined
          ? ""
          : String(measurement.measuredAmount),
      dueDate: measurement.dueDate ? String(measurement.dueDate).slice(0, 10) : "",
      supplierPersonId: measurement.supplierPersonId ?? "",
      subcontractId: measurement.subcontractId ?? "",
      subcontractVersionId: measurement.subcontractVersionId ?? "",
      retentionDetails: measurement.retentionDetails ?? [],
      documentType: measurement.documentType ?? "",
      documentNumber: measurement.documentNumber ?? "",
    })
    setIsMeasurementModalOpen(true)
  }

  const closeMeasurementModal = () => {
    if (submittingMeasurement || savingMeasurementItem || importingServiceTemplates || confirmRequest) {
      return
    }

    ++measurementItemsRequest.current
    setLoadingMeasurementItems(false)
    setItemsTargetMeasurement(null)
    setMeasurementItems([])
    setMeasurementItemsError(null)
    setIsMeasurementModalOpen(false)
    setEditingMeasurementId(null)
    setMeasurementForm(defaultMeasurementForm)
  }

  const handleMeasurementFieldChange = (field, value) => {
    setMeasurementDataDirty(true)
    setMeasurementForm((currentForm) => ({
      ...currentForm,
      [field]: value,
      ...(field === "schedulePhaseId" ? { selectedService: "" } : {}),
      ...(field === "retentionsAmount" && currentForm.purpose === "SERVICE" ? {
        netAmount: formatCurrencyFromNumber(Math.max(0,
          parseCurrencyFormValue(currentForm.grossAmount) - parseCurrencyFormValue(value))),
      } : {}),
    }))
  }

  const handleMeasurementSubmit = async (event) => {
    event.preventDefault()

    if (measurementModalMode === "edit" && !measurementDataDirty) {
      setMeasurementTab("items")
      return
    }
    if (itemsTargetMeasurement && (!measurementEditable(itemsTargetMeasurement) || bridge?.canUpdate?.("construction_measurements") === false)) {
      return
    }

    const validationError = requiredMeasurementFieldError(measurementForm, contractWork)
    if (validationError) {
      bridge?.feedback?.warning?.(validationError)
      return
    }

    if (!activeProjectId) {
      bridge?.feedback?.warning?.("Abra uma obra antes de salvar medições.")
      return
    }

    setSubmittingMeasurement(true)
    try {
      let savedMeasurement
      if (measurementModalMode === "create") {
        savedMeasurement = await createConstructionMeasurement({
          bridge,
          projectId: activeProjectId,
          measurementData: {
            ...measurementForm,
            description: measurementForm.description.trim() || [
              selectedProject?.code,
              units.find((row) => row.id === measurementForm.unitId)?.code,
              schedulePhases.find((row) => row.id === measurementForm.schedulePhaseId)?.name,
            ].filter(Boolean).join(" · ").slice(0, 1000),
            grossAmount: "0,00",
            retentionsAmount: "0,00",
            netAmount: "0,00",
            measuredAmount: "0",
          },
        })
      } else if (editingMeasurementId) {
        savedMeasurement = await updateConstructionMeasurement({
          bridge,
          measurementId: editingMeasurementId,
          measurementData: measurementForm,
        })
      }

      if (!savedMeasurement) {
        bridge?.feedback?.warning?.("Reabra a medição para salvar os dados e continuar.")
        return
      }
      openEditMeasurement({
        ...savedMeasurement,
        selectedService: measurementForm.selectedService,
      }, "items", measurementModalMode === "create")
      setMeasurements((current) => [savedMeasurement, ...current.filter((row) => row.id !== savedMeasurement.id)])
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível salvar a medição.")
    } finally {
      setSubmittingMeasurement(false)
    }
  }

  const handleDeleteMeasurement = (measurement) => {
    setConfirmRequest({
      title: `Remover a medição ${measurement.code}`,
      message: "A medição sai da obra e deixa de contar no avanço.",
      confirmLabel: "Remover medição",
      run: () => runDeleteMeasurement(measurement),
    })
  }

  const runDeleteMeasurement = async (measurement) => {
    try {
      await deleteConstructionMeasurement({ bridge, measurementId: measurement.id })
      bridge?.feedback?.success?.("Medição removida com sucesso.")
      await loadMeasurements()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível remover a medição.")
    }
  }

  const handleApproveMeasurement = (measurement, submitFirst = false) => {
    setConfirmRequest({
      title: `Aprovar a medição ${measurement.code}`,
      message: measurement.subcontractId
        ? "A aprovação registra a execução no contrato. Para pagar só esta OS, use Ações > Criar título desta OS. Para agrupar medições ou vincular um título existente, use a aba Empreitada."
        : "A medição passa a valer e conta no avanço da obra. O título a pagar não é gerado: depois da aprovação, use Ações > Lançar título no ERP ou Vincular título existente.",
      confirmLabel: "Aprovar medição",
      danger: false,
      run: () => runApproveMeasurement(measurement, submitFirst),
    })
  }

  const runApproveMeasurement = async (measurement, submitFirst = false, reason) => {
    if (submittingMeasurement) return
    setSubmittingMeasurement(true)
    let submitted = false
    try {
      if (submitFirst) {
        const sent = await submitConstructionMeasurement({ bridge, measurementId: measurement.id, reason })
        setItemsTargetMeasurement((current) => current?.id === sent.id ? sent : current)
        setMeasurements((current) => current.map((row) => row.id === sent.id ? sent : row))
        submitted = true
      }
      const approved = await approveConstructionMeasurement({ bridge, measurementId: measurement.id, reason })
      setMeasurements((current) => current.map((row) => row.id === approved.id ? approved : row))
      setItemsTargetMeasurement((current) => current?.id === approved.id ? approved : current)
      refreshExecution()
      bridge?.feedback?.success?.("Medição aprovada com sucesso.")
    } catch (requestError) {
      if (requestReview(requestError, measurement, (text) =>
        runApproveMeasurement(measurement, submitFirst && !submitted, text))) return
      bridge?.feedback?.error?.(submitted
        ? `A medição foi enviada, mas não foi aprovada. ${requestError?.message ?? "Confira as pendências antes de aprovar novamente."}`
        : requestError?.message ?? "Não foi possível aprovar a medição.")
      await loadMeasurements()
    } finally {
      setSubmittingMeasurement(false)
    }
  }

  const openRejectMeasurement = (measurement) => {
    setRejectMeasurementTarget(measurement)
    setRejectMeasurementForm({
      reason: measurement.rejectionReason ?? "",
    })
  }

  const closeRejectMeasurementModal = () => {
    if (submittingMeasurementReject) {
      return
    }

    setRejectMeasurementTarget(null)
    setRejectMeasurementForm(defaultMeasurementRejectForm)
  }

  const handleRejectMeasurementChange = (field, value) => {
    setRejectMeasurementForm((currentForm) => ({ ...currentForm, [field]: value }))
  }

  const handleRejectMeasurementSubmit = async (event) => {
    event.preventDefault()

    if (!rejectMeasurementTarget) {
      return
    }
    if (!rejectMeasurementForm.reason.trim()) {
      bridge?.feedback?.warning?.("Informe o motivo da rejeição.")
      return
    }

    setSubmittingMeasurementReject(true)
    try {
      await rejectConstructionMeasurement({
        bridge,
        measurementId: rejectMeasurementTarget.id,
        reason: rejectMeasurementForm.reason,
      })
      bridge?.feedback?.success?.("Medição rejeitada com sucesso.")
      closeRejectMeasurementModal()
      await loadMeasurements()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível rejeitar a medição.")
    } finally {
      setSubmittingMeasurementReject(false)
    }
  }

  const openCreateProcurement = () => {
    if (!activeProjectId) {
      bridge?.feedback?.warning?.("Abra uma obra antes de criar requisições.")
      return
    }

    if (!personSummaries.length) {
      void loadPersonSummaries()
    }

    setProcurementModalMode("create")
    setEditingProcurementId(null)
    setProcurementForm(defaultProcurementForm)
    setIsProcurementModalOpen(true)
  }

  const openEditProcurement = (procurementRequest) => {
    if (!personSummaries.length) {
      void loadPersonSummaries()
    }

    setProcurementModalMode("edit")
    setEditingProcurementId(procurementRequest.id)
    setProcurementForm(toFormProcurement(procurementRequest))
    setIsProcurementModalOpen(true)
  }

  const closeProcurementModal = () => {
    if (submittingProcurement) {
      return
    }

    setIsProcurementModalOpen(false)
    setEditingProcurementId(null)
    setProcurementForm(defaultProcurementForm)
  }

  const handleProcurementFieldChange = (field, value) => {
    setProcurementForm((currentForm) => ({ ...currentForm, [field]: value }))
  }

  const handleProcurementSubmit = async (event) => {
    event.preventDefault()

    const validationError = requiredProcurementFieldError(procurementForm)
    if (validationError) {
      bridge?.feedback?.warning?.(validationError)
      return
    }

    if (!activeProjectId) {
      bridge?.feedback?.warning?.("Abra uma obra antes de salvar requisições.")
      return
    }

    setSubmittingProcurement(true)
    try {
      if (procurementModalMode === "create") {
        await createConstructionProcurementRequest({
          bridge,
          projectId: activeProjectId,
          procurementData: procurementForm,
        })
        bridge?.feedback?.success?.("Requisição criada com sucesso.")
      } else if (editingProcurementId) {
        await updateConstructionProcurementRequest({
          bridge,
          procurementRequestId: editingProcurementId,
          procurementData: procurementForm,
        })
        bridge?.feedback?.success?.("Requisição atualizada com sucesso.")
      }

      closeProcurementModal()
      await loadProcurementRequests()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível salvar a requisição.")
    } finally {
      setSubmittingProcurement(false)
    }
  }

  const handleDeleteProcurement = (procurementRequest) => {
    setConfirmRequest({
      title: `Remover a requisição ${procurementRequest.code}`,
      message: "A requisição sai da lista com todos os itens dela.",
      confirmLabel: "Remover requisição",
      run: () => runDeleteProcurement(procurementRequest),
    })
  }

  const runDeleteProcurement = async (procurementRequest) => {
    try {
      await deleteConstructionProcurementRequest({
        bridge,
        procurementRequestId: procurementRequest.id,
      })
      bridge?.feedback?.success?.("Requisição removida com sucesso.")
      await loadProcurementRequests()
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível remover a requisição.")
    }
  }

  const viewProcurementOrder = async (procurementRequest) => {
    setViewingProcurementOrderId(procurementRequest.id)
    try {
      await bridge.viewPurchaseOrder({ requisitionId: procurementRequest.externalProcurementId })
    } finally {
      setViewingProcurementOrderId((current) => current === procurementRequest.id ? null : current)
    }
  }

  const handleSubmitProcurement = (procurementRequest) => {
    const unconfirmed = isUnconfirmedProcurement(procurementRequest)
    setConfirmRequest({
      title: `${unconfirmed ? "Reenviar" : "Enviar"} a requisição ${procurementRequest.code} para aprovação`,
      message: "A requisição sai da sua mão e vai para quem aprova. Até a resposta ela fica parada.",
      confirmLabel: unconfirmed ? "Reenviar" : "Enviar para aprovação",
      danger: false,
      run: () => runSubmitProcurement(procurementRequest),
    })
  }

  const runSubmitProcurement = async (procurementRequest) => {
    try {
      const result = await submitConstructionProcurementRequest({
        bridge,
        procurementRequestId: procurementRequest.id,
      })
      if (result.status === "rejected") {
        bridge?.feedback?.warning?.("A requisição consta como rejeitada no ERP. Confira o motivo e envie de novo.")
      } else {
        bridge?.feedback?.success?.("Envio registrado. A requisição será entregue à central de compras em segundo plano.")
      }
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível enviar a requisição.")
    } finally {
      await loadProcurementRequests()
    }
  }

  const renderSchedule = (today, measuredByPhase) => (
    <ScheduleList
      phases={schedulePhases}
      budgetControl={budgetControl}
      measurements={canReadMeasurements && !measurementError && !loadingMeasurements ? measurements : []}
      loading={loadingSchedule}
      error={scheduleError}
      onRetry={loadSchedulePhases}
      onEdit={bridge.canUpdate?.("construction_schedule") ? openEditSchedulePhase : null}
      onDelete={bridge.canDelete?.("construction_schedule") ? handleDeleteSchedulePhase : null}
      today={today}
      measuredByPhase={measuredByPhase}
      diary={canReadDiary ? phasesDiary : null}
      onOpenDiary={ProjectDiary ? (phaseId) => openProjectDiary({ phaseId }) : null}
    />
  )

  return (
    // O bridge desce por contexto para os campos de pessoa, que falam com o
    // servidor de dentro de seis modais diferentes -- ver `bridgeContext.js`.
    <BridgeProvider value={bridge}>
    <main className={styles.page} data-theme={bridge?.theme ?? "light"}>
      <section className={styles.pageHeader}>
        <div className={styles.header}>
          <div className={styles.left}>
            <nav className={styles.breadcrumb} aria-label="Navegação">
              <span className={styles.breadcrumbLink}>Inicio</span>
              <span className={styles.breadcrumbItem}>
                <span className={styles.separator}>/</span>
                <span className={styles.breadcrumbCurrent}>Obras</span>
              </span>
              {viewMode === "serviceTemplates" ? (
                <span className={styles.breadcrumbItem}>
                  <span className={styles.separator}>/</span>
                  <span className={styles.breadcrumbCurrent}>Catálogo de serviços</span>
                </span>
              ) : null}
            </nav>
          </div>
          {viewMode === "projects" ? (
            <div className={styles.heroActions}>
              {bridge.canCreate?.("construction_projects") !== false && (
                <button type="button" className={styles.primaryButton} onClick={() => openCreateProject()}>
                  <Plus size={18} aria-hidden="true" />
                  Nova obra
                </button>
              )}
              {bridge.canRead?.("construction_projects") && bridge.canCreate?.("construction_projects") && (
                <button type="button" className={styles.secondaryButton} onClick={() => openCreateProject(true)}>
                  Criar empreitada pelo contrato
                </button>
              )}
              {bridge.canRead?.("construction_units") ? <button type="button" className={styles.secondaryButton} onClick={() => bridge.navigate?.("/construction/assistance-requests")}>Assistência técnica</button> : null}
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setViewMode("serviceTemplates")}
              >
                <ListChecks size={16} />
                Catálogo de serviços
              </button>
              <button type="button" className={styles.secondaryButton} onClick={loadProjects} disabled={loading}>
                <RefreshCw size={16} className={loading ? styles.spinIcon : undefined} />
                Recarregar
              </button>
            </div>
          ) : null}
          {viewMode === "projectDetail" && selectedProject ? (
            <div className={styles.heroActions}>
              <button type="button" className={styles.secondaryButton} onClick={closeProjectDetail}>
                <ChevronLeft size={16} aria-hidden="true" />
                Voltar para obras
              </button>
              <button type="button" className={styles.secondaryButton} onClick={() => openEditProject(selectedProject)}>
                <Pencil size={16} aria-hidden="true" />
                Editar obra
              </button>
              <button type="button" className={styles.secondaryButton} onClick={reloadProjectDetail} disabled={loading}>
                <RefreshCw size={16} className={loading ? styles.spinIcon : undefined} aria-hidden="true" />
                Recarregar
              </button>
            </div>
          ) : null}
          {viewMode === "serviceTemplates" ? (
            <div className={styles.heroActions}>
              <button type="button" className={styles.secondaryButton} onClick={() => setViewMode("projects")}>
                <ChevronLeft size={16} />
                Voltar para obras
              </button>
            </div>
          ) : null}
        </div>

        {viewMode === "projects" ? (
          <div className={`${styles.metricsGrid} ${styles.projectMetrics}`}>
            {summaryItems.map((item) => {
              const Icon = item.icon
              return (
                <article className={`${styles.metricCard} ${styles[item.tone] ?? ""}`} key={item.label}>
                  <div className={styles.metricIconWrap}>
                    <Icon size={20} />
                  </div>
                  <div className={styles.metricContent}>
                    <p className={styles.metricLabel}>{item.label}</p>
                    <p className={styles.metricValue}>{item.value}</p>
                  </div>
                </article>
              )
            })}
          </div>
        ) : null}
      </section>

      {viewMode === "serviceTemplates" ? (
        <DomainCard
          subtitle="Fichas de verificação usadas nas medições. Valem para todas as obras da empresa."
          content={<ServiceTemplatesPanel bridge={bridge} />}
        />
      ) : null}

      {viewMode === "projects" ? (
        <>
          <section className={styles.filtersCard}>
            <div className={styles.projectFiltersGrid}>
              <label className={styles.filterControl}>
                <span>Buscar</span>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(event) => handleFilterChange("search", event.target.value)}
                  placeholder="Código ou nome"
                />
              </label>
              <PersonPicker
                bridge={bridge}
                label="Comprador"
                emptyLabel="Nome do comprador"
                constructionUnitBuyer
                value={filters.buyerPersonId}
                onChange={(personId) => handleFilterChange("buyerPersonId", personId ?? "")}
              />
              <label className={styles.filterControl}>
                <span>Status</span>
                <select value={filters.status} onChange={(event) => handleFilterChange("status", event.target.value)}>
                  <option value="">Todos</option>
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.filterControl}>
                <span>Regime da obra</span>
                <select
                  value={filters.developmentType}
                  onChange={(event) => handleFilterChange("developmentType", event.target.value)}
                >
                  <option value="">Todos</option>
                  <option value="INCORPORATION">Incorporação</option>
                  <option value="CONTRACT_WORK">Empreitada</option>
                </select>
              </label>
              {canReadDiary && <label className={styles.projectFilterCheck}>
                <input
                  type="checkbox"
                  checked={filters.withoutDiaryToday}
                  onChange={(event) => handleFilterChange("withoutDiaryToday", event.target.checked)}
                />
                <span>Sem registro hoje</span>
              </label>}
            </div>
            {hasActiveFilters ? (
              <div className={styles.filtersFooter}>
                <button type="button" className={styles.secondaryButton} onClick={clearFilters}>
                  Limpar filtros
                </button>
              </div>
            ) : null}
          </section>

          <DomainCard
            title="Cadastro de obras"
            subtitle="Abra uma obra para gerenciar blocos, unidades, cronograma, medições e requisições."
            content={
              <ProjectList
                projects={projects}
                diary={canReadDiary ? projectsDiary : null}
                showBuyerUnits={Boolean(filters.buyerPersonId)}
                onOpenBuyerUnit={bridge.canRead?.("construction_units")
                  ? (unitId, project) => openBuyerUnit({ unitId, personId: filters.buyerPersonId, project }) : null}
                loading={loading}
                error={error}
                onRetry={loadProjects}
                onOpenDetails={openProjectDetail}
                onEdit={openEditProject}
                onDelete={handleDeleteProject}
              />
            }
            footer={
              <ProjectPagination currentPage={projectPage} totalPages={projectTotalPages}
                totalItems={totalProjects} pageSize={projectPageSize} isLoading={loading}
                pageSizeOptions={projectPageSizeOptions} onPageChange={setProjectPage}
                onPageSizeChange={(size) => handleProjectPageSizeChange(size)} />
            }
          />
        </>
      ) : null}

      {viewMode === "projectDetail" && selectedProject ? (
        <>
          <ProjectDetailHeader
            project={selectedProject}
            units={loadedUnitsProjectId === selectedProject.id ? units : null}
            unitError={unitError}
            canReadUnits={bridge.canRead?.("construction_units")}
            schedulePhases={schedulePhases}
          />

          {canReadMeasurements && (!contractWork || projectDetailTab !== "overview" || measurementError) && (
            <MeasurementDraftNotice
              key={selectedProject.id}
              projectId={selectedProject.id}
              companyId={companyId}
              measurements={measurements}
              units={units}
              error={measurementError}
              onRetry={loadMeasurements}
              onExpand={() => {
                if (!loadingUnits && !units.some((row) => row.projectId === activeProjectId)
                    && bridge.canRead?.("construction_units")) void loadUnits()
                if (!loadingSchedule && !schedulePhases.some((row) => row.projectId === activeProjectId)
                    && bridge.canRead?.("construction_schedule")) void loadSchedulePhases()
              }}
              onOpen={openEditMeasurement}
              busy={loadingMeasurements || loadingSchedule || loadingUnits}
              canEdit={bridge.canUpdate?.("construction_measurements")}
            />
          )}

          <section className={styles.projectTabCard}>
            <nav className={styles.projectTabList} aria-label="Abas da obra">
              {projectDetailTabs.filter((tab) => (tab.id !== "diary" || ProjectDiary) &&
                (tab.id !== "purchaseOrders" || ProjectPurchaseOrders) && (tab.id !== "accountsPayable" || ProjectAccountsPayable) &&
                (tab.id !== "accountsReceivable" || ProjectAccountsReceivable) &&
                (tab.id !== "serviceInvoices" || ProjectServiceInvoices)).map((tab) => {
                const Icon = tab.icon
                const active = projectDetailTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    ref={active ? revealActiveTab : undefined}
                    className={`${styles.projectTabButton} ${active ? styles.projectTabButtonActive : ""}`}
                    aria-current={active ? "page" : undefined}
                    onClick={() => tab.id === "diary" ? openProjectDiary() : setProjectDetailTab(tab.id)}
                  >
                    <Icon size={16} aria-hidden="true" />
                    {tab.label}
                  </button>
                )
              })}
              {bridge.canRead?.("construction_budget") && bridge.canRead?.("construction_schedule") && bridge.navigate && (
                <button type="button" className={styles.projectTabButton}
                  onClick={() => bridge.navigate("/construction-budgets?project=" + selectedProject.id)}>
                  Orçamento
                </button>
              )}
            </nav>

          {projectDetailTab === "serviceInvoices" && ProjectServiceInvoices ? (
            <DomainCard title="Notas fiscais da obra"
              content={<ProjectServiceInvoices key={[bridge.companyContext?.companyId, selectedProject.id].join(":")}
                projectId={selectedProject.id} reloadRevision={projectDetailRevision} />} />
          ) : null}

          {projectDetailTab === "files" ? (
            <DomainCard
              title={
                <>
                  Arquivos da obra
                  <InfoTip floating label="Sobre os arquivos da obra">
                    {selectedProject.developmentType === "CONTRACT_WORK"
                      ? "Consulte o contrato e use Enviar arquivos para anexar aditivos ou importar boletins de medição."
                      : "Envie um ou mais arquivos de até 20 MB cada e consulte os anexos nesta lista."}
                  </InfoTip>
                </>
              }
              renderContent={(renderActions) => <ProjectFilesPanel key={`${companyId}-${selectedProject.id}`} reloadRevision={projectDetailRevision}
                bridge={bridge} projectId={selectedProject.id} RowActionsMenu={RowActionsMenu}
                contractWork={selectedProject.developmentType === "CONTRACT_WORK"} onImported={loadSchedulePhases}
                ConfirmModal={ConfirmModal} renderActions={renderActions} />}
            />
          ) : null}

          {projectDetailTab === "overview" ? (
            <DomainCard
              title="Resumo operacional"
              subtitle={contractWork ? "Execução para o cliente, orçamento, medições e suprimentos." : "Indicadores da obra aberta com comercial, medições e suprimentos."}
              content={<>
                {ProjectDiarySummary && <ProjectDiarySummary
                  key={`${companyId}-${selectedProject.id}-${diaryView.revision}`} projectId={selectedProject.id}
                  responsiblesLabel={PROJECT_RESPONSIBLES_LABEL} onOpen={() => openProjectDiary()}
                  onRegister={() => openProjectDiary({ startRegister: true })}
                  onEditResponsibles={canEditProject ? () => openEditProject(selectedProject) : undefined} />}
                {contractWork && canReadMeasurements && !measurementError && (
                  <ProjectPending key={budgetKey} bridge={bridge} companyId={companyId} projectId={activeProjectId}
                    rows={measurements} units={units} budget={budgetControl} onOpen={openEditMeasurement}
                    busy={loadingMeasurements || loadingUnits || loadingSchedule}
                    onRefresh={() => refreshExecution(loadMeasurements)}
                    onContracts={() => setProjectDetailTab("subcontracts")} />
                )}
                <OverviewPanel budgetControl={budgetControl}
                  selectedProject={selectedProject}
                  units={units}
                  schedulePhases={schedulePhases}
                  measurements={measurements}
                  procurementRequests={procurementRequests}
                  summary={projectSummary?.projectId === selectedProject.id && projectSummary?.companyId === companyId
                    ? projectSummary : null}
                  loadingSummary={loadingProjectSummary}
                  summaryError={projectSummaryError}
                  onRetrySummary={() => loadProjectSummary(selectedProject.id)}
                />
              </>}
            />
          ) : null}

          {projectDetailTab === "diary" && ProjectDiary ? (
            <DomainCard
              title={
                <span className={styles.titleWithHelp}>
                  Diário de obra
                  <InfoTip floating label="Sobre o diário de obra">
                    Registro do que aconteceu na obra em cada dia. Pode indicar a etapa, mas não altera o Cronograma.
                  </InfoTip>
                </span>
              }
              renderContent={(renderActions) => <ProjectDiary
                key={`${companyId}-${selectedProject.id}-${diaryView.revision}`} projectId={selectedProject.id}
                phaseId={diaryView.phaseId} startRegister={diaryView.startRegister} renderActions={renderActions}
                responsiblesLabel={PROJECT_RESPONSIBLES_LABEL}
                onEditResponsibles={canEditProject ? () => openEditProject(selectedProject) : undefined} />}
            />
          ) : null}

          {projectDetailTab === "blocks" ? (
            <DomainCard
              title="Blocos/Torres"
              subtitle="Blocos e torres desta obra, com código, situação e número de pavimentos."
              action={
                <button type="button" className={styles.primaryButton} onClick={openCreateBlock}>
                  <Plus size={16} />
                  Novo bloco
                </button>
              }
              content={
                <BlocksList
                  blocks={blocks}
                  loading={loadingBlocks}
                  error={blockError}
                  onRetry={loadBlocks}
                  onEdit={openEditBlock}
                  onDelete={handleDeleteBlock}
                />
              }
            />
          ) : null}

          {projectDetailTab === "units" ? (
            <DomainCard
              title={selectedUnit ? `Unidade ${selectedUnit.code}` : "Unidades"}
              subtitle={
                selectedUnit
                  ? null
                  : contractWork
                    ? "Unidades do cliente. Abra os detalhes da unidade para registrar serviços e medições."
                    : "Inventário comercial com reserva, liberação, medições e venda por unidade."
              }
              action={
                !selectedUnit && bridge.canCreate?.("construction_units") !== false ? (
                  <button type="button" className={styles.primaryButton} onClick={openCreateUnit}>
                    <Plus size={16} aria-hidden="true" />
                    Nova unidade
                  </button>
                ) : null
              }
              content={
                selectedUnit ? (
                  <UnitDetailPanel contractWork={contractWork}
                    onDownloadSummary={handleDownloadUnitSummary}
                    downloadingSummary={downloadingUnitSummary}
                    onBack={closeUnitDetail}
                    bridge={bridge}
                    unit={selectedUnit}
                    blocks={blocks}
                    measurements={selectedUnitMeasurements}
                    schedulePhases={schedulePhases}
                    activeTab={unitDetailTab}
                    loadingMeasurements={loadingMeasurements}
                    measurementError={measurementError}
                    onTabChange={setUnitDetailTab}
                    onEdit={openEditUnit}
                    onReserve={openReserveUnitModal}
                    onRelease={handleReleaseUnit}
                    onSale={openSaleUnitModal}
                    onTerminate={canTerminateUnits ? setTerminationUnit : null}
                    onTransfer={canTransferUnits ? setTransferUnit : null}
                    onRequestConfirm={setConfirmRequest}
                    onUnitChanged={reloadUnitAfterTermination}
                    onCreateMeasurement={openCreateMeasurement}
                    onRetryMeasurements={loadMeasurements}
                    onEditMeasurement={openEditMeasurement}
                    onDeleteMeasurement={handleDeleteMeasurement}
                    onApproveMeasurement={handleApproveMeasurement}
                    onSubmitMeasurement={handleSubmitMeasurement}
                    onRejectMeasurement={openRejectMeasurement}
                    paymentPlan={unitPaymentPlan?.constructionUnitId === selectedUnit.id ? unitPaymentPlan : null}
                    loadingPaymentPlan={loadingUnitPaymentPlan}
                    paymentPlanError={unitPaymentPlanError}
                    onRetryPaymentPlan={loadUnitPaymentPlan}
                    onReverseInstallment={handleReverseInstallment}
                    onPayInstallment={handleOpenPayInstallment}
                    onDeleteInstallment={handleDeleteInstallment}
                    onDeleteInstallments={handleDeleteInstallments}
                    onDeleteAdjustment={handleOpenDeleteAdjustment}
                    onCommissionReceipt={bridge?.canRead?.("receipt") ? handleCommissionReceipt : null}
                    onInstallmentReceipt={handleInstallmentReceipt}
                    receiptBusyId={receiptBusyId}
                    onCreateInstallment={handleOpenCreateInstallment}
                    onRebuildPlan={openRebuildPlanModal}
                    people={personSummaries}
                    onEnsurePeople={ensurePeopleLoaded}
                    onCreateCommission={openCommissionModal}
                    onEditCommission={bridge?.canUpdate?.("construction_units") ? openEditCommission : null}
                    onSettleCommission={setSettlingCommission}
                    onReverseCommission={bridge?.canUpdate?.("construction_units") ? (
                      (commission) => handleSettleCommission(commission, null, null)
                    ) : null}
                    onDeleteCommission={handleDeleteCommission}
                    onCreateAdjustment={openAdjustmentModal}
                  />
                ) : (
                  <>
                    {canSeeBankRepasses(bridge, selectedProject) && (
                      <BankRepassBatches key={companyId + ":" + selectedProject.id} bridge={bridge} projectId={selectedProject.id}
                        projectName={selectedProject.name} saleRevision={saleRepassRevision}
                        openHistory={bridge.initialRepassHistory && bridge.initialProjectId === selectedProject.id} />
                    )}
                    {!contractWork && <div className={styles.unitFilters}>
                      <PersonPicker
                        bridge={bridge}
                        label="Comprador"
                        emptyLabel="Nome do comprador"
                        constructionUnitBuyer
                        constructionProjectId={activeProjectId}
                        value={unitBuyerPersonId}
                        onChange={(personId) =>
                          setUnitBuyerFilter({ projectId: activeProjectId, personId: personId ?? "" })
                        }
                      />
                    </div>}
                    <UnitsList contractWork={contractWork}
                      units={visibleUnits}
                      emptyMessage={
                        unitBuyerPersonId
                          ? "Este comprador não tem unidade reservada, vendida ou entregue nesta obra."
                          : "Nenhuma unidade cadastrada para a obra selecionada."
                      }
                      blocks={blocks}
                      loading={loadingUnits}
                      error={unitError}
                      onRetry={loadUnits}
                      onOpenDetails={openUnitDetail}
                      onEdit={openEditUnit}
                      onDelete={handleDeleteUnit}
                      onReserve={openReserveUnitModal}
                      onRelease={handleReleaseUnit}
                      onSale={openSaleUnitModal}
                      canEditUnit={bridge?.canUpdate?.("construction_units") !== false}
                      canDeleteUnit={bridge?.canDelete?.("construction_units") !== false}
                      onTerminate={canTerminateUnits ? setTerminationUnit : null}
                    />
                  </>
                )
              }
            />
          ) : null}

          {projectDetailTab === "schedule" && !bridge.canRead?.("construction_schedule") && (
            <p>Permissão insuficiente no módulo de Obras.</p>
          )}
          {projectDetailTab === "schedule" && bridge.canRead?.("construction_schedule") ? (
            <DomainCard
              title="Cronograma"
              subtitle={`Fases da obra em ordem, com progresso físico informado de ${scheduleProgress}%`}
              action={
                <>
                  {bridge.canCreate?.("construction_schedule") && <>
                    <ScheduleStageImport bridge={bridge} projectId={selectedProject.id}
                      onImported={async () => {
                        await loadSchedulePhases()
                        setProjectDetailRevision((value) => value + 1)
                      }} />
                    <SchedulePhaseSuggestions />
                    <button type="button" className={styles.primaryButton} onClick={openCreateSchedulePhase}>
                      <Plus size={16} />
                      Nova fase
                    </button>
                  </>}
                </>
              }
              content={<>
                {selectedProject.developmentType === "CONTRACT_WORK" ? (
                  <ProjectScheduleSummary key={`${companyId}-${selectedProject.id}`} bridge={bridge}
                    reloadRevision={projectDetailRevision}
                    projectId={selectedProject.id}>
                    {renderSchedule}
                  </ProjectScheduleSummary>
                ) : renderSchedule()}
                {bridge.components?.ProjectPhaseOverview && <bridge.components.ProjectPhaseOverview
                  key={`${companyId}-${selectedProject.id}-${projectDetailRevision}`}
                  projectId={selectedProject.id} costCenterId={selectedProject.analyticCostCenterId} />}
              </>}
            />
          ) : null}

          {projectDetailTab === "services" ? (
            <DomainCard
              title="Serviços da obra"
              subtitle="Serviços que esta obra vai executar. Com lista, as medições só oferecem estes serviços; sem lista, o catálogo inteiro."
              renderContent={(renderActions) => <ProjectServicesPanel bridge={bridge}
                projectId={activeProjectId} renderActions={renderActions} />}
            />
          ) : null}

          {projectDetailTab === "procurement" ? (
            <DomainCard
              title="Requisições"
              subtitle="Solicitações de compra com fluxo de envio, aprovação e integração ERP."
              action={
                <button type="button" className={styles.primaryButton} onClick={openCreateProcurement}>
                  <Plus size={16} />
                  Nova requisição
                </button>
              }
              content={
                <ProcurementList
                  bridge={bridge}
                  procurementRequests={procurementRequests}
                  loading={loadingProcurement}
                  error={procurementError}
                  onRetry={loadProcurementRequests}
                  onEdit={openEditProcurement}
                  onDelete={handleDeleteProcurement}
                  onSubmit={handleSubmitProcurement}
                  onViewOrder={viewProcurementOrder}
                  viewingOrderId={viewingProcurementOrderId}
                />
              }
            />
          ) : null}

          {projectDetailTab === "purchaseOrders" && ProjectPurchaseOrders ? (
            <DomainCard
              title={
                <>
                  Compras
                  <InfoTip label="Sobre as compras da obra">
                    Pedidos de compra emitidos para esta obra, gerados por cotação ou por pedido direto.
                    Abra o número do pedido para ver itens, recebimentos e títulos. Novo pedido direto só
                    aparece para quem a empresa autorizou a comprar sem requisição e pode criar pedidos.
                  </InfoTip>
                </>
              }
              renderContent={(renderActions) => <ProjectPurchaseOrders projectId={activeProjectId}
                renderActions={renderActions} />}
            />
          ) : null}

          {projectDetailTab === "accountsPayable" && ProjectAccountsPayable ? (
            <DomainCard title="Contas a pagar"
              subtitle="Parcelas da obra e das unidades, incluindo títulos vinculados aos pedidos de compra."
              renderContent={(renderActions) => <ProjectAccountsPayable projectId={activeProjectId}
                defaultCostCenterId={selectedProject?.analyticCostCenterId} renderActions={renderActions} />} />
          ) : null}

          {projectDetailTab === "accountsReceivable" && ProjectAccountsReceivable ? (
            <DomainCard title="Contas a receber"
              subtitle="Parcelas vinculadas aos centros de custo da obra e das unidades."
              renderContent={(renderActions) => <ProjectAccountsReceivable projectId={activeProjectId}
                projectCostCenterId={selectedProject.syntheticCostCenterId || selectedProject.analyticCostCenterId}
                reloadRevision={projectDetailRevision} renderActions={renderActions} />} />
          ) : null}

          {projectDetailTab === "subcontracts" ? <DomainCard title={<SubcontractsCardTitle />}
            subtitle="Contratos, saldo dos serviços e pagamentos da obra."
            renderContent={(renderActions) => <SubcontractsPanel phases={schedulePhases} bridge={bridge}
              measurements={loadingMeasurements || measurementError ? [] : measurements}
              projectId={activeProjectId} project={selectedProject} renderActions={renderActions} RowActionsMenu={RowActionsMenu} />} /> : null}

          {projectDetailTab === "reports" ? (
            <DomainCard
              title="Relatórios"
              subtitle={contractWork ? "Execução e custos das unidades do cliente." : "Carteira, custos medidos, margem estimada e rastreabilidade por unidade."}
              content={
                <ReportsPanel contractWork={contractWork} budgetControl={budgetControl}
                  loading={loadingUnits || loadingMeasurements || loadingSchedule || (contractWork && mayReadBudget && !budgetControl)}
                  unavailable={unitError || measurementError || scheduleError || !canReadMeasurements}
                  costAbc={bridge.canRead?.("construction_reports") && bridge.canRead?.("accounts_payable")
                    && bridge.canRead?.("construction_projects") ? <CostAbcReport key={activeProjectId}
                      bridge={bridge} projectId={activeProjectId} revision={projectDetailRevision} /> : null}
                  units={units}
                  schedulePhases={schedulePhases}
                  measurements={measurements}
                />
              }
            />
          ) : null}
          </section>
        </>
      ) : null}

      {viewMode === "projectDetail" && !selectedProject ? (
        <DomainCard
          title="Obra não encontrada"
          subtitle="Volte para a lista e abra uma obra cadastrada."
          action={
            <button type="button" className={styles.secondaryButton} onClick={closeProjectDetail}>
              <ChevronLeft size={16} />
              Voltar para obras
            </button>
          }
          content={<div className={styles.empty}>Não foi possível carregar o detalhe da obra.</div>}
        />
      ) : null}

      {isProjectModalOpen ? (
        <ProjectModal
          bridge={bridge}
          mode={projectModalMode}
          projectId={editingProjectId}
          contractDraft={contractDraft}
          contractReading={contractReading}
          focusContractImport={focusContractImport}
          onContractDraft={setContractDraft}
          onContractReading={setContractReading}
          canConfigureNfseReceivables={canConfigureNfseReceivables}
          projectForm={projectForm}
          people={personSummaries}
          loadingPeople={loadingPersonSummaries}
          personLookupError={personLookupError}
          zipLookup={projectZipLookup}
          onClose={closeProjectModal}
          onChange={handleProjectFieldChange}
          receiptTemplates={receiptTemplates}
          receiptTemplatesError={receiptTemplatesError}
          onZipLookup={handleProjectZipLookup}
          onSubmit={handleProjectSubmit}
          loading={submittingProject}
        />
      ) : null}

      {isBlockModalOpen ? (
        <BlockModal
          mode={blockModalMode}
          blockForm={blockForm}
          onClose={closeBlockModal}
          onChange={handleBlockFieldChange}
          onSubmit={handleBlockSubmit}
          loading={submittingBlock}
        />
      ) : null}

      {isUnitModalOpen ? (
        <UnitModal
          mode={unitModalMode}
          unitForm={unitForm}
          blocks={blocks}
          units={units}
          editingUnitId={editingUnitId}
          onClose={closeUnitModal}
          onChange={handleUnitFieldChange}
          onSubmit={handleUnitSubmit}
          loading={submittingUnit}
        />
      ) : null}

      {isReserveModalOpen ? (
        <ReserveUnitModal
          reserveForm={reserveUnitForm}
          unit={reserveTargetUnit}
          people={personSummaries}
          onClose={closeReserveUnitModal}
          onChange={handleReserveUnitChange}
          onSubmit={handleReserveUnitSubmit}
          loading={submittingReserve}
        />
      ) : null}

      {isSaleModalOpen ? (
        <SaleUnitModal
          financingOnly={financingOnly}
          forecastChanged={forecastChanged}
          saleForm={saleUnitForm}
          unit={saleTargetUnit}
          people={personSummaries}
          onClose={closeSaleUnitModal}
          onChange={handleSaleUnitChange}
          onSubmit={handleSaleUnitSubmit}
          documentationTypes={documentationTypes}
          loadingDocumentationTypes={loadingDocumentationTypes}
          loading={submittingSale}
          composition={saleComposition}
          SaleAccounting={bridge.canRead?.("accounting_settings") ? bridge.components?.SaleAccounting : null}
          bankRepasses={saleTargetUnit?.currentSaleId && selectedProject && canSeeBankRepasses(bridge, selectedProject) && (
            <UnitBankRepasses key={companyId + ":" + saleTargetUnit.currentSaleId}
              bridge={bridge} saleId={saleTargetUnit.currentSaleId}
              onChanged={() => {
                setSaleRepassRevision((current) => current + 1)
                loadUnitPaymentPlan(saleTargetUnit.id)
              }} />
          )}
          hasSegregatedAssets={Boolean(
            saleUnitForm.terminationTerms?.hasSegregatedAssets ?? selectedProject?.hasSegregatedAssets
          )}
        />
      ) : null}

      {isRebuildPlanModalOpen && rebuildPlanUnit ? (
        <RebuildSalePlanModal
          unit={rebuildPlanUnit}
          form={rebuildPlanForm}
          composition={rebuildPlanComposition}
          onClose={closeRebuildPlanModal}
          onChange={handleRebuildPlanChange}
          onSubmit={handleRebuildPlanSubmit}
          loading={submittingRebuildPlan}
        />
      ) : null}

      {isCreateInstallmentOpen ? (
        <CreateInstallmentModal
          unit={selectedUnit}
          form={createInstallmentForm}
          onClose={closeCreateInstallmentModal}
          onChange={handleCreateInstallmentChange}
          onSubmit={handleSubmitCreateInstallment}
          loading={submittingCreateInstallment}
        />
      ) : null}

      {settlingCommission && selectedUnit?.id === settlingCommission.unitId ? (
        <CommissionSettlementDialog
          key={settlingCommission.id}
          bridge={bridge}
          commission={settlingCommission}
          saving={submittingCommissionSettlement}
          onClose={() => setSettlingCommission(null)}
          onSave={(date, method) => handleSettleCommission(settlingCommission, date, method, Boolean(settlingCommission.paymentDate))}
        />
      ) : null}

      {receiptInstallment && <InstallmentReceiptsDialog bridge={bridge} installment={receiptInstallment}
        onClose={() => setReceiptInstallment(null)} />}

      {payingInstallment ? (
        <PayInstallmentModal
          bridge={bridge}
          installment={payingInstallment}
          form={payInstallmentForm}
          paymentMethods={paymentMethodOptions}
          bankAccounts={companyBankAccounts}
          onClose={closePayInstallmentModal}
          onChange={handlePayInstallmentChange}
          onLineChange={handlePayInstallmentLineChange}
          onAddLine={handleAddPayInstallmentLine}
          onRemoveLine={handleRemovePayInstallmentLine}
          onSaveData={handleSaveInstallmentData}
          onRenegotiate={handleRenegotiateInstallment}
          onSubmit={handleSubmitPayInstallment}
          loading={submittingInstallmentPayment}
        />
      ) : null}

      {transferUnit ? (
        <UnitTransferModal bridge={bridge} unit={transferUnit}
          onClose={async () => { setTransferUnit(null); await reloadUnitAfterTermination() }}
          requestConfirm={setConfirmRequest}
          onDone={openTransferredUnit} />
      ) : null}

      {terminationUnit ? (
        <UnitTerminationModal
          bridge={bridge}
          unit={terminationUnit}
          onClose={() => setTerminationUnit(null)}
          requestConfirm={setConfirmRequest}
          onDone={async () => {
            setTerminationUnit(null)
            await reloadUnitAfterTermination()
          }}
        />
      ) : null}

      {unitDeletionRequest && selectedUnit?.id === unitDeletionRequest.unitId && <DeleteInstallmentsDialog
        key={unitDeletionRequest.unitId} bridge={bridge} unitId={unitDeletionRequest.unitId}
        installments={unitDeletionRequest.installments} onClose={() => setUnitDeletionRequest(null)}
        onDone={() => loadUnitPaymentPlan(unitDeletionRequest.unitId)} />}
      {settlementReceipt && !confirmRequest && <ConfirmModal bridge={bridge}
        title="Baixar recibo do recebimento?"
        message="O recibo já foi gerado. Deseja baixar o PDF agora?"
        confirmLabel="Sim, baixar recibo" cancelLabel="Não, só gerar" danger={false}
        loading={downloadingSettlementReceipt} onConfirm={downloadSettlementReceipt}
        onCancel={() => { if (!downloadingSettlementReceipt) setSettlementReceipt(null) }} />}
      {confirmRequest ? (
        <ConfirmModal
          bridge={bridge}
          title={confirmRequest.title}
          message={confirmRequest.message}
          confirmLabel={confirmRequest.confirmLabel}
          cancelLabel={confirmRequest.cancelLabel}
          danger={confirmRequest.danger !== false}
          loading={confirmRunning}
          onCancel={() => {
            if (confirmRunning) return
            confirmRequest.onCancel?.()
            setConfirmRequest(null)
          }}
          onConfirm={runConfirmedAction}
        />
      ) : null}

      {deletingAdjustment ? (
        <DeleteAdjustmentModal
          adjustment={deletingAdjustment}
          reason={deleteAdjustmentReason}
          onClose={closeDeleteAdjustmentModal}
          onChange={setDeleteAdjustmentReason}
          onSubmit={handleSubmitDeleteAdjustment}
          loading={submittingAdjustmentDelete}
        />
      ) : null}

      {isCommissionModalOpen ? (
        <CommissionModal
          unit={selectedUnit}
          commissionForm={commissionForm}
          editingCommission={editingCommission}
          people={personSummaries}
          loadingPeople={loadingPersonSummaries}
          personLookupError={personLookupError}
          onClose={closeCommissionModal}
          onChange={handleCommissionFormChange}
          onSubmit={handleSubmitCommission}
          loading={submittingCommission}
        />
      ) : null}

      {isAdjustmentModalOpen ? (
        <AdjustmentModal
          unit={selectedUnit}
          adjustmentForm={adjustmentForm}
          onClose={closeAdjustmentModal}
          onChange={handleAdjustmentFormChange}
          onSubmit={handleSubmitAdjustment}
          loading={submittingAdjustment}
        />
      ) : null}

      {isMeasurementModalOpen ? (
        <UnitBankSlipDialogFrame
          bridge={bridge}
          title={measurementModalMode === "create" ? "Nova medição" : `Medição ${measurementForm.code}`}
          onClose={submittingMeasurement || savingMeasurementItem || importingServiceTemplates || confirmRequest ? undefined : closeMeasurementModal}
          dialogMaxWidth={1320}
          scrollResetKey={measurementTab}
          headerContent={(
            <div className={styles.measurementTabs} role="tablist" aria-label="Medição"
              onKeyDown={(event) => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
                event.preventDefault()
                const tabs = Array.from(event.currentTarget.querySelectorAll('[role="tab"]:not(:disabled)'))
                const current = tabs.indexOf(event.target)
                const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1
                  : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length
                tabs[next]?.focus()
                tabs[next]?.click()
              }}>
              <button type="button" role="tab" id="measurement-data-tab" aria-controls="measurement-data-panel"
                aria-selected={measurementTab === "data"} tabIndex={measurementTab === "data" ? 0 : -1} className={styles.measurementTab}
                disabled={submittingMeasurement || savingMeasurementItem || importingServiceTemplates || Boolean(confirmRequest)}
                onClick={() => {
                  if (measurementTab === "items" && itemsTargetMeasurement) openEditMeasurement(itemsTargetMeasurement)
                }}>Dados principais</button>
              <button type="button" role="tab" id="measurement-items-tab" aria-controls="measurement-items-panel"
                aria-selected={measurementTab === "items"} tabIndex={measurementTab === "items" ? 0 : -1} className={styles.measurementTab}
                disabled={submittingMeasurement || savingMeasurementItem || importingServiceTemplates || Boolean(confirmRequest)}
                onClick={() => {
                  if (measurementTab === "items") return
                  if (measurementModalMode === "create" || measurementDataDirty) measurementFormRef.current?.requestSubmit()
                  else setMeasurementTab("items")
                }}>Itens e FVS</button>
            </div>
          )}
          footer={(
            <div className={`${styles.dialogActions} ${styles.measurementDialogActions}`}>
              <button type="button" className={styles.secondaryButton} onClick={closeMeasurementModal}
                disabled={submittingMeasurement || savingMeasurementItem || importingServiceTemplates || Boolean(confirmRequest)}>
                Fechar
              </button>
              {measurementTab === "data" && (!itemsTargetMeasurement || (measurementEditable(itemsTargetMeasurement) && bridge?.canUpdate?.("construction_measurements") !== false)) && (
                <button type="submit" form="measurement-details-form" className={styles.primaryButton}
                  disabled={submittingMeasurement || savingMeasurementItem || importingServiceTemplates}>
                  {submittingMeasurement ? "Salvando..." : measurementModalMode === "create" ? "Criar e continuar" : "Salvar e continuar"}
                </button>
              )}
              {measurementTab === "items" && itemsTargetMeasurement && measurementEditable(itemsTargetMeasurement) && bridge?.canUpdate?.("construction_measurements") !== false && (
                <button type="button" className={canApproveMeasurementInDialog(itemsTargetMeasurement, bridge) ? styles.secondaryButton : styles.primaryButton}
                  disabled={submittingMeasurement || savingMeasurementItem || loadingMeasurementItems || importingServiceTemplates || Boolean(confirmRequest)}
                  onClick={() => handleSubmitMeasurement(itemsTargetMeasurement)}>
                  <Send size={16} aria-hidden="true" /> Enviar para aprovação
                </button>
              )}
              {measurementTab === "items" && canApproveMeasurementInDialog(itemsTargetMeasurement, bridge) && (
                <button type="button" className={styles.primaryButton}
                  disabled={submittingMeasurement || savingMeasurementItem || loadingMeasurementItems || importingServiceTemplates || Boolean(confirmRequest)}
                  onClick={() => handleApproveMeasurement(itemsTargetMeasurement, measurementEditable(itemsTargetMeasurement))}>
                  <CheckCircle size={16} aria-hidden="true" /> Aprovar medição
                </button>
              )}
            </div>
          )}
        >
          <div className={styles.measurementWorkspace}>
            <div id="measurement-data-panel" role="tabpanel" aria-labelledby="measurement-data-tab" hidden={measurementTab !== "data"}>
              <MeasurementDetailsForm
                contractWork={contractWork}
                key={editingMeasurementId ?? "new"}
                bridge={bridge}
                projectId={activeProjectId}
                mode={measurementModalMode}
                executionDate={measurementItems.map((item) => item.endDate).filter(Boolean).sort().at(-1)}
                measurementForm={measurementForm}
                people={personSummaries}
                units={units}
                lockedUnit={measurementForm.unitId ? units.find((unit) => unit.id === measurementForm.unitId) ?? null : null}
                schedulePhases={schedulePhases}
                onChange={handleMeasurementFieldChange}
                onSubmit={handleMeasurementSubmit}
                formRef={measurementFormRef}
                readOnly={Boolean(itemsTargetMeasurement && (!measurementEditable(itemsTargetMeasurement) || bridge?.canUpdate?.("construction_measurements") === false))}
                loading={submittingMeasurement}
              />
            </div>
            <div id="measurement-items-panel" role="tabpanel" aria-labelledby="measurement-items-tab" hidden={measurementTab !== "items"}>
              {itemsTargetMeasurement ? (
                <MeasurementItemsPanel contractWork={contractWork}
                  key={`${itemsTargetMeasurement.id}:${itemsTargetMeasurement.subcontractId ?? ""}:${measurementPurpose(itemsTargetMeasurement)}`}
                  bridge={bridge}
                  measurement={itemsTargetMeasurement}
                  unit={units.find((unit) => unit.id === itemsTargetMeasurement.unitId)}
                  units={units}
                  schedulePhases={schedulePhases}
                  phase={schedulePhases.find((p) => p.id === itemsTargetMeasurement.schedulePhaseId)}
                  items={measurementItems}
                  people={personSummaries}
                  serviceTemplates={serviceTemplates}
                  serviceTemplatesRestricted={serviceTemplatesRestricted}
                  loadingServiceTemplates={loadingServiceTemplates}
                  importingServiceTemplates={importingServiceTemplates}
                  onImportServiceTemplates={handleImportServiceTemplates}
                  loading={loadingMeasurementItems}
                  error={measurementItemsError}
                  saving={savingMeasurementItem}
                  onRetry={() => refreshExecution(() => Promise.all([
                    loadMeasurementItems(itemsTargetMeasurement.id),
                    loadMeasurements(),
                  ]))}
                  onCreateItem={handleCreateMeasurementItem}
                  onCreateContractItems={handleCreateContractMeasurementItems}
                  onSavePeriod={handleSaveMeasurementItemPeriod}
                  onDeleteItem={handleDeleteMeasurementItem}
                  onCreateInspection={handleCreateInspection}
                  onVerifyInspection={handleVerifyInspection}
                  onVerifyAllPendingInspections={handleVerifyAllPendingInspections}
                  onDeleteInspection={handleDeleteInspection}
                  onCreateOccurrence={handleCreateOccurrence}
                  onResolveOccurrence={handleResolveOccurrence}
                  onDeleteOccurrence={handleDeleteOccurrence}
                />
              ) : null}
            </div>
          </div>
        </UnitBankSlipDialogFrame>
      ) : null}

      {reviewPrompt && reviewPrompt.companyId === companyId && reviewPrompt.projectId === activeProjectId && (
        <ExecutionReviewDialog bridge={bridge} prompt={reviewPrompt} onClose={() => setReviewPrompt(null)} />
      )}
      {rejectMeasurementTarget ? (
        <RejectMeasurementModal
          bridge={bridge}
          measurement={rejectMeasurementTarget}
          rejectForm={rejectMeasurementForm}
          onClose={closeRejectMeasurementModal}
          onChange={handleRejectMeasurementChange}
          onSubmit={handleRejectMeasurementSubmit}
          loading={submittingMeasurementReject}
        />
      ) : null}

      {isProcurementModalOpen ? (
        <ProcurementModal
          bridge={bridge}
          projectId={activeProjectId}
          mode={procurementModalMode}
          procurementForm={procurementForm}
          people={personSummaries}
          schedulePhases={schedulePhases}
          units={units}
          onClose={closeProcurementModal}
          onChange={handleProcurementFieldChange}
          onItemsChange={(items) => handleProcurementFieldChange("items", items)}
          onSubmit={handleProcurementSubmit}
          loading={submittingProcurement}
        />
      ) : null}

      {isScheduleModalOpen ? (
        <SchedulePhaseModal
          mode={scheduleModalMode}
          schedulePhaseForm={schedulePhaseForm}
          onClose={closeScheduleModal}
          onChange={handleSchedulePhaseFieldChange}
          onSubmit={handleSchedulePhaseSubmit}
          loading={submittingSchedule}
        />
      ) : null}
    </main>
    </BridgeProvider>
  )
}

function DomainCard({ title, subtitle, content, renderContent, footer = null, action = null }) {
  const [actionTarget, setActionTarget] = useState(null)
  const renderActions = (actions) => actionTarget ? createPortal(actions, actionTarget) : null

  return (
    <div className={`${styles.card} ${styles.tableCard}`}>
      <div className={styles.tableHeaderRow}>
        <div>
          {title ? <h2>{title}</h2> : null}
          {subtitle ? <p className={styles.textMuted}>{subtitle}</p> : null}
        </div>
        {action || renderContent ? <div ref={renderContent ? setActionTarget : undefined}
          className={styles.tableHeaderActions}>{action}</div> : null}
      </div>
      {renderContent ? renderContent(renderActions) : content}
      {footer ? <div className={styles.paginationSlot}>{footer}</div> : null}
    </div>
  )
}

const SUMMARY_FIELD_HELP = {
  situation: [
    "A situação usa as datas da obra e o dia no fuso da empresa.",
    "Início previsto vencido sem início real ou término previsto vencido indicam atraso.",
    "Antes do início real, a obra aparece como Não iniciada.",
    "Obra iniciada com término futuro ou para hoje está No prazo.",
    "Confira essas datas em Editar obra > Prazos.",
  ].join(" "),
  estimatedCost: [
    "Custo estimado informado em Editar obra > Prazos. Exemplo: R$ 500.000,00.",
    "Use como referência para comparar os gastos da obra.",
  ].join(" "),
  remainingCost: [
    "Custo estimado menos o Realizado, que soma os títulos pelos rateios dos centros de custo da obra e das unidades.",
    "Inclui valores pagos e a pagar.",
    "Exemplo: R$ 500.000,00 menos R$ 150.000,00 resulta em R$ 350.000,00.",
    "Um saldo negativo indica que os gastos superaram a estimativa.",
  ].join(" "),
}

function SummaryMetric({ label, value, hint, help, tone = null }) {
  const toneClass =
    tone === "positive" ? styles.summaryValuePositive : tone === "negative" ? styles.summaryValueNegative : ""

  return (
    <article className={styles.integrationCard}>
      <h3 className={styles.summaryMetricLabel}>
        {label}
        {help && <InfoTip floating label={`Sobre ${label}`}>{help}</InfoTip>}
      </h3>
      <p className={`${styles.metricValue} ${toneClass}`}>{value}</p>
      <p className={styles.metricHint}>{hint}</p>
    </article>
  )
}

function OverviewPanel({
  selectedProject,
  budgetControl,
  units,
  schedulePhases,
  measurements,
  procurementRequests,
  summary,
  loadingSummary,
  summaryError,
  onRetrySummary,
}) {
  if (!selectedProject) {
    return <div className={styles.empty}>Abra uma obra para visualizar os indicadores.</div>
  }
  const contractWork = selectedProject.developmentType === "CONTRACT_WORK"

  const availableUnits = units.filter((unit) => unit.status === "available").length
  const reservedUnits = units.filter((unit) => unit.status === "reserved").length
  const soldUnits = units.filter((unit) => ["sold", "delivered"].includes(unit.status)).length
  const scheduleAverage = schedulePhases.length
    ? Number(
        (
          schedulePhases.reduce((total, phase) => total + Number(phase.progressPercent ?? 0), 0) /
          schedulePhases.length
        ).toFixed(1)
      )
    : 0

  const pendingProcurementApprovals = procurementRequests.filter(
    (procurementRequest) => procurementRequest.status === "pending_approval"
  ).length

  const alerts = []
  if (!selectedProject.analyticCostCenterId) {
    alerts.push("Obra sem centro de custo analítico vinculado.")
  }
  if (!schedulePhases.length) {
    alerts.push("Cronograma ainda não foi cadastrado para a obra.")
  }
  if (pendingProcurementApprovals > 0) {
    alerts.push(`${pendingProcurementApprovals} requisição(ões) aguardando aprovação.`)
  }
  if (measurements.some((measurement) => measurement.status === "rejected" && !measurementCancelled(measurement))) {
    alerts.push("Existem medições rejeitadas aguardando ajuste.")
  }
  if (summary?.overdueCount > 0) {
    alerts.push(
      `${summary.overdueCount} parcela(s) vencida(s), somando ${formatCurrencyFromNumber(summary.overdueAmount)}.`,
    )
  }
  if (summary?.erpUnavailableReason) {
    alerts.push(`Financeiro do ERP indisponível agora: ${summary.erpUnavailableReason}`)
  }

  if (loadingSummary && !summary) {
    return (
      <div className={styles.empty} aria-busy="true">
        <RefreshCw className={styles.spinIcon} size={16} />
        Carregando o resumo da obra...
      </div>
    )
  }

  if (summaryError && !summary) {
    return (
      <div className={styles.empty}>
        <span>{summaryError}</span>
        <button type="button" className={styles.secondaryButton} onClick={onRetrySummary}>
          <RefreshCw size={16} />
          Tentar novamente
        </button>
      </div>
    )
  }

  const receivableTotal = Number(summary?.receivableTotalAmount ?? 0)
  const receivedAmount = Number(summary?.receivedAmount ?? 0)
  const receivedShare = receivableTotal > 0 ? Math.round((receivedAmount / receivableTotal) * 100) : 0
  const situation = summary?.scheduleStatus || projectSituation(selectedProject)
  const estimatedCost = summary?.estimatedCostAmount
  const remainingCost = summary?.remainingEstimatedCostAmount

  return (
    <div className={styles.integrationPanel}>
      <ProjectSummaryDashboard summary={summary} schedulePhases={schedulePhases} />
      <div className={styles.summaryGroup}>
        <span className={styles.summaryGroupTitle}>Unidades</span>
        <div className={styles.integrationGrid}>
          <SummaryMetric
            label="Unidades"
            value={units.length}
            hint="total cadastrado na obra"
          />
          {!contractWork && <>
          <SummaryMetric
            label="Vendidas"
            value={soldUnits}
            hint={units.length ? `${Math.round((soldUnits / units.length) * 100)}% da obra` : "-"}
          />
          <SummaryMetric label="Reservadas" value={reservedUnits} hint={`${availableUnits} disponível(is)`} />
          </>}
        </div>
      </div>

      <div className={styles.summaryGroup}>
        <span className={styles.summaryGroupTitle}>Custo</span>
        <div className={styles.integrationGrid}>
          {contractWork ? <>
            <SummaryMetric label="Referência da obra" value={estimatedCost == null ? "Não informada" : formatCurrencyFromNumber(estimatedCost)} />
            <SummaryMetric label="Custo orçado" value={budgetControl?.totals ? formatCurrencyFromNumber(budgetControl.totals.budgeted) : "Indisponível"} />
            <SummaryMetric label={budgetControl?.partial ? "Saldo parcial" : "Saldo do orçamento"}
              value={budgetControl?.totals ? formatCurrencyFromNumber(budgetControl.totals.balance) : "Indisponível"} />
          </> : <>
          <SummaryMetric
            label="Custo estimado"
            value={estimatedCost == null ? "Não informado" : formatCurrencyFromNumber(estimatedCost)}
            help={SUMMARY_FIELD_HELP.estimatedCost}
          />
          <SummaryMetric
            label="Saldo do custo estimado"
            value={estimatedCost == null ? "Não informado"
              : remainingCost == null ? "Indisponível" : formatCurrencyFromNumber(remainingCost)}
            hint="custo estimado menos o realizado"
            help={SUMMARY_FIELD_HELP.remainingCost}
            tone={remainingCost != null && Number(remainingCost) < 0 ? "negative" : null}
          />
          </>}
          <SummaryMetric
            label="Requisitado aprovado"
            value={summary?.approvedRequisitionAmount == null ? "Indisponível" : formatCurrencyFromNumber(summary.approvedRequisitionAmount)}
            hint={`${summary?.procurementApprovedCount ?? 0} requisição(ões) de compra`}
          />
          <SummaryMetric label="Comprometido em pedidos e empreitadas"
            value={summary?.committedOrderAmount == null ? "Indisponível" : formatCurrencyFromNumber(summary.committedOrderAmount)} />
          <SummaryMetric label="Realizado"
            value={summary?.realizedAmount == null ? "Indisponível" : formatCurrencyFromNumber(summary.realizedAmount)} />
          <SummaryMetric
            label="Medido"
            value={formatCurrencyFromNumber(summary?.measuredCostAmount ?? 0)}
            hint={`${summary?.measurementsApprovedCount ?? 0} de ${summary?.measurementsCount ?? 0} medição(ões) aprovada(s)`}
          />
        </div>
        {summary?.purchaseTotalsUnavailableReason && <p role="status">{summary.purchaseTotalsUnavailableReason}</p>}
        {!contractWork && summary?.purchasePhases?.length > 0 && <details><summary>Valores por etapa</summary>
          <div className={styles.tableWrapper}><table className={styles.table}><thead><tr>
            <th>Etapa</th><th>Requisitado aprovado</th><th>Comprometido</th><th>Realizado</th>
          </tr></thead><tbody>{summary.purchasePhases.map((phase) => <tr key={phase.schedule_phase_id ?? "none"}>
            <td>{schedulePhases.find((item) => item.id === phase.schedule_phase_id)?.name ?? "Sem etapa"}</td>
            <td>{formatCurrencyFromNumber(phase.approved_requisition_amount)}</td>
            <td>{formatCurrencyFromNumber(phase.committed_order_amount)}</td>
            <td>{formatCurrencyFromNumber(phase.realized_amount)}</td>
          </tr>)}</tbody></table></div>
        </details>}
      </div>

      {!contractWork && <>
      <div className={styles.summaryGroup}>
        <span className={styles.summaryGroupTitle}>Recebimento das unidades</span>
        <div className={styles.integrationGrid}>
          <SummaryMetric
            label="Vendido"
            value={formatCurrencyFromNumber(summary?.unitsSoldAmount ?? 0)}
            hint={`carteira de ${formatCurrencyFromNumber(summary?.unitsTotalAmount ?? 0)}`}
          />
          <SummaryMetric
            label="Recebido"
            value={formatCurrencyFromNumber(receivedAmount)}
            hint={receivableTotal > 0 ? `${receivedShare}% do que foi cobrado` : "nada cobrado ainda"}
            tone={receivedAmount > 0 ? "positive" : null}
          />
          <SummaryMetric
            label="A receber"
            value={formatCurrencyFromNumber(summary?.openAmount ?? 0)}
            hint={
              summary?.overdueCount
                ? `${formatCurrencyFromNumber(summary.overdueAmount)} vencido(s)`
                : "nenhuma parcela vencida"
            }
            tone={summary?.overdueCount ? "negative" : null}
          />
          <SummaryMetric
            label="Descontos"
            value={formatCurrencyFromNumber(summary?.discountAmount ?? 0)}
            hint="concedidos nas vendas"
          />
        </div>
      </div>
      </>}

      <div className={styles.summaryGroup}>
        <span className={styles.summaryGroupTitle}>Execução</span>
        <div className={styles.integrationGrid}>
          <SummaryMetric
            label="Situação da obra"
            value={projectSituationLabel[situation] ?? situation}
            help={SUMMARY_FIELD_HELP.situation}
            tone={situation === "delayed" ? "negative" : null}
          />
          <SummaryMetric
            label="Cronograma"
            value={`${scheduleAverage}%`}
            hint={`${schedulePhases.length} fase(s) cadastrada(s)`}
          />
          <SummaryMetric
            label="Medições pagas"
            value={formatCurrencyFromNumber(summary?.paidCostAmount ?? 0)}
            hint="já liquidadas no contas a pagar"
          />
        </div>
      </div>

      <article className={styles.integrationCard}>
        <h3>Alertas operacionais</h3>
        {alerts.length ? (
          <ul className={styles.alertList}>
            {alerts.map((alert) => (
              <li key={alert}>{alert}</li>
            ))}
          </ul>
        ) : (
          <p className={styles.textMuted}>Sem alertas críticos para a obra aberta.</p>
        )}
      </article>
    </div>
  )
}

function measurementCost(measurement, contractWork) {
  return Number((contractWork ? measurement.grossAmount : measurement.netAmount) ?? measurement.measuredAmount ?? 0)
}

function ReportsPanel({ contractWork, budgetControl, loading, unavailable, units, schedulePhases, measurements, costAbc }) {
  if (loading) return <div className={styles.empty} role="status">Conferindo custos, medições e etapas…</div>
  if (unavailable) return <div className={styles.empty} role="alert">Confira o acesso às unidades, etapas e medições e recarregue a obra.</div>
  const approvedMeasurements = measurements.filter((measurement) => ["approved", "paid"].includes(measurement.status))
  const soldUnits = units.filter((unit) => ["sold", "delivered"].includes(unit.status))
  const inventoryValue = units.reduce((total, unit) => total + Number(unit.salePrice ?? 0), 0)
  const soldRevenue = soldUnits.reduce((total, unit) => total + Number(unit.salePrice ?? 0), 0)
  const measuredCost = approvedMeasurements.reduce(
    (total, measurement) => total + measurementCost(measurement, contractWork),
    0
  )
  const estimatedMargin = soldRevenue - measuredCost
  const linkedReceivables = soldUnits.filter((unit) => unit.externalReceivableId).length
  const linkedPayables = countLinkedPayables(approvedMeasurements)
  const phaseById = new Map(schedulePhases.map((phase) => [phase.id, phase]))
  const unitRows = units.map((unit) => {
    const unitMeasurements = approvedMeasurements.filter((measurement) => measurement.unitId === unit.id)
    const unitMeasuredCost = unitMeasurements.reduce(
      (total, measurement) => total + measurementCost(measurement, contractWork),
      0
    )
    const unitSalePrice = Number(unit.salePrice ?? 0)

    return {
      unit,
      phaseCount: new Set(unitMeasurements.flatMap(effectivePhaseIds)).size,
      unitMeasuredCost,
      estimatedMargin: unitSalePrice - unitMeasuredCost,
      lastPhaseName: effectivePhaseIds(unitMeasurements[0]).map((id) => phaseById.get(id)?.name).filter(Boolean).join(" · ") || "-",
    }
  })
  const phaseRows = schedulePhases.map((phase) => {
    const phaseMeasurements = approvedMeasurements.filter((measurement) =>
      effectivePhaseIds(measurement).includes(phase.id)
    )
    const phaseCost = phaseMeasurements.reduce(
      (total, measurement) => total + measurementCost(measurement, contractWork),
      0
    )

    return {
      phase,
      phaseCost,
      measurementsCount: phaseMeasurements.length,
      linkedPayables: countLinkedPayables(phaseMeasurements),
    }
  })

  const measuredInUnits = unitRows.reduce((sum, row) => sum + row.unitMeasuredCost, 0)
  const measuredWithoutUnit = measuredCost - measuredInUnits
  const budgetMoney = (key) => budgetControl?.totals ? moneyFormatter.format(budgetControl.totals[key]) : "Indisponível"
  const reportMetrics = contractWork ? [
    { label: "Custo orçado", value: budgetMoney("budgeted"), hint: "Versão vigente" },
    { label: "Realizado", value: budgetMoney("realized"), hint: "Títulos pagos e em aberto" },
    { label: "Comprometido", value: budgetMoney("committed"), hint: "Inclui medições sem título" },
    { label: budgetControl?.partial ? "Saldo parcial" : "Saldo orçamentário", value: budgetMoney("balance"), hint: "Orçado menos realizado e comprometido" },
    { label: "Medido bruto", value: moneyFormatter.format(measuredCost), hint: measuredWithoutUnit > 0.005
      ? `Inclui ${moneyFormatter.format(measuredWithoutUnit)} sem unidade · não somar ao realizado`
      : "Aprovado e pago · não somar aos custos acima" },
    { label: "Média por unidade", value: units.length ? moneyFormatter.format(measuredInUnits / units.length) : "—",
      hint: units.length ? `${moneyFormatter.format(measuredInUnits)} ÷ ${units.length} unidades · ${unitRows.filter((row) => row.phaseCount > 0).length} com etapa medida` : "Nenhuma unidade cadastrada" },
  ] : [
    { label: "Carteira total", value: formatCurrencyFromNumber(inventoryValue), hint: `${units.length} unidade(s)` },
    { label: "Receita vendida", value: formatCurrencyFromNumber(soldRevenue), hint: `${soldUnits.length} venda(s)` },
    { label: "Custo medido", value: formatCurrencyFromNumber(measuredCost), hint: `${linkedPayables} conta(s) a pagar vinculada(s)` },
    { label: "Margem estimada", value: formatCurrencyFromNumber(estimatedMargin), hint: `${linkedReceivables} AR vinculada(s)` },
  ]

  return (
    <div className={styles.integrationPanel}>
      {costAbc}
      <div className={contractWork ? styles.contractMetrics : styles.integrationGrid}>
        {reportMetrics.map((item) => (
          <article key={item.label} className={styles.integrationCard}>
            <h3>{item.label}</h3>
            <p className={styles.metricValue}>{item.value}</p>
            <p className={styles.metricHint}>{item.hint}</p>
          </article>
        ))}
      </div>

      {contractWork && !budgetControl?.totals && <p role="status">Confira a versão vigente e o acesso ao saldo do orçamento.</p>}
      {contractWork && budgetControl?.partial && <p role="status">
        Saldo parcial. Confira os documentos sem etapa e os pedidos históricos no Orçamento.
      </p>}
      <div className={styles.tableHeaderRow}>
        <h2>{contractWork ? "Custos e execução por unidade" : "Resultado por unidade"}</h2>
        <span className={styles.badgeMuted}>{unitRows.length} unidade(s)</span>
      </div>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Unidade</th>
              {contractWork ? <th>Etapas medidas</th> : <><th>Status</th><th>Receita</th></>}
              <th>{contractWork ? "Medido bruto" : "Custo medido"}</th>
              {!contractWork && <th>Margem estimada</th>}
              <th>Última etapa medida</th>
              {!contractWork && <th>ERP</th>}
            </tr>
          </thead>
          <tbody>
            {unitRows.map(({ unit, phaseCount, unitMeasuredCost, estimatedMargin: unitEstimatedMargin, lastPhaseName }) => (
              <tr key={unit.id}>
                <td>
                  <strong>{unit.code}</strong>
                  <p className={styles.rowSecondaryText}>{unit.description || unit.typology || "Sem descrição"}</p>
                </td>
                {contractWork ? <td>{phaseCount}</td> : <>
                <td>{unitStatusLabel[unit.status] ?? unit.status}</td>
                <td>{formatCurrencyFromNumber(unit.salePrice ?? 0)}</td>
                </>}
                <td>{contractWork ? moneyFormatter.format(unitMeasuredCost) : formatCurrencyFromNumber(unitMeasuredCost)}</td>
                {!contractWork && <td>{formatCurrencyFromNumber(unitEstimatedMargin)}</td>}
                <td>{lastPhaseName}</td>
                {!contractWork && <>
                <td>
                  {unit.externalReceivableId ? (
                    <span className={styles.badgeSuccess}>AR vinculada</span>
                  ) : (
                    <span className={styles.badgeMuted}>Pendente</span>
                  )}
                </td>
                </>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.tableHeaderRow}>
        <h2>Custo por etapa</h2>
        <span className={styles.badgeMuted}>{phaseRows.length} etapa(s)</span>
      </div>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Etapa</th>
              <th>Progresso</th>
              <th>Medições</th>
              <th>Custo aprovado</th>
              <th>Contas a pagar vinculadas</th>
            </tr>
          </thead>
          <tbody>
            {phaseRows.map(({ phase, phaseCost, measurementsCount, linkedPayables: phaseLinkedPayables }) => (
              <tr key={phase.id}>
                <td>
                  <strong>{phase.name}</strong>
                  <p className={styles.rowSecondaryText}>Sequência {phase.sequenceOrder}</p>
                </td>
                <td>{phase.progressPercent}%</td>
                <td>{measurementsCount}</td>
                <td>{formatCurrencyFromNumber(phaseCost)}</td>
                <td>{phaseLinkedPayables}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ProjectDetailHeader({ project, units, schedulePhases, unitError, canReadUnits }) {
  const unitList = units ?? []
  const soldUnits = unitList.filter((unit) => ["sold", "delivered"].includes(unit.status)).length
  const availableUnits = unitList.filter((unit) => unit.status === "available").length
  const portfolioTotal = unitList.reduce((total, unit) => total + Number(unit.salePrice ?? 0), 0)
  const soldTotal = unitList
    .filter((unit) => ["sold", "delivered"].includes(unit.status))
    .reduce((total, unit) => total + Number(unit.salePrice ?? 0), 0)

  const phases = schedulePhases ?? []
  const scheduleProgress = phases.length
    ? Math.round(
        phases.reduce((total, phase) => total + Number(phase.progressPercent ?? 0), 0) / phases.length,
      )
    : null
  const finishedPhases = phases.filter((phase) => phase.status === "completed").length

  const situation = projectSituation(project)
  const startLabel = formatDate(project.plannedStartDate || project.startDate)
  const endLabel = formatDate(project.expectedEndDate)
  const periodLabel =
    startLabel && endLabel
      ? `${startLabel} a ${endLabel}`
      : startLabel || endLabel || "Prazo não informado"
  const periodHint = startLabel && endLabel ? null : startLabel ? "sem fim previsto" : "sem data de início"

  return (
    <section className={styles.detailHeader}>
      <div className={styles.detailHeaderMain}>
        <div className={styles.detailTitleBlock}>
          <div className={styles.detailTitleRow}>
            <h2>{project.name}</h2>
            <span className={`${styles.statusPill} ${projectSituationClass(situation)}`}>
              {projectSituationLabel[situation] ?? situation}
            </span>
            {project.analyticCostCenterId ? null : (
              <span className={styles.badgeMuted} title="A obra ainda não tem centro de custo no ERP">
                Centro de custo pendente
              </span>
            )}
          </div>
          <p className={styles.textMuted}>{project.code}</p>
        </div>
      </div>
      <div className={styles.projectMetaGrid}>
        <DetailMetaItem label="Prazo" value={periodLabel} hint={periodHint} />
        {canReadUnits && (
          <DetailMetaItem
            label="Unidades"
            value={units ? unitList.length || "Nenhuma cadastrada" : unitError ? "Indisponível" : "—"}
            hint={project.developmentType === "CONTRACT_WORK" ? "Unidades do cliente" : unitList.length ? `${soldUnits} vendida(s) - ${availableUnits} disponível(is)` : null}
          />
        )}
        <DetailMetaItem
          label={project.developmentType === "CONTRACT_WORK" ? "Regime" : "Carteira"}
          value={project.developmentType === "CONTRACT_WORK" ? "Empreitada" : formatCurrencyFromNumber(portfolioTotal)}
          hint={project.developmentType === "CONTRACT_WORK" ? "Execução para cliente" : soldTotal > 0 ? `${formatCurrencyFromNumber(soldTotal)} já vendido` : "nada vendido ainda"}
        />
        {scheduleProgress !== null ? (
          <DetailMetaItem
            label="Cronograma"
            value={`${scheduleProgress}% físico informado`}
            hint={`${finishedPhases} de ${phases.length} etapa(s) finalizada(s)`}
          />
        ) : null}
      </div>

    </section>
  )
}

function DetailMetaItem({ label, value, hint = null }) {
  return (
    <div className={styles.detailMetaItem}>
      <span>{label}</span>
      <strong>{value || "-"}</strong>
      {hint ? <span className={styles.detailMetaHint}>{hint}</span> : null}
    </div>
  )
}

function ProjectList({
  projects, diary = null, showBuyerUnits = false, onOpenBuyerUnit, loading, error, onRetry, onOpenDetails, onEdit,
  onDelete,
}) {
  if (loading) {
    return (
      <div className={styles.recordList} aria-busy="true">
        <div className={styles.empty}>
          <RefreshCw className={styles.spinIcon} size={16} />
          Carregando obras...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.recordList}>
        <div className={styles.empty}>
          <span>{error}</span>
          <button type="button" className={styles.secondaryButton} onClick={onRetry}>
            <RefreshCw size={16} />
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  if (!projects.length) {
    return (
      <div className={styles.recordList}>
        <div className={styles.empty}>Nenhuma obra encontrada.</div>
      </div>
    )
  }

  return (
    <div className={styles.recordList}>
      <table className={styles.table} role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Código</th>
            <th role="columnheader" scope="col">Obra</th>
            {showBuyerUnits ? <th role="columnheader" scope="col">Unidades do comprador</th> : null}
            {diary && <th role="columnheader" scope="col">Diário</th>}
            <th role="columnheader" scope="col">Status</th>
            <th role="columnheader" scope="col" className={styles.recordActions}>Ações</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {projects.map((project) => {
            const situation = projectSituation(project)
            const projectStatusClass = projectSituationClass(situation)
            const responsibleNames = diary?.rows?.get(project.id)?.responsible_names ?? []
            return (
              <tr role="row" key={project.id}>
                <td role="cell" data-label="Código">{project.code}</td>
                <td role="cell" className={styles.recordTitle}>
                  <strong>{project.name}</strong>
                  <div className={styles.rowSecondaryText}>{project.cnpjSpe || "-"}</div>
                </td>
                {showBuyerUnits ? (
                  <td role="cell" className={styles.recordWide} data-label="Unidades do comprador">
                    <div className={styles.buyerUnitsList}>
                      {project.buyerUnits.map((unit) => (
                        <div key={unit.unitId}>
                          <div className={styles.buyerUnitRow}>
                            {onOpenBuyerUnit ? (
                              <button type="button" className={styles.buyerUnitLink}
                                title={`Abrir detalhes da unidade ${unit.code}`}
                                onClick={() => onOpenBuyerUnit(unit.unitId, project)}>
                                {unit.code}
                              </button>
                            ) : <strong>{unit.code}</strong>}
                            <span className={`${styles.buyerUnitStatus} ${styles[`status${unit.status}`] || ""}`}>
                              {unitStatusLabel[unit.status] ?? unit.status}
                            </span>
                            {unit.isSecondaryBuyer && <span className={styles.buyerUnitRole}>2º comprador</span>}
                          </div>
                          {unit.blockName && <div className={styles.rowSecondaryText}>Bloco: {unit.blockName}</div>}
                        </div>
                      ))}
                    </div>
                  </td>
                ) : null}
                {diary && <td role="cell" data-label="Diário">
                  {diaryDateLabel(diary, project.id, "Sem registro")}
                  {responsibleNames.length > 0 && <div className={styles.rowSecondaryText}>
                    Responsáveis: {responsibleNames.join(", ")}
                  </div>}
                </td>}
                <td role="cell" data-label="Status">
                  <span className={`${styles.statusPill} ${projectStatusClass}`}>
                    {projectSituationLabel[situation] ?? situation}
                  </span>
                </td>
                <td role="cell" className={styles.recordActions}>
                  <RowActionsMenu
                    actions={[
                      {
                        key: "details",
                        label: "Detalhes",
                        icon: Building2,
                        onSelect: () => onOpenDetails(project),
                      },
                      {
                        key: "edit",
                        label: "Editar",
                        icon: Pencil,
                        onSelect: () => onEdit(project),
                      },
                      {
                        key: "delete",
                        label: "Excluir",
                        icon: Trash2,
                        danger: true,
                        dividerBefore: true,
                        onSelect: () => onDelete(project),
                      },
                    ]}
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function BlocksList({ blocks, loading, error, onRetry, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className={styles.recordList} aria-busy="true">
        <div className={styles.empty}>
          <RefreshCw className={styles.spinIcon} size={16} />
          Carregando blocos...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.recordList}>
        <div className={styles.empty}>
          <span>{error}</span>
          <button type="button" className={styles.secondaryButton} onClick={onRetry}>
            <RefreshCw size={16} />
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  if (!blocks.length) {
    return (
      <div className={styles.recordList}>
        <div className={styles.empty}>Nenhum bloco cadastrado para a obra selecionada.</div>
      </div>
    )
  }

  return (
    <div className={styles.recordList}>
      <table className={styles.table} role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Código</th>
            <th role="columnheader" scope="col">Nome</th>
            <th role="columnheader" scope="col">Pavimentos</th>
            <th role="columnheader" scope="col">Status</th>
            <th role="columnheader" scope="col" className={styles.recordActions}>Ações</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {blocks.map((block) => (
            <tr role="row" key={block.id}>
              <td role="cell" data-label="Código">{block.code}</td>
              <td role="cell" className={styles.recordTitle}>{block.name}</td>
              <td role="cell" data-label="Pavimentos">{block.floorsCount ?? "-"}</td>
              <td role="cell" data-label="Status">
                <span className={`${styles.statusPill} ${styles[`status${block.status}`] || ""}`}>
                  {block.status === "active" ? "Ativo" : "Inativo"}
                </span>
              </td>
              <td role="cell" className={styles.recordActions}>
                <RowActionsMenu
                  actions={[
                    {
                      key: "edit",
                      label: "Editar",
                      icon: Pencil,
                      onSelect: () => onEdit(block),
                    },
                    {
                      key: "delete",
                      label: "Excluir",
                      icon: Trash2,
                      danger: true,
                      dividerBefore: true,
                      onSelect: () => onDelete(block),
                    },
                  ]}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function canSeeBankRepasses(bridge, project) {
  return project.developmentType === "INCORPORATION" && bridge.components?.Modal &&
    bridge.canRead?.("receivable") && bridge.canRead?.("construction_units") && bridge.canRead?.("construction_projects")
}

function UnitDetailPanel({
  bridge,
  contractWork,
  onDownloadSummary,
  downloadingSummary,
  onBack,
  unit,
  blocks,
  measurements,
  schedulePhases,
  activeTab,
  loadingMeasurements,
  measurementError,
  onTabChange,
  onEdit,
  onReserve,
  onRelease,
  onSale,
  onTerminate,
  onTransfer,
  onRequestConfirm,
  onUnitChanged,
  onCreateMeasurement,
  onRetryMeasurements,
  onEditMeasurement,
  onDeleteMeasurement,
  onApproveMeasurement,
  onSubmitMeasurement,
  onRejectMeasurement,
  paymentPlan,
  loadingPaymentPlan,
  paymentPlanError,
  onRetryPaymentPlan,
  onReverseInstallment,
  onPayInstallment,
  onDeleteInstallment,
  onDeleteInstallments,
  onDeleteAdjustment,
  onInstallmentReceipt,
  receiptBusyId,
  onCreateInstallment,
  onRebuildPlan,
  onCommissionReceipt,
  people,
  onEnsurePeople,
  onCreateCommission,
  onEditCommission,
  onSettleCommission,
  onReverseCommission,
  onDeleteCommission,
  onCreateAdjustment,
}) {
  const blockNameById = useMemo(() => {
    return Object.fromEntries(blocks.map((block) => [block.id, `${block.code} - ${block.name}`]))
  }, [blocks])
  const approvedMeasurements = measurements.filter((measurement) => ["approved", "paid"].includes(measurement.status))
  const measuredCost = approvedMeasurements.reduce(
    (total, measurement) => total + measurementCost(measurement, contractWork),
    0
  )
  const openMeasurements = measurements.filter(
    (measurement) => !measurementCancelled(measurement) && !["approved", "paid"].includes(measurement.status),
  ).length
  const linkedPayables = countLinkedPayables(approvedMeasurements)
  const estimatedMargin = Number(unit.salePrice ?? 0) - measuredCost
  const buyerName = (people ?? []).find((person) => person.id === unit.buyerPersonId)?.name?.trim() || "-"
  const canEditUnit = bridge?.canUpdate?.("construction_units") !== false
  const canReserve = canEditUnit && !contractWork && unit.status === "available"
  const canRelease = canEditUnit && unit.status === "reserved"
  const canSale = canEditUnit && !contractWork && (unit.status === "available" || unit.status === "reserved") && unit.analyticCostCenterId
  const canEditSale = canEditUnit && canEditUnitSale(unit)

  return (
    <div className={styles.integrationPanel}>
      <div className={`${styles.scopeHeader} ${styles.unitDetailHeader}`}>
        <div className={styles.scopeMeta}>
          <div className={styles.detailTitleRow}>
            <h2>{contractWork ? unit.code : buyerName}</h2>
            <span className={`${styles.statusPill} ${styles[`status${unit.status}`] || ""}`}>
              {contractWork ? "Unidade do cliente" : unitStatusLabel[unit.status] ?? unit.status}
            </span>
          </div>
        </div>
        <div className={`${styles.tableHeaderActions} ${styles.unitDetailActions}`}>
          <button type="button" className={styles.secondaryButton} onClick={onBack}>
            <ChevronLeft size={16} aria-hidden="true" />
            Voltar para unidades
          </button>
          {canEditUnit && <button type="button" className={styles.primaryButton} onClick={() => onEdit(unit)}>
            <Pencil size={16} />
            Editar unidade
          </button>}
          {canEditSale ? (
            <button type="button" className={styles.primaryButton} onClick={() => onSale(unit)}>
              <ShoppingCart size={16} />
              Editar venda
            </button>
          ) : null}
          {canReserve ? (
            <button type="button" className={styles.secondaryButton} onClick={() => onReserve(unit)}>
              <Clock size={16} />
              Reservar
            </button>
          ) : null}
          {canRelease ? (
            <button type="button" className={styles.secondaryButton} onClick={() => onRelease(unit)}>
              <Unlock size={16} />
              Liberar
            </button>
          ) : null}
          {canSale ? (
            <button type="button" className={styles.primaryButton} onClick={() => onSale(unit)}>
              <ShoppingCart size={16} />
              Vender
            </button>
          ) : null}
          {onTransfer && unit.status === "sold" ? (
            <button type="button" className={styles.unitTransferButton} onClick={() => onTransfer(unit)}>
              <RefreshCw size={16} aria-hidden="true" /> Trocar unidade
            </button>
          ) : null}
          {onTerminate && ["sold", "delivered", "terminated"].includes(unit.status) ? (
            <button
              type="button"
              className={styles.unitTerminationButton}
              onClick={() => onTerminate(unit)}
            >
              <CircleX size={16} />
              Distratar
            </button>
          ) : null}
        </div>
      </div>

      <div className={styles.detailMetaGrid}>
        <DetailMetaItem label="Bloco" value={unit.blockId ? blockNameById[unit.blockId] ?? unit.blockId : "-"} />
        <DetailMetaItem label="Centro unidade" value={unit.analyticCostCenterId ? "Vinculado" : "Pendente"} />
        {!contractWork && <>
        <DetailMetaItem label="Preço" value={formatMoney(unit.salePrice)} />
        <DetailMetaItem
          label="Contrato financeiro"
          value={
            unit.externalContractId
              ? translateErpStatus(erpContractStatusLabel, unit.externalContractStatus, "Vinculado")
              : "Não vinculado"
          }
        />
        </>}
      </div>

      <section className={styles.tabCard}>
        <nav className={`${styles.tabList} ${styles.unitTabList}`} aria-label="Abas da unidade">
          {unitDetailTabs.filter((tab) => (["delivery_term", "debt_confession"].includes(tab.id) ? bridge.canRead?.("contract") : tab.id !== "assistance" || bridge.canRead?.("construction_units"))).map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                type="button"
                ref={activeTab === tab.id ? revealActiveTab : undefined}
                className={`${styles.tabButton} ${activeTab === tab.id ? styles.tabButtonActive : ""}`}
                aria-current={activeTab === tab.id ? "true" : undefined}
                onClick={() => onTabChange(tab.id)}
              >
                <Icon size={16} aria-hidden="true" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </section>

      {activeTab === "assistance" ? <AssistancePanel key={unit.id} bridge={bridge} projectId={unit.projectId} unitId={unit.id} /> : null}
      {activeTab === "sales" ? (
        <UnitSalesHistory
          key={`${unit.id}-${unit.status}`}
          bridge={bridge}
          unit={unit}
          people={people}
          onEnsurePeople={onEnsurePeople}
          requestConfirm={onRequestConfirm}
          onChanged={onUnitChanged}
        />
      ) : null}
      {activeTab === "summary" ? (
        <div className={styles.integrationGrid}>
          <article className={styles.integrationCard}>
            <h3>Fração ideal</h3>
            <p className={styles.metricValue}>{unit.idealFraction == null ? "Não informada" : Number(unit.idealFraction).toFixed(10)}</p>
            <p className={styles.metricHint}>Data de entrega: {formatDate(unit.deliveryDate)}</p>
            <p className={styles.metricHint}>Data de distrato: {formatDate(unit.terminatedAt)}</p>
          </article>
          <article className={styles.integrationCard}>
            <h3>{contractWork ? "Medido bruto" : "Custo medido"}</h3>
            <p className={styles.metricValue}>{formatCurrencyFromNumber(measuredCost)}</p>
            <p className={styles.metricHint}>{linkedPayables} conta(s) a pagar vinculada(s)</p>
          </article>
          <article className={styles.integrationCard}>
            <h3>Medições abertas</h3>
            <p className={styles.metricValue}>{openMeasurements}</p>
            <p className={styles.metricHint}>{measurements.length} medição(oes) no total</p>
          </article>
        {!contractWork && <>
          <article className={styles.integrationCard}>
            <h3>Margem estimada</h3>
            <p className={styles.metricValue}>{formatCurrencyFromNumber(estimatedMargin)}</p>
            <p className={styles.metricHint}>preço menos custo aprovado</p>
          </article>
        </>}
        </div>
      ) : null}

      {activeTab === "summary" && unit.currentSaleId && unit.buyerPersonId
        && ["sold", "delivered"].includes(unit.status)
        && bridge.canRead?.("construction_units") && bridge.canRead?.("receivable") ? (
        <UnitFinancialSummary
          key={unit.currentSaleId}
          bridge={bridge}
          unit={unit}
          plan={paymentPlan}
          formatMoney={formatMoney}
          onViewInstallments={() => onTabChange("installments")}
          downloadAction={(
            <button
              type="button"
              className={`${styles.primaryButton} ${styles.unitSummaryDownloadButton}`}
              onClick={() => onDownloadSummary(unit)}
              disabled={downloadingSummary}
            >
              <FileText size={16} aria-hidden="true" />
              {downloadingSummary ? "Baixando resumo..." : "Baixar resumo da unidade"}
            </button>
          )}
        />
      ) : null}

      {activeTab === "measurements" ? (
        <>
          <div className={styles.tableHeaderRow}>
            <div>
              <h2>Medições da unidade</h2>
              <p className={styles.textMuted}>Confira o centro de custo no título. Uma conta da empreitada pode reunir várias unidades.</p>
            </div>
            {bridge.canCreate?.("construction_measurements") !== false && (
              <button type="button" className={styles.primaryButton} onClick={() => onCreateMeasurement(unit)}>
                <Plus size={16} aria-hidden="true" />
                Nova medição
              </button>
            )}
          </div>
          <MeasurementsList
            measurements={measurements}
            people={people}
            schedulePhases={schedulePhases}
            loading={loadingMeasurements}
            error={measurementError}
            emptyMessage="Nenhuma medição cadastrada para esta unidade."
            onRetry={onRetryMeasurements}
            onEdit={onEditMeasurement}
            onDelete={onDeleteMeasurement}
            onApprove={onApproveMeasurement}
            onSubmit={onSubmitMeasurement}
            onReject={onRejectMeasurement}
          />
        </>
      ) : null}

      {activeTab === "installments" ? (
        <UnitInstallmentsPanel
          unit={unit}
          plan={paymentPlan}
          loading={loadingPaymentPlan}
          error={paymentPlanError}
          onRetry={() => onRetryPaymentPlan(unit.id)}
          onReverseInstallment={onReverseInstallment}
          onPayInstallment={onPayInstallment}
          onDeleteInstallment={onDeleteInstallment}
          onDeleteInstallments={onDeleteInstallments}
          onCreateAdjustment={onCreateAdjustment}
          onDeleteAdjustment={onDeleteAdjustment}
          onInstallmentReceipt={onInstallmentReceipt}
          receiptBusyId={receiptBusyId}
          onCreateInstallment={onCreateInstallment}
          onRebuildPlan={onRebuildPlan}
        />
      ) : null}

      {activeTab === "commissions" ? (
        <UnitCommissionsPanel
          unit={unit}
          plan={paymentPlan}
          people={people}
          loading={loadingPaymentPlan}
          error={paymentPlanError}
          onRetry={() => onRetryPaymentPlan(unit.id)}
          onCreate={onCreateCommission}
          onEdit={onEditCommission}
          onSettle={onSettleCommission}
          canSettle={bridge?.canUpdate?.("construction_units")}
          canComplete={bridge?.canUpdate?.("construction_units") || bridge?.canRead?.("receipt")}
          onReverse={onReverseCommission}
          onDelete={onDeleteCommission}
          onReceipt={onCommissionReceipt}
          receiptBusyId={receiptBusyId}
        />
      ) : null}

      {["delivery_term", "debt_confession"].includes(activeTab) ? (
        <UnitTermPanel key={`${unit.id}-${activeTab}`} bridge={bridge} unit={unit} kind={activeTab} />
      ) : null}

      {activeTab === "contract" ? (
        <UnitContractPanel
          key={unit.id}
          bridge={bridge}
          unit={unit}
          plan={paymentPlan}
          loading={loadingPaymentPlan}
          error={paymentPlanError}
          onRetry={() => onRetryPaymentPlan(unit.id)}
        />
      ) : null}
    </div>
  )
}

// A composicao vive na aba Resumo: ela descreve a venda, nao as parcelas, e
// ocupava metade da tela de Parcelas empurrando o contas a receber para baixo.
export function UnitInstallmentsPanel({
  unit,
  plan,
  loading,
  error,
  onRetry,
  onReverseInstallment,
  onPayInstallment,
  onDeleteInstallment,
  onDeleteInstallments,
  onCreateAdjustment,
  onDeleteAdjustment,
  onInstallmentReceipt,
  receiptBusyId,
  onCreateInstallment,
  onRebuildPlan,
}) {
  const bridge = useBridge()
  const bankSlips = useUnitBankSlips(bridge, unit.id)
  const bankSlipOperations = useUnitBankSlipOperations(bridge, unit.id, onRetry)
  const [batchAction, setBatchAction] = useState("GENERATE")
  const [deletionSelected, setDeletionSelected] = useState(new Map())
  useEffect(() => { setDeletionSelected(new Map()) }, [plan, unit.id])
  const [allBankSlipsOpen, setAllBankSlipsOpen] = useState(false)
  useEffect(() => {
    setAllBankSlipsOpen(false)
    setBatchAction("GENERATE")
  }, [unit.id, bridge?.companyContext?.companyId])
  const changeBatchAction = (value) => {
    setDeletionSelected(new Map())
    bankSlips.clearSelection()
    bankSlipOperations.clearSelection()
    setBatchAction(value)
  }
  const canUpdate = Boolean(bridge?.canUpdate?.("construction_units"))
  const canDelete = Boolean(bridge?.canDelete?.("construction_units") && bridge?.canDelete?.("receivable"))
  const canDeletePaid = Boolean(canDelete && canUpdate && bridge?.canUpdate?.("receivable")
    && bridge?.canSpecial?.("receivable_paid_installment_delete")
    && bridge?.previewFinancialDeletionBatch && bridge?.executeFinancialDeletionBatch)
  useEffect(() => { setDeletionSelected(new Map()) }, [canDeletePaid])
  const deletionReason = (row) => installmentDeletionReason(row, { canDeletePaid })
  const canOffsetCredit = Boolean(bridge?.canUpdate?.("customer_credit") && bridge?.canUpdate?.("receivable"))
  const [buyerCredit, setBuyerCredit] = useState(null)
  useEffect(() => {
    let active = true
    setBuyerCredit(null)
    if (!canUpdate || !canOffsetCredit || !unit.buyerPersonId) return undefined
    listConstructionUnitBuyerCredits({ bridge, unitId: unit.id })
      .then((data) => {
        if (active) setBuyerCredit({ unitId: unit.id, buyerId: unit.buyerPersonId, amount: Number(data.open_total) })
      })
      .catch((error) => { if (active) bridge?.feedback?.error?.(error.message ?? "Não foi possível consultar o saldo credor.") })
    return () => { active = false }
  }, [bridge, unit.id, unit.buyerPersonId, canUpdate, canOffsetCredit, plan])
  const creditAvailable = buyerCredit?.unitId === unit.id && buyerCredit?.buyerId === unit.buyerPersonId
    && buyerCredit.amount > 0
  const [dueDateRow, setDueDateRow] = useState(null)
  const [offsetRow, setOffsetRow] = useState(null)
  const [observationRow, setObservationRow] = useState(null)
  const [editingObservation, setEditingObservation] = useState(false)
  const [observation, setObservation] = useState("")
  const [savingObservation, setSavingObservation] = useState(false)
  const openObservation = (row, editing = false) => {
    setObservationRow(row)
    setObservation(row.observation ?? "")
    setEditingObservation(editing)
  }
  const saveObservation = async (event) => {
    event.preventDefault()
    if (!observationRow || observationEditHint(observationRow, canUpdate)) return
    setSavingObservation(true)
    try {
      await updateConstructionUnitInstallment({
        bridge, unitId: unit.id, installmentNumber: observationRow.installmentNumber,
        receivableId: observationRow.receivableId, changes: { observation },
      })
      setObservationRow(null)
      await onRetry()
      bridge?.feedback?.success?.("Observação da parcela atualizada.")
    } catch (requestError) {
      bridge?.feedback?.error?.(requestError?.message ?? "Não foi possível salvar a observação.")
    } finally {
      setSavingObservation(false)
    }
  }
  const canEditSale = unit.status === "sold" && Boolean(unit.analyticCostCenterId)

  if (loading) {
    return (
      <div className={styles.empty} aria-busy="true">
        <RefreshCw className={styles.spinIcon} size={16} />
        Carregando composição e parcelas...
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.empty}>
        <span>{error}</span>
        <button type="button" className={styles.secondaryButton} onClick={onRetry}>
          <RefreshCw size={16} />
          Tentar novamente
        </button>
      </div>
    )
  }

  const composition = plan ?? {}
  const paymentPlan = composition.paymentPlan ?? {}
  const documentations = composition.documentations ?? []
  const installments = paymentPlan.installments ?? []
  const canCreateAdjustment = canCreateUnitCharge(unit, bridge?.canCreate?.("construction_units"))
  const rows = buildInstallmentRows(paymentPlan)
  const hasBankSlips = rows.some((row) => row.bankSlips?.length)
  const hasOpenInstallments = installments.some((row) => ["OPEN", "OVERDUE"].includes(row.status)
    && installmentOutstanding(row) > 0)
  const eligibleForGeneration = rows.filter((row) => !bankSlipGenerationReason(row))
  const selectedForGeneration = eligibleForGeneration.filter((row) => bankSlipOperations.selected.has(row.id))
  const rowsToGenerate = selectedForGeneration.length ? selectedForGeneration : eligibleForGeneration
  const deletionMode = canDelete && (batchAction === "DELETE" || !bankSlips.allowed
    || (!bankSlipOperations.canCreate && !hasBankSlips))
  const generationMode = !deletionMode && bankSlipSelectionMode(batchAction, bankSlipOperations.canCreate, hasBankSlips) === "GENERATE"
  const deletionSelection = {
    selected: deletionSelected, busy: false,
    entries: (items) => items.filter((row) => !deletionReason(row)).map((row) => [row.id, row]),
    selectPage: (entries) => setDeletionSelected((current) => toggleSelectionPage(current, entries)),
    toggle: (row) => setDeletionSelected((current) => toggleSelectionPage(current, [[row.id, row]])),
  }
  const selection = deletionMode ? deletionSelection : generationMode ? bankSlipOperations : bankSlips
  const selectionId = (row) => deletionMode || generationMode ? row.id : row.bankSlips?.[0]?.id
  const selectionReason = (row) => deletionMode ? deletionReason(row)
    : generationMode ? bankSlipGenerationReason(row) : row.bankSlips?.length ? "" : "Esta parcela não possui boleto para imprimir."
  const selectionPurpose = deletionMode ? "excluir parcela" : generationMode ? "gerar boleto" : "imprimir boleto"
  const selectionEntries = selection.entries(rows)

  return (
    <div className={styles.integrationPanel}>
      <div className={styles.integrationGrid}>
        <article className={styles.integrationCard}>
          <h3>Preço de venda</h3>
          <p className={styles.metricValue}>{formatMoney(composition.salePrice ?? unit.salePrice)}</p>
          <p className={styles.metricHint}>
            {composition.discountAmount > 0 ? `desconto de ${formatMoney(composition.discountAmount)}` : "sem desconto"}
          </p>
        </article>
        <article className={styles.integrationCard}>
          <h3>Previsão de repasse</h3>
          <p className={styles.metricValue}>{formatMoney(composition.settlementTotal)}</p>
          <p className={styles.metricHint}>subsídio, FGTS e financiamento - não geram parcela</p>
        </article>
        <article className={styles.integrationCard}>
          <h3>Documentação</h3>
          <p className={styles.metricValue}>{formatMoney(composition.documentationTotal)}</p>
          <p className={styles.metricHint}>
            {documentations.length
              ? `${documentations.length} item(ns), diluída no saldo`
              : "sem documentação"}
          </p>
        </article>
        <article className={styles.integrationCard}>
          <h3>Cobrado em parcelas</h3>
          <p className={styles.metricValue}>{formatMoney(composition.installmentTotal)}</p>
          <p className={styles.metricHint}>{installments.length} parcela(s) no contas a receber</p>
        </article>
        <article className={styles.integrationCard}>
          <h3>Sinal do corretor</h3>
          <p className={styles.metricValue}>{formatMoney(composition.commissionTotal)}</p>
          <p className={styles.metricHint}>
            {Number(composition.commissionOffset ?? 0) > 0
              ? `${formatMoney(composition.commissionOffset)} já abatido do saldo`
              : "pago direto ao corretor, fora do contas a receber"}
          </p>
        </article>
        <article className={styles.integrationCard}>
          <h3>Em aberto</h3>
          <p className={styles.metricValue}>{formatMoney(paymentPlan.openTotal)}</p>
          <p className={styles.metricHint}>
            {paymentPlan.overdueCount ? `${paymentPlan.overdueCount} vencida(s)` : "nenhuma vencida"}
            {paymentPlan.paidTotal ? ` - ${formatMoney(paymentPlan.paidTotal)} pago` : ""}
          </p>
        </article>
      </div>

      <div className={styles.card}>
        <div className={installmentStyles.header}>
          <div className={installmentStyles.heading}>
            <strong>Contas a receber da unidade</strong>
            <InfoTip floating label="Sobre contas a receber da unidade">
              <span><strong>Parcela</strong> é o parcelamento da venda e <strong>Aditivo</strong> é a cobrança
                extra de quando o financiamento sai abaixo do previsto. Cada tipo tem a sua própria numeração,
                e o aditivo é um documento separado no contas a receber - editar a venda não mexe nele.</span>
              {(bankSlips.allowed || canDelete) && <span>
                {deletionMode ? (canDeletePaid
                  ? "Selecione parcelas abertas ou com recebimentos. As pagas exigem conferência prévia, cancelamento dos recibos e estornos contábeis; as demais mantêm a confirmação de baixa dos boletos."
                  : "Selecione parcelas em aberto e sem recebimentos para excluir. Parcelas pagas exigem autorização especial. Havendo boleto, a exclusão depende da baixa confirmada pelo banco.")
                  : generationMode ? "Selecione parcelas em aberto e sem boleto ativo para gerar boletos. Sem seleção, Gerar boletos considera todas as parcelas elegíveis da unidade."
                  : "Selecione parcelas com boleto para imprimir. A impressão não gera novas cobranças."}
              </span>}
            </InfoTip>
          </div>
          <div className={installmentStyles.toolbar}>
            <div className={installmentStyles.managementActions}>
            {canEditSale ? (
              <button type="button" className={`${installmentStyles.actionButton} ${installmentStyles.rebuildAction}`}
                disabled={!hasOpenInstallments}
                title={hasOpenInstallments ? undefined : "Não há parcelas da venda em aberto para refazer o plano."}
                onClick={() => onRebuildPlan(unit)}>
                <ShoppingCart size={16} />
                Refazer plano de pagamento
              </button>
            ) : null}
            {bankSlips.allowed && bankSlipOperations.canCreate && <button type="button"
              className={`${installmentStyles.actionButton} ${installmentStyles.slipAction}`}
              disabled={!eligibleForGeneration.length || bankSlipOperations.busy || bankSlips.busy}
              title={eligibleForGeneration.length ? undefined : "Não há parcelas elegíveis para gerar boletos."}
              onClick={() => bankSlipOperations.setIssueRows(rowsToGenerate)}>
              Gerar boletos ({rowsToGenerate.length})
            </button>}
            {bankSlips.allowed && <button type="button"
              className={`${installmentStyles.actionButton} ${installmentStyles.viewAction}`}
              disabled={!hasBankSlips}
              title={hasBankSlips ? undefined : "Esta unidade ainda não possui boletos."}
              onClick={() => {
                bankSlips.setHistory(null); bankSlips.setFailed([]); setAllBankSlipsOpen(true)
              }}>Ver boletos</button>}
            {canCreateAdjustment ? (
              <span>
                <button
                  type="button"
                  className={`${installmentStyles.actionButton} ${installmentStyles.adjustmentAction}`}
                  disabled={!canCreateAdjustment}
                  onClick={onCreateAdjustment}
                >
                  <Plus size={16} />
                  Incluir aditivo
                </button>
              </span>
            ) : null}
            {paymentPlan.receivableId && canCreateAdjustment ? (
              <span>
                <button
                  type="button"
                  className={`${installmentStyles.actionButton} ${installmentStyles.installmentAction}`}
                  disabled={!canCreateAdjustment}
                  onClick={() => onCreateInstallment({ receivableId: null, installments })}
                >
                  <Plus size={16} />
                  Incluir parcela
                </button>
              </span>
            ) : null}
            {canDelete && <button type="button"
              className={`${styles.secondaryButton} ${styles.dangerButton}`}
              disabled={!deletionMode || !deletionSelected.size}
              title={deletionMode ? undefined : "Escolha Excluir parcelas em Ação em lote e selecione as parcelas."}
              onClick={() => onDeleteInstallments([...deletionSelected.values()])}>
              <Trash2 size={16} aria-hidden="true" /> Excluir selecionadas ({deletionSelected.size})
            </button>}
            </div>
            {((bankSlips.allowed && hasBankSlips) || canDelete) && <div className={installmentStyles.batchActions}>
              {(hasBankSlips || canDelete) && <label className={installmentStyles.field}>Ação em lote
                <select value={deletionMode ? "DELETE" : generationMode ? "GENERATE" : "PRINT"}
                  disabled={bankSlips.busy || bankSlipOperations.busy}
                  onChange={(event) => changeBatchAction(event.target.value)}>
                  {bankSlips.allowed && hasBankSlips && <option value="PRINT">Imprimir boletos existentes</option>}
                  {bankSlips.allowed && bankSlipOperations.canCreate && <option value="GENERATE">Gerar boletos</option>}
                  {canDelete && <option value="DELETE">Excluir parcelas</option>}
                </select>
              </label>}
              {!deletionMode && !generationMode && hasBankSlips && <label className={installmentStyles.field}>
                Formato de impressão
                <select value={bankSlips.printLayout} disabled={bankSlips.busy}
                  onChange={(event) => bankSlips.setPrintLayout(event.target.value)}>
                  <option value="FULL_PAGE">Boleto completo - um por página</option>
                  <option value="CARNET">Carnê - três por folha A4</option>
                </select>
              </label>}
              {!deletionMode && !generationMode && hasBankSlips && <button type="button" className={`${installmentStyles.actionButton} ${installmentStyles.slipAction}`}
                disabled={!bankSlips.selected.size || bankSlips.busy}
                onClick={bankSlips.requestPrint}>
                {bankSlips.printLayout === "CARNET" ? "Imprimir carnê" : "Imprimir boletos"} ({bankSlips.selected.size})
              </button>
              }
            </div>}
          </div>
        </div>
        {paymentPlan.erpUnavailableReason ? (
          <p className={styles.metricHint}>
            Não foi possível consultar o ERP agora: {paymentPlan.erpUnavailableReason}
          </p>
        ) : null}

        {rows.length ? (
          <div className={styles.tableWrapper}>
            <table className={`${styles.table} ${installmentStyles.table}`}>
              <thead>
                <tr>
                  {(bankSlips.allowed || canDelete) ? <th className={installmentStyles.selectionCell}>
                    <SelectPageCheckbox ids={selectionEntries.map(([id]) => id)} selected={selection.selected}
                      disabled={selection.busy}
                      label={deletionMode ? "Selecionar todas as parcelas elegíveis para exclusão" : generationMode ? "Selecionar todas as parcelas sem boleto"
                        : "Selecionar todas as parcelas com boleto"}
                      onToggle={() => selection.selectPage(selectionEntries)} />
                  </th> : null}
                  {INSTALLMENT_COLUMNS.filter((column) => bankSlips.allowed || column !== "Boleto").map((column) => (
                    <th key={column} className={column === "Ações" ? installmentStyles.actionsCell : undefined}>
                      {column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className={(bankSlips.allowed || canDelete)
                    && selection.selected.has(selectionId(row))
                    ? installmentStyles.selectedRow : undefined}>
                    {(bankSlips.allowed || canDelete) ? <td className={installmentStyles.selectionCell}>
                      <input type="checkbox"
                        checked={selection.selected.has(selectionId(row))}
                        disabled={Boolean(selectionReason(row))
                          || selection.busy
                          || (!selection.selected.has(selectionId(row))
                            && selection.selected.size >= 200)}
                        title={selectionReason(row) || `Selecionar para ${selectionPurpose}`}
                        aria-label={`Selecionar parcela ${row.installmentNumber}/${row.totalInstallments} para ${
                          selectionPurpose}`}
                        onChange={() => selection.toggle(row)} />
                    </td> : null}
                    <td>
                      <span className={row.adjustment ? styles.badgeInfo : styles.badgeMuted}>{row.typeLabel}</span>
                      {row.typeHint ? (
                        <div className={styles.rowSecondaryText}>{row.typeHint}</div>
                      ) : null}
                    </td>
                    <td>
                      <strong>
                        {row.installmentNumber}/{row.totalInstallments}
                      </strong>
                      {hasObservation(row) ? (
                        <button type="button" className={styles.iconButton}
                          title={`Ver observação da parcela ${row.installmentNumber}/${row.totalInstallments}`}
                          aria-label={`Ver observação da parcela ${row.installmentNumber}/${row.totalInstallments}`}
                          onClick={() => openObservation(row)}>
                          <MessageSquareText size={16} aria-hidden="true" />
                        </button>
                      ) : null}
                    </td>
                    <td>{formatDate(row.dueDate)}</td>
                    <td>{Number(row.paidAmount) > 0 && installmentOutstanding(row) > 0 ? (
                      <div className={styles.partialInstallmentAmount}>
                        <span className={styles.rowSecondaryText}>Original {formatMoney(row.amount)}</span>
                        <strong>Saldo {formatMoney(installmentOutstanding(row))}</strong>
                        <span className={styles.partialPaymentLabel}>Recebida parcialmente</span>
                      </div>
                    ) : formatMoney(row.amount)}</td>
                    {bankSlips.allowed ? <td>
                      {row.bankSlips?.length ? <>
                        <strong>{row.bankSlips[0].our_number}</strong>
                        <div className={styles.rowSecondaryText}>{bankSlipStatusLabel[row.bankSlips[0].status]}
                          {row.bankSlips.length > 1 ? ` · +${row.bankSlips.length - 1} anteriores` : ""}</div>
                      </> : "-"}
                    </td> : null}
                    <td>
                      {row.paymentDate ? formatDate(row.paymentDate) : "-"}
                      <div className={styles.rowSecondaryText}>
                        {row.paidAmount ? formatMoney(row.paidAmount) : ""}
                      </div>
                    </td>
                    <td className={installmentStyles.actionsCell}>
                      <RowActionsMenu
                        busy={receiptBusyId === row.id || bankSlips.busyId === row.bankSlips?.[0]?.id}
                        busyLabel={receiptBusyId === row.id ? "Recibo..." : "Boleto..."}
                        actions={buildInstallmentActions({
                          installment: row,
                          generationReason: bankSlipGenerationReason(row),
                          onGenerateBankSlip: bankSlipOperations.canCreate
                            ? () => bankSlipOperations.setIssueRows([row]) : null,
                          onCancelBankSlip: bankSlipOperations.canUpdate && cancelableBankSlip(row)
                            ? () => bankSlipOperations.setCancelSlip(cancelableBankSlip(row)) : null,
                          onReconcileBankSlip: bankSlipOperations.canUpdate && reconcilableBankSlip(row)
                            ? () => bankSlipOperations.operate(reconcilableBankSlip(row), "reconcile") : null,
                          onRetryBankSlip: bankSlipOperations.canCreate && retryableBankSlip(row)
                            ? () => bankSlipOperations.operate(retryableBankSlip(row), "retry") : null,
                          onDownloadBankSlip: bankSlips.allowed && row.bankSlips?.length
                            ? () => bankSlips.requestDownload(row.bankSlips[0]) : null,
                          onViewBankSlips: bankSlips.allowed && row.bankSlips?.length
                            ? () => bankSlips.setHistory(row) : null,
                          onEditObservation: (item) => openObservation(item, true),
                          onOffsetCredit: canUpdate && canOffsetCredit && unit.buyerPersonId ? setOffsetRow : null,
                          creditAvailable,
                          canUpdate,
                          canDelete,
                          icons: { FileText, CheckCircle, Trash2, RotateCcw, Pencil },
                          adjustment: row.adjustment,
                          onReverseInstallment,
                          onPayInstallment,
                          onChangeDueDate: setDueDateRow,
                          onDeleteInstallment,
                          onDeletePaidInstallment: canDelete && canUpdate
                            && bridge?.canUpdate?.("receivable")
                            && bridge?.canSpecial?.("receivable_paid_installment_delete")
                            && bridge?.openFinancialDeletion
                            ? (item) => bridge.openFinancialDeletion({ kind: "receivable", titleId: item.receivableId,
                              number: item.installmentNumber, onDone: onRetry }) : null,
                          onDeleteAdjustment,
                          onInstallmentReceipt,
                          receiptBusy: receiptBusyId === row.id,
                        })}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.metricHint}>
            {unit.externalReceivableId
              ? "O recebível existe no ERP mas não retornou parcelas."
              : unit.currentSaleId
                ? "Venda confirmada sem parcelas nesta unidade. Confira a entrada e as previsões de repasse antes de incluir uma cobrança."
                : "Sem venda ativa. As parcelas aparecem após confirmar uma venda com valor a cobrar."}
          </p>
        )}
      </div>
      {bankSlipOperations.batch && <section className={styles.card} aria-label="Lote de boletos">
        <p>Lote: {bankSlipOperations.batch.items.filter((item) => item.status === "OK").length}
          /{bankSlipOperations.batch.items.length} boletos gerados.</p>
        <table className={styles.table}>
          <thead><tr><th>Parcela</th><th>Pagador</th><th>Situação</th><th>Motivo</th></tr></thead><tbody>
            {bankSlipOperations.batch.items.map((item) => <tr key={item.id}>
              <td>{item.installment_number}/{item.total_installments}</td>
              <td>{item.payer_name}</td>
              <td>{BANK_SLIP_BATCH_STATUS_LABELS[item.status]}</td>
              <td>{item.last_error || "-"}</td></tr>)}</tbody></table>
        {bankSlipOperations.canCreate
          && bankSlipOperations.batch.items.some((item) => ["FAILED", "UNCERTAIN"].includes(item.status))
          && <button type="button" className={styles.secondaryButton} onClick={bankSlipOperations.retryBatch}>
            Tentar novamente as falhas</button>}
      </section>}
      {allBankSlipsOpen && <UnitBankSlipsDialog key={unit.id} state={bankSlips} unitId={unit.id}
        onClose={() => { setAllBankSlipsOpen(false); bankSlips.setWarning(false); bankSlips.setFailed([]) }} />}
      <UnitBankSlipOperationDialogs state={bankSlipOperations} />
      {!allBankSlipsOpen && <UnitBankSlipDialogs state={bankSlips} />}
      {dueDateRow && <InstallmentDueDateDialog key={dueDateRow.id} bridge={bridge} unitId={unit.id}
        installment={dueDateRow} onClose={() => setDueDateRow(null)} onSaved={onRetry} />}
      {offsetRow ? (
        <CreditOffsetModal
          bridge={bridge}
          unit={unit}
          installment={offsetRow}
          onClose={() => setOffsetRow(null)}
          onDone={async () => {
            setOffsetRow(null)
            await onRetry?.()
          }}
        />
      ) : null}
      {observationRow ? (
        <InstallmentObservationModal row={observationRow} editing={editingObservation}
          observation={observation} onChange={setObservation} saving={savingObservation}
          hint={observationEditHint(observationRow, canUpdate)}
          onClose={() => { if (!savingObservation) setObservationRow(null) }}
          onEdit={() => setEditingObservation(true)} onSubmit={saveObservation} />
      ) : null}
    </div>
  )
}

function CreateInstallmentModal({ unit, form, onClose, onChange, onSubmit, loading }) {
  const isAdjustment = Boolean(form.receivableId)

  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label="Incluir parcela"
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>Incluir parcela{unit ? ` - unidade ${unit.code}` : ""}</h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        <form className={styles.modalBody} onSubmit={onSubmit}>
          <p className={styles.metricHint}>
            A numeração segue a partir do número informado, e um número que já existe na série é
            recusado. Informe o valor de cada parcela para lançar uma cobrança adicional, inclusive acima
            do saldo atual. O total do título será atualizado; o preço da venda permanece igual.
          </p>
          {!isAdjustment ? (
            <p className={styles.metricHint}>
              Esta parcela entra na série da <strong>venda</strong> - editar a venda depois refaz as
              parcelas em aberto e ela é reescrita junto. O que precisa sobreviver a isso é aditivo.
            </p>
          ) : null}
          <div className={styles.formGrid}>
            <label className={styles.filterControl}>
              <span>Número da parcela*</span>
              <input
                type="number"
                min="1"
                value={form.startingNumber}
                onChange={(event) => onChange("startingNumber", event.target.value)}
                required
              />
            </label>
            <label className={styles.filterControl}>
              <span>Repetir</span>
              <input
                type="number"
                min="1"
                max="60"
                value={form.count}
                onChange={(event) => onChange("count", event.target.value)}
              />
              <small className={styles.fieldHint}>
                gera uma parcela por mês, numerando a partir do número informado
              </small>
            </label>
            <label className={styles.filterControl}>
              <span>Primeiro vencimento*</span>
              <input
                type="date"
                value={form.firstDueDate}
                onChange={(event) => onChange("firstDueDate", event.target.value)}
                required
              />
            </label>
            <label className={styles.filterControl}>
              <span>Valor de cada parcela</span>
              <input
                type="text"
                inputMode="decimal"
                value={form.amount}
                onChange={(event) => onChange("amount", formatCurrencyInput(event.target.value))}
                placeholder="0,00"
              />
              <small className={styles.fieldHint}>em branco divide o saldo ainda não parcelado do título</small>
            </label>
          </div>

          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={styles.primaryButton} disabled={loading}>
              {loading ? "Incluindo..." : "Incluir parcela"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

// Refazer o plano e a unica intencao que o modal de venda nao atende mais: la a
// composicao e somente leitura, para que corrigir um dado cadastral nao mexa em
// parcela sem querer. Quem quer mexer declara isso aqui.
function RebuildSalePlanModal({ unit, form, composition, onClose, onChange, onSubmit, loading }) {
  // O formulario guarda o RESTANTE a parcelar, nao o total da entrada: quem
  // abre esta tela quer saber o que ainda vai ser cobrado. O total volta a ser
  // montado no submit.
  const remainingAmount = parseCurrencyFormValue(form.downPaymentAmount)
  const remainingInstallments = Math.max(Number(form.downPaymentInstallments || 1), 1)
  const paidTotal = Number(composition.paidTotal ?? 0)
  const paidCount = Number(composition.paidCount ?? 0)
  const hasPaidInstallments = paidCount > 0
  const downPaymentAmount = remainingAmount + paidTotal
  const balance = Math.max(Number(composition.balance ?? 0) - downPaymentAmount, 0)
  const remainingInstallmentAmount =
    remainingInstallments > 0 ? remainingAmount / remainingInstallments : 0
  // O backend descarta as posicoes ja quitadas do plano, entao as parcelas
  // novas comecam tantos meses depois da data informada quantas forem as pagas.
  const firstNewDueDate = hasPaidInstallments
    ? addMonthsToIsoDate(form.downPaymentDueDate, paidCount)
    : form.downPaymentDueDate

  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label="Refazer plano de pagamento"
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>Refazer plano de pagamento{unit ? ` - unidade ${unit.code}` : ""}</h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        <form className={styles.modalBody} onSubmit={onSubmit}>
          <p className={styles.metricHint}>
            As parcelas <strong>em aberto</strong> são apagadas e recriadas com o que você definir aqui. As
            parcelas já pagas são preservadas e só o saldo restante é redistribuído. Vencimentos ajustados à
            mão numa parcela em aberto são perdidos.
          </p>
          <p className={styles.metricHint}>
            O restante da venda - comprador, preço, desconto, documentação e liberações do banco - fica como
            está. Para alterar esses, use <strong>Editar venda</strong>.
          </p>
          {hasPaidInstallments ? (
            <p className={styles.metricHint}>
              Já pagas: <strong>{paidCount} parcela(s)</strong> somando{" "}
              <strong>{formatMoney(paidTotal)}</strong>. Elas não são alteradas, e o valor a parcelar fica
              travado: depois do primeiro pagamento a venda virou histórico, e cobrar a mais é{" "}
              <strong>aditivo</strong> ou <strong>sinal</strong>.
            </p>
          ) : null}
          <div className={styles.formGrid}>
            <label className={styles.filterControl}>
              <span>{hasPaidInstallments ? "A parcelar - restante" : "Entrada - valor total"}</span>
              {hasPaidInstallments ? (
                <>
                  <strong className={styles.installmentPreview}>{formatMoney(remainingAmount)}</strong>
                  <span className={styles.rowSecondaryText}>
                    entrada de {formatMoney(downPaymentAmount)} - {formatMoney(paidTotal)} já pagos
                  </span>
                </>
              ) : (
                <input
                  type="text"
                  inputMode="decimal"
                  value={form.downPaymentAmount}
                  onChange={(event) => onChange("downPaymentAmount", formatCurrencyInput(event.target.value))}
                  placeholder="0,00"
                />
              )}
            </label>
            <label className={styles.filterControl}>
              <span>{hasPaidInstallments ? "Parcelas do restante" : "Parcelas da entrada"}</span>
              <input
                type="number"
                min="1"
                max="120"
                value={form.downPaymentInstallments}
                onChange={(event) => onChange("downPaymentInstallments", event.target.value)}
              />
            </label>
            <label className={styles.filterControl}>
              <span>1º vencimento da entrada</span>
              <input
                type="date"
                value={form.downPaymentDueDate}
                onChange={(event) => onChange("downPaymentDueDate", event.target.value)}
              />
              {hasPaidInstallments ? (
                <span className={styles.rowSecondaryText}>
                  as parcelas novas começam em {formatDate(firstNewDueDate)}
                </span>
              ) : null}
            </label>
            <div className={styles.filterControl}>
              <span>Fica</span>
              <strong className={styles.installmentPreview}>
                {remainingAmount <= 0
                  ? "-"
                  : `${remainingInstallments} x ${formatMoney(remainingInstallmentAmount)}`}
              </strong>
            </div>
          </div>
          <div className={styles.formGrid}>
            <div className={styles.filterControl}>
              <span>Saldo devedor</span>
              <strong className={styles.installmentPreview}>{formatMoney(balance)}</strong>
              <span className={styles.rowSecondaryText}>
                preço + documentação - desconto - entrada - liberações do banco
              </span>
            </div>
            <div className={styles.filterControl}>
              <span>Como é cobrado</span>
              <strong className={styles.installmentPreview}>
                {balance > 0 ? "sinal ou aditivo" : "-"}
              </strong>
              <span className={styles.rowSecondaryText}>
                o saldo não vira parcela: lance o sinal ou um aditivo quando for cobrá-lo
              </span>
            </div>
          </div>
          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={styles.primaryButton} disabled={loading}>
              {loading ? "Refazendo..." : "Refazer plano"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function PayInstallmentModal({
  bridge,
  installment,
  form,
  paymentMethods,
  bankAccounts,
  onClose,
  onChange,
  onLineChange,
  onAddLine,
  onRemoveLine,
  onSaveData,
  onRenegotiate,
  onSubmit,
  loading,
}) {
  const CashRegisterSelector = bridge?.components?.CashRegisterCombobox ?? CashRegisterPicker
  const { posted, due, missing, closes, withoutCharges } = installmentClosing(installment, form)
  const negotiationValid = !form.newDueDate
    || (form.newDueDate !== installment.dueDate && form.renegotiationReason.trim().length >= 3)
  const everyLineIsFilled = form.lines.every(
    (line) =>
      line.paymentMethod
      && parseCurrencyToNumber(line.amount) > 0
      && (line.paymentMethod !== "CASH" || line.cashRegisterId),
  )
  const canReceive = Boolean(bridge?.canUpdate?.("construction_units") && bridge?.canUpdate?.("receivable"))
  const locked = Boolean(installment?.hasIssuedReceipt) || !canReceive
  const existingPayments = installment?.payments ?? []
  const dataLocked = locked || existingPayments.some((payment) => payment.settlementId)
  const hasDataChanges = form.documentNumber !== (installment?.documentNumber ?? "")
    || form.observation !== (installment?.observation ?? "")
  const labelOfMethod = (value) =>
    paymentMethods.find((option) => option.value === value)?.label ?? value ?? ""

  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label="Baixar parcela"
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>
            Baixar parcela {installment?.installmentNumber}/{installment?.totalInstallments}
          </h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        <form className={styles.modalBody} onSubmit={onSubmit}>
          <div className={styles.installmentBalanceHeader}>
            <span>Vencimento atual: <strong>{formatDate(installment?.dueDate)}</strong></span>
            {Number(installment?.paidAmount) > 0 && installmentOutstanding(installment) > 0
              && <strong className={styles.partialPaymentLabel}>Recebida parcialmente</strong>}
          </div>
          <dl className={styles.installmentBalanceSummary}>
            <div><dt>Valor original da parcela</dt><dd>{formatMoney(installment?.amount)}</dd></div>
            <div><dt>Principal abatido</dt><dd>{formatMoney(installment?.paidAmount || 0)}</dd></div>
            <div><dt>Total recebido</dt><dd>{formatMoney(existingPayments.reduce(
              (sum, payment) => sum + Number(payment.netAmount ?? payment.amount ?? 0), 0,
            ))}</dd></div>
            <div className={styles.pendingBalance}><dt>Saldo pendente</dt>
              <dd>{formatMoney(installmentOutstanding(installment))}</dd>
            </div>
          </dl>

          {existingPayments.length ? (
            <div className={styles.formGrid}>
              <p className={`${styles.metricHint} ${styles.spanTwoColumns}`}>
                Já lançado nesta parcela:{" "}
                {existingPayments
                  .map(
                    (payment) =>
                      `${labelOfMethod(payment.paymentMethod)} `
                      + `${formatMoney(payment.netAmount ?? payment.amount)}`
                      + (payment.paidAt ? ` em ${formatDate(payment.paidAt)}` : ""),
                  )
                  .join(" + ")}
                .
              </p>
            </div>
          ) : null}

          {locked ? (
            <p className={styles.metricHint}>
              {canReceive ? "A parcela está bloqueada para alteração, estorno e exclusão porque tem recibo definitivo."
                : "Seu perfil precisa de permissão para alterar Unidades de Obra e Contas a Receber."}
            </p>
          ) : (
            <>
              {form.lines.map((line) => (
                <div className={styles.formGrid} key={line.key}>
                  <label className={styles.filterControl}>
                    <span>Forma de recebimento*</span>
                    <select
                      value={line.paymentMethod}
                      onChange={(event) => onLineChange(line.key, "paymentMethod", event.target.value)}
                      required
                    >
                      <option value="">Selecione</option>
                      {paymentMethods.filter((option) => option.credit_only !== "true").map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.filterControl}>
                    <span>Valor recebido*</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={line.amount}
                      onChange={(event) =>
                        onLineChange(line.key, "amount", formatCurrencyInput(event.target.value))
                      }
                      placeholder="0,00"
                      required
                    />
                  </label>
                  <label className={styles.filterControl}>
                    <span>Data</span>
                    <input
                      type="date"
                      value={line.paidAt}
                      onChange={(event) => onLineChange(line.key, "paidAt", event.target.value)}
                    />
                  </label>
                  <label className={styles.filterControl}>
                    <span>Nº do documento</span>
                    <input
                      type="text"
                      maxLength={100}
                      value={line.documentNumber}
                      onChange={(event) => onLineChange(line.key, "documentNumber", event.target.value)}
                    />
                  </label>
                  <label className={styles.filterControl}>
                    <span>{line.paymentMethod === "CASH" ? "Caixa físico *" : "Conta bancária"}</span>
                    {line.paymentMethod === "CASH" ? (
                      <CashRegisterSelector
                        bridge={bridge}
                        token={bridge?.token}
                        companyId={bridge?.companyContext?.companyId}
                        value={line.cashRegisterId}
                        onChange={(id) => onLineChange(line.key, "cashRegisterId", id)}
                      />
                    ) : (
                      <select
                        value={line.companyBankAccountId}
                        onChange={(event) =>
                          onLineChange(line.key, "companyBankAccountId", event.target.value)
                        }
                      >
                        <option value="">Herdar da parcela</option>
                        {bankAccounts.map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                  <div className={styles.filterControl}>
                    <span>&nbsp;</span>
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={() => onRemoveLine(line.key)}
                      disabled={form.lines.length === 1}
                    >
                      Remover forma
                    </button>
                  </div>
                </div>
              ))}

              <button type="button" className={styles.primaryButton} onClick={onAddLine}>
                <Plus size={16} />
                Incluir forma de recebimento
              </button>

              <div className={styles.formGrid}>
                <label className={styles.filterControl}>
                  <span>Juros</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    disabled={withoutCharges}
                    value={withoutCharges ? "" : form.interest}
                    onChange={(event) => onChange("interest", formatCurrencyInput(event.target.value))}
                    placeholder="0,00"
                  />
                </label>
                <label className={styles.filterControl}>
                  <span>Multa</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    disabled={withoutCharges}
                    value={withoutCharges ? "" : form.fine}
                    onChange={(event) => onChange("fine", formatCurrencyInput(event.target.value))}
                    placeholder="0,00"
                  />
                </label>
                <label className={styles.filterControl}>
                  <span>Desconto</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={form.discount}
                    onChange={(event) => onChange("discount", formatCurrencyInput(event.target.value))}
                    placeholder="0,00"
                  />
                </label>
                <label className={styles.filterControl}>
                  <span>Nº do documento da parcela</span>
                  <input
                    type="text"
                    maxLength={100}
                    disabled={dataLocked}
                    value={form.documentNumber}
                    onChange={(event) => onChange("documentNumber", event.target.value)}
                  />
                </label>
                <label className={`${styles.filterControl} ${styles.spanTwoColumns}`}>
                  <span>Observação</span>
                  <textarea
                    className={styles.textarea}
                    disabled={dataLocked}
                    value={form.observation}
                    onChange={(event) => onChange("observation", event.target.value)}
                  />
                </label>
              </div>

              <div className={styles.formGrid}>
                <label className={styles.filterControl}>
                  <span>Novo vencimento do saldo (opcional)
                    <InfoTip floating label="Sobre o vencimento negociado">
                      Preencha somente se combinou outra data com o cliente para pagar o restante.
                      Exemplo: de uma parcela de R$ 500, recebeu R$ 300 e negociou os R$ 200 para outra data.
                      Exige motivo e mantém os recibos anteriores. Sem negociação, deixe em branco.
                    </InfoTip>
                  </span>
                  <input type="date" value={form.newDueDate} disabled={loading}
                    onChange={(event) => onChange("newDueDate", event.target.value)} />
                </label>
                {form.newDueDate && <label className={styles.filterControl}>
                  <span>Motivo da renegociação *</span>
                  <input value={form.renegotiationReason} maxLength={1000} disabled={loading}
                    onChange={(event) => onChange("renegotiationReason", event.target.value)} />
                </label>}
              </div>
              <p className={styles.metricHint}>
                Combinou outra data com o cliente para pagar o restante? Informe acima.
                Se o prazo continua o mesmo, deixe em branco. Os recibos anteriores são preservados.
              </p>
              {withoutCharges && <p className={styles.metricHint}>
                Este recebimento e o saldo posterior não têm juros ou multa.</p>}
              <p className={styles.metricHint}>
                Para registrar o dinheiro informado, use Registrar recebimento parcial ou Baixar parcela.
                Salvar documento e observação altera somente esses dois campos.
              </p>
              {form.lines.length > 0 && !everyLineIsFilled && <p className={styles.metricHint}>
                Preencha a forma e um valor maior que zero em cada linha,
                ou use Remover forma na linha que não será usada.
                Para Dinheiro, selecione também o Caixa físico.
              </p>}
              <dl className={styles.installmentClosingSummary} data-testid="installment-closing">
                <div><dt>Receber agora</dt><dd>{formatMoney(posted)}</dd></div>
                <div><dt>Total a receber</dt><dd>{formatMoney(due)}</dd></div>
                <div className={styles.pendingBalance}>
                  <dt>{missing < -0.005 ? "Valor excedente" : "Saldo após este recebimento"}</dt>
                  <dd>{formatMoney(Math.abs(missing))}</dd>
                </div>
              </dl>
            </>
          )}

          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={onSaveData}
              disabled={loading || dataLocked || !hasDataChanges}
              title="Salva somente o número do documento e a observação. Para registrar valores, use os botões de recebimento."
            >
              Salvar documento e observação
            </button>
            {form.newDueDate && <button type="button" className={styles.secondaryButton}
              disabled={loading || locked || !negotiationValid} onClick={onRenegotiate}>Alterar vencimento</button>}
            <button type="submit" name="paymentMode" value="partial" className={styles.secondaryButton}
              disabled={loading || locked || posted <= 0 || missing <= 0.005
                || posted >= installmentOutstanding(installment) - parseCurrencyToNumber(form.discount) - 0.005
                || !everyLineIsFilled || !form.lines.length || !negotiationValid}>
              Registrar recebimento parcial
            </button>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={loading || locked || !closes || !everyLineIsFilled
                || !form.lines.length || !negotiationValid || Boolean(form.newDueDate)}
              title={closes ? undefined : "A soma das formas precisa fechar o valor a receber."}
            >
              {loading ? "Baixando..." : "Baixar parcela"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function ConfirmModal({ bridge, title, message, confirmLabel, cancelLabel = "Cancelar", danger, onCancel, onConfirm, loading }) {
  const ConfirmDialog = bridge?.components?.ConfirmDialog
  if (ConfirmDialog) {
    return (
      <ConfirmDialog
        isOpen
        title={title}
        message={message}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        variant={danger ? "danger" : "default"}
        loading={loading}
        onCancel={() => { if (!loading) onCancel() }}
        onConfirm={onConfirm}
      />
    )
  }
  return (
    <div className={`${styles.modalOverlay} ${styles.confirmOverlay}`} role="presentation" onClick={onCancel}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>{title}</h3>
          <button type="button" className={styles.closeButton} onClick={onCancel} disabled={loading}>
            Fechar
          </button>
        </header>
        <div className={styles.modalBody}>
          <p className={styles.metricHint}>{message}</p>
          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onCancel} disabled={loading}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className={
                danger ? `${styles.secondaryButton} ${styles.dangerButton}` : styles.primaryButton
              }
              onClick={onConfirm}
              disabled={loading}
            >
              {loading ? "Processando..." : confirmLabel}
            </button>
          </footer>
        </div>
      </section>
    </div>
  )
}

function DeleteAdjustmentModal({ adjustment, reason, onClose, onChange, onSubmit, loading }) {
  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label="Excluir aditivo"
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>Excluir aditivo</h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        <form className={styles.modalBody} onSubmit={onSubmit}>
          <p className={styles.metricHint}>
            {adjustment?.description || "Aditivo da venda"} - {formatMoney(adjustment?.totalAmount)} em{" "}
            {adjustment?.installments?.length ?? 0} parcela(s). Todas as parcelas são canceladas e os
            lançamentos contábeis desfeitos. A justificativa fica na trilha de auditoria do ERP.
          </p>
          <label className={styles.filterControl}>
            <span>Justificativa*</span>
            <textarea
              className={styles.textarea}
              value={reason}
              onChange={(event) => onChange(event.target.value)}
              required
            />
          </label>

          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={styles.primaryButton} disabled={loading || !reason.trim()}>
              {loading ? "Excluindo..." : "Excluir aditivo"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function UnitCommissionsPanel({
  unit,
  plan,
  people,
  loading,
  error,
  onRetry,
  onCreate,
  onEdit,
  onSettle,
  canSettle,
  canComplete,
  onReverse,
  onDelete,
  onReceipt,
  receiptBusyId,
}) {
  if (loading) {
    return (
      <div className={styles.empty} aria-busy="true">
        <RefreshCw className={styles.spinIcon} size={16} />
        Carregando sinal da unidade...
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.empty}>
        <span>{error}</span>
        <button type="button" className={styles.secondaryButton} onClick={onRetry}>
          <RefreshCw size={16} />
          Tentar novamente
        </button>
      </div>
    )
  }

  const composition = plan ?? {}
  const commissions = composition.commissions ?? []
  const rows = [
    ...commissions,
    ...(composition.historicalCommissions ?? []).map((commission) => ({ ...commission, historical: true })),
  ]
  const personNameById = Object.fromEntries((people ?? []).map((person) => [person.id, person.name]))
  const chargeDisabledReason = getChargeDisabledReason(plan)

  return (
    <div className={styles.integrationPanel}>
      <div className={styles.integrationGrid}>
        <article className={styles.integrationCard}>
          <h3>Sinal lançado</h3>
          <p className={styles.metricValue}>{formatMoney(composition.commissionTotal)}</p>
          <p className={styles.metricHint}>{commissions.length} lançamento(s)</p>
        </article>
        <article className={styles.integrationCard}>
          <h3>Sinal pago ao corretor</h3>
          <p className={styles.metricValue}>{formatMoney(composition.commissionPaidTotal)}</p>
          <p className={styles.metricHint}>o dinheiro não passa pelo caixa da construtora</p>
        </article>
        <article className={styles.integrationCard}>
          <h3>Abatido do saldo</h3>
          <p className={styles.metricValue}>{formatMoney(composition.commissionOffset)}</p>
          <p className={styles.metricHint}>só o sinal pago que compõe a venda</p>
        </article>
      </div>

      <div className={styles.card}>
        <div className={styles.tableHeaderRow}>
          <div>
            <strong>Sinal (comissão do corretor)</strong>
            <p className={styles.metricHint}>
              O sinal é pago pelo comprador direto ao corretor, então não passa pelo caixa da
              construtora e não vira conta a receber. Ele <strong>sempre compõe o valor da venda</strong>:
              ao ser lançado, reduz o saldo sem cobrança. Depois de pago, reduz o saldo devedor.
            </p>
            {chargeDisabledReason && <p className={styles.metricHint}>{chargeDisabledReason}</p>}
          </div>
          <span title={chargeDisabledReason}>
            <button
              type="button"
              className={styles.primaryButton}
              disabled={Boolean(chargeDisabledReason)}
              onClick={onCreate}
            >
              <Plus size={16} />
              Incluir sinal
            </button>
          </span>
        </div>
        {rows.length ? (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Parcela</th>
                  <th>Favorecido</th>
                  <th>Vencimento</th>
                  <th>Valor</th>
                  <th>Pagamento</th>
                  <th aria-label="Ações" />
                </tr>
              </thead>
              <tbody>
                {rows.map((commission) => (
                  <tr key={commission.id}>
                    <td>
                      <strong>{commission.sequenceNumber}</strong>
                      {commission.historical ? <div className={styles.rowSecondaryText}>Venda anterior</div> : null}
                    </td>
                    <td>
                      {personNameById[commission.beneficiaryPersonId] ?? commission.beneficiaryPersonId}
                      {commission.documentNumber ? (
                        <div className={styles.rowSecondaryText}>{commission.documentNumber}</div>
                      ) : null}
                    </td>
                    <td>{formatDate(commission.dueDate)}</td>
                    <td>{formatMoney(commission.amount)}</td>
                    <td>
                      {commission.paymentDate ? (
                        formatDate(commission.paymentDate)
                      ) : (
                        <span className={`${styles.statusPill} ${styles[`status${commission.status}`] || ""}`}>
                          {commissionStatusLabel(commission.status)}
                        </span>
                      )}
                    </td>
                    <td className={styles.actionsCell}>
                      <RowActionsMenu
                        busy={receiptBusyId === commission.id}
                        busyLabel="Recibo..."
                        actions={[
                          ...(onEdit && !commission.historical ? [{
                            key: "edit",
                            label: "Editar sinal",
                            icon: Pencil,
                            onSelect: () => onEdit(commission),
                          }] : []),
                          ...(onReceipt ? [{
                            key: "receipt",
                            label: "Baixar recibo",
                            icon: FileText,
                            disabled: !commission.paymentDate || !commission.paymentMethod || Boolean(receiptBusyId),
                            title: !commission.paymentDate
                              ? "Baixe o sinal antes de emitir o recibo."
                              : !commission.paymentMethod ? "Informe a forma de recebimento antes de emitir o recibo." : undefined,
                            onSelect: () => onReceipt(commission),
                          }] : []),
                          ...(!commission.paymentMethod && (commission.paymentDate ? canComplete : canSettle) ? [{
                            key: "settle",
                            label: commission.paymentDate ? "Informar forma de recebimento" : "Baixar sinal",
                            icon: CheckCircle,
                            onSelect: () => onSettle(commission),
                          }] : []),
                          ...(onReverse && commission.paymentDate && !commission.historical ? [{
                            key: "reverse",
                            label: "Estornar baixa",
                            icon: RotateCcw,
                            onSelect: () => onReverse(commission),
                          }] : []),
                          ...(!commission.historical ? [{
                            key: "delete",
                            label: "Excluir",
                            icon: Trash2,
                            danger: true,
                            onSelect: () => onDelete(commission),
                          }] : []),
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.metricHint}>
            {unit.status === "sold"
              ? "Nenhum sinal lançado para esta unidade."
              : "Nenhum sinal lançado - o sinal pode ser lançado antes mesmo da venda."}
          </p>
        )}
      </div>
    </div>
  )
}

function CommissionSettlementDialog({ bridge, commission, saving, onClose, onSave }) {
  const formId = useId()
  const [date, setDate] = useState(() => commission.paymentDate ?? brazilTodayISO())
  const [method, setMethod] = useState("")
  const [methods, setMethods] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const title = commission.paymentDate ? "Informar forma de recebimento" : "Baixar sinal"

  useEffect(() => {
    let active = true
    listErpPaymentMethods({ bridge })
      .then((options) => {
        if (active) setMethods(options.filter((option) => !option.settlement_only && !option.credit_only))
      })
      .catch((error) => {
        if (!active) return
        setMethods([])
        bridge?.feedback?.error?.(error.message ?? "Não foi possível carregar as formas de recebimento.")
      })
    return () => { active = false }
  }, [bridge, attempt])

  const footer = (
    <div className={styles.dialogActions}>
      <button type="button" className={styles.secondaryButton} disabled={saving} onClick={onClose}>Cancelar</button>
      <button type="submit" form={formId} className={styles.primaryButton} disabled={saving || !date || !method}>
        {saving ? "Salvando..." : "Confirmar"}
      </button>
    </div>
  )
  return (
    <UnitBankSlipDialogFrame bridge={bridge} title={title} onClose={saving ? undefined : onClose} footer={footer} dialogMaxWidth={560}>
      <form id={formId} className={styles.formGrid} onSubmit={(event) => {
        event.preventDefault()
        if (!saving && date && method) onSave(date, method)
      }}>
        <label className={styles.filterControl}>
          <span>Data do pagamento *</span>
          <input type="date" value={date} readOnly={Boolean(commission.paymentDate)} required disabled={saving}
            max={commission.paymentDate ? undefined : brazilTodayISO()} onChange={(event) => setDate(event.target.value)} />
        </label>
        <label className={styles.filterControl}>
          <span>Forma de recebimento *</span>
          <select value={method} required disabled={saving || !methods?.length} onChange={(event) => setMethod(event.target.value)}>
            <option value="">{methods === null ? "Carregando..." : "Selecione"}</option>
            {methods?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        {methods?.length === 0 ? (
          <button type="button" className={styles.secondaryButton} onClick={() => {
            setMethods(null)
            setAttempt((value) => value + 1)
          }}>Tentar carregar as formas novamente</button>
        ) : null}
      </form>
    </UnitBankSlipDialogFrame>
  )
}

function CommissionModal({
  unit,
  commissionForm,
  editingCommission,
  people,
  personLookupError,
  onClose,
  onChange,
  onSubmit,
  loading,
}) {
  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label={editingCommission ? "Editar sinal" : "Incluir sinal"}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>{editingCommission ? "Editar sinal" : "Incluir sinal"}{unit ? ` - unidade ${unit.code}` : ""}</h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        <form className={styles.modalBody} onSubmit={onSubmit}>
          <div className={styles.formGrid}>
            <PersonPicker
              label="Corretor favorecido*"
              value={commissionForm.beneficiaryPersonId}
              disabled={loading || Boolean(editingCommission?.paymentDate)}
              onChange={(value) => onChange("beneficiaryPersonId", value)}
              knownPeople={people}
              required
              businessRole="broker"
              error={personLookupError}
              emptyLabel="Buscar corretor pelo nome"
            />
            <label className={styles.filterControl}>
              <span>Valor da parcela*</span>
              <input
                type="text"
                inputMode="decimal"
                value={commissionForm.amount}
                onChange={(event) => onChange("amount", formatCurrencyInput(event.target.value))}
                placeholder="0,00"
                required
              />
            </label>
            <label className={styles.filterControl}>
              <span>{editingCommission ? "Vencimento*" : "Primeiro vencimento*"}</span>
              <input
                type="date"
                value={commissionForm.dueDate}
                onChange={(event) => onChange("dueDate", event.target.value)}
                required
              />
            </label>
            {editingCommission ? null : <label className={styles.filterControl}>
              <span>Repetir</span>
              <input
                type="number"
                min="1"
                max="120"
                value={commissionForm.installments}
                onChange={(event) => onChange("installments", event.target.value)}
              />
              <small className={styles.fieldHint}>gera uma parcela por mês a partir do vencimento</small>
            </label>}
            <label className={styles.filterControl}>
              <span>Documento</span>
              <input
                type="text"
                value={commissionForm.documentNumber}
                onChange={(event) => onChange("documentNumber", event.target.value)}
              />
            </label>
            <label className={`${styles.filterControl} ${styles.spanTwoColumns}`}>
              <span>Observação</span>
              <textarea
                className={styles.textarea}
                value={commissionForm.notes}
                onChange={(event) => onChange("notes", event.target.value)}
              />
            </label>
          </div>

          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={styles.primaryButton} disabled={loading}>
              {loading ? "Salvando..." : editingCommission ? "Salvar alterações" : "Incluir sinal"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function AdjustmentModal({ unit, adjustmentForm, onClose, onChange, onSubmit, loading }) {
  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label="Incluir aditivo"
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>Incluir aditivo{unit ? ` - unidade ${unit.code}` : ""}</h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        <form className={styles.modalBody} onSubmit={onSubmit}>
          <p className={styles.metricHint}>
            O aditivo é a cobrança extra de quando o financiamento sai abaixo do previsto. Ele vira um
            documento próprio no contas a receber, com numeração separada - editar a venda depois não
            mexe nele.
          </p>
          <div className={styles.formGrid}>
            <label className={styles.filterControl}>
              <span>Valor total*</span>
              <input
                type="text"
                inputMode="decimal"
                value={adjustmentForm.amount}
                onChange={(event) => onChange("amount", formatCurrencyInput(event.target.value))}
                placeholder="0,00"
                required
              />
            </label>
            <label className={styles.filterControl}>
              <span>Parcelas*</span>
              <input
                type="number"
                min="1"
                max="120"
                value={adjustmentForm.installments}
                onChange={(event) => onChange("installments", event.target.value)}
                required
              />
            </label>
            <label className={styles.filterControl}>
              <span>Primeiro vencimento*</span>
              <input
                type="date"
                value={adjustmentForm.firstDueDate}
                onChange={(event) => onChange("firstDueDate", event.target.value)}
                required
              />
            </label>
            <label className={`${styles.filterControl} ${styles.spanTwoColumns}`}>
              <span>Motivo</span>
              <input
                type="text"
                value={adjustmentForm.reason}
                onChange={(event) => onChange("reason", event.target.value)}
                placeholder="Financiamento aprovado abaixo do previsto"
              />
            </label>
          </div>

          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={styles.primaryButton} disabled={loading}>
              {loading ? "Incluindo..." : "Incluir aditivo"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

// `busy` existe porque o menu FECHA ao clicar (`setIsOpen(false)` antes do
// `onSelect`). Desabilitar o item nao aparece para ninguem: a essa altura ele
// ja saiu da tela. Quem precisa mostrar que algo esta em curso e o botao da
// linha, que continua visivel -- foi o que faltou em "Gerar recibo", uma acao
// que fala com o servidor, gera PDF e leva segundos parecendo que nada
// aconteceu.
function RowActionsMenu({ label = "Ações", actions, busy = false, busyLabel = "Aguarde..." }) {
  const [isOpen, setIsOpen] = useState(false)
  const [menuPosition, setMenuPosition] = useState(null)
  const wrapperRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const visibleActions = actions.filter((action) => action.visible !== false)

  const attachMenu = useCallback((node) => {
    menuRef.current = node
    if (!node) return
    const firstItem = node.querySelector('[role="menuitem"]:not(:disabled)') ?? node
    firstItem.focus({ preventScroll: true })
  }, [])

  const closeAndRestoreFocus = () => {
    setIsOpen(false)
    triggerRef.current?.focus({ preventScroll: true })
  }

  const handleMenuKeyDown = (event) => {
    if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") {
        event.preventDefault()
        event.stopPropagation()
      }
      closeAndRestoreFocus()
      return
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return

    event.preventDefault()
    const items = [...event.currentTarget.querySelectorAll('[role="menuitem"]:not(:disabled)')]
    if (!items.length) return
    const current = items.indexOf(document.activeElement)
    const step = event.key === "ArrowDown" ? 1 : -1
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
      : (current + step + items.length) % items.length
    items[next]?.focus()
  }

  const updateMenuPosition = useCallback(() => {
    if (!wrapperRef.current) {
      return
    }

    const triggerRect = wrapperRef.current.getBoundingClientRect()
    const estimatedHeight = visibleActions.length * 44 + 16
    const above = Math.max(0, triggerRect.top - 14)
    const below = Math.max(0, window.innerHeight - triggerRect.bottom - 14)
    const opensUpwards = estimatedHeight > below && above > below
    const maxHeight = opensUpwards ? above : below
    const width = Math.min(240, window.innerWidth - 16)
    setMenuPosition({
      ...(opensUpwards ? { bottom: window.innerHeight - triggerRect.top + 6 } : { top: triggerRect.bottom + 6 }),
      right: Math.min(Math.max(window.innerWidth - triggerRect.right, 8), window.innerWidth - width - 8),
      maxHeight,
      width,
    })
  }, [visibleActions.length])

  useEffect(() => {
    if (busy && isOpen) {
      setIsOpen(false)
    }
  }, [busy, isOpen])

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }

    updateMenuPosition()

    const handleClickOutside = (event) => {
      if (!wrapperRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleScroll = (event) => {
      if (event.target instanceof Node && menuRef.current?.contains(event.target)) return
      const anchor = wrapperRef.current?.getBoundingClientRect()
      if (!anchor || anchor.bottom <= 0 || anchor.top >= window.innerHeight
          || anchor.right <= 0 || anchor.left >= window.innerWidth) {
        setIsOpen(false)
        return
      }
      updateMenuPosition()
    }

    document.addEventListener("mousedown", handleClickOutside)
    window.addEventListener("resize", updateMenuPosition)
    window.addEventListener("scroll", handleScroll, true)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      window.removeEventListener("resize", updateMenuPosition)
      window.removeEventListener("scroll", handleScroll, true)
    }
  }, [isOpen, updateMenuPosition])

  if (!visibleActions.length) {
    return <span className={styles.badgeMuted}>-</span>
  }

  const triggerClassName = isOpen
    ? `${styles.actionsTrigger} ${styles.actionsTriggerOpen}`
    : styles.actionsTrigger
  const chevronClassName = isOpen
    ? `${styles.actionsChevron} ${styles.actionsChevronOpen}`
    : styles.actionsChevron

  return (
    <div className={styles.actionsDropdownWrapper} ref={wrapperRef}>
      <button
        type="button"
        ref={triggerRef}
        className={triggerClassName}
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        disabled={busy}
        aria-busy={busy || undefined}
      >
        {busy ? (
          <>
            <RefreshCw size={14} className={styles.spinIcon} />
            {busyLabel}
          </>
        ) : (
          <>
            {label}
            <ChevronDown size={14} className={chevronClassName} aria-hidden="true" />
          </>
        )}
      </button>

      {isOpen && menuPosition ? createPortal(
        <div
          className={styles.actionsDropdown}
          ref={attachMenu}
          role="menu"
          aria-label={label}
          tabIndex={-1}
          onKeyDown={handleMenuKeyDown}
          style={menuPosition}
        >
          {visibleActions.flatMap((action, index) => {
            const ActionIcon = action.icon
            const itemClassName = action.danger
              ? `${styles.actionsDropdownItem} ${styles.actionsDropdownItemDanger}`
              : styles.actionsDropdownItem
            const renderedAction = (
              <button
                key={action.key}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={itemClassName}
                onClick={() => {
                  closeAndRestoreFocus()
                  action.onSelect()
                }}
                disabled={action.disabled}
                title={action.title}
              >
                {ActionIcon ? <ActionIcon size={16} aria-hidden="true" /> : null}
                <span>{action.label}</span>
              </button>
            )

            if (action.dividerBefore && index > 0) {
              return [
                <div key={`${action.key}-divider`} className={styles.actionsDropdownDivider} />,
                renderedAction,
              ]
            }

            return [renderedAction]
          })}
        </div>,
        document.body,
      ) : null}
    </div>
  )
}

function UnitsList({
  contractWork,
  units,
  emptyMessage = "Nenhuma unidade cadastrada para a obra selecionada.",
  blocks,
  loading,
  error,
  onRetry,
  onOpenDetails,
  onEdit,
  onDelete,
  onReserve,
  onRelease,
  onSale,
  canEditUnit,
  canDeleteUnit,
  onTerminate,
}) {
  const blockNameById = useMemo(() => {
    return Object.fromEntries(blocks.map((block) => [block.id, `${block.code} - ${block.name}`]))
  }, [blocks])

  if (loading) {
    return (
      <div className={styles.recordList} aria-busy="true">
        <div className={styles.empty}>
          <RefreshCw className={styles.spinIcon} size={16} />
          Carregando unidades...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.recordList}>
        <div className={styles.empty}>
          <span>{error}</span>
          <button type="button" className={styles.secondaryButton} onClick={onRetry}>
            <RefreshCw size={16} />
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  if (!units.length) {
    return (
      <div className={styles.recordList}>
        <div className={styles.empty}>{emptyMessage}</div>
      </div>
    )
  }

  return (
    <div className={styles.recordList}>
      <table className={styles.table} role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Descrição</th>
            <th role="columnheader" scope="col">Bloco</th>
            <th role="columnheader" scope="col">Status</th>
            {!contractWork && <th role="columnheader" scope="col">Preço</th>}
            <th role="columnheader" scope="col" className={styles.recordActions}>Ações</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {units.map((unit) => {
            const canReserve = canEditUnit && !contractWork && unit.status === "available"
            const canRelease = canEditUnit && unit.status === "reserved"
            const canSale = canEditUnit && !contractWork && (unit.status === "available" || unit.status === "reserved") && unit.analyticCostCenterId
            const canEditSale = canEditUnit && canEditUnitSale(unit)

            return (
              <tr role="row" key={unit.id}>
                <td role="cell" className={styles.recordTitle}>
                  <strong>{unit.description || unit.code}</strong>
                  <div className={styles.rowSecondaryText}>{unit.code}</div>
                </td>
                <td role="cell" className={styles.recordWide} data-label="Bloco">{unit.blockId ? blockNameById[unit.blockId] ?? unit.blockId : "-"}</td>
                <td role="cell" data-label="Status">
                  <span className={`${styles.statusPill} ${styles[`status${unit.status}`] || ""}`}>
                    {contractWork && unit.status === "available" ? "Unidade do cliente" : unitStatusLabel[unit.status] ?? unit.status}
                  </span>
                </td>
                {!contractWork && <td role="cell" data-label="Preço">{formatMoney(unit.salePrice)}</td>}
                <td role="cell" className={styles.recordActions}>
                  <RowActionsMenu
                    actions={[
                      {
                        key: "details",
                        label: "Detalhes",
                        icon: Home,
                        onSelect: () => onOpenDetails(unit),
                      },
                      {
                        key: "edit",
                        label: "Editar",
                        icon: Pencil,
                        visible: canEditUnit,
                        onSelect: () => onEdit(unit),
                      },
                      {
                        key: "reserve",
                        label: "Reservar",
                        icon: Clock,
                        visible: canReserve,
                        dividerBefore: true,
                        onSelect: () => onReserve(unit),
                      },
                      {
                        key: "release",
                        label: "Liberar reserva",
                        icon: Unlock,
                        visible: canRelease,
                        dividerBefore: true,
                        onSelect: () => onRelease(unit),
                      },
                      {
                        key: "sale",
                        label: canEditSale ? "Editar venda" : "Confirmar venda",
                        icon: ShoppingCart,
                        visible: canSale || canEditSale,
                        dividerBefore: !canReserve && !canRelease,
                        onSelect: () => onSale(unit),
                      },
                      {
                        key: "terminate",
                        label: "Distratar",
                        icon: CircleX,
                        danger: true,
                        visible: Boolean(onTerminate) && ["sold", "delivered", "terminated"].includes(unit.status),
                        dividerBefore: true,
                        onSelect: () => onTerminate(unit),
                      },
                      {
                        key: "delete",
                        label: "Excluir",
                        icon: Trash2,
                        danger: true,
                        dividerBefore: true,
                        visible: canDeleteUnit,
                        onSelect: () => onDelete(unit),
                      },
                    ]}
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ScheduleList({
  phases, measurements, budgetControl, loading, error, onRetry, onEdit, onDelete, today, measuredByPhase, diary = null,
  onOpenDiary = null,
}) {
  if (loading) {
    return (
      <div className={styles.recordList} aria-busy="true">
        <div className={styles.empty}>
          <RefreshCw className={styles.spinIcon} size={16} />
          Carregando cronograma...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.recordList}>
        <div className={styles.empty}>
          <span>{error}</span>
          <button type="button" className={styles.secondaryButton} onClick={onRetry}>
            <RefreshCw size={16} />
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  if (!phases.length) {
    return (
      <div className={styles.recordList}>
        <div className={styles.empty}>Nenhuma fase cadastrada para a obra selecionada.</div>
      </div>
    )
  }

  return (
    <div className={styles.recordList}>
      <table className={styles.table} role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Ordem</th>
            <th role="columnheader" scope="col">Fase</th>
            <th role="columnheader" scope="col">Status</th>
            <th role="columnheader" scope="col">Início previsto</th>
            <th role="columnheader" scope="col">Fim previsto</th>
            {measuredByPhase && <th role="columnheader" scope="col">Prazo</th>}
            <th role="columnheader" scope="col">Físico informado</th>
            <th role="columnheader" scope="col" className={styles.progressScope}>Empreitada <InfoTip floating label="Execução da empreitada">A execução pondera as quantidades aprovadas pelos preços contratados. Itens concluídos atingiram a quantidade contratada. O avanço físico da obra é conferido pela engenharia.</InfoTip></th>
            {measuredByPhase && <th role="columnheader" scope="col">Boletim do cliente</th>}
            {diary && <th role="columnheader" scope="col">Diário</th>}
            {(onEdit || onDelete) && <th role="columnheader" scope="col" className={styles.recordActions}>Ações</th>}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {phases.map((phase) => {
            const financial = budgetControl?.phases?.find((entry) => entry.phase_id === phase.id)
            const posted = measurements.filter((row) => row.schedulePhaseId === phase.id && row.subcontractId && ["approved", "paid"].includes(row.status))
            const measuredUnits = new Set(posted.map((row) => row.unitId).filter(Boolean)).size
            const measured = measuredByPhase?.get(phase.id)
            const valuePercent = measured && Number(measured.contracted) > 0
              ? (100 * Number(measured.accumulated) / Number(measured.contracted)).toLocaleString("pt-BR", { maximumFractionDigits: 2 })
              : null
            const diaryDate = diary && diaryDateLabel(diary, phase.id, "—")
            const openDiaryLabel = `Abrir registros do diário na etapa ${phase.name}`
            return <tr role="row" key={phase.id}>
              <td role="cell" data-label="Ordem">{phase.sequenceOrder}</td>
              <td role="cell" className={styles.recordTitle}>{phase.name}
                {financial?.inferred_items > 0 && <div className={styles.rowSecondaryText}>Etapa pelo histórico</div>}
              </td>
              <td role="cell" data-label="Status">
                <span className={`${styles.statusPill} ${styles[`status${phase.status}`] || ""}`}>
                  {scheduleStatusLabel[phase.status] ?? phase.status}
                </span>
              </td>
              <td role="cell" data-label="Início previsto">{formatDate(phase.plannedStartDate)}</td>
              <td role="cell" data-label="Fim previsto">{formatDate(phase.plannedEndDate)}</td>
              {measuredByPhase && <td role="cell" data-label="Prazo">{phaseDeadline(phase, today)}</td>}
              <td role="cell" data-label="Físico informado">{Number(phase.progressPercent ?? 0)}%
                {phase.status === "planned" && (Number(financial?.measured_gross) > 0 || posted.length > 0) &&
                  <div className={styles.rowSecondaryText}>Revisar início físico</div>}
              </td>
              <td role="cell" data-label="Empreitada">
                {financial?.linked_items ? <>
                  <strong className={financial.completed_items === financial.linked_items ? styles.badgeSuccess : styles.badgeMuted}>
                    {financial.execution_percent != null && Number(financial.execution_percent).toLocaleString("pt-BR") + "% · "}
                    {financial.completed_items}/{financial.linked_items} itens
                  </strong>
                  <div className={styles.rowSecondaryText}>{moneyFormatter.format(financial.measured_gross)}</div>
                </> : posted.length ? formatCurrencyFromNumber(posted.reduce((sum, entry) => sum + measurementCost(entry, true), 0)) : "—"}
                {measuredUnits > 0 && <div className={styles.rowSecondaryText}>{measuredUnits} unidade(s)</div>}
              </td>
              {measuredByPhase && <td role="cell" data-label="Boletim do cliente">{valuePercent === null ? "—" : `${valuePercent}%`}</td>}
              {diary && <td role="cell" data-label="Diário">
                {onOpenDiary && diary.rows?.get(phase.id)?.last_entry_date
                  ? <button type="button" className={styles.diaryLink} title={openDiaryLabel}
                    aria-label={`${diaryDate}. ${openDiaryLabel}`} onClick={() => onOpenDiary(phase.id)}>{diaryDate}</button>
                  : diaryDate}
              </td>}
              {(onEdit || onDelete) && <td role="cell" className={styles.recordActions}>
                <RowActionsMenu
                  actions={[
                    {
                      key: "edit",
                      label: "Editar",
                      icon: Pencil,
                      visible: Boolean(onEdit),
                      onSelect: () => onEdit(phase),
                    },
                    {
                      key: "delete",
                      label: "Excluir",
                      icon: Trash2,
                      danger: true,
                      dividerBefore: true,
                      visible: Boolean(onDelete),
                      onSelect: () => onDelete(phase),
                    },
                  ]}
                />
              </td>}
            </tr>
          })}
        </tbody>
      </table>
    </div>
  )
}

function MeasurementsList({
  measurements,
  people,
  schedulePhases,
  loading,
  error,
  emptyMessage = "Nenhuma medição cadastrada para a obra selecionada.",
  onRetry,
  onEdit,
  onDelete,
  onApprove,
  onReject,
  onSubmit,
}) {
  const bridge = useBridge()
  const canReadPayable = Boolean(bridge?.canRead?.("accounts_payable"))
  const canCreatePayable = Boolean(bridge?.canCreate?.("accounts_payable"))
  const supplierNameById = useMemo(() => {
    return Object.fromEntries((people ?? []).map((person) => [person.id, person.name]))
  }, [people])
  const phaseNameById = useMemo(() => {
    return Object.fromEntries(schedulePhases.map((phase) => [phase.id, phase.name]))
  }, [schedulePhases])

  // As canceladas saem da lista por padrao. Sao 259 vindas do MFCON (status
  // `C`), e elas competiam por espaco com as ordens vivas numa obra que chega a
  // 2.279 medicoes.
  //
  // Escondidas, NAO sumidas: o contador fica na tela e o botao traz de volta. E
  // a diferenca entre tirar do caminho e apagar da historia -- e o defeito que
  // este modulo acabou de corrigir foi justamente o de dado presente que a tela
  // nao mostrava.
  //
  // O recorte e SO DE EXIBICAO. Quem calcula o proximo numero de OS da unidade
  // continua lendo a lista inteira: filtrar a fonte faria a proxima ordem
  // reaproveitar o numero de uma cancelada.
  const [showCancelled, setShowCancelled] = useState(false)
  const cancelledCount = useMemo(
    () => measurements.filter(measurementCancelled).length,
    [measurements]
  )
  const visibleMeasurements = useMemo(
    () =>
      showCancelled
        ? measurements
        : measurements.filter((measurement) => !measurementCancelled(measurement)),
    [measurements, showCancelled]
  )
  const [payableTarget, setPayableTarget] = useState(null)

  if (loading) {
    return (
      <div className={styles.tableWrapper} aria-busy="true">
        <div className={styles.empty}>
          <RefreshCw className={styles.spinIcon} size={16} />
          Carregando medições...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.empty}>
          <span>{error}</span>
          <button type="button" className={styles.secondaryButton} onClick={onRetry}>
            <RefreshCw size={16} />
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  if (!measurements.length) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.empty}>{emptyMessage}</div>
      </div>
    )
  }

  if (!visibleMeasurements.length) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.empty}>
          <span>
            {cancelledCount === 1
              ? "A única medição desta obra está cancelada."
              : `Todas as ${cancelledCount} medições desta obra estão canceladas.`}
          </span>
          <button type="button" className={styles.secondaryButton} onClick={() => setShowCancelled(true)}>
            Mostrar canceladas
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.measurementList}>
      {cancelledCount ? (
        <div className={styles.listToolbar}>
          <span className={styles.rowSecondaryText}>
            {cancelledCount === 1 ? "1 medição cancelada" : `${cancelledCount} medições canceladas`}
            {showCancelled ? " na lista" : " ocultas"}
          </span>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => setShowCancelled((atual) => !atual)}
          >
            {showCancelled ? "Ocultar canceladas" : "Mostrar canceladas"}
          </button>
        </div>
      ) : null}
      <table className={styles.table} role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Código</th>
            <th role="columnheader" scope="col">Fornecedor</th>
            <th role="columnheader" scope="col">Documento</th>
            <th role="columnheader" scope="col">Status</th>
            <th role="columnheader" scope="col">Itens / inspeção</th>
            <th role="columnheader" scope="col">Valor líquido</th>
            <th role="columnheader" scope="col">Vencimento</th>
            <th role="columnheader" scope="col">Financeiro ERP</th>
            <th role="columnheader" scope="col">Ações</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {visibleMeasurements.map((measurement) => {
            const canSubmit = ["draft", "rejected"].includes(measurement.status)
            const { canApprove } = getMeasurementApprovalActions(measurement)
            const canReject = ["submitted", "in_approval"].includes(measurement.status)
            const canDelete = measurementEditable(measurement)
            const payableBadge = measurementPayableBadge(measurement)
            const canCreateContractTitle = canCreateContractPayable(measurement, bridge)

            return (
              <tr role="row" key={measurement.id}>
                <td role="cell" className={styles.recordTitle}>
                  {/* O numero DA UNIDADE em destaque, o codigo abaixo.
                      `code` e `OS-{id do MFCON}` -- util para rastrear a
                      migracao, mas invisivel no sistema antigo: quem procurasse
                      "OS-006444" no MFCON nao achava nada, porque la aquela
                      ordem e a de numero 1 da moradia. O numero e unico por
                      unidade nas 6.696 migradas. */}
                  <strong>OS {measurement.sequenceNumber ?? "-"}</strong>
                  <div className={styles.rowSecondaryText}>{measurement.code}</div>
                </td>
                <td role="cell" data-label="Fornecedor">
                  <strong>
                    {measurement.supplierPersonId
                      ? supplierNameById[measurement.supplierPersonId] ?? "-"
                      : "Sem fornecedor"}
                  </strong>
                  <div className={styles.rowSecondaryText}>
                    {servicePhaseLabel(measurement, phaseNameById)}
                  </div>
                </td>
                <td role="cell" data-label="Documento">
                  {measurement.documentType || "-"}
                  <div className={styles.rowSecondaryText}>{measurement.documentNumber || "-"}</div>
                </td>
                <td role="cell" data-label="Status">
                  <span className={`${styles.statusPill} ${styles[`status${measurement.status}`] || ""}`}>
                    {measurementStatusLabel[measurement.status] ?? measurement.status}
                  </span>
                  {measurement.status === "rejected" && measurement.rejectionReason ? (
                    <div className={styles.rowSecondaryText} title={measurement.rejectionReason}>
                      {measurement.rejectionReason}
                    </div>
                  ) : measurement.approvedByUserId ? (
                    <div className={styles.rowSecondaryText}>aprovada por usuário registrado</div>
                  ) : measurement.submittedByUserId ? (
                    <div className={styles.rowSecondaryText}>aguardando aprovador diferente</div>
                  ) : null}
                </td>
                <td role="cell" data-label="Itens / inspeção">
                  {measurement.itemsCount == null ? "Consultar FVS" : `${measurement.itemsCount} item(ns)`}
                  <div className={styles.rowSecondaryText}>
                    {measurement.pendingInspectionsCount == null
                      ? measurement.itemsCount == null ? null : "Consultar FVS"
                      : measurement.pendingInspectionsCount
                      ? `${measurement.pendingInspectionsCount} verificação(ões) pendente(s)`
                      : "sem verificação pendente"}
                    {measurement.openOccurrencesCount
                      ? ` - ${measurement.openOccurrencesCount} ocorrência(s)`
                      : ""}
                  </div>
                </td>
                <td role="cell" data-label="Valor líquido">{formatMoney(measurement.netAmount ?? measurement.measuredAmount)}</td>
                <td role="cell" data-label="Vencimento">{formatDate(measurement.dueDate)}</td>
                <td role="cell" data-label="Financeiro ERP">
                  <div className={styles.measurementFinancialStatus}>
                    <span
                      className={payableBadge.tone === "success" ? styles.badgeSuccess : styles.badgeMuted}
                      title={payableBadge.title}
                    >
                      {payableBadge.label}
                    </span>
                    {payableBadge.detail ? (
                      <span className={styles.measurementFinancialDetail}>
                        {canCreateContractTitle ? "Criar título em Ações" : payableBadge.detail}
                      </span>
                    ) : null}
                  </div>
                </td>
                <td role="cell" className={styles.recordActions}>
                  <RowActionsMenu
                    actions={[
                      {
                        key: "edit",
                        label: "Abrir lançamento",
                        icon: FileText,
                        onSelect: () => onEdit(measurement),
                      },
                      {
                        key: "submit",
                        label: "Enviar para aprovação",
                        icon: Send,
                        visible: canSubmit,
                        dividerBefore: true,
                        onSelect: () => onSubmit(measurement),
                      },
                      {
                        key: "approve",
                        label: "Aprovar",
                        icon: CheckCircle,
                        visible: canApprove,
                        dividerBefore: !canSubmit,
                        onSelect: () => onApprove(measurement),
                      },
                      {
                        key: "reject",
                        label: "Rejeitar",
                        icon: Clock,
                        visible: canReject,
                        onSelect: () => onReject(measurement),
                      },
                      {
                        key: "contract-payable",
                        label: "Criar título desta OS",
                        icon: FilePlus2,
                        visible: canCreateContractTitle,
                        dividerBefore: true,
                        onSelect: () => openContractPayable(bridge, {
                          projectId: measurement.projectId,
                          subcontractId: measurement.subcontractId,
                          supplierPersonId: measurement.supplierPersonId,
                          measurementIds: [measurement.id],
                        }, "units", onRetry),
                      },
                      {
                        key: "new-payable",
                        label: "Lançar título no ERP",
                        icon: FilePlus2,
                        visible: canLinkPayable(measurement) && canCreatePayable,
                        dividerBefore: true,
                        onSelect: () => (bridge.openPayable ?? bridge.navigate)?.(newMeasurementPayablePath(measurement), { onSaved: onRetry }),
                      },
                      {
                        key: "link-payable",
                        label: "Vincular título existente",
                        icon: Link2,
                        visible: canLinkPayable(measurement),
                        dividerBefore: !canCreatePayable,
                        onSelect: () => setPayableTarget(measurement),
                      },
                      {
                        key: "open-payable",
                        label: "Ver título no ERP",
                        icon: ExternalLink,
                        visible: Boolean(measurement.externalAccountsPayableId) && canReadPayable,
                        dividerBefore: true,
                        onSelect: () =>
                          (bridge.openPayable ?? bridge.navigate)?.(`/accounts-payable/${measurement.externalAccountsPayableId}/edit?${new URLSearchParams({ project_id: measurement.projectId })}`, { onSaved: onRetry }),
                      },
                      {
                        key: "delete",
                        label: "Excluir",
                        icon: Trash2,
                        danger: true,
                        visible: canDelete,
                        dividerBefore: true,
                        onSelect: () => onDelete(measurement),
                      },
                    ]}
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {payableTarget ? (
        <MeasurementPayableLinkModal
          measurement={payableTarget}
          onClose={() => setPayableTarget(null)}
          onLinked={() => {
            setPayableTarget(null)
            onRetry?.()
          }}
        />
      ) : null}
    </div>
  )
}

function ProcurementList({
  bridge,
  procurementRequests,
  loading,
  error,
  onRetry,
  onEdit,
  onDelete,
  onSubmit,
  onViewOrder,
  viewingOrderId,
}) {
  const [detailsId, setDetailsId] = useState(null)
  const detailsRequest = procurementRequests.find((request) => request.id === detailsId)
  const integrationLabel = (request) => request.externalProcurementId
    ? erpProcurementStatusLabel[request.externalProcurementStatus] ?? "Vinculada ao ERP"
    : { sending: "Enviando", sent: "Enviada", failed: "Falha ao enviar para Compras", not_sent: "Pendente" }[request.deliveryStatus] ?? "Pendente"
  if (loading) {
    return (
      <div className={styles.tableWrapper} aria-busy="true">
        <div className={styles.empty}>
          <RefreshCw className={styles.spinIcon} size={16} />
          Carregando requisições...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.empty}>
          <span>{error}</span>
          <button type="button" className={styles.secondaryButton} onClick={onRetry}>
            <RefreshCw size={16} />
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  if (!procurementRequests.length) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.empty}>Nenhuma requisição cadastrada para a obra selecionada.</div>
      </div>
    )
  }

  return (
    <>
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Código</th>
            <th>Requisição</th>
            <th>Status</th>
            <th>Valor estimado</th>
            <th>Necessidade</th>
            <th>Integração ERP</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          {procurementRequests.map((procurementRequest) => {
            const canSubmit = ["draft", "rejected"].includes(procurementRequest.status) || procurementRequest.deliveryStatus === "failed"
            const canEdit = ["draft", "rejected"].includes(procurementRequest.status)
            const canDelete = ["draft", "rejected"].includes(procurementRequest.status)

            return (
              <tr key={procurementRequest.id}>
                <td>{procurementRequest.code}</td>
                <td>
                  <strong className={styles.procurementRequestTitle} title={procurementRequest.title}>{procurementRequest.title}</strong>
                </td>
                <td>
                  <span className={`${styles.statusPill} ${styles[`status${procurementRequest.status}`] || ""}`}>
                    {procurementStatusLabel[procurementRequest.status] ?? "Situação não reconhecida"}
                  </span>
                </td>
                <td>{formatMoney(procurementRequest.estimatedAmount)}</td>
                <td>{formatDate(procurementRequest.neededByDate)}</td>
                <td>
                  <span>{integrationLabel(procurementRequest)}</span>
                </td>
                <td>
                  <RowActionsMenu
                    busy={viewingOrderId === procurementRequest.id}
                    actions={[
                      {
                        key: "details",
                        label: "Ver detalhes",
                        icon: FileText,
                        onSelect: () => setDetailsId(procurementRequest.id),
                      },
                      {
                        key: "edit",
                        label: "Editar",
                        icon: Pencil,
                        visible: canEdit,
                        onSelect: () => onEdit(procurementRequest),
                      },
                      {
                        key: "submit",
                        label: procurementRequest.deliveryStatus === "failed" ? "Tentar novamente" : "Enviar para aprovação",
                        icon: Send,
                        visible: canSubmit,
                        dividerBefore: true,
                        onSelect: () => onSubmit(procurementRequest),
                      },
                      {
                        key: "view-order",
                        label: "Ver pedido de compra",
                        icon: ShoppingCart,
                        visible: Boolean(procurementRequest.externalOrderNumbers?.length && procurementRequest.externalProcurementId &&
                          bridge?.canRead?.("purchase_orders") && bridge?.viewPurchaseOrder),
                        onSelect: () => onViewOrder(procurementRequest),
                      },
                      {
                        key: "central",
                        label: "Abrir central de compras",
                        icon: PackageSearch,
                        visible: Boolean(procurementRequest.externalProcurementId),
                        onSelect: () => bridge?.navigate?.("/purchases/requisitions"),
                      },
                      {
                        key: "delete",
                        label: "Excluir",
                        icon: Trash2,
                        danger: true,
                        visible: canDelete,
                        dividerBefore: true,
                        onSelect: () => onDelete(procurementRequest),
                      },
                    ]}
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
    {detailsRequest && <ProcurementDetailsDialog bridge={bridge} request={detailsRequest}
      statusLabel={procurementStatusLabel[detailsRequest.status] ?? "Situação não reconhecida"}
      integrationLabel={integrationLabel(detailsRequest)} estimatedAmount={formatMoney(detailsRequest.estimatedAmount)}
      neededBy={formatDate(detailsRequest.neededByDate)} onClose={() => setDetailsId(null)} />}
    </>
  )
}

function ProcurementModal({ bridge, projectId, mode, procurementForm, people, schedulePhases, units, onClose,
  onChange, onItemsChange, onSubmit, loading: submitting }) {
  const [catalogPending, setCatalogPending] = useState(false)
  const [product, setProduct] = useState(null)
  const newQuantityRef = useRef(null)
  const [newQuantity, setNewQuantity] = useState("1")
  const [newPrice, setNewPrice] = useState("")
  const loading = submitting || catalogPending
  const CatalogPicker = bridge?.components?.ProductSearchCombobox
  const canEditCatalog = projectId && (mode === "create"
    ? bridge?.canCreate?.("construction_procurement") : bridge?.canUpdate?.("construction_procurement"))
  const subtotalCents = procurementSubtotalCents(procurementForm.items)
  const discountCents = currencyCents(procurementForm.discountAmount)
  const subtotal = Number(subtotalCents) / 100
  const discount = Number(discountCents) / 100
  const total = Math.max(0, Number(subtotalCents - discountCents) / 100)

  const selectProduct = (selected) => {
    setProduct(selected)
    setNewPrice(selected ? formatCurrencyFromNumber(selected.costPrice ?? 0) : "")
  }

  const addProduct = () => {
    if (!product || !newQuantityRef.current?.reportValidity()) return
    onItemsChange([
      ...(procurementForm.items ?? []),
      {
        key: `${product.id}-${Date.now()}-${Math.random()}`,
        productId: product.id,
        productCode: product.code,
        productDescription: product.description,
        quantity: newQuantity,
        unitOfMeasure: product.unitOfMeasure || "UN",
        unitPrice: newPrice,
        schedulePhaseId: "",
        constructionUnitId: "",
      },
    ])
    setProduct(null)
    setNewQuantity("1")
    setNewPrice("")
  }

  const updateItem = (key, field, value) => {
    onItemsChange((procurementForm.items ?? []).map((item) => item.key === key ? { ...item, [field]: value } : item))
  }

  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={`${styles.modalCard} ${styles.procurementModal}`}
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "Nova requisição" : "Editar requisição"}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>{mode === "create" ? "Nova requisição" : "Editar requisição"}</h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        <form className={styles.modalBody} onSubmit={(event) => {
          if (product) {
            event.preventDefault()
            bridge.feedback?.error?.("Clique em Adicionar produto para incluir o produto selecionado antes de salvar.")
            return
          }
          onSubmit(event)
        }}>
          <div className={styles.formGrid}>
            <label className={styles.filterControl}>
              <span>Código</span>
              <input
                type="text"
                value={procurementForm.code}
                onChange={(event) => onChange("code", event.target.value)}
                placeholder="Opcional - gerado automaticamente"
              />
            </label>
            <label className={styles.filterControl}>
              <span>Título*</span>
              <input
                type="text"
                value={procurementForm.title}
                onChange={(event) => onChange("title", event.target.value)}
                required
              />
            </label>
            <label className={styles.filterControl}>
              <span>Necessário até</span>
              <input
                type="date"
                value={procurementForm.neededByDate}
                onChange={(event) => onChange("neededByDate", event.target.value)}
              />
            </label>
            <PersonPicker
              label="Fornecedor sugerido (opcional)"
              value={procurementForm.supplierPersonId}
              onChange={(value) => onChange("supplierPersonId", value)}
              knownPeople={people}
              emptyLabel="Buscar fornecedor pelo nome"
              warnUnqualified
              qualificationWarnings={QUALIFICATION_WARNINGS}
            />
            <label className={`${styles.filterControl} ${styles.spanTwoColumns}`}>
              <span>Descrição</span>
              <textarea
                className={styles.textarea}
                value={procurementForm.description}
                onChange={(event) => onChange("description", event.target.value)}
              />
            </label>
            <section className={`${styles.spanTwoColumns} ${styles.procurementSection}`} aria-label="Itens da requisição">
              <div className={styles.procurementAddRow}>
                <div className={styles.procurementProductField}>
                  {CatalogPicker && canEditCatalog ? (
                    <>
                      <span>Produtos da requisição *</span>
                      <CatalogPicker token={bridge.token} companyId={bridge.companyContext?.companyId} projectId={projectId}
                        value={product} onChange={(selected) => selectProduct(selected ? { ...selected,
                          unitOfMeasure: selected.unit_of_measure?.code ?? selected.unit_of_measure_code,
                          costPrice: selected.cost_price } : null)}
                        disabled={submitting} launchContext="construction-requisition" ariaLabel="Produtos da requisição"
                        selectOnEnter onLaunchError={bridge.feedback?.error} onCreatePendingChange={setCatalogPending} />
                    </>
                  ) : <>
                    <ProductPicker bridge={bridge} onSelect={selectProduct} disabled={loading} />
                    {product && <div className={styles.procurementSelectedProduct}>
                      <strong>{product.code} - {product.description}</strong>
                      <button type="button" className={styles.iconButton} disabled={loading}
                        title="Limpar produto selecionado" aria-label="Limpar produto selecionado"
                        onClick={() => selectProduct(null)}><CircleX size={16} aria-hidden="true" /></button>
                    </div>}
                  </>}
                </div>
                <label className={styles.filterControl}><span>Quantidade *</span>
                  <input ref={newQuantityRef} type="number" min="0.0001" max="9999999999.9999" step="0.0001" required
                    value={newQuantity} disabled={loading || !product}
                    onChange={(event) => setNewQuantity(event.target.value)} /></label>
                <label className={styles.filterControl}><span>Valor estimado (opcional)</span>
                  <input type="text" inputMode="decimal" placeholder="0,00" value={newPrice} disabled={loading || !product}
                    onChange={(event) => setNewPrice(formatCurrencyInput(event.target.value))} /></label>
                <button type="button" className={styles.secondaryButton}
                  disabled={loading || !product} onClick={addProduct}>
                  <Plus size={16} aria-hidden="true" />Adicionar produto</button>
              </div>
              {procurementForm.items?.length ? (
                <div className={styles.procurementItems}>
                  {procurementForm.items.map((item) => {
                    const lineTotal = Number(procurementLineCents(item)) / 100
                    return (
                      <div className={styles.procurementItem} key={item.key}>
                        <strong>{item.productCode} - {item.productDescription}</strong>
                        <label><span>Quantidade</span><input type="number" min="0.0001" step="0.0001" value={item.quantity} onChange={(event) => updateItem(item.key, "quantity", event.target.value)} /></label>
                        <label><span>Unidade</span><input type="text" maxLength="10" size="3" value={item.unitOfMeasure} onChange={(event) => updateItem(item.key, "unitOfMeasure", event.target.value)} /></label>
                        <label><span>Valor estimado (opcional)</span><input type="text" inputMode="decimal" value={item.unitPrice} onChange={(event) => updateItem(item.key, "unitPrice", formatCurrencyInput(event.target.value))} /></label>
                        <label><span>Etapa (opcional)</span><select value={item.schedulePhaseId} onChange={(event) => updateItem(item.key, "schedulePhaseId", event.target.value)}><option value="">Sem etapa</option>{schedulePhases.map((phase) => <option key={phase.id} value={phase.id}>{phase.name}</option>)}</select></label>
                        <label><span>Unidade construtiva (opcional)</span><select value={item.constructionUnitId} onChange={(event) => updateItem(item.key, "constructionUnitId", event.target.value)}><option value="">Sem unidade</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.code} - {unit.description}</option>)}</select></label>
                        <span className={styles.procurementLineTotal}>Total: {moneyFormatter.format(lineTotal)}</span>
                        <button type="button" className={styles.iconButton} title="Remover produto" aria-label="Remover produto" onClick={() => onItemsChange(procurementForm.items.filter((entry) => entry.key !== item.key))} disabled={loading}><Trash2 size={16} aria-hidden="true" /></button>
                      </div>
                    )
                  })}
                </div>
              ) : <p className={styles.fieldHint}>Adicione produtos e quantidades. O preço estimado é opcional.</p>}
            </section>
            <label className={styles.filterControl}>
              <span>Desconto</span>
              <input type="text" inputMode="decimal" value={procurementForm.discountAmount} onChange={(event) => onChange("discountAmount", formatCurrencyInput(event.target.value))} />
            </label>
            <div className={styles.procurementTotals}>
              <span>Subtotal: {moneyFormatter.format(subtotal)}</span>
              <span>Desconto: {moneyFormatter.format(discount)}</span>
              <strong>Total estimado: {moneyFormatter.format(total)}</strong>
            </div>
          </div>
          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={styles.primaryButton} disabled={loading}>
              {loading ? "Salvando..." : mode === "create" ? "Criar requisição" : "Salvar alterações"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function MeasurementDetailsForm({
  contractWork,
  bridge,
  projectId,
  mode,
  executionDate,
  measurementForm,
  people,
  units,
  lockedUnit,
  schedulePhases,
  formRef,
  readOnly,
  onChange,
  onSubmit,
  loading,
}) {
  const byService = contractWork && measurementForm.purpose === "CONTROL"
  return (
    <form id="measurement-details-form" ref={formRef} onSubmit={onSubmit}>
      <fieldset className={styles.measurementFields} disabled={loading || readOnly}>
          <ContractMeasurementFields bridge={bridge} projectId={projectId} form={measurementForm}
            phases={schedulePhases} executionDate={executionDate} creating={mode === "create"} onChange={onChange} />
          <div className={`${styles.formGrid} ${styles.measurementFormGrid}`}>
            {mode === "edit" && (
              <div className={styles.detailMetaItem}>
                <span>Código</span>
                <strong>
                  {measurementForm.code} · OS {measurementForm.sequenceNumber || "-"}
                </strong>
              </div>
            )}
            {lockedUnit ? (
              <div className={`${styles.detailMetaItem} ${styles.measurementUnitField}`}>
                <span>Unidade*</span>
                <strong>
                  {lockedUnit.code} - {lockedUnit.description || formatUnitType(lockedUnit.unitType)}
                </strong>
              </div>
            ) : (
              <label className={`${styles.filterControl} ${styles.measurementUnitField}`}>
                <span>Unidade*</span>
                <select value={measurementForm.unitId} onChange={(event) => onChange("unitId", event.target.value)} required>
                  <option value="">Selecione</option>
                  {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.code} - {unit.description || formatUnitType(unit.unitType)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className={styles.filterControl}>
              <span>{byService ? "Etapa padrão" : "Etapa*"} <InfoTip floating insideLabel label="Sobre a etapa da medição">
                {byService ? "Aplica-se aos serviços sem etapa própria. Em Itens e FVS, escolha outra etapa em cada linha quando necessário."
                  : "Etapa do cronograma à qual pertencem os serviços e valores desta medição."}
              </InfoTip></span>
              <select
                value={measurementForm.schedulePhaseId}
                onChange={(event) => onChange("schedulePhaseId", event.target.value)}
                required={!byService}
              >
                <option value="">{byService ? "Definir por serviço em Itens e FVS" : "Selecione"}</option>
                {schedulePhases.map((phase) => (
                  <option key={phase.id} value={phase.id} disabled={phase.status === "cancelled"}>
                    {phase.sequenceOrder} - {phase.name}
                  </option>
                ))}
              </select>
            </label>
            <div className={styles.measurementSupplierField}>
              <PersonPicker
                label={measurementForm.subcontractId ? "Fornecedor do contrato" : "Fornecedor"}
                labelHelp={<InfoTip floating insideLabel label="Sobre o fornecedor da medição">Prestador que executa os serviços. Quando há contrato, o fornecedor vem dele e não pode ser alterado separadamente.</InfoTip>}
                disabled={Boolean(measurementForm.subcontractId)}
                value={measurementForm.supplierPersonId}
                onChange={(value) => onChange("supplierPersonId", value)}
                knownPeople={people}
                emptyLabel="Buscar fornecedor pelo nome"
                warnUnqualified
                qualificationWarnings={QUALIFICATION_WARNINGS}
              />
            </div>
            <label className={styles.filterControl}>
              <span className={serviceFormStyles.fieldLabel}>Vencimento previsto* <InfoTip floating insideLabel label="Sobre o vencimento previsto">
                Data esperada para pagar esta medição. É uma previsão: o vencimento efetivo e as parcelas são definidos no título do Financeiro. Não é a data de conclusão do serviço.
              </InfoTip></span>
              <input
                type="date"
                value={measurementForm.dueDate}
                onChange={(event) => onChange("dueDate", event.target.value)}
                required
              />
            </label>
            {mode === "edit" && measurementForm.purpose === "SERVICE" && (
              <>
                <label className={styles.filterControl}>
                  <span>Valor bruto</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={measurementForm.grossAmount}
                    readOnly
                  />
                </label>
                <label className={styles.filterControl}>
                  <span>Retenções</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={measurementForm.retentionsAmount}
                    onChange={(event) => onChange("retentionsAmount", formatCurrencyInput(event.target.value))}
                  />
                </label>
                <label className={styles.filterControl}>
                  <span>Valor líquido</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={measurementForm.netAmount}
                    readOnly
                  />
                </label>
              </>
            )}
            <label className={styles.filterControl}>
              <span>
                Tipo documento (opcional)
                <InfoTip floating insideLabel label="Para que serve o tipo de documento">
                  NFS-e é a sugestão para nota fiscal de serviço; ajuste conforme
                  o documento recebido. A nota pode ser emitida depois da medição.
                  Estes dados não bloqueiam a aprovação nem geram título a pagar.
                  O documento efetivo é lançado ou vinculado no Financeiro ERP.
                </InfoTip>
              </span>
              <input
                type="text"
                placeholder="Ex.: NFS-e"
                value={measurementForm.documentType}
                onChange={(event) => onChange("documentType", event.target.value)}
              />
            </label>
            <label className={styles.filterControl}>
              <span>
                Número documento (opcional)
                <InfoTip floating insideLabel label="Qual número de documento informar">
                  Preencha somente se a nota já foi emitida. Caso contrário,
                  deixe em branco e informe o número no lançamento do título
                  financeiro. Não é o número do contrato nem da OS.
                </InfoTip>
              </span>
              <input
                type="text"
                placeholder="Preencher quando a nota for emitida"
                value={measurementForm.documentNumber}
                onChange={(event) => onChange("documentNumber", event.target.value)}
              />
            </label>
            <label className={`${styles.filterControl} ${styles.spanTwoColumns}`}>
              <span>Descrição</span>
              <textarea
                className={styles.textarea}
                value={measurementForm.description}
                onChange={(event) => onChange("description", event.target.value)}
              />
            </label>
          </div>
      </fieldset>
    </form>
  )
}

function ExecutionReviewDialog({ bridge, prompt, onClose }) {
  const [text, setText] = useState("")
  return (
    <UnitBankSlipDialogFrame bridge={bridge} title={`Conferir ${prompt.measurement.code}`}
      onClose={onClose} dialogMaxWidth={620}
      footer={<div className={styles.measurementDialogActions}>
        <button type="button" className={styles.secondaryButton} onClick={onClose}>Voltar e corrigir</button>
        <button type="button" className={styles.primaryButton} disabled={text.trim().length < 15}
          onClick={() => { onClose(); prompt.retry(text.trim()) }}>Justificar e continuar</button>
      </div>}>
      <p>{prompt.message}</p>
      <label className={styles.filterControl}>
        <span>Justificativa da exceção*</span>
        <textarea className={styles.textarea} required autoFocus minLength={15} maxLength={500}
          value={text} onChange={(event) => setText(event.target.value)} />
      </label>
    </UnitBankSlipDialogFrame>
  )
}

function RejectMeasurementModal({ bridge, measurement, rejectForm, onClose, onChange, onSubmit, loading }) {
  const missingReason = !rejectForm.reason.trim()
  const footer = (
    <div className={styles.dialogActions}>
      <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
        Cancelar
      </button>
      <button
        type="submit"
        form="reject-measurement-form"
        className={styles.primaryButton}
        disabled={loading || missingReason}
        title={missingReason ? "Informe o motivo da rejeição" : undefined}
      >
        {loading ? "Rejeitando..." : "Rejeitar medição"}
      </button>
    </div>
  )
  return (
    <UnitBankSlipDialogFrame
      bridge={bridge}
      title={`Rejeitar medição ${measurement?.code ?? ""}`}
      onClose={loading ? undefined : onClose}
      footer={footer}
      dialogMaxWidth={560}
    >
      <form id="reject-measurement-form" onSubmit={onSubmit}>
        <label className={styles.filterControl}>
          <span>Motivo da rejeição*</span>
          <textarea
            className={styles.textarea}
            value={rejectForm.reason}
            maxLength={500}
            required
            autoFocus
            disabled={loading}
            onChange={(event) => onChange("reason", event.target.value)}
          />
        </label>
      </form>
    </UnitBankSlipDialogFrame>
  )
}

const QUALIFICATION_WARNINGS = {
  none: "Este fornecedor nunca foi qualificado. A obra pode seguir, mas a auditoria da Caixa pede a avaliacao registrada.",
  expired: "A qualificacao deste fornecedor venceu. Registre uma nova avaliacao no cadastro da pessoa.",
  rejected: "Este fornecedor foi REPROVADO na qualificacao. Confirme com o responsavel antes de seguir.",
}

const PROJECT_RESPONSIBLES_LABEL = "Engenheiros responsáveis"

const PROJECT_FIELD_HELP = {
  code: [
    "Digite um código curto que ainda não seja usado por outra obra da empresa.",
    "Para a obra nº 25, use OBR-025.",
    "Permite localizar a obra pelo código na listagem.",
  ],
  status: [
    "Selecione a situação atual da obra.",
    "Escolha Rascunho enquanto prepara o cadastro. Quando a obra começar, passe para Ativa.",
    "Mostra a fase da obra na listagem e define quais mudanças de situação o sistema permite.",
  ],
  projectType: [
    "Selecione a categoria que descreve o que será construído.",
    "Para uma torre de apartamentos, selecione Residencial vertical.",
    "Classifica a obra pelo tipo de construção no cadastro.",
  ],
  developmentType: [
    "Escolha Incorporação para construção destinada à venda de unidades ou Empreitada para execução por contrato.",
    "Para construir apartamentos e vendê-los, escolha Incorporação. Para construir um galpão para um cliente, escolha Empreitada.",
    "Na Incorporação, os custos elegíveis vão para o estoque imobiliário se a conta padrão estiver configurada. Na Empreitada, a conta do item é mantida.",
  ],
  customer: [
    "Selecione a pessoa ou empresa que contratou a execução da obra.",
    "A Incorporadora Horizonte contratou a construção. Selecione a Incorporadora Horizonte.",
    "Registra quem contratou a obra. Se a própria SPE fez a contratação, selecione a SPE aqui.",
  ],
  responsibles: [
    "Quem estiver aqui pode lançar o diário desta obra. Se ninguém for informado, lança quem tem a obra liberada em Acesso por Registro.",
    "Se Ana e Bruno acompanham a obra, adicione os dois.",
    "Mostra quem responde pela obra na Visão geral e limita quem lança o diário. Compras, contas a pagar e medições não mudam.",
  ],
  autoNfseReceivable: [
    "Ative para gerar uma parcela em aberto para novas NFS-e emitidas e identificadas nesta obra.",
    "Use se a NFS-e deve originar a cobrança do serviço no financeiro.",
    "O título usa o líquido da nota e o centro de custo da obra. A geração ocorre depois que a nota é vinculada à obra.",
  ],
  nfseReceivableDueDays: [
    "Informe de 0 a 365 dias úteis após a emissão. Sábados, domingos e feriados nacionais ficam fora da contagem.",
    "Com prazo de 2 dias úteis, uma nota emitida na quinta vence na segunda, se não houver feriado.",
    "Use 0 para vencer na data da emissão ou no primeiro dia útil seguinte.",
  ],
  fiscalWorkCode: [
    "Cadastro Nacional de Obras. Informe o número da obra com ou sem pontuação, se disponível.",
    "Se a nota informar 00.123.45678/90, use esse número.",
    "Ajuda a identificar as NFS-e emitidas para esta obra pelo código informado na nota.",
  ],
  cnpjSpe: [
    "Informe o CNPJ da Sociedade de Propósito Específico, a empresa constituída para essa obra. Deixe em branco se a obra não tiver SPE.",
    "Se a SPE é a Residencial Ipê SPE Ltda., informe o CNPJ dela, como 12.345.678/0001-95.",
    "Identifica a SPE da obra, mesmo quando outra empresa contratou a construção.",
  ],
  estimatedCost: [
    "Informe o valor de referência previsto para a obra. Em uma empreitada, use o valor do contrato como referência.",
    "Para um valor de quatro milhões, quatrocentos e noventa e nove mil reais, informe 4.499.000,00.",
    "O valor fica no cadastro da obra como referência.",
  ],
  plannedStartDate: [
    "Informe a data prevista para começar a obra.",
    "Se a previsão é começar em 8 de junho de 2026, informe 08/06/2026.",
    "Permite comparar a previsão com a data em que os trabalhos começaram.",
  ],
  deliveryDate: [
    "Informe a data em que a obra foi entregue ao contratante. Deixe em branco até a entrega.",
    "Se a entrega ocorreu em 25 de junho de 2027, informe 25/06/2027.",
    "Registra a data efetiva de entrega da empreitada.",
  ],
  startDate: [
    "Informe o dia em que a execução começou. Se ainda não começou, deixe em branco.",
    "Se os trabalhos começaram em 2 de fevereiro de 2027, informe 02/02/2027.",
    "Registra o início efetivo da obra e permite localizá-la pelo período de início.",
  ],
  expectedEndDate: [
    "Informe a data estimada para terminar a obra.",
    "Se o cronograma prevê terminar em 30 de junho de 2027, informe 30/06/2027.",
    "É a referência para sinalizar atraso e preenche a Entrega prevista nos modelos de contrato de venda que usam esse campo.",
  ],
  actualEndDate: [
    "Informe o dia em que a execução terminou. Deixe em branco enquanto a obra estiver em andamento.",
    "Se a obra terminou em 25 de junho de 2027, informe 25/06/2027.",
    "Registra a conclusão efetiva. Com essa data preenchida, a obra sai do indicador de atraso.",
  ],
  contractTemplate: [
    "Busque pelo nome e selecione um modelo de contrato de venda publicado e ativo na empresa.",
    "Se a empresa publicou o modelo Venda de apartamento, selecione esse modelo.",
    "Sugere o modelo ao gerar o contrato da unidade. Você pode escolher outro na unidade.",
  ],
  lot: [
    "Informe a identificação do lote e da quadra, quando houver, conforme o documento do imóvel.",
    "Se o documento identifica o terreno como Lote 12 da Quadra B, informe esse texto.",
    "Fornece a identificação do lote para o contrato de venda da unidade.",
  ],
  registration: [
    "Informe o número da matrícula do imóvel no Cartório de Registro de Imóveis.",
    "Se a certidão indica Matrícula nº 12345, informe 12345.",
    "Fornece a matrícula do imóvel para o contrato de venda da unidade.",
  ],
  landArea: [
    "Informe a área total do terreno da obra em metros quadrados.",
    "Para um terreno de 1.250,50 m², informe 1250,50.",
    "Fornece a área do terreno para o contrato de venda da unidade.",
  ],
  segregatedAssets: [
    "Marque se o patrimônio de afetação estiver constituído para a obra.",
    "Se o patrimônio de afetação consta na matrícula do imóvel, marque a opção.",
    "Se você configurar uma multa sobre o valor pago no distrato, o limite é de 50% com a opção marcada e de 25% com ela desmarcada.",
  ],
  receipt: [
    "Escolha um modelo ativo da empresa ou mantenha Layout padrão do ERP.",
    "Se houver um modelo chamado Recibo de mensalidade, selecione-o para usar o layout da empresa.",
    "Define o modelo de recibo usado na venda da unidade, tanto para parcelas quanto para aditivos.",
  ],
  commissionReceipt: [
    "Escolha um modelo ativo para o recibo do sinal ou mantenha Layout padrão do ERP.",
    "Se houver um modelo chamado Recibo de sinal, selecione-o antes de lançar o sinal da venda.",
    "O modelo é copiado para cada novo sinal. Alterar a escolha na obra não muda os sinais já lançados.",
  ],
  zipCode: [
    "Digite os oito dígitos do CEP da obra e saia do campo. Confira os dados retornados e complete o número.",
    "Para um endereço na Praça da Sé, informe 01001-000.",
    "Consulta logradouro, bairro, cidade, UF e código IBGE do município quando disponíveis.",
  ],
  ibge: [
    "Confira se o código de sete dígitos corresponde à cidade e à UF. Se precisar, digite o código do município.",
    "Se a obra fica em São Paulo (SP), informe 3550308.",
    "Identifica o município de forma padronizada no endereço da obra.",
  ],
  latitude: [
    "Informe a coordenada norte ou sul em graus decimais, entre −90 e 90. Preencha a longitude junto.",
    "Para um ponto em São Paulo, informe -23,550520.",
    "Localiza a obra no sentido norte–sul. Valores negativos indicam o hemisfério sul.",
  ],
  longitude: [
    "Informe a coordenada leste ou oeste em graus decimais, entre −180 e 180. Preencha a latitude junto.",
    "Para o mesmo ponto em São Paulo, informe -46,633308.",
    "Localiza a obra no sentido leste–oeste. Valores negativos indicam o hemisfério oeste.",
  ],
}

function ProjectModal({
  bridge,
  mode,
  projectId,
  contractDraft,
  contractReading,
  focusContractImport,
  onContractDraft,
  onContractReading,
  canConfigureNfseReceivables,
  projectForm,
  people,
  personLookupError,
  zipLookup,
  receiptTemplates,
  receiptTemplatesError,
  onClose,
  onChange,
  onZipLookup,
  onSubmit,
  loading,
}) {
  const formId = useId()
  const FieldInfo = bridge?.components?.FieldInfo
  const help = (field, label) => {
    const [description, example, usage] = PROJECT_FIELD_HELP[field]
    if (FieldInfo) return <FieldInfo label={label} description={description} example={example} usage={usage} />
    return <InfoTip label={`Sobre ${label}`} floating insideLabel>{description} Exemplo: {example} Para que serve: {usage}</InfoTip>
  }
  const fieldLabel = (field, label, required = false) => (
    <span className={styles.projectFieldLabel}>{label}{required ? " *" : ""}{help(field, label)}</span>
  )
  const footer = (
    <div className={styles.projectFormActions}>
      <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
        Cancelar
      </button>
      <button type="submit" form={formId} className={styles.primaryButton} disabled={loading || zipLookup?.loading || contractReading}>
        {loading ? "Salvando..." : mode === "create" ? "Criar obra" : "Salvar alterações"}
      </button>
    </div>
  )
  const cnpjSpe = projectForm.cnpjSpe
  const displayedCnpj = /^[A-Z0-9]{12}\d{2}$/i.test(cnpjSpe) ? maskSpeCnpj(cnpjSpe) : cnpjSpe

  return (
    <UnitBankSlipDialogFrame bridge={bridge} title={mode === "create" ? "Nova obra" : "Editar obra"} onClose={onClose} footer={footer}>
      <form id={formId} onSubmit={onSubmit}>
        <fieldset className={styles.projectForm} disabled={loading}>
          <section className={styles.projectFormSection} aria-labelledby={formId + "-identity"}>
            <h4 id={formId + "-identity"} className={styles.sectionTitle}>Identificação</h4>
            <div className={`${styles.formGrid} ${styles.projectIdentityGrid}`}>
              <label className={styles.filterControl}>
                {fieldLabel("code", "Código", true)}
                <input
                  type="text"
                  value={projectForm.code}
                  onChange={(event) => onChange("code", event.target.value)}
                  required
                />
              </label>
              <label className={`${styles.filterControl} ${styles.projectWideField}`}>
                <span>Nome da obra *</span>
                <input
                  type="text"
                  value={projectForm.name}
                  onChange={(event) => onChange("name", event.target.value)}
                  required
                />
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("status", "Status", true)}
                <select value={projectForm.status} onChange={(event) => onChange("status", event.target.value)} required>
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("projectType", "Tipo", true)}
                <select
                  value={projectForm.projectType}
                  onChange={(event) => onChange("projectType", event.target.value)}
                  required
                >
                  {projectTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("developmentType", "Regime da obra")}
                <select value={projectForm.developmentType} onChange={(event) => onChange("developmentType", event.target.value)}>
                  <option value="">Selecione</option>
                  <option value="INCORPORATION">Incorporação</option>
                  <option value="CONTRACT_WORK">Empreitada</option>
                </select>
              </label>
              <div className={styles.projectWideField}>
                <PersonPicker
                  label="Cliente/Contratante"
                  labelHelp={help("customer", "Cliente/Contratante")}
                  value={projectForm.customerPersonId}
                  onChange={(value) => onChange("customerPersonId", value)}
                  knownPeople={people}
                  error={personLookupError}
                  emptyLabel="Buscar cliente pelo nome"
                  disabled={loading}
                />
              </div>
              <div className={styles.spanTwoColumns}>
                <ProjectResponsiblesField
                  projectId={projectId}
                  value={projectForm.responsiblePersonIds}
                  onChange={(value) => onChange("responsiblePersonIds", value)}
                  label={PROJECT_RESPONSIBLES_LABEL}
                  labelHelp={help("responsibles", PROJECT_RESPONSIBLES_LABEL)}
                  disabled={loading}
                />
              </div>
              <label className={`${styles.filterControl} ${styles.spanTwoColumns}`}>
                <span>Descrição</span>
                <textarea
                  className={styles.textarea}
                  value={projectForm.description}
                  onChange={(event) => onChange("description", event.target.value)}
                />
              </label>
            </div>
          </section>

          {projectForm.developmentType === "CONTRACT_WORK" && bridge.canRead?.("construction_projects")
            && (projectId ? bridge.canUpdate?.("construction_projects") : bridge.canCreate?.("construction_projects")) && (
              <ProjectContractSection key={`${bridge.companyContext?.companyId}-${projectId ?? "create"}`}
                bridge={bridge} projectId={projectId} projectForm={projectForm} people={people}
                draft={contractDraft} reading={contractReading} focusImport={focusContractImport}
                onDraft={onContractDraft} onReading={onContractReading} onChange={onChange} />
            )}

          <section className={styles.projectFormSection} aria-labelledby={formId + "-dates"}>
            <h4 id={formId + "-dates"} className={styles.sectionTitle}>Prazos</h4>
            <div className={`${styles.formGrid} ${styles.projectIdentityGrid}`}>
              <label className={styles.filterControl}>
                {fieldLabel("estimatedCost", "Custo estimado")}
                <input
                  type="text"
                  inputMode="decimal"
                  maxLength={18}
                  value={projectForm.estimatedCost}
                  onChange={(event) => onChange("estimatedCost", formatCurrencyInput(event.target.value))}
                />
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("plannedStartDate", "Previsão de início")}
                <input
                  type="date"
                  value={projectForm.plannedStartDate}
                  onChange={(event) => onChange("plannedStartDate", event.target.value)}
                />
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("expectedEndDate", "Previsão de término")}
                <input
                  type="date"
                  value={projectForm.expectedEndDate}
                  onChange={(event) => onChange("expectedEndDate", event.target.value)}
                />
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("startDate", "Data real de início")}
                <input
                  type="date"
                  value={projectForm.startDate}
                  onChange={(event) => onChange("startDate", event.target.value)}
                />
              </label>
              <label className={styles.filterControl}>
                {projectForm.developmentType === "CONTRACT_WORK"
                  ? fieldLabel("deliveryDate", "Data de entrega")
                  : fieldLabel("actualEndDate", "Data real de fim")}
                <input
                  type="date"
                  value={projectForm.actualEndDate}
                  onChange={(event) => onChange("actualEndDate", event.target.value)}
                />
              </label>
            </div>
          </section>

          <section className={styles.projectFormSection} aria-labelledby={formId + "-billing"}>
            <h4 id={formId + "-billing"} className={styles.sectionTitle}>Dados fiscais e faturamento</h4>
            <div className={styles.formGrid}>
              <label className={styles.filterControl}>
                {fieldLabel("fiscalWorkCode", "CNO")}
                <input
                  type="text"
                  value={projectForm.fiscalWorkCode}
                  onChange={(event) => onChange("fiscalWorkCode", event.target.value)}
                  maxLength={64}
                />
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("cnpjSpe", "CNPJ SPE")}
                <input
                  type="text"
                  value={displayedCnpj}
                  onChange={(event) => onChange("cnpjSpe", event.target.value)}
                  placeholder="00.000.000/0000-00"
                  autoCapitalize="characters"
                />
              </label>
              {canConfigureNfseReceivables ? (
                <>
                  <label className={`${styles.checkboxControl} ${styles.spanTwoColumns}`}>
                    <input
                      type="checkbox"
                      checked={projectForm.autoNfseReceivable}
                      onChange={(event) => onChange("autoNfseReceivable", event.target.checked)}
                    />
                    {fieldLabel("autoNfseReceivable", "Gerar título a receber ao importar NFS-e")}
                  </label>
                  {projectForm.autoNfseReceivable ? (
                    <label className={styles.filterControl}>
                      {fieldLabel("nfseReceivableDueDays", "Dias úteis para vencimento", true)}
                      <input
                        type="number"
                        min={0}
                        max={365}
                        step={1}
                        required
                        value={projectForm.nfseReceivableDueDays}
                        onChange={(event) => onChange("nfseReceivableDueDays", event.target.value)}
                      />
                    </label>
                  ) : null}
                </>
              ) : null}
            </div>
          </section>

          <section className={styles.projectFormSection} aria-labelledby={formId + "-contract"}>
            <h4 id={formId + "-contract"} className={styles.sectionTitle}>Contrato de venda</h4>
            <div className={styles.formGrid}>
              <ContractTemplateField
                bridge={bridge}
                value={projectForm.contractTemplateId}
                onChange={(value) => onChange("contractTemplateId", value)}
                disabled={loading}
                labelHelp={fieldLabel("contractTemplate", "Template de contrato")}
              />
              <label className={styles.filterControl}>{fieldLabel("lot", "Lote")}<input value={projectForm.lot} maxLength={120} onChange={(event) => onChange("lot", event.target.value)} /></label>
              <label className={styles.filterControl}>{fieldLabel("registration", "Matrícula")}<input value={projectForm.registration} maxLength={120} onChange={(event) => onChange("registration", event.target.value)} /></label>
              <label className={styles.filterControl}>{fieldLabel("landArea", "M² Obra")}<input type="number" min="0.01" step="0.01" value={projectForm.landArea} onChange={(event) => onChange("landArea", event.target.value)} /></label>
            </div>
          </section>

          <section className={styles.projectFormSection} aria-labelledby={formId + "-termination"}>
            <h4 id={formId + "-termination"} className={styles.sectionTitle}>Configurações de distrato</h4>
            <p className={styles.metricHint}>
              Regras padrão de rescisão copiadas para cada nova venda das unidades desta obra. Cada venda pode ter as
              suas, ajustadas na confirmação da venda.
            </p>
            <label className={styles.checkboxControl}>
              <input
                type="checkbox"
                checked={Boolean(projectForm.hasSegregatedAssets)}
                disabled={loading}
                onChange={(event) => onChange("hasSegregatedAssets", event.target.checked)}
              />
              {fieldLabel("segregatedAssets", "Obra com patrimônio de afetação (multa sobre o pago até 50%)")}
            </label>
            <TerminationTermsEditor
              terms={projectForm.terminationDefaults}
              hasSegregatedAssets={Boolean(projectForm.hasSegregatedAssets)}
              disabled={loading}
              onChange={(terms) => onChange("terminationDefaults", terms)}
            />
          </section>

          <section className={styles.projectFormSection} aria-labelledby={formId + "-receipts"}>
            <h4 id={formId + "-receipts"} className={styles.sectionTitle}>Modelos de recibo</h4>
            <p className={styles.metricHint}>
              Escolhidos na obra e herdados pelas unidades. O modelo da venda vale para as parcelas e para
              os aditivos, que dividem o mesmo contrato; o do sinal é copiado no lançamento, então trocar o
              modelo aqui depois não reescreve o que já foi lançado.
            </p>
            <div className={styles.formGrid}>
              <label className={styles.filterControl}>
                {fieldLabel("receipt", "Recibo de parcela e aditivo")}
                <select
                  value={projectForm.receiptTemplateId}
                  onChange={(event) => onChange("receiptTemplateId", event.target.value)}
                >
                  <option value="">Layout padrão do ERP</option>
                  {(receiptTemplates ?? []).map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("commissionReceipt", "Recibo do sinal")}
                <select
                  value={projectForm.commissionReceiptTemplateId}
                  onChange={(event) => onChange("commissionReceiptTemplateId", event.target.value)}
                >
                  <option value="">Layout padrão do ERP</option>
                  {(receiptTemplates ?? []).map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {receiptTemplatesError ? (
              <small className={styles.formError}>{receiptTemplatesError}</small>
            ) : null}
          </section>

          <section className={styles.projectFormSection} aria-labelledby={formId + "-address"}>
            <h4 id={formId + "-address"} className={styles.sectionTitle}>Endereço</h4>
            <div className={styles.formGrid}>
              <label className={styles.filterControl}>
                {fieldLabel("zipCode", "CEP")}
                <input
                  type="text"
                  value={projectForm.addressZipCode}
                  onChange={(event) => onChange("addressZipCode", event.target.value)}
                  onBlur={onZipLookup}
                  inputMode="numeric"
                  placeholder="00000-000"
                />
                {zipLookup?.loading ? <small className={styles.fieldHint}>Buscando CEP...</small> : null}
                {zipLookup?.error ? <small className={styles.formError}>{zipLookup.error}</small> : null}
              </label>
              <label className={`${styles.filterControl} ${styles.spanTwoColumns}`}>
                <span>Logradouro</span>
                <input
                  type="text"
                  value={projectForm.addressStreet}
                  onChange={(event) => onChange("addressStreet", event.target.value)}
                />
              </label>
              <label className={styles.filterControl}>
                <span>Número</span>
                <input
                  type="text"
                  value={projectForm.addressNumber}
                  onChange={(event) => onChange("addressNumber", event.target.value)}
                />
              </label>
              <label className={styles.filterControl}>
                <span>Bairro</span>
                <input
                  type="text"
                  value={projectForm.addressDistrict}
                  onChange={(event) => onChange("addressDistrict", event.target.value)}
                />
              </label>
              <label className={styles.filterControl}>
                <span>Cidade</span>
                <input
                  type="text"
                  value={projectForm.addressCity}
                  onChange={(event) => onChange("addressCity", event.target.value)}
                />
              </label>
              <label className={styles.filterControl}>
                <span>UF</span>
                <input
                  type="text"
                  value={projectForm.addressState}
                  onChange={(event) => onChange("addressState", event.target.value)}
                />
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("ibge", "Código IBGE do município")}
                <input value={projectForm.addressIbge} onChange={(event) => onChange("addressIbge", event.target.value)}
                  inputMode="numeric" maxLength={7} placeholder="0000000" />
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("latitude", "Latitude")}
                <input value={projectForm.addressLatitude} onChange={(event) => onChange("addressLatitude", event.target.value)}
                  placeholder="-23,550520" />
              </label>
              <label className={styles.filterControl}>
                {fieldLabel("longitude", "Longitude")}
                <input value={projectForm.addressLongitude} onChange={(event) => onChange("addressLongitude", event.target.value)}
                  placeholder="-46,633308" />
              </label>
            </div>
          </section>
        </fieldset>
      </form>
    </UnitBankSlipDialogFrame>
  )
}

function BlockModal({ mode, blockForm, onClose, onChange, onSubmit, loading }) {
  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "Novo bloco" : "Editar bloco"}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>{mode === "create" ? "Novo bloco" : "Editar bloco"}</h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        <form className={styles.modalBody} onSubmit={onSubmit}>
          <div className={styles.formGrid}>
            <label className={styles.filterControl}>
              <span>Código*</span>
              <input
                type="text"
                value={blockForm.code}
                onChange={(event) => onChange("code", event.target.value)}
                required
              />
            </label>
            <label className={styles.filterControl}>
              <span>Nome*</span>
              <input
                type="text"
                value={blockForm.name}
                onChange={(event) => onChange("name", event.target.value)}
                required
              />
            </label>
            <label className={styles.filterControl}>
              <span>Status*</span>
              <select value={blockForm.status} onChange={(event) => onChange("status", event.target.value)} required>
                {blockStatusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.filterControl}>
              <span>Pavimentos</span>
              <input
                type="number"
                min="0"
                value={blockForm.floorsCount}
                onChange={(event) => onChange("floorsCount", event.target.value)}
              />
            </label>
          </div>
          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={styles.primaryButton} disabled={loading}>
              {loading ? "Salvando..." : mode === "create" ? "Criar bloco" : "Salvar alterações"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function UnitModal({ mode, unitForm, blocks, units, editingUnitId, onClose, onChange, onSubmit, loading }) {
  const bridge = useBridge()
  const formId = useId()
  const otherUnits = units.filter((unit) => unit.id !== editingUnitId)
  const fractionTotal = otherUnits.reduce((total, unit) => total + Number(unit.idealFraction || 0), 0) + Number(unitForm.idealFraction || 0) * (mode === "create" ? Number(unitForm.quantity || 1) : 1)
  const areaTotal = otherUnits.reduce((total, unit) => total + Number(unit.privateArea || 0), 0) + Number(unitForm.privateArea || 0) * (mode === "create" ? Number(unitForm.quantity || 1) : 1)

  const unitQuantity = Number(unitForm.quantity)
  const submitLabel = mode === "create" && unitQuantity > 1 ? `Criar ${unitQuantity} unidades` : "Criar unidade"
  // O codigo da unidade batiza o centro de custo -- `CONST-{obra}-{unidade}` --
  // e esse codigo e identificador contabil: ha recebivel e lancamento
  // apontando para ele. Editar so a unidade fazia os dois divergirem em
  // silencio. O servidor recusa; o campo fica travado para nao oferecer o que
  // vai ser negado.
  const codeIsLocked = mode !== "create"
  const salePriceLocked = mode === "edit" && units.some((unit) => unit.id === editingUnitId && unit.status === "delivered")

  const footer = (
    <>
      <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
        Cancelar
      </button>
      <button type="submit" form={formId} className={styles.primaryButton} disabled={loading}>
        {loading ? "Salvando..." : mode === "create" ? submitLabel : "Salvar alterações"}
      </button>
    </>
  )

  return (
    <UnitBankSlipDialogFrame bridge={bridge} title={mode === "create" ? "Nova unidade" : "Editar unidade"}
      onClose={loading ? undefined : onClose} footer={footer} dialogMaxWidth={880}>
        <form id={formId} className={styles.modalBody} onSubmit={onSubmit}>
          <fieldset className={styles.formFieldset} disabled={loading}>
          <div className={styles.formGrid}>
            {mode === "create" ? (
              <>
                <label className={styles.filterControl}>
                  <span>Quantidade*</span>
                  <input
                    type="number"
                    min="1"
                    max={MAX_UNIT_BATCH_SIZE}
                    step="1"
                    value={unitForm.quantity}
                    onChange={(event) => onChange("quantity", event.target.value)}
                    required
                  />
                </label>
                <label className={styles.filterControl}>
                  <span>Descrição base*</span>
                  <input
                    type="text"
                    value={unitForm.description}
                    onChange={(event) => onChange("description", event.target.value)}
                    placeholder={DEFAULT_UNIT_DESCRIPTION}
                    required
                  />
                </label>
              </>
            ) : (
              <>
                <label className={styles.filterControl}>
                  <span>Código*</span>
                  <input
                    type="text"
                    value={unitForm.code}
                    onChange={(event) => onChange("code", event.target.value)}
                    required
                    readOnly={codeIsLocked}
                    title={
                      codeIsLocked
                        ? "O código identifica o centro de custo da unidade na contabilidade e não muda."
                        : undefined
                    }
                  />
                  {codeIsLocked ? (
                    <small className={styles.rowSecondaryText}>
                      É o identificador do centro de custo na contabilidade, e não muda.
                    </small>
                  ) : null}
                </label>
                <label className={styles.filterControl}>
                  <span>Descrição</span>
                  <input
                    type="text"
                    value={unitForm.description}
                    onChange={(event) => onChange("description", event.target.value)}
                  />
                  {codeIsLocked ? (
                    <small className={styles.rowSecondaryText}>
                      Renomeia também o centro de custo da unidade.
                    </small>
                  ) : null}
                </label>
              </>
            )}
            <label className={styles.filterControl}>
              <span>Tipo*</span>
              <select
                value={unitForm.unitType}
                onChange={(event) => onChange("unitType", event.target.value)}
                required
              >
                <option value="">Selecione o tipo</option>
                {unitTypeOptions(unitForm.unitType).map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className={styles.filterControl}>
              <span>Tipologia</span>
              <input
                type="text"
                value={unitForm.typology}
                onChange={(event) => onChange("typology", event.target.value)}
              />
            </label>
            <label className={styles.filterControl}>
              <span>Bloco</span>
              <select value={unitForm.blockId} onChange={(event) => onChange("blockId", event.target.value)}>
                <option value="">Sem bloco</option>
                {blocks.map((block) => (
                  <option key={block.id} value={block.id}>
                    {block.code} - {block.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.filterControl}>
              <span>Andar</span>
              <input type="text" value={unitForm.floor} onChange={(event) => onChange("floor", event.target.value)} />
            </label>
            <label className={styles.filterControl}>
              <span>Fração ideal</span>
              <input type="number" min="0.0000000001" max="1" step="0.0000000001" value={unitForm.idealFraction} onChange={(event) => onChange("idealFraction", event.target.value)} />
              <small className={styles.rowSecondaryText}>Total da obra com esta edição: {fractionTotal.toFixed(10)}. A apropriação exige 1.</small>
              <button type="button" className={styles.secondaryButton} disabled={loading || areaTotal <= 0 || Number(unitForm.privateArea) <= 0} onClick={() => onChange("idealFraction", (Number(unitForm.privateArea) / areaTotal).toFixed(10))}>Sugerir pela área privativa</button>
            </label>
            <label className={styles.filterControl}>
              <span>Área privativa</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={unitForm.privateArea}
                onChange={(event) => onChange("privateArea", event.target.value)}
              />
            </label>
            <label className={styles.filterControl}>
              <span>Área total</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={unitForm.totalArea}
                onChange={(event) => onChange("totalArea", event.target.value)}
              />
            </label>
            <label className={styles.filterControl}>
              <span>Preço de venda</span>
              <input
                type="text"
                inputMode="decimal"
                value={unitForm.salePrice}
                disabled={salePriceLocked}
                onChange={(event) => onChange("salePrice", formatCurrencyInput(event.target.value))}
                placeholder="0,00"
              />
              {salePriceLocked && !unitForm.salePrice && (
                <span className={styles.metricHint}>Para preencher o preço em branco, use Editar venda.</span>
              )}
            </label>
            <label className={styles.filterControl}>
              <span>Data de entrega <InfoTip floating label="Sobre a data de entrega">
                Data em que a unidade foi entregue ao comprador. Exemplo: 22/05/2026.
                Informe com status Entregue; a data não pode ser futura.
                Em branco, a entrega nova usa a data atual da empresa e uma data já registrada é preservada.
              </InfoTip></span>
              <input type="date" value={unitForm.deliveryDate} max={brazilTodayISO()}
                disabled={unitForm.status !== "delivered"}
                onChange={(event) => onChange("deliveryDate", event.target.value)} />
            </label>
            {mode === "edit" ? <UnitTrackingFields values={unitForm} onChange={onChange} className={styles.filterControl} /> : null}
            <label className={styles.filterControl}>
              <span>Status*</span>
              <select value={unitForm.status} onChange={(event) => onChange("status", event.target.value)} required>
                {unitStatusOptions
                  .filter((option) => option.value !== "terminated" || unitForm.status === "terminated")
                  .map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          </fieldset>
        </form>
    </UnitBankSlipDialogFrame>
  )
}

function ReserveUnitModal({ reserveForm, unit, people, onClose, onChange, onSubmit, loading }) {
  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label="Reservar unidade"
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>Reservar unidade {unit?.code}</h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        <form className={styles.modalBody} onSubmit={onSubmit}>
          <div className={styles.formGrid}>
            <PersonPicker
              label="Comprador*"
              value={reserveForm.buyerPersonId}
              onChange={(value) => onChange("buyerPersonId", value)}
              knownPeople={people}
              emptyLabel="Buscar comprador pelo nome"
              required
            />
            <label className={styles.filterControl}>
              <span>Expira em</span>
              <input
                type="date"
                value={reserveForm.reservationExpiresAt}
                onChange={(event) => onChange("reservationExpiresAt", event.target.value)}
              />
            </label>
          </div>
          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={styles.primaryButton} disabled={loading}>
              {loading ? "Reservando..." : "Reservar unidade"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

const saleRepassHelp = {
  financing: "Valor previsto do empréstimo habitacional que o banco vai repassar à empresa. Use o valor informado pelo banco na composição da venda.",
  fgts: "Parte do saldo do FGTS do comprador que será usada para pagar o imóvel. Informe o valor previsto para esta venda.",
  government_subsidy: "Benefício do programa habitacional que compõe o pagamento da venda. Informe o valor previsto para este imóvel.",
}

function SaleDocumentationEditor({ saleForm, onChange, documentationTypes, loadingDocumentationTypes, disabled }) {
  const documentationRows = saleForm.documentations ?? []
  const documentationTotal = sumSaleDocumentations(buildSaleDocumentationsFromForm(saleForm))

  const changeDocumentationRow = (key, changes) => {
    onChange(
      "documentations",
      documentationRows.map((row) => (row.key === key ? { ...row, ...changes } : row)),
    )
  }

  const removeDocumentationRow = (key) => {
    onChange(
      "documentations",
      documentationRows.filter((row) => row.key !== key),
    )
  }

  const addDocumentationRow = () => {
    onChange("documentations", [...documentationRows, makeSaleDocumentationRow()])
  }

  return (
    <div className={styles.card}>
      <div className={styles.scopeMeta}>
        <strong>Documentação</strong>
        <span className={styles.metricHint}>
          Avaliação, prefeitura, cartório, IPTU e outras taxas cobradas do comprador.{" "}
          <strong>Entram no saldo devedor.</strong>
        </span>
      </div>
      {documentationRows.map((documentationRow) => (
        <div key={documentationRow.key} className={styles.formGrid}>
          <div className={styles.filterControl}>
            <span>Tipo * <InfoTip floating insideLabel label="Sobre o tipo de documentação">Escolha ou cadastre a despesa cobrada do comprador, como cartório ou avaliação.</InfoTip></span>
            <CreatableCombobox
              allowCreate
              disabled={disabled}
              items={documentationTypes}
              loading={loadingDocumentationTypes}
              placeholder="Escolha ou digite um novo tipo"
              emptyMessage="Nenhum tipo cadastrado."
              notFoundMessage="Nenhum tipo encontrado."
              value={
                documentationRow.documentationTypeName
                  ? {
                      id: documentationRow.documentationTypeId || null,
                      name: documentationRow.documentationTypeName,
                    }
                  : null
              }
              onChange={(documentationType) =>
                changeDocumentationRow(documentationRow.key, {
                  documentationTypeId: documentationType?.id ?? "",
                  documentationTypeName: documentationType?.name ?? "",
                })
              }
            />
          </div>
          <label className={styles.filterControl}>
            <span>Valor * <InfoTip floating insideLabel label="Sobre o valor da documentação">Valor da despesa que será cobrada do comprador. Exemplo: R$ 500,00 de cartório.</InfoTip></span>
            <input
              type="text"
              inputMode="decimal"
              disabled={disabled}
              value={documentationRow.amount}
              onChange={(event) =>
                changeDocumentationRow(documentationRow.key, {
                  amount: formatCurrencyInput(event.target.value),
                })
              }
              placeholder="0,00"
            />
          </label>
          <div className={styles.filterControl}>
            <span>&nbsp;</span>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => removeDocumentationRow(documentationRow.key)}
              disabled={disabled}
            >
              <Trash2 size={16} />
              Remover
            </button>
          </div>
        </div>
      ))}
      <div className={styles.formGrid}>
        <div className={styles.filterControl}>
          <span>&nbsp;</span>
          <button type="button" className={styles.primaryButton} onClick={addDocumentationRow} disabled={disabled}>
            <Plus size={16} />
            Incluir documentação
          </button>
        </div>
        <div className={styles.filterControl}>
          <span>Total da documentação</span>
          <strong className={styles.installmentPreview}>
            {documentationTotal > 0 ? formatMoney(documentationTotal) : "-"}
          </strong>
        </div>
      </div>
    </div>
  )
}

function SaleUnitModal({
  financingOnly,
  forecastChanged,
  saleForm,
  unit,
  people,
  onClose,
  onChange,
  onSubmit,
  documentationTypes,
  loadingDocumentationTypes,
  loading,
  composition = { status: "ready", receivableTotal: null },
  bankRepasses,
  SaleAccounting,
  hasSegregatedAssets = false,
}) {
  const isDelivered = unit?.status === "delivered"
  const isEditing = unit?.status === "sold" || isDelivered
  const grossSalePrice = parseCurrencyFormValue(saleForm.salePrice)
  const discountAmount = parseCurrencyFormValue(saleForm.discountAmount)

  const sources = salePaymentSourceDefinitions.map((definition) => {
    const amountValue = parseCurrencyFormValue(saleForm[definition.amountField])
    const installments = Math.max(Number(saleForm[definition.installmentsField] || 1), 1)
    const generatesInstallments = SALE_INSTALLMENT_SOURCE_TYPES.includes(definition.sourceType)
    return {
      ...definition,
      amountValue,
      installments,
      generatesInstallments,
      installmentAmount: generatesInstallments && installments > 0 ? amountValue / installments : amountValue,
    }
  })

  const installmentSources = sources.filter((source) => source.generatesInstallments)
  const settlementSources = sources.filter((source) => !source.generatesInstallments)
  const downPaymentTotal = installmentSources.reduce((total, source) => total + source.amountValue, 0)
  const settlementTotal = settlementSources.reduce((total, source) => total + source.amountValue, 0)

  const documentationTotal = sumSaleDocumentations(buildSaleDocumentationsFromForm(saleForm))

  // SALDO = preço + documentação - desconto - entrada - financiamento - FGTS
  //         - subsídio - sinal.
  // É a conta do legado (Dwelling/Resume.cshtml). A documentação é repasse
  // cobrado do comprador: não vira parcela própria, dilui no saldo. O sinal
  // faltava aqui: o backend já o abatia e a tela não, então uma venda com
  // sinal lançado exibia saldo devedor que não existia mais.
  const commissionOffset = Number(composition.commissionOffset ?? 0)
  const balance =
    grossSalePrice
    + documentationTotal
    - discountAmount
    - downPaymentTotal
    - settlementTotal
    - commissionOffset
  const balanceInstallments = Math.max(Number(saleForm.installments || 1), 1)
  const balanceInstallmentAmount = balance > 0 ? balance / balanceInstallments : 0

  const downPaymentSummaryInstallments = installmentSources
    .filter((source) => source.amountValue > 0)
    .reduce((total, source) => total + source.installments, 0)

  // Tudo que o comprador deve pela unidade. O sinal entra porque e dinheiro que
  // ele paga pela venda -- so nao passa pelo contas a receber, por ser pago
  // direto ao corretor.
  const receivableTotal = downPaymentTotal + commissionOffset + Math.max(balance, 0)
  const installmentCount =
    installmentSources
      .filter((source) => source.amountValue > 0)
      .reduce((total, source) => total + source.installments, 0) +
    (balance > 0 ? balanceInstallments : 0)
  const exceedsPrice = grossSalePrice > 0 && balance < -0.01

  const compositionFailed = isEditing && composition.status === "failed"
  const compositionLoading = isEditing && composition.status === "loading"
  // Venda e contas a receber podem ter saído de sincronia (venda gravada antes
  // das fontes serem persistidas, parcela removida à mão). Salvar realinha os
  // dois, e um salto de valor aqui não pode passar sem o usuário ver.
  const divergesFromReceivable =
    isEditing && !isDelivered && downPaymentTotal > 0.01 &&
    composition.status === "ready" &&
    composition.receivableTotal != null &&
    Math.abs(Number(composition.receivableTotal) - receivableTotal) > 0.01

  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label={isEditing ? "Editar venda da unidade" : "Confirmar venda da unidade"}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>
            {isEditing ? "Editar venda da unidade" : "Confirmar venda da unidade"} {unit?.code}
          </h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        {SaleAccounting && <SaleAccounting />}
        <form className={styles.modalBody} onSubmit={onSubmit}>
          {isDelivered && (
            <p className={styles.metricHint}>Unidade entregue. Salve as alterações na composição da venda.</p>
          )}
          {isEditing && !isDelivered && !financingOnly ? (
            <p className={styles.metricHint}>
              {downPaymentTotal > 0.01
                ? "Salvar atualiza a venda e refaz as parcelas em aberto. As parcelas pagas são preservadas."
                : "Salvar atualiza a composição da venda e preserva as parcelas existentes, sem gerar cobrança pelo financiamento."}
            </p>
          ) : null}
          {compositionFailed ? (
            <p className={styles.metricHint}>
              <strong>A composição atual da venda não foi carregada.</strong> Feche e abra a edição novamente.
            </p>
          ) : null}
          {divergesFromReceivable && !financingOnly ? (
            <p className={styles.metricHint}>
              <strong>Atenção:</strong> o contas a receber desta unidade está em{" "}
              {formatMoney(composition.receivableTotal)} e a composição acima soma{" "}
              {formatMoney(receivableTotal)}. Salvar vai ajustar o total para{" "}
              {formatMoney(receivableTotal)} e refazer as parcelas em aberto. Confira antes de continuar.
            </p>
          ) : null}
          <div className={styles.salePeopleGrid}>
            <PersonPicker
              label="Comprador"
              labelHelp={<InfoTip floating insideLabel label="Sobre o comprador">Pessoa principal identificada como compradora no contrato da unidade. Busque pelo nome cadastrado.</InfoTip>}
              disabled={isDelivered}
              value={saleForm.buyerPersonId}
              onChange={(value) => onChange("buyerPersonId", value)}
              knownPeople={people}
              emptyLabel={isDelivered ? "Comprador não informado" : "Buscar comprador pelo nome"}
              required={!isDelivered && !financingOnly}
            />
            <PersonPicker
              label="Comprador secundário"
              labelHelp={<InfoTip floating insideLabel label="Sobre o comprador secundário">Outra pessoa identificada como compradora no mesmo contrato. Deixe em branco quando houver apenas um comprador.</InfoTip>}
              disabled={isDelivered}
              value={saleForm.secondaryBuyerPersonId}
              onChange={(value) => onChange("secondaryBuyerPersonId", value)}
              knownPeople={people}
              emptyLabel={isDelivered ? "Comprador secundário não informado" : "Buscar comprador secundário"}
            />
            <div className={styles.saleBrokerRow}>
              <PersonPicker
                label="Corretor"
                labelHelp={<InfoTip floating insideLabel label="Sobre o corretor">Pessoa que intermediou esta venda. Selecione o corretor cadastrado pelo nome.</InfoTip>}
                value={saleForm.brokerPersonId}
                onChange={(value) => onChange("brokerPersonId", value)}
                knownPeople={people}
                businessRole="broker"
                emptyLabel="Buscar corretor pelo nome"
              />
            </div>
          </div>
          <div className={styles.formGrid}>
            <label className={styles.filterControl}>
              <span>{isDelivered ? "Preço da venda" : "Preço da venda*"} <InfoTip floating insideLabel label="Sobre o preço da venda">Valor total negociado pelo imóvel, antes de descontar abatimentos e somar despesas de documentação.</InfoTip></span>
              <input
                type="text"
                inputMode="decimal"
                disabled={loading}
                value={saleForm.salePrice}
                onChange={(event) => onChange("salePrice", formatCurrencyInput(event.target.value))}
                placeholder="0,00"
              />
            </label>
            <label className={styles.filterControl}>
              <span>Desconto <InfoTip floating insideLabel label="Sobre o desconto">Valor em reais abatido do preço da venda. Exemplo: digite R$ 5.000,00 se esse foi o valor do abatimento acordado.</InfoTip></span>
              <input
                type="text"
                inputMode="decimal"
                value={saleForm.discountAmount}
                onChange={(event) => onChange("discountAmount", formatCurrencyInput(event.target.value))}
                placeholder="0,00"
              />
            </label>
            <label className={styles.filterControl}>
              <span>Assinatura do contrato <InfoTip floating insideLabel label="Sobre a data de assinatura">Dia em que as partes assinaram o contrato de venda da unidade.</InfoTip></span>
              <input
                type="date"
                value={saleForm.contractSignatureDate}
                onChange={(event) => onChange("contractSignatureDate", event.target.value)}
              />
            </label>
          </div>

          <div className={styles.card}>
            <div className={styles.scopeMeta}>
              <strong>Rescisão contratual</strong>
              <span className={styles.metricHint}>
                {saleForm.terminationTerms == null
                  ? "Regras de rescisão da venda não carregadas: as gravadas na venda serão mantidas."
                  : "Deduções aplicadas automaticamente se esta venda for distratada."}
              </span>
            </div>
            <TerminationTermsEditor
              terms={saleForm.terminationTerms}
              hasSegregatedAssets={hasSegregatedAssets}
              disabled={loading || saleForm.terminationTerms == null}
              onChange={(terms) => onChange("terminationTerms", terms)}
            />
          </div>

          <SaleDocumentationEditor
            saleForm={saleForm}
            onChange={onChange}
            documentationTypes={documentationTypes}
            loadingDocumentationTypes={loadingDocumentationTypes}
            disabled={loading || compositionLoading || compositionFailed}
          />

          <div className={styles.card}>
            <div className={styles.scopeMeta}>
              <strong>Previsão de repasse</strong>
              <span className={styles.metricHint}>Valores que devem entrar pelo banco e que compõem o preço da venda.</span>
            </div>
            {settlementSources.map((source) => (
              <div key={source.sourceType} className={styles.formGrid}>
                <label className={styles.filterControl}>
                  <span>{source.label} <InfoTip floating insideLabel label={`Sobre ${source.label}`}>{saleRepassHelp[source.sourceType]}</InfoTip></span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={saleForm[source.amountField]}
                    disabled={loading || compositionLoading || compositionFailed}
                    onChange={(event) =>
                      onChange(source.amountField, formatCurrencyInput(event.target.value))
                    }
                    placeholder="0,00"
                  />
                </label>
                <label className={styles.filterControl}>
                  <span>Previsão de liberação <InfoTip floating insideLabel label={`Sobre a previsão de liberação de ${source.label}`}>Data estimada em que esse valor será liberado pelo banco. Use a previsão informada para esta venda.</InfoTip></span>
                  <input
                    type="date"
                    disabled={loading || compositionLoading || compositionFailed}
                    value={saleForm[source.dueDateField]}
                    onChange={(event) => onChange(source.dueDateField, event.target.value)}
                  />
                </label>
                <div className={styles.filterControl}>
                  <span>Entra na venda como</span>
                  <strong className={styles.installmentPreview}>
                    {source.amountValue > 0 ? `${formatMoney(source.amountValue)} a vista` : "-"}
                  </strong>
                </div>
              </div>
            ))}
            {isDelivered && (
              <p className={styles.rowSecondaryText}>
                Atualize os valores conforme a documentação do banco chegar. Simulação e pré-aprovação
                podem mudar até o contrato definitivo registrado. Salvar não registra recebimento nem
                altera cobranças ou lançamentos contábeis.
              </p>
            )}
            <div className={styles.saleFinancingStatus} role="group" aria-label="Conclusão do financiamento">
              <label className={styles.saleFinancingCompleted}>
                <input
                  type="checkbox"
                  checked={saleForm.financingCompleted}
                  disabled={loading || compositionLoading || compositionFailed}
                  onChange={(event) => {
                    onChange("financingCompleted", event.target.checked)
                    if (!event.target.checked) onChange("financingDate", "")
                  }}
                />
                <span>Financiamento concluído <InfoTip floating insideLabel label="Sobre financiamento concluído">Indica se o financiamento da venda foi concluído. Consulte Recebimentos do banco para ver os valores recebidos.</InfoTip></span>
              </label>
              <label className={styles.filterControl}>
                <span>Data do financiamento{saleForm.financingCompleted && (!unit?.financingCompleted || unit?.financingDate) ? " *" : ""} <InfoTip floating insideLabel label="Sobre a data do financiamento">Data da conclusão do financiamento. A data de cada depósito aparece em Recebimentos do banco.</InfoTip></span>
                <input
                  type="date"
                  value={saleForm.financingDate}
                  required={saleForm.financingCompleted && (!unit?.financingCompleted || Boolean(unit?.financingDate))}
                  disabled={loading || compositionLoading || compositionFailed || (!saleForm.financingCompleted && !saleForm.financingDate)}
                  max={brazilTodayISO()}
                  onChange={(event) => onChange("financingDate", event.target.value)}
                />
              </label>
            </div>
            {isEditing && bankRepasses && (forecastChanged
              ? <p className={styles.metricHint}>Salve a previsão de repasse para registrar um depósito com os valores atualizados.</p>
              : bankRepasses)}
          </div>

          {isEditing ? (
            <div className={styles.card}>
              <div className={styles.scopeMeta}>
                <strong>Cobrado do comprador</strong>
                <span className={styles.metricHint}>
                  {isDelivered
                    ? "As parcelas existentes podem ser consultadas na aba Parcelas."
                    : <>Definido quando a venda foi confirmada. Para alterar entrada, quantidade de parcelas ou
                        vencimento, use <strong>Refazer plano de pagamento</strong> na aba Parcelas.</>}
                </span>
              </div>
              <div className={styles.formGrid}>
                <div className={styles.filterControl}>
                  <span>Entrada</span>
                  <strong className={styles.installmentPreview}>
                    {downPaymentTotal > 0
                      ? `${formatMoney(downPaymentTotal)} em ${downPaymentSummaryInstallments}x`
                      : "-"}
                  </strong>
                </div>
                <div className={styles.filterControl}>
                  <span>Saldo devedor</span>
                  <strong className={styles.installmentPreview}>
                    {isDelivered
                      ? (grossSalePrice > 0 ? formatMoney(Math.max(balance, 0)) : "-")
                      : (balance > 0 ? `${balanceInstallments} x ${formatMoney(balanceInstallmentAmount)}` : "-")}
                  </strong>
                  <span className={styles.rowSecondaryText}>
                    preço + documentação - desconto - entrada - liberações do banco - sinal
                  </span>
                </div>
                <div className={styles.filterControl}>
                  <span>1º vencimento do saldo</span>
                  <strong className={styles.installmentPreview}>
                    {saleForm.firstDueDate ? formatDate(saleForm.firstDueDate) : "não definido"}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
          <div className={styles.card}>
            <div className={styles.scopeMeta}>
              <strong>Cobrado do comprador</strong>
              <span className={styles.metricHint}>
                Gera contas a receber. O valor informado e o <strong>total da fonte</strong> e e dividido pela
                quantidade de parcelas. O <strong>saldo</strong> abaixo e o que sobra depois da documentação e
                das liberações do banco informadas acima.
              </span>
            </div>
            {installmentSources.map((source) => (
              <div key={source.sourceType} className={styles.formGrid}>
                <label className={styles.filterControl}>
                  <span>{source.label} - valor total</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={saleForm[source.amountField]}
                    onChange={(event) =>
                      onChange(source.amountField, formatCurrencyInput(event.target.value))
                    }
                    placeholder="0,00"
                  />
                </label>
                <label className={styles.filterControl}>
                  <span>Parcelas</span>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={saleForm[source.installmentsField]}
                    onChange={(event) => onChange(source.installmentsField, event.target.value)}
                  />
                </label>
                <label className={styles.filterControl}>
                  <span>1º vencimento</span>
                  <input
                    type="date"
                    value={saleForm[source.dueDateField]}
                    onChange={(event) => onChange(source.dueDateField, event.target.value)}
                  />
                </label>
                <div className={styles.filterControl}>
                  <span>Fica</span>
                  <strong className={styles.installmentPreview}>
                    {source.amountValue > 0
                      ? `${source.installments} x ${formatMoney(source.installmentAmount)}`
                      : "-"}
                  </strong>
                </div>
              </div>
            ))}

            <div className={styles.formGrid}>
              <div className={styles.filterControl}>
                <span>Saldo devedor</span>
                <strong className={styles.installmentPreview}>
                  {grossSalePrice > 0 ? formatMoney(Math.max(balance, 0)) : "-"}
                </strong>
                <span className={styles.rowSecondaryText}>
                  preço + documentação - desconto - entrada - liberações do banco - sinal
                </span>
              </div>
              <div className={styles.filterControl}>
                <span>Parcelamento do saldo</span>
                <strong className={styles.installmentPreview}>
                  {balance > 0 ? `${balanceInstallments} x ${formatMoney(balanceInstallmentAmount)}` : "-"}
                </strong>
                <span className={styles.rowSecondaryText}>
                  o saldo nasce em parcela única; para dividir, use Refazer plano de pagamento na aba
                  Parcelas
                </span>
              </div>
            </div>
          </div>
          )}

          {isDelivered && (
            <label className={styles.filterControl}>
              <span>Motivo da alteração dos valores * <InfoTip floating insideLabel label="Sobre o motivo da alteração">Explique a alteração dos valores da unidade entregue. Exemplo: a Caixa confirmou um valor diferente no contrato definitivo. O motivo fica no Histórico.</InfoTip></span>
              <textarea rows={3} maxLength={2000} value={saleForm.changeReason ?? ""}
                onChange={(event) => onChange("changeReason", event.target.value)}
                placeholder="Ex.: atualização conforme contrato definitivo do banco" />
              <span className={styles.rowSecondaryText}>
                Obrigatório quando houver alteração de valores. A mudança fica no Histórico da moradia.
              </span>
            </label>
          )}

          <label className={styles.filterControl}>
            <span>Observação <InfoTip floating insideLabel label="Sobre a observação">Anote informações úteis para consultar a venda depois, como condições acordadas, pendências ou referências do contrato.</InfoTip></span>
            <textarea
              rows={3}
              value={saleForm.saleNotes}
              onChange={(event) => onChange("saleNotes", event.target.value)}
              placeholder="Condições acordadas, pendências, referências do contrato"
            />
          </label>

          <div className={styles.card}>
            <strong>Composição da venda</strong>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <tbody>
                  <tr>
                    <td>Preço da venda</td>
                    <td className={styles.textRight}>{isDelivered && grossSalePrice <= 0 ? "-" : formatMoney(grossSalePrice)}</td>
                  </tr>
                  <tr>
                    <td>Documentação</td>
                    <td className={styles.textRight}>+ {formatMoney(documentationTotal)}</td>
                  </tr>
                  <tr>
                    <td>Desconto</td>
                    <td className={styles.textRight}>- {formatMoney(discountAmount)}</td>
                  </tr>
                  <tr>
                    <td>Previsão de repasse (subsídio + FGTS + financiamento)</td>
                    <td className={styles.textRight}>- {formatMoney(settlementTotal)}</td>
                  </tr>
                  <tr>
                    <td>Entrada</td>
                    <td className={styles.textRight}>- {formatMoney(downPaymentTotal)}</td>
                  </tr>
                  <tr>
                    <td>
                      Sinal
                      <div className={styles.rowSecondaryText}>pago ao corretor, fora do contas a receber</div>
                    </td>
                    <td className={styles.textRight}>- {formatMoney(commissionOffset)}</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>{isDelivered ? "Saldo da composição" : "Saldo devedor"}</strong>
                      <div className={styles.rowSecondaryText}>
                        {isDelivered ? "valor calculado; as cobranças existentes permanecem iguais" : "ainda sem cobrança lançada"}
                      </div>
                    </td>
                    <td className={styles.textRight}>
                      <strong>{isDelivered && grossSalePrice <= 0 ? "-" : formatMoney(Math.max(balance, 0))}</strong>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>{isDelivered ? "Composição do comprador (entrada + sinal + saldo)" : "Total devido pelo comprador (entrada + sinal + saldo)"}</strong>
                      <div className={styles.rowSecondaryText}>
                        {!isDelivered && (installmentCount ? `${installmentCount} parcela(s) no total` : "nenhuma parcela")}
                      </div>
                    </td>
                    <td className={styles.textRight}>
                      <strong>{isDelivered && grossSalePrice <= 0 ? "-" : formatMoney(receivableTotal)}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <span className={exceedsPrice || grossSalePrice <= 0 ? styles.badgeMuted : styles.badgeSuccess}>
              {grossSalePrice <= 0
                ? (isDelivered ? "Preço da venda não informado" : "Informe o preço da venda")
                : exceedsPrice
                  ? (isEditing
                    ? `Diferença de composição para conferência: ${formatMoney(Math.abs(balance))}. Não impede salvar.`
                    : `Composição excede o preço mais a documentação em ${formatMoney(Math.abs(balance))}`)
                  : `${isDelivered ? "Composição do comprador" : "Cobrança do comprador"}: ${formatMoney(receivableTotal)}`}
            </span>
          </div>

          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={loading || compositionLoading || compositionFailed}
            >
              {compositionLoading
                ? "Carregando composição..."
                : loading
                  ? isEditing
                    ? "Salvando..."
                    : "Confirmando..."
                  : isEditing
                    ? "Salvar venda"
                    : "Confirmar venda"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function MeasurementItemsPanel({
  schedulePhases,
  contractWork,
  units,
  phase,
  bridge,
  measurement,
  unit,
  items,
  people,
  serviceTemplates,
  serviceTemplatesRestricted = false,
  loadingServiceTemplates,
  importingServiceTemplates,
  onImportServiceTemplates,
  loading,
  error,
  saving,
  onRetry,
  onCreateItem,
  onCreateContractItems,
  onSavePeriod,
  onDeleteItem,
  onCreateInspection,
  onVerifyInspection,
  onVerifyAllPendingInspections,
  onDeleteInspection,
  onCreateOccurrence,
  onResolveOccurrence,
  onDeleteOccurrence,
}) {
  const serviceImportRef = useRef(null)
  const [itemForm, setItemForm] = useState(defaultMeasurementItemForm)
  const [contractPricingMode, setContractPricingMode] = useState(null)
  const [expandedItemId, setExpandedItemId] = useState(null)

  const isLocked = !measurementEditable(measurement) || bridge?.canUpdate?.("construction_measurements") === false
  const controlOnly = measurementPurpose(measurement) === "CONTROL"
  const byService = contractWork && controlOnly
  const [addingService, setAddingService] = useState(false)
  const blockers = measurementInspectionBlockers(measurement, items, unit, contractWork)
  const itemsTotal = items.reduce((total, item) => total + Number(item.amount ?? 0), 0)
  // O que importa agora e o que BLOQUEIA o envio: linha reprovada sem
  // reinspecao aprovada. O pendente vira o numero secundario.
  const blockingLines = items.reduce((total, item) => total + countBlockingLines(item.inspections), 0)
  const pendingLines = items.reduce((total, item) => total + countPendingLines(item.inspections), 0)
  const openOccurrences = items.reduce(
    (total, item) => total + item.occurrences.filter((occurrence) => occurrence.status === "open").length,
    0
  )

  const handleItemChange = (field, value) => {
    setItemForm((currentForm) => ({ ...currentForm, [field]: value }))
  }

  const handleItemSubmit = async (event) => {
    event.preventDefault()
    const created = await onCreateItem(itemForm.subcontractItemId ? { ...itemForm, amount: null } : itemForm)
    if (created) {
      setItemForm(defaultMeasurementItemForm)
    }
  }

  return (
    <div className={styles.measurementItemsContent}>
          <div className={`${styles.integrationGrid} ${styles.measurementSummary}`}>
            <article className={styles.integrationCard}>
              <h3>{byService ? "Serviços com etapa" : "Total dos itens"}</h3>
              <p className={styles.metricValue}>
                {byService ? `${items.filter((item) => item.schedulePhaseId || measurement.schedulePhaseId).length} de ${items.length}` : formatMoney(itemsTotal)}
              </p>
              <p className={styles.metricHint}>
                {byService ? (isLocked ? "OS de controle" : "Escolha a etapa na linha ou use o padrão da OS.") : `${items.length} item(ns) de serviço`}
              </p>
            </article>
            <article className={styles.integrationCard}>
              <h3>Linhas bloqueando</h3>
              <p className={styles.metricValue}>{blockingLines}</p>
              <p className={styles.metricHint}>
                reprovadas sem reinspeção aprovada · {pendingLines} ainda não verificada(s)
              </p>
            </article>
            <article className={styles.integrationCard}>
              <h3>Ocorrências abertas</h3>
              <p className={styles.metricValue}>{openOccurrences}</p>
              <p className={styles.metricHint}>problema sem solução registrada</p>
            </article>
          </div>

          {measurement.executionReview?.reason && (
            <div className={styles.card}>
              <strong>Justificativa da exceção</strong>
              {measurement.executionReview.warnings.map((warning, index) => <p key={index}>{warning}</p>)}
              <p>{measurement.executionReview.reason}</p>
            </div>
          )}
          {!isLocked && !loading && blockers.length > 0 && (
            <div className={styles.card} role="status">
              <strong>Antes de enviar para aprovação</strong>
              {blockers.map((blocker) => <p className={styles.metricHint} key={blocker}>{blocker}</p>)}
            </div>
          )}
          {isLocked ? (
            <p className={styles.metricHint}>
              Medição {measurementStatusLabel[measurement.status] ?? measurement.status} - itens em somente leitura.
            </p>
          ) : measurement.subcontractId && contractPricingMode !== "MEASURED" ? (
            <ContractMeasureItems
              units={units}
              phase={phase}
              onRetry={onRetry}
              bridge={bridge}
              measurement={measurement}
              items={items}
              people={people}
              serviceTemplates={serviceTemplates}
              saving={saving}
              onCreateItems={onCreateContractItems}
              onPricingMode={setContractPricingMode}
            />
          ) : byService && items.length > 0 && !addingService ? (
            <div className={styles.filtersFooter}>
              <button type="button" className={styles.secondaryButton} onClick={() => setAddingService(true)}>
                <Plus size={16} aria-hidden="true" /> Novo serviço
              </button>
            </div>
          ) : (
            <form className={`${styles.card} ${serviceFormStyles.form}`} onSubmit={handleItemSubmit}>
              <div className={serviceFormStyles.header}>
                <strong className={serviceFormStyles.heading}>
                  {controlOnly ? "Novo serviço · OS de controle" : measurement.subcontractId ? "Novo serviço medido · Contrato" : "Novo serviço medido · Serviço avulso"}
                  <InfoTip floating insideLabel label="Sobre o lançamento do serviço">
                    {measurement.subcontractId
                      ? "Informe o valor executado neste serviço. O lançamento reserva o saldo do contrato; o pagamento pelo título não abate esse saldo novamente."
                      : "Sem contrato vinculado. Para usar um contrato, selecione-o na aba Dados principais."}
                  </InfoTip>
                </strong>
                <div className={serviceFormStyles.actions}>
                  {byService && items.length > 0 && (
                    <button type="button" className={styles.secondaryButton} onClick={() => setAddingService(false)}>
                      Recolher formulário
                    </button>
                  )}
                  <button type="button" className={styles.secondaryButton}
                    disabled={importingServiceTemplates || saving} onClick={() => serviceImportRef.current?.click()}>
                    <Upload size={16} aria-hidden="true" />
                    {importingServiceTemplates ? "Importando..." : "Importar planilha (FVS)"}
                  </button>
                  <input
                    ref={serviceImportRef}
                    type="file"
                    accept=".xlsx,.xlsm"
                    multiple
                    hidden
                    disabled={importingServiceTemplates}
                    onChange={async (event) => {
                      const files = Array.from(event.target.files ?? [])
                      event.target.value = ""
                      const importedIds = await onImportServiceTemplates(files)
                      if (importedIds?.length === 1) {
                        handleItemChange("serviceTemplateId", importedIds[0])
                      }
                    }}
                  />
                </div>
              </div>
              <div className={`${serviceFormStyles.grid} ${controlOnly ? serviceFormStyles.controlGrid : ""}`}>
                <label className={`${styles.filterControl} ${serviceFormStyles.catalog}`}>
                  <span className={serviceFormStyles.fieldLabel}>
                    {serviceTemplatesRestricted ? "Serviço da obra*" : measurement.subcontractId ? "Serviço do catálogo*" : "Serviço do catálogo"}
                    <InfoTip floating insideLabel label="Sobre o catálogo de serviços">
                      {loadingServiceTemplates ? "Carregando catálogo de serviços..." : serviceTemplatesRestricted
                        ? `${serviceTemplates.length} serviço(s) da lista desta obra, definida na aba Serviços da obra`
                        : serviceTemplates.length ? `Todo o catálogo (${serviceTemplates.length} serviço(s)). Para limitar, marque os serviços na aba Serviços da obra`
                        : "Catálogo vazio - importe a planilha de verificação de serviço (FVS) da Caixa"}
                    </InfoTip>
                  </span>
                  <select
                    title={serviceTemplates.find((template) => template.id === itemForm.serviceTemplateId)?.name || undefined}
                    value={itemForm.serviceTemplateId}
                    onChange={(event) => handleItemChange("serviceTemplateId", event.target.value)}
                    disabled={loadingServiceTemplates}
                    required={serviceTemplatesRestricted || Boolean(measurement.subcontractId)}
                  >
                    <option value="">
                      {serviceTemplatesRestricted
                        ? "Escolha um serviço da obra"
                        : serviceTemplates.length
                          ? "Serviço fora do catálogo"
                          : "Catálogo vazio"}
                    </option>
                    {serviceTemplates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name} ({template.items.length} item(ns) de inspeção)
                      </option>
                    ))}
                  </select>
                </label>
                {!controlOnly && <label className={`${styles.filterControl} ${serviceFormStyles.amount}`}>
                  <span className={serviceFormStyles.fieldLabel}>Valor* <InfoTip floating insideLabel label="Sobre o valor do serviço">
                    Valor executado neste serviço, em reais. No contrato por valor global por serviços, reserva o saldo disponível ao adicionar; pagar a DNF não desconta o contrato novamente. Exemplo: R$ 2.500,00.
                  </InfoTip></span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={itemForm.amount}
                    disabled={Boolean(measurement.subcontractId) && contractPricingMode !== "MEASURED"}
                    onChange={(event) => handleItemChange("amount", formatCurrencyInput(event.target.value))}
                    placeholder="0,00"
                    required
                  />
                </label>}
                <label className={`${styles.filterControl} ${serviceFormStyles.description}`}>
                  <span className={serviceFormStyles.fieldLabel}>
                    {itemForm.serviceTemplateId || serviceTemplatesRestricted ? "Observação (opcional)" : "Serviço medido*"}
                    <InfoTip floating insideLabel label="Sobre a descrição do serviço">Com serviço do catálogo, informe apenas o local ou detalhe da execução, como banheiro da suíte. Sem catálogo, descreva o serviço executado.</InfoTip>
                  </span>
                  <input
                    type="text"
                    value={itemForm.description}
                    onChange={(event) => handleItemChange("description", event.target.value)}
                    placeholder={
                      itemForm.serviceTemplateId || serviceTemplatesRestricted
                        ? "Local ou detalhe, ex.: banheiro da suíte"
                        : "Alvenaria de vedação do pavimento 3"
                    }
                    required={!itemForm.serviceTemplateId && !serviceTemplatesRestricted}
                  />
                </label>
                <div className={serviceFormStyles.inspector}>
                <PersonPicker
                  label="Inspetor responsável"
                  labelHelp={<InfoTip floating insideLabel label="Sobre o inspetor responsável">Pessoa responsável pela verificação do serviço. O parecer da FVS é registrado pelo próprio inspetor da rodada.</InfoTip>}
                  value={itemForm.inspectorPersonId}
                  onChange={(value) => handleItemChange("inspectorPersonId", value)}
                  knownPeople={people}
                  emptyLabel="Buscar inspetor pelo nome"
                />
                </div>
                <label className={`${styles.filterControl} ${serviceFormStyles.start}`}>
                  <span className={serviceFormStyles.fieldLabel}>Início da execução <InfoTip floating insideLabel label="Sobre o início da execução">Data em que o serviço começou na unidade. Não pode estar no futuro. O término é informado no serviço lançado, após concluir a FVS.</InfoTip></span>
                  <input
                    type="date"
                    value={itemForm.startDate}
                    onChange={(event) => handleItemChange("startDate", event.target.value)}
                  />
                </label>
              </div>
              <div className={styles.filtersFooter}>
                <button type="submit" className={styles.primaryButton} disabled={saving}>
                  <Plus size={16} />
                  Adicionar item
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className={styles.empty}>
              <RefreshCw className={styles.spinIcon} size={16} />
              Carregando itens...
            </div>
          ) : error ? (
            <div className={styles.empty}>
              <span>{error}</span>
              <button type="button" className={styles.secondaryButton} onClick={onRetry}>
                <RefreshCw size={16} />
                Tentar novamente
              </button>
            </div>
          ) : !items.length ? (
            <div className={styles.empty}>
              Nenhum serviço lançado. Inclua os serviços e conclua a FVS antes de enviar a medição.
            </div>
          ) : (
            <div className={byService ? styles.serviceList : styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Seq.</th>
                    <th>Serviço</th>
                    <th>Período</th>
                    <th>{byService ? "Etapa do serviço*" : "Valor"}</th>
                    <th>Inspeção</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <MeasurementItemRow
                      phases={byService ? schedulePhases : null}
                      defaultPhase={phase}
                      key={item.id}
                      bridge={bridge}
                      item={item}
                      serviceName={
                        item.serviceTemplateName ??
                        serviceTemplates.find((template) => template.id === item.serviceTemplateId)?.name ??
                        null
                      }
                      people={people}
                      isLocked={isLocked}
                      saving={saving}
                      expanded={expandedItemId === item.id}
                      onToggle={() => setExpandedItemId(expandedItemId === item.id ? null : item.id)}
                      onSavePeriod={onSavePeriod}
                      onDeleteItem={onDeleteItem}
                      onCreateInspection={onCreateInspection}
                      onVerifyInspection={onVerifyInspection}
                      onVerifyAllPendingInspections={onVerifyAllPendingInspections}
                      onDeleteInspection={onDeleteInspection}
                      onCreateOccurrence={onCreateOccurrence}
                      onResolveOccurrence={onResolveOccurrence}
                      onDeleteOccurrence={onDeleteOccurrence}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <MeasurementFinancialPanel key={measurement.id} bridge={bridge} measurement={measurement} onRefresh={onRetry} />
    </div>
  )
}

function MeasurementAmountWarning({ message }) {
  const [value, service, ...warnings] = message.split("\n")
  return (
    <span className={styles.amountWarning}>
      <strong>{value}</strong>
      {service && <span>{sheetLabel(service)}</span>}
      {warnings.map((warning) => <span key={warning}>{warning}</span>)}
    </span>
  )
}

function MeasurementItemPeriod({ item, saving, readOnly, onSave }) {
  const [startDate, setStartDate] = useState(item.startDate?.slice(0, 10) ?? "")
  const [endDate, setEndDate] = useState(item.endDate?.slice(0, 10) ?? "")
  const [amount, setAmount] = useState(formatCurrencyFromNumber(item.amount))
  const manualAmount = !item.subcontractItemId && Number(item.amount) > 0
  const amountChanged = manualAmount && amount !== formatCurrencyFromNumber(item.amount)
  const periodChanged = startDate !== (item.startDate?.slice(0, 10) ?? "") || endDate !== (item.endDate?.slice(0, 10) ?? "")
  const canConclude = Boolean(item.inspections?.length) && !countPendingLines(item.inspections) && !countBlockingLines(item.inspections)
  useEffect(() => {
    setStartDate(item.startDate?.slice(0, 10) ?? "")
    setEndDate(item.endDate?.slice(0, 10) ?? "")
    setAmount(formatCurrencyFromNumber(item.amount))
  }, [item.startDate, item.endDate, item.amount])
  if (readOnly) return null
  return <form className={`${styles.measurementPeriod} ${manualAmount ? styles.periodWithAmount : ""}`} onSubmit={async (event) => {
    event.preventDefault()
    await onSave(item, { ...(periodChanged ? { startDate, endDate } : {}), ...(amountChanged ? { amount } : {}) })
  }}>
    {manualAmount && <label className={styles.filterControl}>
      <span>Valor do serviço*</span>
      <input type="text" inputMode="decimal" placeholder="0,00" required disabled={saving} value={amount}
        onChange={(event) => setAmount(formatCurrencyInput(event.target.value))} />
    </label>}
    <label className={styles.filterControl}>
      <span>Início da execução <InfoTip floating insideLabel label="Sobre o início do serviço">Data real em que o serviço começou. Não pode estar no futuro nem ser posterior ao término.</InfoTip></span>
      <input type="date" value={startDate} disabled={saving} onChange={(event) => setStartDate(event.target.value)} />
    </label>
    <label className={styles.filterControl}>
      <span>Término da execução <InfoTip floating insideLabel label="Como concluir o serviço">Informe a data real de término depois de aprovar ou dispensar todas as linhas da FVS. Não pode estar no futuro. Salvar essa data registra a conclusão do serviço; depois envie a medição para aprovação.</InfoTip></span>
      <input type="date" value={endDate} min={startDate || undefined} disabled={saving || !canConclude}
        onChange={(event) => setEndDate(event.target.value)} />
    </label>
    <button type="submit" className={styles.primaryButton}
      disabled={saving || (periodChanged && Boolean(endDate) && !canConclude) || (!periodChanged && !amountChanged)
        || (amountChanged && parseCurrencyFormValue(amount) <= 0)}>
      {saving ? "Salvando..." : amountChanged ? "Salvar alterações" : endDate ? "Salvar conclusão" : "Salvar início"}
    </button>
    {!canConclude && <p className={styles.metricHint}>Conclua as verificações pendentes e reinspeções da FVS para liberar o término.</p>}
  </form>
}

function ServicePhase({ item, phases, defaultPhase, locked, saving, onSave }) {
  const [feedback, setFeedback] = useState("")
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(""), 2400)
    return () => clearTimeout(timer)
  }, [feedback])
  const selected = item.schedulePhaseId ? phases.find((row) => row.id === item.schedulePhaseId) : defaultPhase
  if (locked) return selected?.name ?? "Sem etapa"
  return (
    <div className={`${styles.filterControl} ${styles.servicePhase}`}>
      <select
        aria-label={`Etapa do serviço ${item.sequenceNumber} · ${item.description}`}
        title={selected?.name ?? "Escolha a etapa antes de enviar"}
        value={item.schedulePhaseId ?? ""}
        disabled={saving}
        onChange={async (event) => {
          setFeedback("")
          if (await onSave(item, { schedulePhaseId: event.target.value || null })) {
            setFeedback("Alteração salva")
          }
        }}
      >
        <option value="">{defaultPhase ? `Padrão · ${defaultPhase.name}` : "Selecione a etapa"}</option>
        {phases.map((phase) => (
          <option key={phase.id} value={phase.id} disabled={phase.status === "cancelled"}>
            {phase.sequenceOrder} · {phase.name}
          </option>
        ))}
      </select>
      <span role="status" className={styles.phaseSaved}>{feedback}</span>
    </div>
  )
}

function MeasurementItemRow({
  phases,
  defaultPhase,
  bridge,
  item,
  serviceName = null,
  people,
  isLocked,
  saving,
  expanded,
  onToggle,
  onSavePeriod,
  onDeleteItem,
  onCreateInspection,
  onVerifyInspection,
  onVerifyAllPendingInspections,
  onDeleteInspection,
  onCreateOccurrence,
  onResolveOccurrence,
  onDeleteOccurrence,
}) {
  const [occurrenceForm, setOccurrenceForm] = useState(defaultOccurrenceForm)
  const [solutionDrafts, setSolutionDrafts] = useState({})

  const inspectorNameById = useMemo(
    () => Object.fromEntries(people.map((person) => [person.id, person.name])),
    [people]
  )

  const handleOccurrenceSubmit = async (event) => {
    event.preventDefault()
    const created = await onCreateOccurrence(item.id, occurrenceForm)
    if (created) {
      setOccurrenceForm(defaultOccurrenceForm)
    }
  }

  return (
    <>
      <tr className={phases ? styles.serviceRow : undefined}>
        <td>{item.sequenceNumber}</td>
        <td>
          <strong>{sheetLabel(serviceName ?? item.description)}</strong>
          <div className={styles.rowSecondaryText}>
            {[
              serviceName && item.description !== serviceName ? sheetLabel(item.description) : null,
              item.productDescription,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
        </td>
        <td>
          {item.startDate ? formatDate(item.startDate) : "-"}
          <div className={styles.rowSecondaryText}>{item.endDate ? `Concluído em ${formatDate(item.endDate)}` : isLocked ? "Término não informado" : "Término pendente"}</div>
        </td>
        <td>
          {phases && <span className={styles.phaseCaption}>Etapa do serviço*</span>}
          {phases ? (
            <ServicePhase item={item} phases={phases} defaultPhase={defaultPhase} locked={isLocked} saving={saving} onSave={onSavePeriod} />
          ) : (
            <>
              {formatMoney(item.amount)}
              {item.subcontractItemId && item.quantity != null && (
                <div className={styles.rowSecondaryText}>
                  {formatSheetQuantity(item.quantity)}{item.contractSnapshot?.unit_of_measure && `\u00a0${item.contractSnapshot.unit_of_measure}`}
                </div>
              )}
            </>
          )}
        </td>
        <td>
          <span className={styles.statusPill}>
            {itemStatusLabel[item.inspectionStatus] ?? item.inspectionStatus}
          </span>
          <div className={styles.rowSecondaryText}>
            {item.inspections.length} {item.inspections.length === 1 ? "inspeção" : "inspeções"}
            {countBlockingLines(item.inspections) > 0 && ` · ${countBlockingLines(item.inspections)} aguardando reinspeção`}
            {item.occurrences.some((o) => o.status === "open") && " · Com ocorrência aberta"}
          </div>
        </td>
        <td>
          <div className={styles.rowActions}>
            <button type="button" className={styles.iconButton} onClick={onToggle}>
              <ShieldCheck size={14} />
              {expanded ? "Recolher" : "FVS e conclusão"}
            </button>
            {isLocked ? null : (
              <button
                type="button"
                className={`${styles.iconButton} ${styles.dangerButton}`}
                onClick={() => onDeleteItem(item)}
                disabled={saving}
              >
                <Trash2 size={14} />
                Excluir
              </button>
            )}
          </div>
        </td>
      </tr>
      {expanded ? (
        <tr>
          <td colSpan={6}>
            <div className={`${styles.card} ${styles.measurementItemDetails}`}>
              <MeasurementItemPeriod item={item} saving={saving} readOnly={isLocked} onSave={onSavePeriod} />
              <strong>Ficha de verificação de serviço (FVS)</strong>
              <InspectionChecklist
                bridge={bridge}
                item={item}
                people={people}
                saving={saving}
                isLocked={isLocked}
                canVerify={typeof bridge?.canUpdate === "function" ? bridge.canUpdate("construction_inspection_verdict") : true}
                canWaive={typeof bridge?.canDelete === "function" ? bridge.canDelete("construction_inspection_verdict") : true}
                onVerifyInspection={onVerifyInspection}
                onVerifyAllPending={onVerifyAllPendingInspections}
                onDeleteInspection={onDeleteInspection}
                onCreateInspection={(lineData) => onCreateInspection(item.id, lineData)}
              />

              <strong>Ocorrências</strong>
              {item.occurrences.length ? (
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Seq.</th>
                        <th>Problema</th>
                        <th>Solução</th>
                        <th>Status</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {item.occurrences.map((occurrence) => (
                        <tr key={occurrence.id}>
                          <td>{occurrence.sequenceNumber}</td>
                          <td>
                            {occurrence.problem}
                            <div className={styles.rowSecondaryText}>
                              {occurrence.openedAt ? formatDate(occurrence.openedAt) : "-"}
                              {occurrence.inspectorPersonId
                                ? ` - ${inspectorNameById[occurrence.inspectorPersonId] ?? "inspetor"}`
                                : ""}
                            </div>
                          </td>
                          <td>
                            {occurrence.status === "open" && !isLocked ? (
                              <input
                                type="text"
                                value={solutionDrafts[occurrence.id] ?? ""}
                                onChange={(event) =>
                                  setSolutionDrafts((drafts) => ({
                                    ...drafts,
                                    [occurrence.id]: event.target.value,
                                  }))
                                }
                                placeholder="Descreva a solução"
                              />
                            ) : (
                              occurrence.solution || "-"
                            )}
                          </td>
                          <td>
                            <span className={styles.statusPill}>
                              {occurrenceStatusLabel[occurrence.status] ?? occurrence.status}
                            </span>
                            <div className={styles.rowSecondaryText}>
                              {occurrence.closedAt ? formatDate(occurrence.closedAt) : ""}
                            </div>
                          </td>
                          <td>
                            <div className={styles.rowActions}>
                              {isLocked ? null : (
                                <>
                                  {occurrence.status === "open" ? (
                                    <button
                                      type="button"
                                      className={styles.iconButton}
                                      onClick={async () => {
                                        const resolved = await onResolveOccurrence(
                                          occurrence,
                                          solutionDrafts[occurrence.id] ?? ""
                                        )
                                        if (resolved) {
                                          setSolutionDrafts((drafts) => ({ ...drafts, [occurrence.id]: "" }))
                                        }
                                      }}
                                      disabled={saving}
                                    >
                                      <CheckCircle size={14} />
                                      Resolver
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    className={`${styles.iconButton} ${styles.dangerButton}`}
                                    onClick={() => onDeleteOccurrence(occurrence)}
                                    disabled={saving}
                                    aria-label="Excluir ocorrência"
                                    title="Excluir ocorrência"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className={styles.metricHint}>Nenhuma ocorrência registrada.</p>
              )}

              {isLocked ? null : (
                <form className={styles.formGrid} onSubmit={handleOccurrenceSubmit}>
                  <label className={styles.filterControl}>
                    <span>Novo problema*</span>
                    <input
                      type="text"
                      value={occurrenceForm.problem}
                      onChange={(event) =>
                        setOccurrenceForm((form) => ({ ...form, problem: event.target.value }))
                      }
                      placeholder="Trinca na alvenaria junto ao pilar"
                      required
                    />
                  </label>
                  <label className={styles.filterControl}>
                    <span>Solução (opcional)</span>
                    <input
                      type="text"
                      value={occurrenceForm.solution}
                      onChange={(event) =>
                        setOccurrenceForm((form) => ({ ...form, solution: event.target.value }))
                      }
                      placeholder="Deixe vazio para registrar só o problema"
                    />
                  </label>
                  <label className={styles.filterControl}>
                    <span>&nbsp;</span>
                    <button type="submit" className={styles.primaryButton} disabled={saving}>
                      <Plus size={16} />
                      Registrar ocorrência
                    </button>
                  </label>
                </form>
              )}
            </div>
          </td>
        </tr>
      ) : null}
    </>
  )
}

function SchedulePhaseSuggestions({ alignStart = false }) {
  const tooltipId = useId()
  return <span className={styles.phaseSuggestions}>
    <button type="button" className={styles.phaseSuggestionsButton}
      title="Sugestões de fases" aria-label="Sugestões de fases" aria-describedby={tooltipId}
      onKeyDown={(event) => { if (event.key === "Escape") event.currentTarget.blur() }}>
      <Info size={16} aria-hidden="true" />
    </button>
    <span id={tooltipId} role="tooltip"
      className={`${styles.phaseSuggestionsTooltip} ${alignStart ? styles.phaseSuggestionsStart : ""}`}>
      <strong>Sugestões de fases</strong>
      <span>Serviços preliminares; terraplenagem; fundações; estrutura; alvenaria; instalações elétricas;
        instalações hidrossanitárias; cobertura; revestimentos; acabamentos; limpeza e entrega.</span>
      <span>Adapte os nomes e a ordem ao planejamento da obra.</span>
    </span>
  </span>
}

function SchedulePhaseModal({ mode, schedulePhaseForm, onClose, onChange, onSubmit, loading }) {
  return (
    <div className={styles.modalOverlay} role="presentation" onClick={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "Nova fase" : "Editar fase"}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <h3>{mode === "create" ? "Nova fase" : "Editar fase"}</h3>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={loading}>
            Fechar
          </button>
        </header>
        <form className={styles.modalBody} onSubmit={onSubmit}>
          <div className={styles.formGrid}>
            <label className={styles.filterControl}>
              <span className={styles.phaseNameLabel}>Nome* <SchedulePhaseSuggestions alignStart /></span>
              <input
                type="text"
                value={schedulePhaseForm.name}
                onChange={(event) => onChange("name", event.target.value)}
                required
              />
            </label>
            <label className={styles.filterControl}>
              <span>Ordem*</span>
              <input
                type="number"
                min="1"
                value={schedulePhaseForm.sequenceOrder}
                onChange={(event) => onChange("sequenceOrder", event.target.value)}
                required
              />
            </label>
            <label className={styles.filterControl}>
              <span>Status*</span>
              <select
                value={schedulePhaseForm.status}
                onChange={(event) => onChange("status", event.target.value)}
                required
              >
                {scheduleStatusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.filterControl}>
              <span>Progresso (%)</span>
              <input
                type="number"
                min="0"
                max="100"
                value={schedulePhaseForm.progressPercent}
                onChange={(event) => onChange("progressPercent", event.target.value)}
              />
            </label>
            <label className={styles.filterControl}>
              <span>Inicio previsto</span>
              <input
                type="date"
                value={schedulePhaseForm.plannedStartDate}
                onChange={(event) => onChange("plannedStartDate", event.target.value)}
              />
            </label>
            <label className={styles.filterControl}>
              <span>Fim previsto</span>
              <input
                type="date"
                value={schedulePhaseForm.plannedEndDate}
                onChange={(event) => onChange("plannedEndDate", event.target.value)}
              />
            </label>
            <label className={styles.filterControl}>
              <span>Inicio real</span>
              <input
                type="date"
                value={schedulePhaseForm.actualStartDate}
                onChange={(event) => onChange("actualStartDate", event.target.value)}
              />
            </label>
            <label className={styles.filterControl}>
              <span>Fim real</span>
              <input
                type="date"
                value={schedulePhaseForm.actualEndDate}
                onChange={(event) => onChange("actualEndDate", event.target.value)}
              />
            </label>
          </div>
          <footer className={styles.modalFooter}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className={styles.primaryButton} disabled={loading}>
              {loading ? "Salvando..." : mode === "create" ? "Criar fase" : "Salvar alterações"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function formatDate(value) {
  if (!value) {
    return "-"
  }

  const parsedDate = new Date(value)
  if (Number.isNaN(parsedDate.getTime())) {
    return "-"
  }

  return formatBusinessDate(value)
}

function formatMoney(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "-"
  }

  return moneyFormatter.format(Number(value))
}
