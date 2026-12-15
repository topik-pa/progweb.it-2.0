class HtmlFormsPlayground extends HTMLElement {
    constructor() {
        super()
        const root = this.attachShadow({ mode: 'open' })
        root.innerHTML = `
            <style>
                :host { display:block; font:inherit; color:inherit; }
                * { box-sizing:border-box; }
                .panel { border:1px solid #8888; border-radius:.75rem; padding:1rem; }
                .layout { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%, 16rem),1fr)); gap:1.25rem; }
                h3 { font-size:1.1em; margin:0 0 .75rem; }
                p { margin:.5rem 0; }
                label { display:block; font-weight:600; }
                input:not([type=checkbox]) { display:block; width:100%; font:inherit; color:inherit; background:transparent; border:1px solid #888; border-radius:.3rem; padding:.45rem; margin:.25rem 0; }
                input:disabled { opacity:.6; }
                input:user-invalid { border-color:#c43c3c; }
                small { display:block; font-size:.85em; }
                .actions { display:flex; flex-wrap:wrap; gap:.5rem; margin-top:1rem; }
                button { font:inherit; padding:.45rem .65rem; border:1px solid #888; border-radius:.35rem; background:transparent; color:inherit; cursor:pointer; }
                button[type=submit]:not([formnovalidate]) { background:#245bc2; color:white; border-color:#245bc2; }
                pre { white-space:pre-wrap; overflow-wrap:anywhere; padding:.65rem; border:1px solid #8885; border-radius:.35rem; font-size:.85em; }
                .status { font-weight:600; }
                .options { margin-top:1rem; border-top:1px solid #8885; padding-top:.5rem; }
                .options label { font-weight:400; margin:.4rem 0; }
            </style>
            <div class="panel">
                <h3>HTML Forms Playground</h3>
                <p>Usa dati di esempio. Nessun dato viene inviato in rete.</p>
                <div class="layout">
                    <div>
                        <form method="post">
                            <p><label for="email">Email (obbligatoria)</label><input id="email" name="email" type="email" required autocomplete="off" placeholder="demo@example.com"></p>
                            <p><label for="code">Codice prodotto (obbligatorio)</label><input id="code" name="productCode" pattern="[A-Z]{3}[0-9]{4}" required aria-describedby="code-help"><small id="code-help">Tre lettere maiuscole e quattro cifre, es. ABC1234.</small></p>
                            <p><label for="quantity">Quantità (obbligatoria)</label><input id="quantity" name="quantity" type="number" min="5" max="100" step="5" value="5" required><small>Da 5 a 100, a intervalli di 5.</small></p>
                            <p><label for="reference">Riferimento</label><input id="reference" name="reference" value="DEMO-01" readonly></p>
                            <p><label for="internal">Campo interno</label><input id="internal" name="internal" value="internal-only" disabled></p>
                            <p><label><input type="checkbox" name="newsletter" value="yes"> Newsletter</label></p>
                            <div class="actions">
                                <button type="submit" name="intent" value="publish">Invia</button>
                                <button type="submit" name="intent" value="draft" formnovalidate>Salva bozza</button>
                                <button type="reset">Ripristina</button>
                            </div>
                        </form>
                        <div class="options">
                            <label><input type="checkbox" id="disable-code"> Disabilita il codice prodotto</label>
                            <label><input type="checkbox" id="custom-error"> Imposta errore personalizzato sulla quantità</label>
                            <div class="actions"><button type="button" id="check">checkValidity()</button><button type="button" id="report">reportValidity()</button></div>
                        </div>
                    </div>
                    <div>
                        <h3>ValidityState</h3>
                        <pre id="validity"></pre>
                        <h3>FormData corrente</h3>
                        <pre id="payload"></pre>
                        <h3>Esito dell'operazione</h3>
                        <p id="status" class="status" role="status">Nessun invio effettuato.</p>
                        <pre id="submitted" hidden></pre>
                    </div>
                </div>
            </div>`
        const form = root.querySelector('form')
        const code = root.querySelector('#code')
        const quantity = root.querySelector('#quantity')
        const disable = root.querySelector('#disable-code')
        const custom = root.querySelector('#custom-error')
        const status = root.querySelector('#status')
        const submitted = root.querySelector('#submitted')
        const flags = ['valueMissing','typeMismatch','patternMismatch','tooLong','tooShort','rangeUnderflow','rangeOverflow','stepMismatch','badInput','customError']
        const serialize = (submitter) => [...(submitter ? new FormData(form, submitter) : new FormData(form)).entries()]
        const render = () => {
            root.querySelector('#validity').textContent = [...form.querySelectorAll('input')].map(field => {
                if (!field.willValidate) return `${field.name}: escluso dalla validazione`
                const errors = flags.filter(flag => field.validity[flag])
                return `${field.name}: ${field.validity.valid ? 'valid' : errors.join(', ')}${errors.length ? '\n  ' + field.validationMessage : ''}`
            }).join('\n')
            root.querySelector('#payload').textContent = JSON.stringify(serialize(), null, 2)
        }
        const clearResult = () => {
            status.textContent = 'Dati modificati: nessun nuovo invio.'
            submitted.hidden = true
            render()
        }
        const applyOptions = () => {
            code.disabled = disable.checked
            quantity.setCustomValidity(custom.checked ? 'Quantità non disponibile per questo ordine.' : '')
            clearResult()
        }
        form.addEventListener('input', clearResult)
        form.addEventListener('change', clearResult)
        disable.addEventListener('change', applyOptions)
        custom.addEventListener('change', applyOptions)
        form.addEventListener('invalid', () => {
            status.textContent = 'Validazione fallita: invio ordinario bloccato.'
            submitted.hidden = true
            render()
        }, true)
        form.addEventListener('submit', event => {
            event.preventDefault()
            const draft = event.submitter?.formNoValidate
            status.textContent = draft ? 'Bozza: validazione automatica saltata (simulazione).' : 'Invio consentito (simulazione).'
            submitted.textContent = JSON.stringify(serialize(event.submitter), null, 2)
            submitted.hidden = false
            render()
        })
        form.addEventListener('reset', () => queueMicrotask(() => {
            disable.checked = false
            custom.checked = false
            applyOptions()
            status.textContent = 'Valori iniziali ripristinati.'
        }))
        for (const [id, method] of [['check','checkValidity'],['report','reportValidity']]) {
            root.querySelector('#' + id).addEventListener('click', () => {
                const valid = form[method]()
                status.textContent = `${method}(): ${valid}`
                submitted.hidden = true
                render()
            })
        }
        render()
    }
}

if (!customElements.get('html-forms-playground')) {
    customElements.define('html-forms-playground', HtmlFormsPlayground)
}
