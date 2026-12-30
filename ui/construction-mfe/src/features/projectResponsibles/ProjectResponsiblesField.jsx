import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { PersonPicker } from "../../components/PersonPicker.jsx"
import { useBridge } from "../../components/bridgeContext.js"
import { listProjectResponsibles } from "../../services/projectDiary.js"
import styles from "./ProjectResponsiblesField.module.css"

const MAX_RESPONSIBLES = 20
const MISSING_LABELS = {
  user: "sem usuário ativo",
  project: "sem acesso à obra",
  permission: "perfil sem permissão de lançar o diário",
  phone: "sem telefone cadastrado para o WhatsApp",
}

function missingNotice(missing) {
  if (!missing.length) return null
  if (missing.every((item) => item === "phone")) {
    return "Lança pelo navegador, mas não pelo WhatsApp: sem telefone cadastrado."
  }
  return `Ainda não consegue lançar: ${missing.map((item) => MISSING_LABELS[item] ?? item).join(", ")}.`
}

export function ProjectResponsiblesField({ projectId, value, onChange, label, labelHelp, disabled = false }) {
  const bridge = useBridge()
  const [names, setNames] = useState({})
  const [check, setCheck] = useState({ ids: "", people: {}, failed: false })
  const [attempt, setAttempt] = useState(0)
  const ids = value.join(",")
  const checked = check.ids === ids
  const full = value.length >= MAX_RESPONSIBLES

  useEffect(() => {
    if (!ids) return undefined
    const controller = new AbortController()
    listProjectResponsibles(bridge, { projectId, personIds: ids.split(","), signal: controller.signal }).then((people) => {
      if (controller.signal.aborted) return
      setCheck({ ids, people: Object.fromEntries(people.map((person) => [person.person_id, person])), failed: false })
    }).catch(() => {
      if (!controller.signal.aborted) setCheck((current) => ({ ...current, ids, failed: true }))
    })
    return () => controller.abort()
  }, [bridge, projectId, ids, attempt])

  const add = (personId, person) => {
    if (!personId || full || value.includes(personId)) return
    setNames((current) => ({ ...current, [personId]: person.name }))
    onChange([...value, personId])
  }

  return (
    <div className={styles.responsibles} role="group" aria-label={label}>
      <PersonPicker label={label} labelHelp={labelHelp} value="" onChange={add} disabled={disabled || full}
        businessRole="employee"
        emptyLabel={full ? `Limite de ${MAX_RESPONSIBLES} pessoas atingido` : "Buscar funcionário pelo nome para adicionar"} />
      {value.length > 0 && <ul className={styles.list} aria-live="polite">
        {value.map((personId) => {
          const person = check.people[personId]
          const unlinked = checked && !check.failed && !person
          const name = person?.name ?? names[personId]
            ?? (!checked ? "Carregando nome…" : check.failed ? "Nome indisponível" : "Pessoa não encontrada")
          const notice = unlinked
            ? "Ainda não consegue lançar: sem vínculo ativo com a empresa."
            : missingNotice(person?.missing ?? [])
          return <li key={personId} className={styles.person}>
            <div className={styles.details}>
              <span className={styles.name}>{name}</span>
              {notice && <span className={styles.notice}>{notice}</span>}
            </div>
            <button type="button" className={styles.remove} disabled={disabled} title={`Remover ${name}`}
              aria-label={`Remover ${name}`} onClick={() => onChange(value.filter((item) => item !== personId))}>
              <X size={16} aria-hidden="true" />
            </button>
          </li>
        })}
      </ul>}
      {value.length > 0 && checked && check.failed && <p className={styles.failure} role="alert">
        Não foi possível conferir quem já consegue lançar o diário.
        <button type="button" className={styles.retry} onClick={() => setAttempt((current) => current + 1)}>Tentar novamente</button>
      </p>}
    </div>
  )
}
