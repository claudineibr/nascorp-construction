let businessTimezone = "America/Sao_Paulo"

export const setBusinessTimezone = (value) => { businessTimezone = value || "America/Sao_Paulo" }

export const businessDateKey = (timeZone) => {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  })
  return (value) => {
    const date = new Date(value)
    if (!value || Number.isNaN(date.getTime())) return null
    const parts = Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]))
    return `${parts.year}-${parts.month}-${parts.day}`
  }
}

export const brazilTodayISO = () => businessDateKey(businessTimezone)(new Date())

export const formatBusinessDate = (value) => {
  if (!value) return "-"
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split("-").reverse().join("/")
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? "-" : new Intl.DateTimeFormat("pt-BR", { timeZone: businessTimezone }).format(parsed)
}

export const getBusinessTimezone = () => businessTimezone

export const formatBusinessDateTime = (value) => {
  if (!value) return "-"
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatBusinessDate(value)
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? "-" : new Intl.DateTimeFormat("pt-BR", {
    timeZone: businessTimezone, dateStyle: "short", timeStyle: "medium",
  }).format(parsed)
}
