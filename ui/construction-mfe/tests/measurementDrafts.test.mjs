import assert from "node:assert/strict"
import test from "node:test"
import { pendingDrafts } from "../src/features/measurementDrafts.js"

const draft = {
  companyId: "company", projectId: "project", code: "OS-02", status: "draft", createdAt: "2026-12-08T03:30:00Z",
}
const review = (rows, timezone = "America/Campo_Grande") =>
  pendingDrafts(rows, "company", "project", "2026-12-14", timezone).map(({ row }) => row.code)

test("o sétimo dia usa a data de criação no fuso da empresa", () => {
  assert.deepEqual(review([draft]), ["OS-02"])
  assert.deepEqual(review([draft], "America/Sao_Paulo"), [])
  assert.deepEqual(review([{ ...draft, createdAt: "2026-12-08T04:00:00Z" }]), [])
})

test("ordena rascunhos com e sem empreitada e retira o enviado para aprovação", () => {
  const older = { ...draft, code: "OS-01", subcontractId: "contract", createdAt: "2026-11-20T12:00:00Z" }
  assert.deepEqual(review([draft, older]), ["OS-01", "OS-02"])
  assert.deepEqual(review([draft, { ...older, status: "submitted" }]), ["OS-02"])
})

test("isola obra e empresa, ignora estorno, vínculo financeiro e data inválida", () => {
  const exclusions = [
    { companyId: "other" }, { projectId: "other" }, { status: "approved" }, { status: "rejected" },
    { externalAccountsPayableId: "payable" }, { reversalPending: true }, { createdAt: null }, { createdAt: "invalid" },
  ]
  assert.deepEqual(review(exclusions.map((fields) => ({ ...draft, ...fields }))), [])
})
