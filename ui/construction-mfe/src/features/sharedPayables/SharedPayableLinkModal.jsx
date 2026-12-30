import { useCallback, useEffect, useState } from "react"
import { RefreshCw } from "lucide-react"

import appStyles from "../../App.module.css"
import styles from "./SharedPayables.module.css"
import { payableStatusLabel } from "../measurementActions"
import {
  linkSharedPayable,
  listConstructionPersonSummaries,
  listSharedPayableCandidates,
  listZeroValueSuppliers,
} from "../../services/constructionApi"
import { SHARED_PAYABLE_BATCH_LIMIT, ZeroValueOrders, day } from "./ZeroValueOrders"

const SEARCH_DEBOUNCE_MS = 400

export const money = (value) =>
  value === null || value === undefined
    ? "-"
    : Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

export function SharedPayableLinkModal({ bridge, projectId, initialPayable = null, contract = null, creating = false, onClose, onLinked }) {
  const [suppliers, setSuppliers] = useState([])
  const [loadingSuppliers, setLoadingSuppliers] = useState(!contract)
  const [supplierId, setSupplierId] = useState(contract?.supplierPersonId ?? initialPayable?.personId ?? "")
  const [netById, setNetById] = useState(() => new Map())
  const [search, setSearch] = useState("")
  const [candidates, setCandidates] = useState([])
  const [loadingCandidates, setLoadingCandidates] = useState(false)
  const [reloadCandidates, setReloadCandidates] = useState(0)
  const [chosen, setChosen] = useState(initialPayable)
  const [selected, setSelected] = useState(() => new Set())
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  const [contractSupplierName, setContractSupplierName] = useState("")
  useEffect(() => {
    if (!contract?.supplierPersonId) return undefined
    let active = true
    listConstructionPersonSummaries({ bridge, personId: contract.supplierPersonId, pageSize: 1 })
      .then((response) => {
        if (active) setContractSupplierName(response.items?.[0]?.name ?? "Fornecedor sem cadastro")
      })
      .catch(() => {
        if (active) setContractSupplierName("Fornecedor sem cadastro")
      })
    return () => {
      active = false
    }
  }, [bridge, contract?.supplierPersonId])

  useEffect(() => {
    if (contract) return undefined
    let active = true
    const load = async () => {
      setLoadingSuppliers(true)
      try {
        const rows = await listZeroValueSuppliers({ bridge, projectId })
        if (initialPayable?.personId && !rows.some((row) => row.supplierPersonId === initialPayable.personId)) {
          rows.push({ supplierPersonId: initialPayable.personId, openCount: 0 })
        }
        const named = await Promise.all(
          rows.map(async (row) => {
            try {
              const response = await listConstructionPersonSummaries({ bridge, personId: row.supplierPersonId, pageSize: 1 })
              return { ...row, name: response.items?.[0]?.name ?? "Fornecedor sem cadastro" }
            } catch {
              return { ...row, name: "Fornecedor sem cadastro" }
            }
          }),
        )
        if (active) setSuppliers(named)
      } catch (failure) {
        if (active) setError(failure?.message ?? "Não foi possível buscar os fornecedores com OS sem valor.")
      } finally {
        if (active) setLoadingSuppliers(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [bridge, projectId, initialPayable, contract])

  useEffect(() => {
    if (!supplierId || creating) {
      setCandidates([])
      return undefined
    }
    let active = true
    setLoadingCandidates(true)
    const timer = setTimeout(() => {
      listSharedPayableCandidates({ bridge, projectId, supplierPersonId: supplierId, search })
        .then((rows) => {
          if (!active) return
          setCandidates(rows)
          setError("")
        })
        .catch((failure) => {
          if (active) setError(failure?.message ?? "Não foi possível buscar os títulos no ERP.")
        })
        .finally(() => {
          if (active) setLoadingCandidates(false)
        })
    }, search ? SEARCH_DEBOUNCE_MS : 0)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [bridge, projectId, supplierId, search, reloadCandidates, creating])

  const chooseSupplier = (value) => {
    setSupplierId(value)
    setChosen(null)
    setSelected(new Set())
    setSearch("")
  }

  const tooMany = selected.size > SHARED_PAYABLE_BATCH_LIMIT
  const rememberNets = useCallback((rows) => {
    setNetById((current) => {
      const next = new Map(current)
      for (const row of rows) next.set(row.id, Number(row.netAmount ?? 0))
      return next
    })
  }, [])
  const globalContract = contract?.pricingMode === "GLOBAL"
  const selectedTotal = [...selected].reduce((sum, id) => sum + (netById.get(id) ?? 0), 0)
  const coveredBefore = Number(chosen?.coveredAmount ?? 0)
  const chosenNet = Number(chosen?.netAmount ?? chosen?.totalAmount ?? 0)
  const differenceCents = Math.abs(Math.round((selectedTotal + coveredBefore) * 100) - Math.round(chosenNet * 100))
  const totalMismatch = Boolean(contract && !globalContract && chosen) && differenceCents !== 0
  const checkRounding = totalMismatch && contract.pricingMode === "ITEMIZED" && !creating &&
    !chosen.coveredCount && !coveredBefore && selectedTotal > 0 && chosenNet > 0 &&
    2 * differenceCents <= selected.size * contract.itemCount
  const overBalance = Boolean(globalContract && chosen && !chosen.coveredCount) &&
    Math.round(Number(chosen.totalAmount ?? 0) * 100) > Math.round(Number(contract.remainingAmount ?? 0) * 100)
  const selectionBlocker = !selected.size
    ? "Marque pelo menos uma OS"
    : tooMany ? `Marque no máximo ${SHARED_PAYABLE_BATCH_LIMIT} OS por vez` : ""
  const blockReason = !creating && !chosen
    ? "Escolha o título"
    : selectionBlocker || (!creating && totalMismatch && !checkRounding
          ? "A soma dos líquidos das OS precisa ser igual ao líquido do título"
          : !creating && overBalance
            ? "O título passa do saldo do contrato global"
            : "")

  const confirm = async () => {
    if (blockReason) return
    if (creating) {
      const launch = bridge.openPayable ?? bridge.navigate
      launch("/accounts-payable/new?" + new URLSearchParams({
        project_id: projectId,
        return_to: "/construction?" + new URLSearchParams({ project_id: projectId, tab: "subcontracts" }),
      }), { onSaved: onLinked, state: { constructionPayable: {
        companyId: bridge.companyContext?.companyId,
        projectId,
        subcontractId: contract.id,
        supplierPersonId: supplierId,
        measurementIds: [...selected],
      } } })
      onClose()
      return
    }
    setSaving(true)
    try {
      const result = await linkSharedPayable({
        bridge,
        projectId,
        payableDocumentId: chosen.id,
        measurementIds: [...selected],
        subcontractId: contract?.id ?? null,
      })
      bridge?.feedback?.success?.(
        `${result.affected} OS vinculada(s) ao título ${chosen.documentNumber ?? "sem número"}.`,
      )
      onLinked()
    } catch (linkError) {
      bridge?.feedback?.error?.(linkError?.message ?? "Não foi possível vincular as OS ao título.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={appStyles.modalOverlay} role="presentation" onClick={() => !saving && onClose()}>
      <section
        className={`${appStyles.modalCard} ${styles.wideModal}`}
        role="dialog"
        aria-modal="true"
        aria-label={creating ? `Criar título para as medições do contrato ${contract.code}` : contract ? `Vincular título às medições do contrato ${contract.code}` : "Vincular OS sem valor ao título da empreitada"}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={appStyles.modalHeader}>
          <h3>{creating ? `Criar título para as medições do contrato ${contract.code}` : contract ? `Vincular título às medições do contrato ${contract.code}` : "Vincular OS sem valor ao título da empreitada"}</h3>
          <button type="button" className={appStyles.closeButton} onClick={onClose} disabled={saving}>
            Fechar
          </button>
        </header>
        <div className={appStyles.modalBody}>
          <p className={styles.notice}>
            {creating
              ? "Marque as medições que este título paga. Ao salvar o lançamento no Contas a Pagar, elas serão vinculadas automaticamente."
              : contract
              ? globalContract
                ? "Escolha o título do empreiteiro e marque as OS do contrato global que ele paga. O valor não pode passar do saldo. Após o vínculo, o contrato global é encerrado para novos lançamentos."
                : "Escolha o título do empreiteiro e marque as medições aprovadas do contrato que ele paga. A soma dos líquidos das medições precisa ser igual ao líquido do título (valor menos os tributos retidos)."
              : "Escolha o fornecedor, o título que pagou a empreitada e marque as OS sem valor que ele cobre. Aparecem só títulos do fornecedor lançados nos centros de custo desta obra e que não pagam uma OS com valor."}
          </p>
          {error ? (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          ) : null}

          {contract ? (
            <div className={styles.step}>
              <h4>1. Empreiteiro do contrato</h4>
              <p>{contractSupplierName || "Carregando empreiteiro..."}</p>
            </div>
          ) : <div className={styles.step}>
            <h4>1. Fornecedor</h4>
            <label className={styles.field}>
              <span>Fornecedor com OS sem valor</span>
              <select
                value={supplierId}
                onChange={(event) => chooseSupplier(event.target.value)}
                disabled={saving || loadingSuppliers || Boolean(initialPayable)}
              >
                <option value="">{loadingSuppliers ? "Carregando fornecedores..." : "Selecione"}</option>
                {suppliers.map((row) => (
                  <option key={row.supplierPersonId} value={row.supplierPersonId}>
                    {row.name} · {row.openCount} OS sem título
                  </option>
                ))}
              </select>
            </label>
          </div>}

          {supplierId && !creating ? (
            <div className={styles.step}>
              <h4>2. Título da empreitada</h4>
              <div className={styles.toolbar}>
                <label className={styles.search}>
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Buscar número ou descrição"
                    aria-label="Buscar título por número ou descrição"
                    disabled={saving || Boolean(initialPayable)}
                  />
                </label>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => setReloadCandidates((value) => value + 1)}
                  disabled={saving || loadingCandidates || Boolean(initialPayable)}
                  title="Atualizar lista"
                  aria-label="Atualizar lista"
                >
                  <RefreshCw size={16} aria-hidden="true" />
                </button>
              </div>
              <div className={styles.tableWrapper}>
                {initialPayable ? (
                  <table className={styles.table}>
                    <tbody>
                      <tr className={styles.chosen}>
                        <td>
                          Nº {initialPayable.documentNumber ?? "sem número"}
                          {initialPayable.description ? <small>{initialPayable.description}</small> : null}
                        </td>
                        <td>{money(initialPayable.totalAmount)}</td>
                        <td>já cobre {initialPayable.coveredCount} OS</td>
                      </tr>
                    </tbody>
                  </table>
                ) : loadingCandidates ? (
                  <p className={styles.empty}>Buscando títulos no ERP...</p>
                ) : !candidates.length ? (
                  <p className={styles.empty}>Nenhum título livre deste fornecedor nos centros de custo da obra.</p>
                ) : (
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th aria-label="Escolher" />
                        <th>Título</th>
                        <th>Tipo</th>
                        <th>Emissão</th>
                        <th>Valor</th>
                        <th>Situação</th>
                        <th>OS cobertas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {candidates.map((row) => (
                        <tr key={row.id} className={chosen?.id === row.id ? styles.chosen : undefined}>
                          <td>
                            <input
                              type="radio"
                              name="shared-payable"
                              aria-label={`Escolher o título ${row.documentNumber ?? "sem número"}`}
                              checked={chosen?.id === row.id}
                              onChange={() => setChosen(row)}
                              disabled={saving}
                            />
                          </td>
                          <td>
                            {row.documentNumber ? `Nº ${row.documentNumber}` : "Sem número"}
                            {row.description ? <small>{row.description}</small> : null}
                          </td>
                          <td>{row.documentTypeLabel || "-"}</td>
                          <td>{day(row.issueDate)}</td>
                          <td>{money(row.totalAmount)}</td>
                          <td>{payableStatusLabel(row.status)}</td>
                          <td>
                            {row.coveredCount}
                            {contract && row.coveredCount ? <small>cobre {money(row.coveredAmount)}</small> : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          ) : null}

          {supplierId && (chosen || creating) ? (
            <div className={styles.step}>
              <h4>{creating ? "2. Medições que o título paga" : contract ? "3. Medições do contrato que o título paga" : "3. OS sem valor que o título cobre"}</h4>
              <ZeroValueOrders
                bridge={bridge}
                projectId={projectId}
                supplierPersonId={supplierId}
                subcontractId={contract?.id ?? ""}
                selected={selected}
                onSelectedChange={setSelected}
                onRowsLoaded={contract ? rememberNets : null}
                selectedTotal={contract && !globalContract && creating ? selectedTotal : null}
                disabled={saving}
              />
              {contract && !globalContract && !creating ? (
                <p className={totalMismatch && !checkRounding ? styles.error : styles.notice} role="status">
                  Soma dos líquidos marcados: {money(selectedTotal + coveredBefore)} · Líquido do título: {money(chosenNet)}
                  {chosenNet !== Number(chosen.totalAmount ?? 0) ? ` (valor ${money(chosen.totalAmount)} menos tributos retidos)` : ""}
                  {checkRounding && ` · Diferença de ${money(differenceCents / 100)}. O vínculo só será feito se os preços completos explicarem a diferença.`}
                </p>
              ) : null}
              {globalContract && !creating ? (
                <p className={overBalance ? styles.error : styles.notice} role="status">
                  Valor do título: {money(chosen.totalAmount)} · Saldo do contrato global: {money(contract.remainingAmount)}
                </p>
              ) : null}
              {tooMany ? (
                <p role="alert" className={styles.error}>
                  Marque no máximo {SHARED_PAYABLE_BATCH_LIMIT} OS por vez.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className={appStyles.modalFooter}>
            <button type="button" className={appStyles.secondaryButton} onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button
              type="button"
              className={appStyles.primaryButton}
              onClick={confirm}
              disabled={Boolean(blockReason) || saving}
              title={blockReason || undefined}
            >
              {creating ? "Continuar para lançamento" : saving
                ? "Vinculando..."
                : checkRounding ? "Conferir e vincular" : `Vincular ${selected.size} OS${chosen ? ` ao título ${chosen.documentNumber ?? ""}` : ""}`}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
