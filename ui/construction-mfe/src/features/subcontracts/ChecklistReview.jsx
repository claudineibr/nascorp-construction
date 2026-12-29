import { useState } from "react";
import { reviewConstructionChecklist } from "../../services/constructionApi";
import { sheetLabel } from "./SubcontractItemsTable";
import ui from "../../App.module.css";
import styles from "./MeasurementGuide.module.css";

export function ChecklistReview({ bridge, measurement, items, saving, onRetry }) {
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  if (!bridge?.canUpdate?.("construction_inspection_verdict") || !bridge?.canUpdate?.("construction_measurements")) return null;
  const pending = items.filter((item) => !item.endDate && !item.startDate && !item.occurrences.length &&
    item.inspections.length && item.inspections.every((line) =>
      line.status === "pending" && !line.roundsCount && !line.requiresComment && !line.requiresPhoto));
  if (!pending.length) return null;
  const submit = async (event) => {
    event.preventDefault();
    if (busy || saving) return;
    const form = new FormData(event.currentTarget);
    const inspectionIds = form.getAll("line");
    setBusy(true);
    try {
      await reviewConstructionChecklist({ bridge, measurementId: measurement.id,
        inspectionIds, startDate: form.get("start"), endDate: form.get("end") });
      bridge.feedback?.success?.("Verificações e período de execução registrados.");
      setCount(0);
      await onRetry();
    } catch (error) {
      bridge.feedback?.error?.(error.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <details className={styles.review}>
      <summary>Conferir FVS e período de execução ({pending.length})</summary>
      <p>Marque cada verificação conforme para serviços executados no mesmo período.
        Para registrar problemas, evidências ou períodos diferentes, abra cada ficha abaixo.</p>
      <form onSubmit={submit} onChange={(event) => setCount(event.currentTarget.querySelectorAll("input[name=line]:checked").length)}>
        <div className={styles.actions}>
          <label>Início* <input required type="date" name="start" /></label>
          <label>Fim* <input required type="date" name="end" /></label>
        </div>
        {pending.map((item) => (
          <fieldset key={item.id} className={styles.lines}>
            <legend>{sheetLabel(item.description)}</legend>
            {item.inspections.map((line) => (
              <label key={line.id}>
                <input type="checkbox" name="line" value={line.id} required />
                <span>{sheetLabel(line.description)}{line.verificationMethod && <small>{line.verificationMethod}</small>}</span>
              </label>
            ))}
          </fieldset>
        ))}
        <button type="submit" className={ui.primaryButton}
          disabled={busy || saving || count !== pending.reduce((sum, item) => sum + item.inspections.length, 0)}>
          Registrar conformidade e período
        </button>
      </form>
    </details>
  );
}
