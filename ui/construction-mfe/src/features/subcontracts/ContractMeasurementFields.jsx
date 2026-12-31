import { useEffect, useState } from "react";
import { InfoTip } from "../../components/InfoTip";
import { subcontractRequest } from "../../services/constructionApi";
import { serviceOptions, suggestedDueDate } from "../measurementSuggestions";
import { brazilTodayISO, formatBusinessDate } from "../../utils/brazilDate.js";
import styles from "./SubcontractsPanel.module.css";
import appStyles from "../../App.module.css";

export function ContractMeasurementFields({
  bridge,
  projectId,
  form,
  creating,
  executionDate,
  phases,
  onChange,
}) {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [purposeChosen, setPurposeChosen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    if (!projectId) return;
    setLoading(true);
    setError("");
    subcontractRequest({ bridge, path: `/projects/${projectId}/subcontracts${creating ? "?for_measurement=true" : ""}` })
      .then((result) => {
        if (active)
          setRows(result.items.filter((row) => row.status === "RELEASED" && row.pricing_mode !== "GLOBAL"));
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bridge, projectId, attempt, creating]);
  const [pinned] = useState(() => ({ contractId: form.subcontractId, versionId: form.subcontractVersionId }));
  const [pinnedTerms, setPinnedTerms] = useState(null);
  useEffect(() => {
    let active = true;
    if (!pinned.contractId || !pinned.versionId) return;
    subcontractRequest({
      bridge,
      path: `/subcontracts/${pinned.contractId}?version_id=${pinned.versionId}`,
    })
      .then((sheet) => {
        if (active) setPinnedTerms(sheet);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [bridge, pinned]);
  const setDate = (day, contract) => {
    const due = suggestedDueDate(day, contract?.payment_term_days);
    onChange("competenceDate", day);
    if (creating && (!form.dueDate || form.dueDate === form.suggestedDue)) {
      onChange("dueDate", due);
      onChange("suggestedDue", due);
    }
  };
  const choose = (contractId, service = null) => {
    const row = rows.find((candidate) => candidate.id === contractId);
    onChange("subcontractId", row?.id ?? "");
    if (!row) {
      setDate("", null);
      onChange("supplierPersonId", "");
      onChange("selectedService", "");
    }
    setSearch("");
    setPurposeChosen(true);
    onChange("purpose", "CONTRACT");
    if (row) {
      if (creating) {
        const today = brazilTodayISO();
        const day = form.competenceDate || today;
        setDate(day >= row.valid_from && day <= row.valid_to ? day : "", row);
        const ids = new Set((row.services ?? []).map((item) => item.phase));
        const phaseId = service?.phase || (ids.size === 1 ? [...ids][0] : null);
        if (phaseId && phases.some((phase) => phase.id === phaseId && phase.status !== "cancelled")) {
          onChange("schedulePhaseId", phaseId);
        }
        onChange("selectedService", service?.label ?? "");
      }
      onChange("supplierPersonId", row.supplier_person_id);
      onChange("contractPricingMode", row.pricing_mode);
      if (!form.documentType?.trim()) onChange("documentType", "NFS-e");
    }
  };
  const usesPinnedTerms = Boolean(pinnedTerms) && form.subcontractId === pinned.contractId;
  const terms = usesPinnedTerms ? pinnedTerms : rows.find((row) => row.id === form.subcontractId);
  const options = usesPinnedTerms
    ? rows.some((row) => row.id === pinned.contractId)
      ? rows.map((row) => row.id === pinned.contractId ? { ...row, ...pinnedTerms, id: row.id } : row)
      : [...rows, { ...pinnedTerms, id: pinned.contractId }]
    : rows;
  const suggestContract = creating && !purposeChosen && (loading || Boolean(error) || rows.length > 0);
  const singleContract = creating && rows.length === 1 ? rows[0] : null;
  const suggestions = serviceOptions(rows, search);
  const hint = suggestContract
    ? "Se o serviço está na empreitada, escolha a medição de contrato para baixar o saldo."
    : form.purpose === "CONTROL"
    ? "OS de controle físico: registre serviços e FVS sem valor próprio. A DNF pode pagar um conjunto de OS depois."
    : form.purpose === "CONTRACT"
      ? terms?.pricing_mode === "MEASURED"
        ? "Escolha o serviço e a FVS e informe o valor executado em Itens e inspeção. O lançamento reserva o saldo do contrato."
        : "Informe somente quantidades executadas. O contrato fornece empreiteiro, serviços e preços."
      : "Serviço avulso: crie a medição sem informar valores. Depois, em Itens e inspeção, informe o valor de cada serviço; a soma calcula o total da medição. Retenções podem ser informadas na edição, após incluir os serviços. Não consome saldo de contrato.";
  return (
    <fieldset className={`${styles.panel} ${styles.contractBox} ${styles.measurementPurpose}`}>
      <legend>
        Finalidade da medição
        <InfoTip floating insideLabel label="Sobre a finalidade da medição">
          Vincule quando o serviço faz parte de um contrato liberado na aba
          Empreitada. Por planilha, o preço vem dos itens contratados. No valor global por serviços,
          informe o valor executado e o lançamento reserva o saldo. Sem contrato, escolha serviço avulso
          com pagamento próprio ou OS de controle sem valor próprio.
          <br /><br />{hint}
          {form.subcontractId && <>
            <br /><br />O fornecedor é o empreiteiro do contrato e não pode ser alterado
              nesta medição. Em Itens e inspeção, informe os valores executados no contrato por
              serviços ou as quantidades no contrato por planilha. O líquido inclui a parcela futura de caução.
            <br /><br />Retenções identificadas, documento fiscal e parcelas são conferidos
              no lançamento do título no financeiro, após a aprovação da medição.
          </>}
        </InfoTip>
      </legend>
      <label>
        Finalidade*
        <select required value={suggestContract ? "" : form.purpose ?? (form.subcontractId ? "CONTRACT" : "SERVICE")}
          onChange={(event) => {
            const purpose = event.target.value;
            setPurposeChosen(true);
            if (purpose === "CONTRACT" && singleContract) {
              choose(singleContract.id);
            } else {
              onChange("purpose", purpose);
            }
            if (purpose !== "CONTRACT") {
              if (form.subcontractId) onChange("supplierPersonId", "");
              onChange("subcontractId", "");
              setDate("", null);
              onChange("selectedService", "");
            }
            if (purpose !== "SERVICE") {
              onChange("grossAmount", "0,00");
              onChange("retentionsAmount", "0,00");
              onChange("netAmount", "0,00");
              onChange("measuredAmount", "0");
            }
          }}>
          {suggestContract && <option value="" disabled>{loading ? "Buscando contratos..." : "Escolha como medir"}</option>}
          <option value="CONTRACT">
            {singleContract && !form.subcontractId ? "Contrato · " + singleContract.code : "Medição de contrato de empreitada"}
          </option>
          <option value="SERVICE">Serviço avulso com pagamento próprio</option>
          <option value="CONTROL">OS de controle (sem valor próprio)</option>
        </select>
      </label>
      {creating && !form.subcontractId && rows.some((row) => row.services?.length) && (
        <div className={styles.serviceLookup}>
          <label>Localizar pela planilha
            <input type="search" value={search} placeholder="Código ou serviço, ex. 2.1 ou escavação"
              onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
              onChange={(event) => setSearch(event.target.value)} />
          </label>
          {search.trim() && suggestions.map((item) => (
            <button type="button" key={item.id} className={appStyles.secondaryButton}
              onClick={() => choose(item.contract.id, item)}>
              {item.contract.code} · {item.label}
            </button>
          ))}
          {search.trim() && !suggestions.length && <small>Nenhum item com saldo encontrado.</small>}
        </div>
      )}
      {error && (
        <div className={styles.loadError} role="alert">
          <span>{error}</span>
          <button
            type="button"
            className={appStyles.secondaryButton}
            onClick={() => setAttempt((value) => value + 1)}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {form.purpose === "CONTRACT" && <label>
        Contrato*
        <select required className={styles.measurementContractSelect}
          title={options.find((row) => row.id === form.subcontractId)?.title || undefined}
          value={form.subcontractId ?? ""}
          onChange={(e) => choose(e.target.value)}
          disabled={loading}
        >
          <option value="">
            {loading ? "Carregando contratos..." : "Selecione um contrato liberado"}
          </option>
          {options.map((row) => (
            <option key={row.id} value={row.id}>
              {row.code} · {row.title} · Versão {row.released_version}
            </option>
          ))}
        </select>
      </label>}
      {form.subcontractId && (
        <label className={styles.competenceField}>
          <span>Competência* <InfoTip floating insideLabel label="Como informar a competência da medição">
            Data de referência desta medição no contrato, usada para conferir a vigência da versão contratada. Exemplo: 31/10/2026 para a medição de outubro. Não é o vencimento do pagamento nem o término do serviço. Precisa estar dentro da vigência do contrato ou da versão usada nesta medição.
          </InfoTip></span>
          <input
            type="date"
            required
            min={terms?.valid_from ?? undefined}
            max={terms?.valid_to ?? undefined}
            value={form.competenceDate ?? ""}
            onChange={(event) => setDate(event.target.value, terms)}
          />

        </label>
      )}
      {form.subcontractId && terms && (
        <p className={styles.hint}>
          {usesPinnedTerms ? "Vigência da versão usada nesta medição" : "Vigência do contrato"}:{" "}
          {formatBusinessDate(terms.valid_from)} a {formatBusinessDate(terms.valid_to)}.
          {creating && form.competenceDate && " Confira a competência com a execução."}
          {form.dueDate && form.suggestedDue === form.dueDate && ` Prazo de ${terms.payment_term_days} dias corridos.`}
          {!creating && executionDate && executionDate !== form.competenceDate &&
            executionDate >= terms.valid_from && executionDate <= terms.valid_to && (
              <button type="button" className={appStyles.secondaryButton}
                onClick={() => setDate(executionDate, terms)}>
                Usar término de {formatBusinessDate(executionDate)}
              </button>
            )}
        </p>
      )}
      {form.purpose === "CONTRACT" && !loading && !error && !options.length && (
        <p className={styles.hint}>Nenhum contrato liberado disponível. Cadastre e libere a planilha na aba Empreitada antes de medir por contrato.</p>
      )}
    </fieldset>
  );
}
