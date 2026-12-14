export function canRestoreProjectTab(tab, bridge, panels) {
  if (tab === "units") return true
  if (tab === "schedule") return Boolean(bridge.canRead?.("construction_schedule"))
  if (tab === "subcontracts") return Boolean(bridge.canRead?.("construction_measurements"))
  return Object.hasOwn(panels, tab) && Boolean(panels[tab])
}
