import { useEffect, useState } from "react";
import { ArrowDownToLine, Plus, Search } from "lucide-react";
import { InfoTip } from "../../components/InfoTip";
import { PersonPicker } from "../../components/PersonPicker";
import { subcontractRequest } from "../../services/constructionApi";
import { money } from "../sharedPayables/SharedPayableLinkModal";
import { formatSheetQuantity as quantityLabel, sheetLabel, isPiece } from "./SubcontractItemsTable";
import { ChecklistReview } from "./ChecklistReview";
import guide from "./MeasurementGuide.module.css";
import appStyles from "../../App.module.css";
import styles from "./SubcontractsPanel.module.css";

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export function ContractMeasureItems({
  bridge,
  measurement,
  units,
  phase,
  onRetry,
  items,
  people,
  serviceTemplates,
  saving,
  onCreateItems,
  onPricingMode,
}) {
  const [contract, setContract] = useState(null);
  const [error, setError] = useState("");
  const [quantities, setQuantities] = useState({});
  const [inspectorPersonId, setInspectorPersonId] = useState("");
  const [selected, setSelected] = useState(measurement.selectedService ?? "");
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setContract(null);
    setError("");
    const params = new URLSearchParams();
    if (measurement.subcontractVersionId) params.set("version_id", measurement.subcontractVersionId);
    if (measurement.unitId) params.set("unit_id", measurement.unitId);
    subcontractRequest({
      bridge,
      path: `/subcontracts/${measurement.subcontractId}?${params}`,
    })
      .then((value) => {
        if (active) {
          setContract(value);
          onPricingMode?.(value.pricing_mode);
        }
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [bridge, measurement.unitId, measurement.subcontractId, measurement.subcontractVersionId, attempt, onPricingMode]);
  if (error) return <section className={`${appStyles.card} ${styles.panel}`}>
    <p role="alert" className={styles.alertText}>{error}</p>
    <button type="button" className={appStyles.secondaryButton} onClick={() => setAttempt((value) => value + 1)}>
      Tentar novamente
    </button>
  </section>;
  if (!contract) return <div className={appStyles.card} role="status">Carregando modalidade do contrato...</div>;
  if (contract.pricing_mode === "MEASURED") return null;
  const serviceNames = Object.fromEntries(
    (serviceTemplates ?? []).map((service) => [service.id, service.name]),
  );
  const inMeasurement = items.reduce((totals, item) => {
    if (!item.subcontractItemId) return totals;
    totals[item.subcontractItemId] =
      (totals[item.subcontractItemId] ?? 0) + number(item.quantity);
    return totals;
  }, {});
  const sortedUnits = [...units].sort((a, b) => a.code.localeCompare(b.code, "pt-BR", { numeric: true }));
  const unitIndex = sortedUnits.findIndex((unit) => unit.id === measurement.unitId);
  const rows = (contract?.items ?? [])
    .filter((item) => item.active !== false && (!item.schedule_phase_id || item.schedule_phase_id === measurement.schedulePhaseId))
    .map((item) => {
      const serviceName =
        item.service_template_name ?? serviceNames[item.service_template_id] ?? null;
      const unitPrice =
        number(item.material_unit_price) + number(item.labor_unit_price);
      const already = inMeasurement[item.id] ?? 0;
      const available = Math.max(0, number(item.remaining_quantity) - already);
      const quantity = number(quantities[item.id]);
      const matches = Boolean(item.schedule_phase_id) || Number(item.description.match(/^\s*(\d+)\.[0-9]/)?.[1]) === phase?.sequenceOrder;
      const totalQuantity = number(item.quantity);
      const piece = isPiece(item.unit_of_measure);
      const scale = piece && Number.isInteger(totalQuantity) ? 1 : 1e8;
      const parts = Math.round(totalQuantity * scale);
      const share = unitIndex < 0 ? 0 :
        (Math.floor(parts / units.length) + Number(unitIndex < parts % units.length)) / scale;
      const approved = number(item.unit_consumed_quantity);
      const suggestion = already ? 0 : Math.min(available, Math.max(0, Number((share - approved).toFixed(8))));
      return { item, approved, matches, serviceName, unitPrice, already, available, quantity, suggestion,
        checkUnit: piece && !Number.isInteger(totalQuantity) };
    });
  const term = search.trim().toLowerCase();
  const matching = rows.filter((row) => row.matches);
  const scope = matching.length && !showAll ? matching : rows;
  const visible = selected ? rows.filter(({ item }) => item.id === selected) : term
    ? scope.filter(({ item, serviceName }) =>
        `${serviceName ?? ""} ${item.description}`.toLowerCase().includes(term),
      )
    : scope;
  const suggested = visible.filter(({ suggestion, item, matches }) =>
    matches && suggestion > 0 && !quantities[item.id]).slice(0, 100);
  const applySuggestions = () => setQuantities({
    ...quantities, ...Object.fromEntries(suggested.map(({ item, suggestion }) => [item.id, String(suggestion)])),
  });
  const filled = rows.filter((row) => row.quantity > 0);
  const over = filled.filter((row) => row.quantity > row.available);
  const hidden = filled.filter((row) => !visible.includes(row)).length;
  const total = filled.reduce((sum, row) => sum + Math.round((row.quantity * row.unitPrice + Number.EPSILON) * 100), 0) / 100;
  const submit = async (event) => {
    event.preventDefault();
    if (!filled.length || hidden || over.length || filled.length > 100 || saving) return;
    const created = await onCreateItems(
      filled.map(({ item, quantity }) => ({
        subcontractItemId: item.id,
        quantity: String(quantity),
        description: item.description,
        serviceTemplateId: item.service_template_id ?? "",
        inspectorPersonId,
      })),
    );
    if (created) {
      setQuantities({});
      setSelected("");
    }
  };
  return (
    <>
    <ChecklistReview {...{ bridge, measurement, items, saving, onRetry }} />
    <form className={`${appStyles.card} ${styles.panel} ${styles.measureGrid}`} onSubmit={submit}>
      <div className={styles.blockHeader}>
        <div>
          <h4>Itens do contrato {contract ? contract.code : ""}</h4>
          <p className={styles.hint}>
            Etapa do cronograma · {phase?.sequenceOrder} — {sheetLabel(phase?.name ?? "")}.
            A planilha define o que medir e o preço. A aprovação baixa o saldo do contrato.
            {unitIndex >= 0 && ` Sugestão para ${sortedUnits[unitIndex].code} pelo rateio entre ${units.length} unidade(s). O rateio desconta o que já foi aprovado aqui. Ajuste à execução real.`}
          </p>
        </div>
      </div>
      <div className={styles.inspectorRow}>
        <PersonPicker
          bridge={bridge}
          label="Inspetor responsável"
          labelHelp={<InfoTip floating insideLabel label="Sobre o inspetor responsável">Pessoa responsável por verificar a execução. O parecer da FVS é registrado pelo próprio inspetor da rodada.</InfoTip>}
          value={inspectorPersonId}
          onChange={setInspectorPersonId}
          knownPeople={people}
          emptyLabel="Buscar inspetor pelo nome"
        />
      </div>
      <div className={guide.actions}>
        {selected ? <button type="button" className={appStyles.secondaryButton} disabled={saving}
          onClick={() => setSelected("")}>Ver todos os serviços da etapa</button> : matching.length > 0 ? <>
          <label>
            <input type="checkbox" checked={!showAll} onChange={() => setShowAll(!showAll)} />
            Itens da etapa {phase?.sequenceOrder} e sugestões pelo prefixo ({matching.length})
          </label>
          {unitIndex >= 0 && <button type="button" className={appStyles.secondaryButton}
            disabled={saving || !suggested.length} onClick={applySuggestions}>
            Usar sugestões da etapa ({suggested.length})
          </button>}
        </> : <span className={guide.warning}>{rows.length ? "Sem correspondência pelo prefixo. Confira a etapa dos itens antigos." : "Não há itens contratados para esta etapa."}</span>}
      </div>
      {!selected && rows.length > 8 && (
        <label className={styles.searchField}>
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar serviço do contrato"
            placeholder="Buscar serviço do contrato"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      )}
      <div className={styles.itemsWrap}>
        {!contract && !error ? (
          <p className={styles.empty}>Carregando itens do contrato...</p>
        ) : !visible.length ? (
          <p className={styles.empty}>Nenhum item do contrato encontrado.</p>
        ) : (
          <table className={`${styles.table} ${styles.itemsTable} ${styles.measureItemsTable}`}>
            <thead>
              <tr>
                <th>Serviço</th>
                <th>Un.</th>
                <th>Preço / un.</th>
                <th>Nesta medição</th>
                <th>Disponível para adicionar</th>
                <th>Qtd. executada*</th>
                <th>Valor</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(({ item, approved, serviceName, unitPrice, already, available, quantity, suggestion, checkUnit, matches }) => (
                <tr key={item.id} className={quantity > 0 ? styles.chosen : undefined}>
                  <td>
                    <strong className={styles.serviceName}>
                      {sheetLabel(item.description)}
                    </strong>
                    {quantity > 0 && quantity <= available && quantity > suggestion && unitIndex >= 0 && (
                      <small className={guide.warning} role="status">
                        Acima da sugestão de {quantityLabel(suggestion)} {item.unit_of_measure}.
                        Confira a execução. O envio exigirá justificativa em obras de empreitada.
                      </small>
                    )}
                    {approved > 0 && <small>Já medido nesta unidade · {quantityLabel(approved)} {item.unit_of_measure}</small>}
                    {checkUnit && <small className={guide.warning}>Quantidade fracionada em {item.unit_of_measure}. Confira a unidade.</small>}
                    {!matches && matching.length > 0 && <small className={guide.warning}>Prefixo diferente da etapa</small>}
                    {serviceName && serviceName !== item.description && (
                      <small className={styles.serviceDetail}>{sheetLabel(serviceName)}</small>
                    )}
                  </td>
                  <td>{item.unit_of_measure}</td>
                  <td className={styles.numeric}>{money(unitPrice)}</td>
                  <td className={styles.numeric}>{quantityLabel(already)}</td>
                  <td className={styles.numeric}>{quantityLabel(available)}</td>
                  <td>
                    <div className={styles.quantityCell}>
                      <input
                        aria-label={`Quantidade medida de ${item.description}`}
                        className={styles.number}
                        type="number"
                        min="0"
                        max={available}
                        step="0.00000001"
                        placeholder="0"
                        value={quantities[item.id] ?? ""}
                        disabled={saving || available <= 0 || already > 0}
                        title={already > 0 ? "Já está nesta medição; remova o item para alterar a quantidade" : undefined}
                        onChange={(e) =>
                          setQuantities({ ...quantities, [item.id]: e.target.value })
                        }
                      />
                      <button
                        type="button"
                        className={styles.iconButton}
                        disabled={saving || suggestion <= 0}
                        title="Usar sugestão da unidade"
                        aria-label={`Usar sugestão de ${item.description}`}
                        onClick={() =>
                          setQuantities({ ...quantities, [item.id]: String(suggestion) })
                        }
                      >
                        <ArrowDownToLine size={16} aria-hidden="true" />
                      </button>
                    </div>
                    {approved > 0 && <small className={guide.warning}>Já aprovado aqui · {quantityLabel(approved)} {item.unit_of_measure}</small>}
                    {suggestion > 0 && <small className={guide.suggestion}>Sugestão · {quantityLabel(suggestion)} {item.unit_of_measure}</small>}
                  </td>
                  <td className={styles.numeric}>
                    {quantity > 0 ? money(quantity * unitPrice) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={6}>
                  {filled.length} serviço(s) com quantidade
                </td>
                <td className={styles.numeric}>{money(total)}</td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
      {hidden > 0 && (
        <div className={guide.actions}>
          <span role="alert">Há {hidden} linha(s) preenchida(s) fora do filtro. Confira antes de adicionar.</span>
          <button type="button" className={appStyles.secondaryButton} onClick={() => { setShowAll(true); setSearch(""); }}>
            Mostrar todos os itens
          </button>
        </div>
      )}
      {filled.length > 100 && <p role="alert">Adicione até 100 itens por vez.</p>}
      {over.length > 0 && (
        <p role="alert" className={styles.alertText}>
          A quantidade medida passa do disponível em {over.length} serviço(s).
        </p>
      )}
      <div className={`${appStyles.filtersFooter} ${styles.measureFooter}`}>
        {!filled.length && (
          <span id="contract-measure-hint" className={styles.hint}>
            Informe a quantidade medida em pelo menos um serviço.
          </span>
        )}
        <button
          type="submit"
          className={appStyles.primaryButton}
          disabled={saving || !filled.length || hidden > 0 || filled.length > 100 || over.length > 0}
          aria-describedby={!filled.length ? "contract-measure-hint" : undefined}
        >
          <Plus size={16} aria-hidden="true" />
          {filled.length > 1
            ? `Adicionar ${filled.length} itens medidos`
            : "Adicionar item medido"}
        </button>
      </div>
    </form>
    </>
  );
}
