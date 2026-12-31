import test from "node:test"
import assert from "node:assert/strict"
import { suggestedDueDate, serviceOptions, pendingMeasurements, budgetSuggestion } from "../src/features/measurementSuggestions.js"

test("prazo corrido usa calendário e respeita ausência de configuração", () => {
  assert.equal(suggestedDueDate("2026-12-31", 1), "2027-01-01")
  assert.equal(suggestedDueDate("2028-02-28", 1), "2028-02-29")
  assert.equal(suggestedDueDate("2028-02-28", 0), "2028-02-28")
  for (const term of [null, undefined, -1, 1.5]) assert.equal(suggestedDueDate("2026-12-31", term), "")
})

test("busca mantém a origem e não confunde serviços repetidos", () => {
  const contract = { id: "A", services: [{ label: "2.1 Escavação", phase: "F" }] }
  assert.deepEqual(serviceOptions([contract], "  ESCAVACAO "), [{ ...contract.services[0], contract }])
  assert.deepEqual(serviceOptions([contract], " "), [])
})

test("sugestão exige correspondência única, com unidade e etapa compatíveis", () => {
  const line = { id: "x", phase_id: "F", unit: "M3", element: "2.1", label: "Escavação" }
  const item = { description: "2.1 Escavação manual", unit_of_measure: "m³" }
  assert.equal(budgetSuggestion(item, [line]), line)
  assert.equal(budgetSuggestion(item, [line, line]), null)
  assert.equal(budgetSuggestion({ ...item, schedule_phase_id: "G" }, [line]), null)
  assert.equal(budgetSuggestion(item, [{ ...line, unit: "m²" }]), null)
  assert.equal(budgetSuggestion(item, [{ ...line, element: "2.10" }]), null)
})

test("pendências não cruzam obras ou empresas nem oferecem título duplicado", () => {
  const base = { companyId: "A", projectId: "P", netAmount: "1.00", status: "approved" }
  const result = pendingMeasurements([base, ...[{ projectId: "Q" }, { companyId: "B" }, { reversalPending: true },
    { externalAccountsPayableId: "X" }, { status: "paid" }, { status: "rejected" }, { netAmount: 0 },
    { globalContractId: "G" }, { status: "draft", pendingInspectionsCount: 2 },
    { status: "submitted", executionReview: { warnings: ["repetição"] } }].map(x => ({ ...base, ...x }))], "A", "P")
  assert.deepEqual(result.payment, [base])
  for (const group of Object.values(result)) assert.equal(group.length, 1)
})
