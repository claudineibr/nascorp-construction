import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Plus, Search, Trash2 } from "lucide-react";
import { budgetSuggestion } from "../measurementSuggestions";
import { InfoTip } from "../../components/InfoTip";
import { getProjectBudget, listConstructionServiceTemplates, listConstructionUnitsOfMeasure, getConstructionProductUnit } from "../../services/constructionApi";
import appStyles from "../../App.module.css";
import { money } from "../sharedPayables/SharedPayableLinkModal";
import { formatSheetPrice, itemTotal, quantityDecimal, readSheetPrice, unitPrice } from "./sheetPrices";
import styles from "./SubcontractItemsTable.module.css";
import panelStyles from "./SubcontractsPanel.module.css";

export const quantityLabel = (value) =>
  Number(value || 0).toLocaleString("pt-BR", { maximumFractionDigits: 4 });

const sheetQuantity = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 8 });
export const formatSheetQuantity = (value) => sheetQuantity.format(value);

export const isPiece = (unit) => /^(un|und|unid|unidade|pç|pc)\.?$/i.test(unit?.trim());

function PriceInput({ label, value, disabled, onChange }) {
  const explicit = useRef(false);
  return (
    <input aria-label={label} required type="text" inputMode="decimal" value={value} disabled={disabled}
      onFocus={() => { explicit.current = value.split(",")[1]?.length > 2; }}
      onChange={({ target, nativeEvent: { data, inputType } }) => {
        const next = readSheetPrice(target.value, value, { explicit: explicit.current, data, inputType });
        if (!target.value || /^\d+$/.test(target.value)) explicit.current = false;
        else if (data === "," || data === "." || inputType === "insertFromPaste") explicit.current = true;
        onChange(next);
      }}
      onBlur={() => {
        const formatted = formatSheetPrice(quantityDecimal(value) || 0);
        if (value !== formatted) onChange(formatted);
      }}
    />
  );
}

const priceFields = [
  ["material_unit_price", "Material / un.", "Material por unidade", "Preço do material para uma unidade do serviço. Informe zero quando não houver material."],
  ["labor_unit_price", "Mão de obra / un.", "Mão de obra por unidade", "Preço da mão de obra para uma unidade do serviço. Informe zero quando não houver mão de obra."],
];

const searchable = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const technicalTerms = new Set([
  "ABNT", "ART", "CA", "CP", "DIN", "DN", "DPS", "DR", "EPI", "EPS", "FCK", "FVS", "LED",
  "MDF", "NBR", "OBR", "OS", "PEAD", "PPR", "PS", "PVC", "SINAPI", "SPDA", "UF", "UV",
]);

export function sheetLabel(text) {
  if (/\p{Ll}{2}/u.test(text)) return text;
  const formatted = text.replace(/[\p{L}\d_]+(?:-\d+)?/gu, (word) => {
    if (/\d|_/.test(word) || technicalTerms.has(word)) return word;
    return word.toLocaleLowerCase("pt-BR");
  });
  return formatted.replace(/\p{L}/u, (letter) => letter.toLocaleUpperCase("pt-BR"));
}

const serviceLabel = (service) => sheetLabel(service.name);

function sheetRow(item, index, services, restricted, disabled) {
  const key = item.id ?? item.draftKey;
  const service = services.get(item.service_template_id);
  const serviceName = service?.name ?? (item.service_template_id
    ? item.service_template_name ?? "Serviço fora da lista" : "");
  const consumed = Number(item.consumed_quantity || 0);
  const measured = consumed > 0;
  const decimal = quantityDecimal(item.quantity);
  const quantity = Number(decimal);
  const validQuantity = quantity > 0 && quantity >= consumed;
  const incomplete = !disabled && ((!measured && !item.confirm_zero_price && unitPrice(item) === 0) || !validQuantity || !item.description || !item.unit_of_measure ||
    (restricted && !measured && !item.service_template_id));
  return {
    key, index, item, serviceName, measured, decimal, quantity, consumed,
    validQuantity, incomplete, remaining: quantity - consumed,
  };
}

