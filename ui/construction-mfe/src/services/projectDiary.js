import { requestJson } from "./constructionApi.js"

const diaryRequest = (bridge, path, options) => requestJson({
  bridge,
  baseUrl: bridge?.erpApiBaseUrl || import.meta.env.VITE_ERP_API_URL || "http://127.0.0.1:8000",
  path: `/v1/construction-diary${path}`,
  ...options,
})

export const listProjectDiaryOverview = (bridge, projectIds, signal) =>
  diaryRequest(bridge, "/projects/overview", { method: "POST", body: { project_ids: projectIds }, signal })

export const getProjectDiaryContext = (bridge, projectId, signal) =>
  diaryRequest(bridge, `/projects/${projectId}`, { signal })

export function listProjectResponsibles(bridge, { projectId, personIds, signal }) {
  const params = new URLSearchParams(personIds.map((personId) => ["person_id", personId]))
  if (projectId) params.set("project_id", projectId)
  return diaryRequest(bridge, `/responsibles?${params}`, { signal })
}
