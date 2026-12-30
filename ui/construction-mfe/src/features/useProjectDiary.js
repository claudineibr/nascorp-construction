import { useCallback, useEffect, useMemo, useState } from "react"
import { getProjectDiaryContext, listProjectDiaryOverview } from "../services/projectDiary.js"
import { formatBusinessDate } from "../utils/brazilDate.js"

const PENDING = { rows: null, failed: false }

function useDiaryRows(load, revision) {
  const [state, setState] = useState(PENDING)

  useEffect(() => {
    setState(PENDING)
    if (!load) return undefined
    const controller = new AbortController()
    load(controller.signal).then((rows) => {
      if (!controller.signal.aborted) setState({ rows: new Map(rows), failed: false })
    }).catch(() => {
      if (!controller.signal.aborted) setState({ rows: null, failed: true })
    })
    return () => controller.abort()
  }, [load, revision])

  return state
}

export function useProjectsDiary(bridge, projects, enabled) {
  const load = useCallback(async (signal) => {
    const rows = await listProjectDiaryOverview(bridge, projects.map((project) => project.id), signal)
    return rows.map((row) => [row.project_id, row])
  }, [bridge, projects])
  return useDiaryRows(enabled && projects.length ? load : null)
}

export function usePhasesDiary(bridge, projectId, enabled, revision) {
  const load = useMemo(() => enabled && projectId ? async (signal) => {
    const context = await getProjectDiaryContext(bridge, projectId, signal)
    return context.phase_summary.map((row) => [row.phase_id, row])
  } : null, [bridge, enabled, projectId])
  return useDiaryRows(load, revision)
}

export function diaryDateLabel(diary, id, emptyLabel) {
  if (diary.failed) return "Indisponível"
  if (!diary.rows) return "Carregando…"
  const row = diary.rows.get(id)
  if (row?.has_entry_today) return "Hoje"
  return row?.last_entry_date ? formatBusinessDate(row.last_entry_date) : emptyLabel
}