export function SubcontractItemsTable({
  bridge,
  projectId,
  phases = [],
  contractTotal,
  approved = [],
  items,
  services,
  servicesRestricted,
  disabled,
  onChange,
  onAdd,
  onRemove,
}) {
  const [search, setSearch] = useState("");
  const [openKey, setOpenKey] = useState(() => items.find((item) => !item.id)?.draftKey);
  const scrollTarget = useRef(null);
  const activeEditor = useRef(null);
  const grid = useRef(null);
  const servicesById = new Map(services.map((row) => [row.id, row]));
  const rows = items.flatMap((item, index) => item.active === false
    ? [] : [sheetRow(item, index, servicesById, servicesRestricted, disabled)]);
  const completed = rows.filter((row) => row.validQuantity && row.remaining === 0).length;
  const approvedCents = approved.reduce((sum, row) => sum + Math.round(Number(row.grossAmount) * 100), 0);
  const difference = Math.round(contractTotal * 100) - approvedCents;
  const term = searchable(search.trim());
  const visible = rows.filter(({ key, item, serviceName, incomplete }) =>
    !term || incomplete || key === openKey || searchable(`${item.description} ${serviceName}`).includes(term));
  const [budget, setBudget] = useState(null);
  useEffect(() => {
    if (!bridge?.canRead?.("construction_budget") || !bridge?.canRead?.("construction_schedule")) return;
    let active = true;
    getProjectBudget(bridge, projectId)
      .then((value) => { if (active) setBudget(value); })
      .catch(() => { if (active) setBudget({ error: true }); });
    return () => { active = false; };
  }, [bridge, projectId]);
  const unitRequest = useRef(null);
  const loadUnits = useCallback(() => {
    if (unitRequest.current?.bridge !== bridge) {
      const request = listConstructionUnitsOfMeasure({ bridge });
      unitRequest.current = { bridge, request };
      request.catch(() => {
        if (unitRequest.current?.request === request) unitRequest.current = null;
      });
    }
    return unitRequest.current.request;
  }, [bridge]);
  const fetchServices = useCallback(async ({ search }) => {
    if (!search) return services;
    const result = await listConstructionServiceTemplates({ bridge, projectId, search });
    return result.items;
  }, [bridge, projectId, services]);

  useLayoutEffect(() => {
    const editor = activeEditor.current;
    if (!editor || !scrollTarget.current) return;
    editor.scrollIntoView({ block: "nearest" });
    if (scrollTarget.current === "new") {
      editor.querySelector("input:enabled, select:enabled, textarea:enabled")?.focus({ preventScroll: true });
    }
    scrollTarget.current = null;
  }, [openKey]);

  const add = () => {
    scrollTarget.current = "new";
    setSearch("");
    setOpenKey(onAdd());
  };
  const filter = (value) => {
    setSearch(value);
    setOpenKey(null);
    if (grid.current) grid.current.scrollTop = 0;
  };
  return (
    <div className={styles.sheet}>
      <div className={styles.toolbar}>
        <h4>Itens da planilha
          <InfoTip floating label="Como preencher os itens da planilha">
            Abra a especificação para conferir o serviço e os preços de material e mão de obra por unidade.
            O saldo a medir desconta as quantidades já medidas. A busca mantém o total do contrato inteiro.
            {servicesRestricted ? " Esta obra exige um serviço da lista em cada item." : ""}
          </InfoTip>
        </h4>
        <span className={styles.count} aria-live="polite">
          {term && `${visible.length} de `}{rows.length} {rows.length === 1 ? "item" : "itens"}
        </span>
        <span className={styles.total}>Total do contrato <strong>{money(contractTotal)}</strong></span>
        {(rows.length > 8 || search) && (
          <label className={`${panelStyles.searchField} ${styles.search}`}>
            <Search size={16} aria-hidden="true" />
            <input type="search" aria-label="Buscar serviço ou especificação" placeholder="Buscar item"
              title="Buscar serviço ou especificação"
              value={search} onChange={(event) => filter(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />
          </label>
        )}
        {!disabled && <button type="button" className={appStyles.secondaryButton} onClick={add}>
          <Plus size={16} aria-hidden="true" /> Adicionar item
        </button>}
      </div>
      {approved.length > 0 && completed === rows.length && completed > 0 && difference !== 0 && (
        <div className={styles.reconcile} role="status">
          <strong>Quantidades concluídas · {completed} de {rows.length}</strong>
          <span>Bruto aprovado {money(approvedCents / 100)} · {money(Math.abs(difference) / 100)} {difference > 0 ? "abaixo" : "acima"} do contrato.</span>
          <span>Confira os arredondamentos por item antes do pagamento. A diferença não gera saldo para medir.</span>
        </div>
      )}
      {!visible.length ? (
        <p className={panelStyles.empty}>
          {term ? "Nenhum item encontrado." : disabled ? "Nenhum item cadastrado." : "Nenhum item. Clique em Adicionar item."}
        </p>
      ) : (
        <div className={styles.grid} ref={grid}>
          <table className={styles.table} aria-label="Itens da planilha">
            <thead>
              <tr>
                <th scope="col">Especificação</th>
                <th scope="col">Qtd. contratada</th>
                <th scope="col">Qtd. medida</th>
                <th scope="col">Preço unitário</th>
                <th scope="col">Total do item</th>
                <th scope="col">Saldo a medir</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => {
                const { item, key, index, serviceName, validQuantity, remaining, incomplete } = row;
                const expanded = key === openKey || incomplete;
                const label = sheetLabel(item.description.trim() || serviceName || "Novo item");
                const service = sheetLabel(serviceName);
                const Chevron = expanded ? ChevronDown : ChevronRight;
                const editorId = `sheet-item-${key}`;
                const toggle = () => {
                  if (incomplete) {
                    document.getElementById(editorId)?.querySelector(":invalid")?.reportValidity();
                    return;
                  }
                  scrollTarget.current = expanded ? null : "existing";
                  setOpenKey(expanded ? null : key);
                };
                return (
                  <Fragment key={key}>
                    <tr className={`${styles.summary} ${expanded ? styles.expanded : ""}`}>
                      <th scope="row">
                        <button type="button" className={styles.toggle}
                          aria-expanded={expanded} aria-controls={expanded ? editorId : undefined}
                          onClick={toggle}>
                          <Chevron size={16} aria-hidden="true" />
                          <span>
                            <span className={styles.description}>{label}</span>
                            {service && service !== label && <small>{service}</small>}
                          </span>
                        </button>
                      </th>
                      <td data-label="Qtd. contratada">
                        {validQuantity ? `${formatSheetQuantity(row.decimal)} ${item.unit_of_measure}` : "—"}
                        {validQuantity && isPiece(item.unit_of_measure) && !Number.isInteger(row.quantity) && (
                          <div><span className={styles.warning}>Conferir unidade</span></div>
                        )}
                      </td>
                      <td data-label="Qtd. medida">
                        {formatSheetQuantity(item.consumed_quantity || 0)} {item.unit_of_measure}
                      </td>
                      <td data-label="Preço unitário">R$ {formatSheetPrice(unitPrice(item))}</td>
                      <td data-label="Total do item">{validQuantity ? money(itemTotal(item)) : "—"}</td>
                      <td data-label="Saldo a medir">
                        <strong>{validQuantity ? money(remaining * unitPrice(item)) : "—"}</strong>
                        {validQuantity && <small>{formatSheetQuantity(remaining)} {item.unit_of_measure}</small>}
                        {incomplete || remaining < 0 || !validQuantity ? (
                          <span className={styles.warning}>{remaining < 0 ? "Excedido" : "Incompleto"}</span>
                        ) : remaining === 0 ? (
                          <span className={styles.done}>Concluído</span>
                        ) : (
                          <span className={styles.open}>A medir</span>
                        )}
                      </td>
                    </tr>
                    {expanded && (
                      <tr className={styles.detail}>
                        <td colSpan={6}>
                          <fieldset id={editorId} className={styles.item} aria-label={`Item ${index + 1}`}
                            ref={key === openKey ? activeEditor : null}
                            onFocus={() => setOpenKey(key)}>
                            <ItemFields items={items} phases={phases} budget={budget} loadUnits={loadUnits} bridge={bridge} row={row} services={services} servicesRestricted={servicesRestricted}
                              Picker={bridge?.components?.EntitySearchCombobox} fetchServices={fetchServices}
                              disabled={disabled} onChange={onChange} onRemove={onRemove} />
                          </fieldset>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const unitKey = (value) => (value || "").trim().toUpperCase().replaceAll("²", "2").replaceAll("³", "3");
const unitLabel = (unit) => unit.code;
const unitOption = (unit) => `${unit.code} · ${unit.description}`;
const normalizeSearch = (value) => unitKey(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function UnitField({ loadUnits, bridge, Picker, row, productId, disabled, onChange }) {
  const { item, index, measured } = row;
  const label = `Unidade do item ${index + 1}`;
  const code = item.unit_of_measure;
  const locked = disabled || measured;
  const [catalog, setCatalog] = useState(null);
  const [suggestion, setSuggestion] = useState(null);
  const change = useRef(null);
  useLayoutEffect(() => {
    change.current = (unit) => {
      if (!code && !item.unitCleared) onChange(index, { unit_of_measure: unit.code });
    };
  }, [code, item.unitCleared, onChange, index]);
  useEffect(() => {
    if (locked) return;
    let active = true;
    loadUnits()
      .then((units) => { if (active) setCatalog(units); })
      .catch(() => { if (active) setCatalog([]); });
    return () => { active = false; };
  }, [loadUnits, locked]);
  useEffect(() => {
    if (!productId || locked || !catalog?.length) return;
    let active = true;
    getConstructionProductUnit({ bridge, productId }).then((value) => {
      if (!active) return;
      const unit = catalog.find((entry) => unitKey(entry.code) === unitKey(value));
      setSuggestion({ productId, code: unit?.code });
      if (unit) change.current(unit);
    }).catch(() => { if (active) setSuggestion({ productId, failed: true }); });
    return () => { active = false; };
  }, [bridge, catalog, locked, productId]);
  const fetchUnits = useCallback(async ({ search }) =>
    catalog.filter((unit) => normalizeSearch(unitOption(unit)).includes(normalizeSearch(search))), [catalog]);
  const select = (unit) => onChange(index, { unit_of_measure: unit?.code || "", unitCleared: !unit });
  const suggested = productId && suggestion?.productId === productId ? suggestion : null;
  return (
    <div className={styles.field}>
      <span>Unidade*</span>
      {locked ? (
        <input aria-label={label} value={code} disabled title={measured ? "Item já medido: a unidade não pode mudar." : undefined} />
      ) : !catalog?.length ? (
        <input aria-label={label} disabled value={code || (catalog ? "Indisponível" : "Carregando…")} />
      ) : Picker ? (
        <Picker ariaLabel={label} value={code ? { code } : null} fetcher={fetchUnits}
          renderLabel={unitLabel} renderOption={unitOption} onChange={select}
          placeholder="Buscar unidade" loadOnOpen selectOnEnter preventSubmitOnEnter />
      ) : (
        <select aria-label={label} required value={code} onChange={(event) => select({ code: event.target.value })}>
          <option value="">Selecione</option>
          {code && !catalog.some((unit) => unit.code === code) && <option value={code}>{code}</option>}
          {catalog.map((unit) => <option key={unit.id} value={unit.code}>{unitOption(unit)}</option>)}
        </select>
      )}
      {!locked && catalog?.length === 0 && <small>Confira o acesso às unidades do ERP.</small>}
      {suggested?.failed && <small>Não foi possível consultar a unidade do produto.</small>}
      {suggested?.code && code && unitKey(suggested.code) !== unitKey(code) &&
        <small role="status">O produto usa {suggested.code}. Confira a unidade contratada.</small>}
    </div>
  );
}

const budgetName = (line) => [line.element, sheetLabel(line.label)].filter(Boolean).join(" ");

function BudgetFields({ items, phases, budget, loadUnits, row, Picker, disabled, onChange }) {
  const { item, index, measured } = row;
  const locked = disabled || measured;
  const phaseId = item.schedule_phase_id || item.posted_phase_id;
  const phase = phases.find((entry) => entry.id === phaseId);
  const current = budget?.id && item.budget_id === budget.id
    ? budget.lines.find((line) => line.id === item.budget_line_id) : null;
  const fetchLines = useCallback(async ({ search }) => budget.lines.filter((line) =>
    normalizeSearch(budgetName(line)).includes(normalizeSearch(search))), [budget]);
  const [units, setUnits] = useState([]);
  useEffect(() => {
    if (locked || !budget?.lines) return;
    let active = true;
    loadUnits().then((values) => { if (active) setUnits(values); }).catch(() => {});
    return () => { active = false; };
  }, [budget, locked, loadUnits]);
  if (locked) return <small>{phase ? `Etapa ${phase.sequenceOrder} · ${sheetLabel(phase.name)}` : "Sem etapa vinculada"}
    {item.posted_phase_id && !item.schedule_phase_id ? " · pelas medições aprovadas" : ""}
    {current && ` · ${budgetName(current)}`}</small>;
  if (!phases.length) return <small>Sem etapas disponíveis. Confira o cronograma e seu acesso.</small>;
  const suggestion = !current && budgetSuggestion(item, budget?.lines);
  const previousQuantity = current ? items.reduce((sum, other) => {
    if (other === item || other.active === false || other.budget_line_id !== current.id || other.budget_id !== budget.id) return sum;
    return sum + Number(quantityDecimal(other.quantity) || 0);
  }, 0) : 0;
  const choose = (line) => {
    const unit = line && units.find((entry) => unitKey(entry.code) === unitKey(line.unit));
    const suggested = current ? formatSheetQuantity(current.quantity) : "1";
    onChange(index, line ? {
      budget_id: budget.id, budget_line_id: line.id, schedule_phase_id: line.phase_id,
      description: budgetName(line).slice(0, 500),
      unit_of_measure: unit?.code || "", unitCleared: !unit,
      ...(!item.id && item.quantity === suggested ? { quantity: formatSheetQuantity(line.quantity) } : {}),
    } : { budget_id: null, budget_line_id: null });
  };
  return <div className={styles.budgetFields}>
    {budget?.lines && Picker && <div className={styles.field}>
      <span>Serviço do orçamento vigente</span>
      <Picker disabled={!units.length} ariaLabel={`Serviço orçado do item ${index + 1}`} fetcher={fetchLines} value={current || null}
        onChange={choose} renderLabel={budgetName} renderOption={budgetName}
        placeholder="Buscar por código ou descrição" loadOnOpen wrapSelectedLabel preventSubmitOnEnter selectOnEnter />
      {suggestion && <button type="button" className={appStyles.secondaryButton}
        onClick={() => onChange(index, { budget_id: budget.id, budget_line_id: suggestion.id,
          schedule_phase_id: suggestion.phase_id })}>
        Vincular a {budgetName(suggestion)} · manter quantidades e preços
      </button>}
      {current && <small>Orçado · {formatSheetQuantity(current.quantity)} {current.unit}. Confira a quantidade contratada.</small>}
      {current && previousQuantity + Number(quantityDecimal(item.quantity)) > Number(current.quantity) &&
        <small role="status" className={styles.warning}>A quantidade ultrapassa a previsão deste serviço. Confira as outras linhas.</small>}
      {current && itemTotal(item) > Number(current.total) && <small role="status" className={styles.warning}>
        Contratado acima da verba de {money(current.total)}. Confira os preços.
      </small>}
      {item.budget_line_id && !current && <small role="alert">Orçamento substituído. Escolha o serviço vigente.</small>}
    </div>}
    <label className={styles.field}>
      <span>Etapa do cronograma*</span>
      <select aria-label={`Etapa do item ${index + 1}`} required value={phaseId || ""} disabled={Boolean(current)}
        onChange={(event) => onChange(index, { schedule_phase_id: event.target.value || null, budget_id: null, budget_line_id: null })}>
        <option value="">Escolha a etapa</option>
        {phases.filter((p) => p.status !== "cancelled").map((p) =>
          <option key={p.id} value={p.id}>{p.sequenceOrder} · {sheetLabel(p.name)}</option>)}
      </select>
      {budget?.error && <small>Orçamento indisponível. Confira o acesso antes de vincular.</small>}
      {phaseId && budget?.lines && !current && <small>Sem serviço orçado. Confira o vínculo antes de liberar.</small>}
    </label>
  </div>;
}

function ItemFields({ items, phases, budget, loadUnits, bridge, row, services, servicesRestricted, Picker, fetchServices, disabled, onChange, onRemove }) {
  const { item, index, serviceName, measured, decimal, quantity, consumed, validQuantity } = row;
  const placeholder = servicesRestricted ? "Escolha o serviço" : "Sem serviço do catálogo";
  const chooseService = (service) => {
    const followsService = !item.description.trim() || item.description === item.service_template_name;
    onChange(index, {
      service_template_id: service?.id ?? null,
      serviceProductId: service?.productId,
      unitCleared: false,
      service_template_name: service?.name ?? (followsService ? item.description : null),
      ...(service && followsService ? { description: service.name } : {}),
    });
  };
  const serviceLabelText = `Serviço do item ${index + 1}`;
  return (
    <>
      <BudgetFields items={items} phases={phases} budget={budget} loadUnits={loadUnits} row={row} Picker={Picker}
        disabled={disabled} onChange={onChange} />
      <div className={styles.identity}>
        <div className={styles.field}>
          <span>{servicesRestricted ? "Serviço da obra (FVS)*" : "Serviço da obra (FVS)"}</span>
          {Picker ? (
            <div ref={(node) => {
              node?.querySelector("input")?.setCustomValidity(servicesRestricted && !item.service_template_id
                ? "Escolha um serviço da obra." : "");
            }}>
              <Picker value={item.service_template_id ? { id: item.service_template_id, name: serviceName } : null}
                fetcher={fetchServices} onChange={chooseService} disabled={disabled || measured}
                renderLabel={serviceLabel} renderOption={serviceLabel} ariaLabel={serviceLabelText}
                placeholder={placeholder} loadOnOpen wrapSelectedLabel preventSubmitOnEnter selectOnEnter />
            </div>
          ) : (
            <select aria-label={serviceLabelText} value={item.service_template_id ?? ""}
              required={servicesRestricted} disabled={disabled || measured}
              onChange={(event) => chooseService(services.find((service) => service.id === event.target.value))}>
              <option value="">{placeholder}</option>
              {item.service_template_id && !services.some((service) => service.id === item.service_template_id) &&
                <option value={item.service_template_id}>{sheetLabel(serviceName)}</option>}
              {services.map((service) => <option key={service.id} value={service.id}>{serviceLabel(service)}</option>)}
            </select>
          )}
        </div>
        <label className={`${styles.field} ${styles.specification}`}>
          <span>Especificação*</span>
          <span className={styles.growingText}>
            <span aria-hidden="true">{item.description}{" "}</span>
            <textarea
              aria-label={`Especificação do item ${index + 1}`}
              required maxLength={500} rows={1}
              value={item.description} disabled={disabled}
              onChange={(e) => onChange(index, { description: e.target.value })}
            />
          </span>
        </label>
        {!disabled && <button type="button" className={`${panelStyles.iconButton} ${styles.remove}`}
          disabled={measured}
          title={measured ? "Item já medido não pode ser removido." : "Remover item"}
          aria-label={`Remover item ${index + 1}`} onClick={() => onRemove(index)}>
          <Trash2 size={16} aria-hidden="true" />
        </button>}
      </div>
      <div className={styles.figures}>
        <UnitField loadUnits={loadUnits} bridge={bridge} Picker={Picker} row={row} disabled={disabled || Boolean(item.budget_line_id && item.unit_of_measure)} onChange={onChange}
          productId={item.serviceProductId ?? services.find((service) => service.id === item.service_template_id)?.productId} />
        <label className={styles.field}>
          <span>Qtd. contratada* <InfoTip insideLabel floating label="Sobre a quantidade contratada">
            Quantidade total do serviço na unidade informada. As medições aprovadas consomem esse saldo.
          </InfoTip></span>
          <input type="text" inputMode="decimal" required className={styles.number}
            aria-label={`Quantidade contratada do item ${index + 1}`}
            value={item.quantity} disabled={disabled}
            ref={(node) => {
              node?.setCustomValidity(!item.quantity || validQuantity ? "" : measured && decimal && quantity < consumed
                ? "A quantidade contratada não pode ficar abaixo do que já foi medido."
                : "Informe uma quantidade positiva, com até oito casas decimais. Exemplo: 1.234,5.");
            }}
            onChange={(e) => onChange(index, { quantity: e.target.value })}
            onBlur={() => { if (decimal) onChange(index, { quantity: formatSheetQuantity(decimal) }); }}
          />
        </label>
        {priceFields.map(([key, title, label, tip]) => (
          <label key={key} className={styles.field}>
            <span>{title}* <InfoTip insideLabel floating label={`Sobre ${key === "material_unit_price" ? "o material" : "a mão de obra"} por unidade`}>{tip}</InfoTip></span>
            <span className={styles.price}>
              <span aria-hidden="true">R$</span>
              <PriceInput label={`${label} do item ${index + 1}, em reais`} value={item[key]} disabled={disabled}
                onChange={(next) => onChange(index, { [key]: next, confirm_zero_price: false })} />
            </span>
          </label>
        ))}
      </div>
      {!measured && !disabled && !unitPrice(item) && <label>
        <input type="checkbox" required checked={Boolean(item.confirm_zero_price)}
          onChange={(event) => onChange(index, { confirm_zero_price: event.target.checked })} />
        Serviço sem cobrança separada. Marque apenas se o preço estiver incluído em outro item.
      </label>}
    </>
  );
}
