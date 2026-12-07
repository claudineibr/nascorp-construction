import { useEffect, useState } from "react"
import { Pagination } from "../components/Pagination.jsx"
import { requestJson } from "../services/constructionApi.js"
import { formatBusinessDate } from "../utils/brazilDate.js"
import { formatBRL } from "../utils/currencyInput.js"
import styles from "../App.module.css"

const percent = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const columns = [
  ["Insumo ou serviço", "Nome do material ou do serviço. A linha reúne os custos desse item no período."],
  ["Tipo", "Insumo é um material, como cimento. Serviço é um trabalho, como a instalação de portas."],
  ["Custo", "Valor total atribuído a esse item na obra durante o período. Por exemplo, soma o cimento de várias compras."],
  ["Participação", "Quanto esse item representa do total classificado. Se o cimento soma R$ 20 mil de R$ 100 mil classificados, sua participação é 20%."],
  ["Acumulado", "Soma das participações desde o primeiro item até esta linha, inclusive nas páginas seguintes. Se a primeira linha tem 30% e a segunda tem 20%, o acumulado na segunda é 50%."],
  ["Classe", "A reúne os primeiros itens até o acumulado alcançar ou ultrapassar 80%. B reúne os itens seguintes até alcançar ou ultrapassar 95%. Os demais ficam em C. O item que cruza um limite fica na classe que estava preenchendo."],
]

