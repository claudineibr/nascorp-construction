import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { InfoTip } from "../../components/InfoTip";
import appStyles from "../../App.module.css";
import { money } from "../sharedPayables/SharedPayableLinkModal";
import { currencyNumber, formatCurrencyInput } from "../../utils/currencyInput";
import styles from "./SubcontractItemsTable.module.css";
import panelStyles from "./SubcontractsPanel.module.css";

export const quantityLabel = (value) =>
  Number(value || 0).toLocaleString("pt-BR", { maximumFractionDigits: 4 });

const sheetQuantity = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 8 });
export const formatSheetQuantity = (value) => sheetQuantity.format(value);

export const quantityDecimal = (value) => {
  const text = String(value ?? "").trim();
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{0,8})?$/.test(text)) return "";
  const [integer, fraction = ""] = text.replaceAll(".", "").split(",");
  const decimals = fraction.replace(/0+$/, "");
  return integer.replace(/^0+(?=\d)/, "") + (decimals ? `.${decimals}` : "");
};

const unitPrice = (item) =>
  currencyNumber(item.material_unit_price) + currencyNumber(item.labor_unit_price);

export const itemTotal = (item) => Number(quantityDecimal(item.quantity)) * unitPrice(item);

const priceFields = [
  ["material_unit_price", "Material / un.", "Material por unidade", "Preço do material para uma unidade do serviço. Informe zero quando não houver material."],
  ["labor_unit_price", "Mão de obra / un.", "Mão de obra por unidade", "Preço da mão de obra para uma unidade do serviço. Informe zero quando não houver mão de obra."],
];

export function SubcontractItemsTable({
  items,
  services,
  servicesRestricted,
  disabled,
  onChange,
  onAdd,
  onRemove,
}) {
  const visible = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.active !== false);
  const total = visible.reduce((sum, { item }) => sum + itemTotal(item), 0);
  const chooseService = (index, serviceId) => {
    const service = services.find((row) => row.id === serviceId);
    const current = items[index];
    const followsService =
      !current.description.trim() ||
      current.description === current.service_template_name;
    onChange(index, {
      service_template_id: serviceId || null,
      service_template_name: service?.name ?? null,
      ...(service && followsService ? { description: service.name } : {}),
    });
  };
  return (
    <div className={styles.sheet}>
      {!visible.length && <p className={panelStyles.empty}>Nenhum item. Clique em Adicionar item.</p>}
      {visible.map(({ item, index }) => {
        const service = services.find((row) => row.id === item.service_template_id);
        const placeholder = servicesRestricted ? "Escolha o serviço" : "Sem serviço do catálogo";
        const serviceName = service?.name ?? (item.service_template_id
          ? item.service_template_name ?? "Serviço fora da lista" : placeholder);
        const consumed = Number(item.consumed_quantity || 0);
        const measured = consumed > 0;
        const decimal = quantityDecimal(item.quantity);
        const quantity = Number(decimal);
        const remaining = quantity - consumed;
        const validQuantity = quantity > 0 && quantity >= consumed;
        return (
          <fieldset key={item.id ?? `new-${index}`} className={styles.item} aria-label={`Item ${index + 1}`}>
            <div className={styles.identity}>
              <label className={styles.field}>
                <span>{servicesRestricted ? "Serviço da obra*" : "Serviço"}</span>
                <span className={styles.servicePicker}>
                  <span aria-hidden="true">{serviceName}</span>
                  <ChevronDown size={16} aria-hidden="true" />
                  <select
                    aria-label={`Serviço do item ${index + 1}`}
                    data-native-select
                    value={item.service_template_id ?? ""}
                    required={servicesRestricted}
                    disabled={disabled || measured}
                    title={measured ? "Item já medido: o serviço não pode mudar." : serviceName}
                    onChange={(e) => chooseService(index, e.target.value)}
                  >
                    <option value="">{placeholder}</option>
                    {item.service_template_id && !service && <option value={item.service_template_id}>{serviceName}</option>}
                    {services.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
                  </select>
                </span>
              </label>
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
              <button type="button" className={`${panelStyles.iconButton} ${styles.remove}`}
                disabled={disabled || measured}
                title={measured ? "Item já medido não pode ser removido." : "Remover item"}
                aria-label={`Remover item ${index + 1}`} onClick={() => onRemove(index)}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
            <div className={styles.figures}>
              <label className={styles.field}>
                <span>Unidade*</span>
                <input aria-label={`Unidade do item ${index + 1}`} required maxLength={20}
                  value={item.unit_of_measure} disabled={disabled || measured}
                  title={measured ? "Item já medido: a unidade não pode mudar." : undefined}
                  onChange={(e) => onChange(index, { unit_of_measure: e.target.value })} />
              </label>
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
                    <input aria-label={`${label} do item ${index + 1}, em reais`} required
                      type="text" inputMode="decimal" value={item[key]} disabled={disabled}
                      onChange={(e) => onChange(index, { [key]: formatCurrencyInput(e.target.value) || "0,00" })} />
                  </span>
                </label>
              ))}
              <div className={styles.figure}><span>Total do item</span><strong>{money(itemTotal(item))}</strong></div>
              <div className={styles.figure}>
                <span>Qtd. medida</span><strong>{formatSheetQuantity(item.consumed_quantity || 0)} {item.unit_of_measure}</strong>
              </div>
              <div className={styles.figure}>
                <span>Saldo a medir</span>
                <strong>{validQuantity ? money(remaining * unitPrice(item)) : "—"}</strong>
                {validQuantity && <small>{formatSheetQuantity(remaining)} {item.unit_of_measure}</small>}
              </div>
            </div>
          </fieldset>
        );
      })}
      <div className={styles.footer}>
        {!disabled && <button type="button" className={appStyles.secondaryButton} onClick={onAdd}>
          <Plus size={16} aria-hidden="true" /> Adicionar item
        </button>}
        <span>Total do contrato <strong>{money(total)}</strong></span>
      </div>
    </div>
  );
}
