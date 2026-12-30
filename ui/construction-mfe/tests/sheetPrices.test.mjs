import test from "node:test"
import assert from "node:assert/strict"
import { formatSheetPrice, itemTotal, quantityDecimal, readSheetPrice, sheetTotal } from "../src/features/subcontracts/sheetPrices.js"

const line = (quantity, price) => ({ quantity, labor_unit_price: formatSheetPrice(price), material_unit_price: "0,00" })

test("preserva o preço original ao reabrir e salvar a planilha", () => {
  const row = line("60,5", "24.78819604")
  assert.equal(row.labor_unit_price, "24,78819604")
  assert.equal(quantityDecimal(row.labor_unit_price), "24.78819604")
  assert.equal(itemTotal(row), 1499.69)
  assert.equal(quantityDecimal(formatSheetPrice("0E-8")), "0")
  assert.equal(formatSheetPrice("0.00000001"), "0,00000001")
})

test("soma preços e quantidades antes de distribuir centavos", () => {
  const rows = Array.from({ length: 10 }, () => line("1", "1.004"))
  assert.equal(sheetTotal([...rows, { ...rows[0], active: false }]), 10.04)
  assert.equal(itemTotal({ ...line("0,5", "2.005"), material_unit_price: "0,005" }), 1.01)
})

test("aceita preço colado, vírgula explícita e substituição em centavos", () => {
  assert.equal(readSheetPrice("R$ 1.234,56789012", "0,00", {}), "1.234,56789012")
  assert.equal(readSheetPrice("24.78819604", "0,00", {}), "24,78819604")
  assert.equal(readSheetPrice("8000", "24,78819604", {}), "80,00")
  assert.equal(readSheetPrice("0,24,", "0,24", { data: "," }), "24,")
  assert.equal(readSheetPrice("24,788", "24,78", { data: "8", explicit: true }), "24,788")
  assert.equal(readSheetPrice("0,248", "0,24", { data: "8" }), "2,48")
})