export function CostAbcReport({ bridge, projectId, revision }) {
  const [period, setPeriod] = useState({ date_from: "", date_to: "" })
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(100)
  const [showDocuments, setShowDocuments] = useState(false)
  const [documentPage, setDocumentPage] = useState(1)
  const [retry, setRetry] = useState(0)
  const [result, setResult] = useState(null)
  const params = new URLSearchParams({ page, page_size: size })
  for (const [key, value] of Object.entries(period)) {
    if (value) params.set(key, value)
  }
  const summaryPath = `/v1/reports/construction/${projectId}/cost-abc?${params}`
  const path = `${summaryPath}&unclassified_page=${documentPage}`
  const invalid = period.date_from && period.date_to && period.date_from > period.date_to

  useEffect(() => {
    if (invalid) return
    const controller = new AbortController()
    const context = { bridge, path, summaryPath, revision, retry }
    requestJson({ bridge, path, baseUrl: bridge.erpApiBaseUrl, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        if (page > Math.max(1, data.total_pages)) setPage(Math.max(1, data.total_pages))
        else setResult({ ...context, data })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ ...context, error: error.message })
      })
    return () => controller.abort()
  }, [bridge, path, summaryPath, revision, retry, invalid, page])

  function changeDate(key, value) {
    setPeriod((previous) => ({ ...previous, [key]: value }))
    setPage(1)
    setDocumentPage(1)
  }

  const current = result?.summaryPath === summaryPath && result.bridge === bridge && result.revision === revision && result.retry === retry
    ? result : null
  const data = current?.data
  const documents = data?.unclassified_documents
  const loadingDocuments = current?.path !== path
  return <section className={styles.integrationPanel} aria-label="Curva ABC">
    <h2>Curva ABC</h2>
    <p>Veja quais materiais e serviços concentram o custo da obra. A lista começa pelo item de maior custo.
      Use a classe A para decidir quais compras ou serviços acompanhar primeiro.</p>
    <div className={styles.filtersGrid}>
      <label className={styles.filterControl}>Lançamento de
        <input type="date" value={period.date_from} max={period.date_to || undefined}
          onChange={(event) => changeDate("date_from", event.target.value)} />
      </label>
      <label className={styles.filterControl}>Lançamento até
        <input type="date" value={period.date_to} min={period.date_from || undefined}
          onChange={(event) => changeDate("date_to", event.target.value)} />
      </label>
    </div>
    <p className={styles.textMuted}>As datas filtram o dia em que o título foi lançado em Contas a pagar.
      Deixe as duas em branco para ver todo o histórico.</p>
    {invalid ? <p role="alert">A data final deve ser igual ou posterior à data inicial.</p>
      : current?.error ? <div role="alert">Curva ABC indisponível. {current.error}{" "}
        <button type="button" className={styles.secondaryButton} onClick={() => setRetry(retry + 1)}>Tentar novamente</button>
      </div>
      : !data ? <p role="status">Carregando a Curva ABC…</p>
      : <>
        <div className={styles.integrationGrid}>
          {[
            ["Total apropriado", data.appropriated, "Parcela das contas a pagar atribuída a esta obra no período."],
            ["Total classificado", data.classified, "Parte do total apropriado que foi identificada por material ou serviço. É a base dos percentuais da tabela."],
            ["Sem detalhamento", data.unclassified, "Diferença entre o apropriado e o classificado. Já faz parte do custo da obra, mas falta identificar o item, como numa conta que informa apenas “mão de obra”."],
          ].map(([label, value, description]) =>
            <article key={label} className={styles.integrationCard}>
              <h3>{label}</h3>
              {label === "Sem detalhamento" && documents?.total > 0
                ? <button type="button" className={styles.secondaryButton} aria-expanded={showDocuments}
                  aria-controls={showDocuments ? "abc-unclassified-documents" : undefined} onClick={() => setShowDocuments(!showDocuments)}>
                  {formatBRL(value)} · {showDocuments ? "Ocultar títulos" : "Ver títulos"}
                </button>
                : <p className={styles.metricValue}>{formatBRL(value)}</p>}
              <p className={styles.textMuted}>{description}</p>
            </article>)}
        </div>
        {showDocuments && documents?.total > 0 && <section id="abc-unclassified-documents"
          aria-label="Títulos sem detalhamento" aria-busy={loadingDocuments}>
          <h3>Títulos sem detalhamento</h3>
          <p className={styles.textMuted}>Os maiores saldos aparecem primeiro. Em cada título, o saldo é a diferença
            entre o valor atribuído à obra e a parte já classificada.</p>
          <div className={styles.tableWrapper}><table className={styles.table} aria-label="Composição do valor sem detalhamento">
            <thead><tr>{["Título", "Fornecedor", "Lançamento", "Apropriado na obra", "Já classificado", "Sem detalhamento", "Motivo"].map(
              (label) => <th scope="col" key={label}>{label}</th>
            )}</tr></thead>
            <tbody>{documents.items.map((row) => <tr key={row.document_id}>
              <td>{row.document_number || row.description || row.document_id}
                {row.document_number && row.description && <p className={styles.textMuted}>{row.description}</p>}</td>
              <td>{row.supplier_name || "—"}</td><td>{row.entry_date ? formatBusinessDate(row.entry_date) : "—"}</td>
              <td>{formatBRL(row.appropriated)}</td><td>{formatBRL(row.classified)}</td>
              <td>{formatBRL(row.unclassified)}</td><td>{row.reason}</td>
            </tr>)}</tbody>
          </table></div>
          <div className={styles.paginationSlot}><Pagination currentPage={documents.page} totalPages={documents.total_pages}
            totalItems={documents.total} pageSize={documents.page_size} onPageChange={setDocumentPage} isLoading={loadingDocuments} /></div>
        </section>}
        {data.total ? <>
          <details>
            <summary>Como ler as colunas e as classes A, B e C</summary>
            <dl>{columns.map(([label, description]) => <div key={label}>
              <dt><strong>{label}</strong></dt><dd>{description}</dd>
            </div>)}</dl>
          </details>
          <div className={styles.tableWrapper}><table className={styles.table} aria-label="Classificação ABC">
            <thead><tr>{columns.map(
              ([label]) => <th scope="col" key={label}>{label}</th>
            )}</tr></thead>
            <tbody>{data.items.map((row) => <tr key={row.key}>
              <td>{row.description}</td><td>{row.item_type === "SERVICE" ? "Serviço" : "Insumo"}</td>
              <td>{formatBRL(row.cost)}</td><td>{percent.format(row.percentage)}%</td>
              <td>{percent.format(row.cumulative_percentage)}%</td><td>{row.abc_class}</td>
            </tr>)}</tbody>
          </table></div>
          <div className={styles.paginationSlot}><Pagination currentPage={page} totalPages={data.total_pages}
            totalItems={data.total} pageSize={size} onPageChange={setPage} onPageSizeChange={(value) => {
              setSize(value)
              setDocumentPage(1)
            }} /></div>
        </> : <p>{Number(data.appropriated) > 0
          ? "Há custos apropriados, mas nenhum item com detalhamento suficiente para classificação."
          : "Nenhum custo apropriado à obra no período."}</p>}
      </>}
  </section>
}
