import { formatCurrencyInput } from "../../utils/currencyInput.js"

export const quantityDecimal = (value) => {
  const text = String(value ?? "").trim()
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{0,8})?$/.test(text)) return ""
  const [integer, fraction = ""] = text.replaceAll(".", "").split(",")
  const decimals = fraction.replace(/0+$/, "")
  return integer.replace(/^0+(?=\d)/, "") + (decimals ? `.${decimals}` : "")
}

const price = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 8 })
export const formatSheetPrice = value => price.format(value ?? 0)

export function readSheetPrice(text, previous, event) {
  if (!text) return ""
  if (/^\d+$/.test(text)) return formatCurrencyInput(text)
  const digits = previous.replace(/\D/g, "")
  const separator = event.data === "," || event.data === "."
  const masked = previous === formatCurrencyInput(digits) && !event.explicit
  if (masked && separator && text === previous + event.data) return (digits.replace(/^0+/, "") || "0") + ","
  if (masked && ((/^\d$/.test(event.data) && text === previous + event.data)
    || event.inputType?.startsWith("delete"))) return formatCurrencyInput(text)
  const clean = text.trim().replace(/^R\$\s*/, "")
  const localized = clean.includes(",") ? clean : clean.replace(".", ",")
  return quantityDecimal(localized) ? localized : previous
}

function scaled(value) {
  const [whole, fraction = ""] = quantityDecimal(value).split(".")
  return BigInt(whole + fraction.padEnd(8, "0"))
}

const priceUnits = item => scaled(item.material_unit_price) + scaled(item.labor_unit_price)
export const unitPrice = item => Number(priceUnits(item)) / 1e8

const rawAmount = item => scaled(item.quantity) * priceUnits(item)
const money = value => Number((value + 50000000000000n) / 100000000000000n) / 100
export const itemTotal = item => money(rawAmount(item))
export const sheetTotal = items =>
  money(items.reduce((total, item) => item.active === false ? total : total + rawAmount(item), 0n))
