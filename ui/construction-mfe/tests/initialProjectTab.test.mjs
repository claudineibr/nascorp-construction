import test from "node:test"
import assert from "node:assert/strict"
import { canRestoreProjectTab } from "../src/features/initialProjectTab.js"

test("Empreitada exige leitura das medições e respeita o destino", () => {
  const allowed = { canRead: feature => feature === "construction_measurements" }
  assert.equal(canRestoreProjectTab("subcontracts", allowed, {}), true)
  assert.equal(canRestoreProjectTab("subcontracts", {}, {}), false)
  assert.equal(canRestoreProjectTab("schedule", allowed, {}), false)
})

test("mantém as demais abas habilitadas e ignora destinos inválidos", () => {
  const panels = { accountsPayable: {}, purchaseOrders: null }
  assert.equal(canRestoreProjectTab("accountsPayable", {}, panels), true)
  assert.equal(canRestoreProjectTab("purchaseOrders", {}, panels), false)
  assert.equal(canRestoreProjectTab("units", {}, panels), true)
  assert.equal(canRestoreProjectTab("constructor", {}, panels), false)
})
