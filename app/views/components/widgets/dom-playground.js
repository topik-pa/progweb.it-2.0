/* eslint-disable max-len */
(() => {
  'use strict'
  if (customElements.get('dom-playground')) return
  const css = ':host{display:block;color:inherit;font:inherit;--accent:var(--playground-accent,#2563eb);--border:var(--playground-border,#b5b5b5);--radius:var(--playground-radius,.5rem)}\n*,*::before,*::after{box-sizing:border-box}.panel{border:1px solid var(--border);border-radius:var(--radius);padding:1rem;background:var(--playground-background,transparent);min-width:0}h3,h4,p{margin:0 0 .65rem}h3{font-size:1.15em}h4{font-size:1em}.hint,small{font-size:.875em;line-height:1.5}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:.75rem}.box,fieldset{min-width:0;border:1px solid var(--border);border-radius:var(--radius);padding:.75rem;margin:0 0 .8rem}legend{font-weight:600;padding:0 .25rem}label{display:block;font-size:.875em;margin-block:.4rem}input,select,button{font:inherit;color:inherit}input:not([type=checkbox]),select{display:block;width:100%;min-width:0;padding:.4rem;border:1px solid var(--border);border-radius:.25rem;background:var(--playground-input-background,transparent);margin-top:.25rem}option{color:CanvasText;background:Canvas}button{cursor:pointer;background:transparent;border:1px solid var(--border);padding:.4rem .65rem;border-radius:.3rem;overflow-wrap:anywhere}button:hover{border-color:var(--accent)}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}button:disabled{opacity:.5;cursor:not-allowed}.actions{display:flex;flex-wrap:wrap;gap:.45rem;margin:.5rem 0}.primary{background:var(--accent);color:var(--playground-accent-text,#fff);border-color:var(--accent)}pre{font: .85em/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;max-height:19rem;overflow:auto;padding:.65rem;background:color-mix(in srgb,currentColor 5%,transparent);border-radius:.25rem;margin:.4rem 0}output{display:block;overflow-wrap:anywhere}.error{color:var(--playground-error,#b91c1c)}.fixture{border:1px solid var(--accent);padding:.7rem;overflow-wrap:anywhere}.fixture ul{padding-inline-start:1.5rem}.fixture li{margin:.25rem 0}.fixture li[data-active=true]{border-inline-start:3px solid var(--accent);padding-inline-start:.35rem}.event-zone{border:1px dashed var(--accent);padding:.5rem}.event-zone div{border:1px dashed var(--border);padding:.5rem;margin-top:.4rem}.event-zone button{margin-top:.4rem}.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem}.stats>div{border:1px solid var(--border);padding:.5rem;border-radius:.25rem}.stats strong{display:block;font-size:1.4em;font-variant-numeric:tabular-nums}details{margin:.6rem 0}summary{cursor:pointer;font-weight:600}.panel [hidden]{display:none!important}\n'
  const el = (tag, text, attrs = {}) => {
    const node = document.createElement(tag)
    if (text !== null && text !== undefined) node.textContent = text
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value)
    return node
  }
  const add = (parent, tag, text, attrs) => {
    const node = el(tag, text, attrs)
    parent.append(node)
    return node
  }
  const quote = value => JSON.stringify(value).replace(/</g, '\\u003c')
  const describe = node => {
    if (!node) return 'null'
    if (node.nodeType === Node.TEXT_NODE) return '#text ' + JSON.stringify(node.data)
    if (node.nodeType === Node.COMMENT_NODE) return '#comment ' + JSON.stringify(node.data)
    return node.nodeName.toLowerCase() + (node.id ? '#' + node.id : '') + (node.getAttribute?.('class') ? '.' + node.getAttribute('class').trim().replace(/\s+/g, '.') : '')
  }
  class DOMPlayground extends HTMLElement {
    constructor() {
      super()
      this.attachShadow({ mode: 'open' })
      this.history = []
      this.mutations = []
      this.events = []
      this.eventCount = 0
      this.mutationCount = 0
    }
    connectedCallback() {
      if (!this.panel) this.build()
      this.observe()
      this.refresh()
    }
    disconnectedCallback() { this.observer?.disconnect() }
    build() {
      const root = this.shadowRoot
      const stylesheet = this.getAttribute('stylesheet')
      if (stylesheet) add(root, 'link', null, { rel: 'stylesheet', href: stylesheet })
      else add(root, 'style', css)
      this.panel = add(root, 'div', null, { class: 'panel' })
      const p = this.panel
      add(p, 'h3', 'DOM Playground')
      add(p, 'p', 'Sperimenta con un DOM reale e isolato nello Shadow DOM. Il testo inserito non viene interpretato come HTML.', { class: 'hint' })
      const top = add(p, 'div', null, { class: 'actions' })
      this.button(top, 'Reset esperimento', () => this.reset(), 'reset')
      const grids = add(p, 'div', null, { class: 'grid' })
      const preview = add(grids, 'div', null, { class: 'box' })
      add(preview, 'h4', 'Documento di esempio')
      this.fixture = add(preview, 'div', null, { class: 'fixture' })
      const treeBox = add(grids, 'div', null, { class: 'box' })
      add(treeBox, 'h4', 'DOM Tree')
      this.tree = add(treeBox, 'pre', '', { id: 'tree', tabindex: '0' })
      const details = add(treeBox, 'details')
      add(details, 'summary', 'HTML corrente')
      this.markup = add(details, 'pre', '', { id: 'markup', tabindex: '0' })
      const selectorBox = add(p, 'fieldset')
      add(selectorBox, 'legend', '1. Selezione e navigazione')
      this.selector = this.input(selectorBox, 'Selettore CSS (discendenti di section)', 'selector', 'li')
      this.selector.maxLength = 200
      const selectors = add(selectorBox, 'div', null, { class: 'actions' })
      for (const value of ['li', 'li[data-active="true"]', ':scope > ul > li', 'li:first-child', 'em', 'button']) {
        this.button(selectors, value, () => { this.selector.value = value; this.refresh() })
      }
      this.selector.addEventListener('input', () => this.refresh())
      this.selection = add(selectorBox, 'pre', '', { id: 'selection', tabindex: '0' })
      const collectionBox = add(p, 'fieldset')
      add(collectionBox, 'legend', '2. Collezioni live e statiche')
      add(collectionBox, 'p', 'La fotografia statica conserva i riferimenti originali, anche se un nodo viene rimosso. La collezione live cambia con la lista.', { class: 'hint' })
      const stats = add(collectionBox, 'div', null, { class: 'stats' })
      const liveBox = add(stats, 'div')
      add(liveBox, 'small', 'HTMLCollection live')
      this.liveCount = add(liveBox, 'strong', '0', { id: 'live-count' })
      const snapBox = add(stats, 'div')
      add(snapBox, 'small', 'NodeList statica')
      this.staticCount = add(snapBox, 'strong', '0', { id: 'static-count' })
      this.collections = add(collectionBox, 'pre', '', { id: 'collections', tabindex: '0' })
      this.button(collectionBox, 'Acquisisci nuova NodeList', () => {
        this.snapshot = this.list.querySelectorAll('li')
        this.record('snapshot = list.querySelectorAll(\'li\')')
        this.refresh()
      }, 'snapshot')
      const edit = add(p, 'fieldset')
      add(edit, 'legend', '3. Manipolazione della lista')
      this.text = this.input(edit, 'Testo da inserire o assegnare', 'input-text', 'Nuovo prodotto')
      this.text.maxLength = 120
      add(edit, 'p', 'Le operazioni sul primo elemento sono relative alla posizione corrente nella lista.', { class: 'hint' })
      const actions = add(edit, 'div', null, { class: 'actions' })
      this.actionButtons = {}
      for (const [action, title] of Object.entries({ append: 'append()', prepend: 'prepend()', clone: 'cloneNode(true)', move: 'Sposta il primo in fondo', remove: 'remove() sul primo', text: 'textContent del primo', toggle: 'toggleAttribute() sul primo', character: 'Modifica primo nodo Text', fragment: 'Inserisci 3 con fragment' })) {
        this.actionButtons[action] = this.button(actions, title, () => this.operate(action), action)
      }
      this.notice = add(edit, 'p', '', { role: 'status', id: 'notice' })
      const observe = add(p, 'fieldset')
      add(observe, 'legend', '4. MutationObserver')
      this.observeFlag = this.check(observe, 'Osserva il sottoalbero', 'observe', true)
      this.observeFlag.addEventListener('change', () => this.observe())
      add(observe, 'p', 'Record reali di childList, attributes e characterData, consegnati dal browser in una microtask.', { class: 'hint' })
      this.mutationLog = add(observe, 'pre', '', { id: 'mutations', tabindex: '0' })
      this.button(observe, 'Svuota registro mutazioni', () => { this.mutations = []; this.mutationCount = 0; this.renderMutations() })
      const eventBox = add(p, 'fieldset')
      add(eventBox, 'legend', '5. Propagazione degli eventi')
      add(eventBox, 'p', 'Il pulsante nella zona eventi invia un vero CustomEvent("dom-demo"), cancellabile, con listener sui tre livelli.', { class: 'hint' })
      this.bubbles = this.check(eventBox, 'bubbles', 'bubbles', true)
      this.stop = this.check(eventBox, 'stopPropagation() sul target', 'stop', false)
      this.immediate = this.check(eventBox, 'stopImmediatePropagation() sul target', 'immediate', false)
      this.prevent = this.check(eventBox, 'preventDefault() sul target', 'prevent', false)
      for (const control of [this.bubbles,this.stop,this.immediate,this.prevent]) control.addEventListener('change', () => this.renderCode())
      this.dispatchButton = this.button(eventBox, 'Esegui evento sul target', () => this.dispatch(), 'dispatch')
      this.eventLog = add(eventBox, 'pre', '', { id: 'events', tabindex: '0' })
      this.button(eventBox, 'Svuota registro eventi', () => { this.events = []; this.eventCount = 0; this.renderEvents() })
      const codeBox = add(p, 'details', null, { open: '' })
      add(codeBox, 'summary', 'Codice riproducibile')
      add(codeBox, 'p', 'Markup iniziale e JavaScript per ripetere le operazioni registrate. Esegui lo script dopo il markup, in una pagina di prova.', { class: 'hint' })
      this.code = add(codeBox, 'pre', '', { id: 'code', tabindex: '0' })
      this.copyNotice = add(codeBox, 'p', '', { role: 'status' })
      this.button(codeBox, 'Copia esempio HTML + JS', () => this.copy(), 'copy')
      this.reset()
    }
    input(parent, label, id, value) {
      const l = add(parent, 'label', label)
      const input = add(l, 'input', null, { id, type: 'text' })
      input.value = value
      return input
    }
    check(parent, label, id, checked) {
      const l = add(parent, 'label')
      const input = add(l, 'input', null, { type: 'checkbox', id })
      input.checked = checked
      l.append(' ' + label)
      return input
    }
    button(parent, title, fn, id) {
      const button = add(parent, 'button', title, { type: 'button', ...(id ? { id } : {}) })
      button.addEventListener('click', fn)
      return button
    }
    reset() {
      this.observer?.disconnect()
      this.fixture.replaceChildren()
      this.doc = add(this.fixture, 'section', null, { id: 'demo' })
      add(this.doc, 'p', 'Catalogo di esempio')
      this.doc.append(document.createComment('Lista dei prodotti'))
      this.list = add(this.doc, 'ul')
      for (const [i, name] of ['Monitor', 'Tastiera', 'Mouse'].entries()) {
        const li = add(this.list, 'li', name + ' ', { 'data-active': i === 0 ? 'true' : 'false' })
        add(li, 'em', `#${i + 1}`)
      }
      const outer = add(this.doc, 'div', 'Outer', { class: 'event-zone', id: 'outer' })
      const inner = add(outer, 'div', 'Inner', { id: 'inner' })
      this.target = this.button(inner, 'Target', () => this.dispatch(), 'target')
      this.initialMarkup = this.doc.outerHTML
      this.live = this.list.getElementsByTagName('li')
      this.snapshot = this.list.querySelectorAll('li')
      this.history = []; this.historyOverflow = false
      this.mutations = []; this.mutationCount = 0
      this.events = []; this.eventCount = 0
      this.selector.value = 'li'; this.text.value = 'Nuovo prodotto'
      this.bubbles.checked = true; this.stop.checked = false; this.immediate.checked = false; this.prevent.checked = false
      this.observeFlag.checked = true
      this.notice.textContent = ''; this.copyNotice.textContent = ''
      for (const node of [outer, inner, this.target]) {
        node.addEventListener('dom-demo', event => this.logEvent(event, 'capture'), true)
        node.addEventListener('dom-demo', event => {
          if (node === this.target) {
            if (this.prevent.checked) event.preventDefault()
            if (this.immediate.checked) event.stopImmediatePropagation()
            else if (this.stop.checked) event.stopPropagation()
          }
          this.logEvent(event, 'bubble')
        })
      }
      this.target.addEventListener('dom-demo', event => this.logEvent(event, 'secondo listener'))
      this.observe(); this.renderMutations(); this.renderEvents(); this.refresh()
    }
    observe() {
      this.observer?.disconnect()
      if (!this.isConnected || !this.doc || !this.observeFlag.checked) return
      this.observer = new MutationObserver(records => {
        this.mutationCount++
        for (const r of records) {
          const detail = r.type === 'childList' ? `+${r.addedNodes.length} −${r.removedNodes.length}` : r.type === 'attributes' ? `${r.attributeName}: ${JSON.stringify(r.oldValue)} → ${JSON.stringify(r.target.getAttribute(r.attributeName))} (valore alla consegna)` : `${JSON.stringify(r.oldValue)} → ${JSON.stringify(r.target.data)} (valore alla consegna)`
          this.mutations.push(`Batch ${this.mutationCount} | ${r.type} | ${describe(r.target)} | ${detail}`)
        }
        this.mutations = this.mutations.slice(-40)
        this.renderMutations()
      })
      this.observer.observe(this.doc, { childList: true, attributes: true, characterData: true, subtree: true, attributeOldValue: true, characterDataOldValue: true })
    }
    record(line) {
      if (this.history.length < 100) this.history.push(line)
      else this.historyOverflow = true
    }
    operate(action) {
      const first = this.list.firstElementChild
      const value = this.text.value.slice(0, 120)
      if (['append','prepend','clone','fragment'].includes(action) && this.live.length + (action === 'fragment' ? 3 : 1) > 40) return
      if (!first && !['append','prepend','fragment'].includes(action)) return
      let code = ''
      switch (action) {
      case 'append': case 'prepend': {
        this.list[action](el('li', value))
        code = `{ const item = document.createElement('li'); item.textContent = ${quote(value)}; list.${action}(item) }`
        break
      }
      case 'clone': this.list.append(first.cloneNode(true)); code = 'list.append(list.firstElementChild.cloneNode(true))'; break
      case 'move': this.list.append(first); code = 'list.append(list.firstElementChild)'; break
      case 'remove': first.remove(); code = 'list.firstElementChild.remove()'; break
      case 'text': first.textContent = value; code = `list.firstElementChild.textContent = ${quote(value)}`; break
      case 'toggle': {
        // Presence is the boolean experiment; use a separate attribute from the initial data-active value.
        first.toggleAttribute('data-selected')
        code = 'list.firstElementChild.toggleAttribute(\'data-selected\')'
        break
      }
      case 'character': {
        if (first.firstChild?.nodeType !== Node.TEXT_NODE) { this.notice.textContent = 'Il primo elemento non inizia con un nodo Text. Inserisci prima del testo.'; return }
        first.firstChild.data = value
        code = `list.firstElementChild.firstChild.data = ${quote(value)}`
        break
      }
      case 'fragment': {
        const fragment = document.createDocumentFragment()
        for (let i = 1; i <= 3; i++) fragment.append(el('li', `${value} ${i}`))
        this.list.append(fragment)
        code = `{ const fragment = document.createDocumentFragment(); for (let i = 1; i <= 3; i++) { const item = document.createElement('li'); item.textContent = ${quote(value)} + ' ' + i; fragment.append(item) } list.append(fragment) }`
        break
      }
      }
      this.record(code)
      this.notice.textContent = 'Operazione eseguita: ' + action
      this.refresh()
    }
    refresh() {
      if (!this.doc) return
      let matches = []
      try {
        matches = [...this.doc.querySelectorAll(this.selector.value)]
        const first = this.doc.querySelector(this.selector.value)
        const result = [`querySelectorAll(): ${matches.length} risultati`, `querySelector(): ${describe(first)}`]
        if (first) {
          for (const prop of ['parentNode','firstChild','firstElementChild','previousSibling','nextSibling','nextElementSibling']) result.push(`${prop}: ${describe(first[prop])}`)
          result.push(`childNodes.length: ${first.childNodes.length}`, `children.length: ${first.children.length}`, `nodeType: ${first.nodeType}`)
        }
        this.selection.textContent = result.join('\n')
        this.selection.classList.remove('error')
      } catch (error) {
        this.selection.textContent = `${error.name}: selettore non valido`
        this.selection.classList.add('error')
      }
      const set = new Set(matches)
      const lines = []
      const walk = (node, depth) => {
        const extra = node.nodeType === Node.ELEMENT_NODE ? [...node.attributes].filter(a => a.name.startsWith('data-')).map(a => ` ${a.name}=${JSON.stringify(a.value)}`).join('') : ''
        lines.push('  '.repeat(depth) + (set.has(node) ? '● ' : '  ') + describe(node) + extra)
        for (const child of node.childNodes) walk(child, depth + 1)
      }
      walk(this.doc, 0)
      this.tree.textContent = '● = elemento selezionato\n' + lines.join('\n')
      this.markup.textContent = this.doc.outerHTML
      this.liveCount.textContent = this.live.length
      this.staticCount.textContent = this.snapshot.length
      this.collections.textContent = `live: ${[...this.live].map(n => n.textContent).join(' | ') || 'vuota'}\nstatica: ${[...this.snapshot].map(n => n.textContent + (this.list.contains(n) ? '' : ' [rimosso dalla lista]')).join(' | ') || 'vuota'}`
      const n = this.live.length
      for (const [key, button] of Object.entries(this.actionButtons)) button.disabled = ['append','prepend','fragment'].includes(key) ? n + (key === 'fragment' ? 3 : 1) > 40 : n === 0 || (key === 'clone' && n >= 40)
      this.renderCode()
    }
    logEvent(event, listener) {
      const phase = ['NONE','CAPTURING_PHASE','AT_TARGET','BUBBLING_PHASE'][event.eventPhase]
      this.events.push(`#${this.eventCount} ${phase} | ${listener} | target=${describe(event.target)} | currentTarget=${describe(event.currentTarget)} | defaultPrevented=${event.defaultPrevented}`)
    }
    dispatch() {
      this.eventCount++
      const event = new CustomEvent('dom-demo', { bubbles: this.bubbles.checked, cancelable: true, composed: false })
      const allowed = this.target.dispatchEvent(event)
      this.events.push(`#${this.eventCount} dispatchEvent() → ${allowed}`)
      this.events = this.events.slice(-40)
      this.renderEvents()
    }
    renderEvents() { this.eventLog.textContent = this.events.join('\n') || 'Nessun evento registrato.' }
    renderMutations() { this.mutationLog.textContent = this.mutations.join('\n') || 'Nessuna mutazione registrata.' }
    renderCode() {
      const options = { bubbles: this.bubbles.checked, cancelable: true, composed: false }
      const controls = [this.prevent.checked ? 'event.preventDefault()' : '', this.immediate.checked ? 'event.stopImmediatePropagation()' : this.stop.checked ? 'event.stopPropagation()' : ''].filter(Boolean).join('\n      ')
      const history = this.historyOverflow ? ['// Limite di 100 operazioni raggiunto: resetta per registrare una nuova sequenza.'] : this.history
      const lines = ['const root = document.querySelector(\'#demo\')', 'const list = root.querySelector(\'ul\')', 'const live = list.getElementsByTagName(\'li\')', 'let snapshot = list.querySelectorAll(\'li\')', '', ...history, '', `try { console.log(root.querySelectorAll(${quote(this.selector.value)})) } catch (error) { console.log(error.name) }`, 'console.log(\'live\', live.length, \'statica\', snapshot.length)', '', '// Esperimento evento con le impostazioni correnti', 'const target = root.querySelector(\'#target\')', 'const log = (event, listener) => console.log(event.eventPhase, listener, event.target.id, event.currentTarget.id, event.defaultPrevented)', 'for (const node of [root.querySelector(\'#outer\'), root.querySelector(\'#inner\'), target]) {', '  node.addEventListener(\'dom-demo\', event => log(event, \'capture\'), true)', '  node.addEventListener(\'dom-demo\', event => {', ...(controls ? ['    if (node === target) {', '      ' + controls, '    }'] : []), '    log(event, \'bubble\')', '  })', '}', 'target.addEventListener(\'dom-demo\', event => log(event, \'secondo listener\'))', `console.log(target.dispatchEvent(new CustomEvent('dom-demo', ${JSON.stringify(options)})))`]
      this.code.textContent = this.initialMarkup + '\n\n\x3cscript>\n' + lines.join('\n') + '\n\x3c/script>'
    }
    async copy() {
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard non disponibile')
        await navigator.clipboard.writeText(this.code.textContent)
        this.copyNotice.textContent = 'Codice copiato.'
      } catch {
        const selection = this.shadowRoot.getSelection?.() || window.getSelection()
        const range = document.createRange(); range.selectNodeContents(this.code)
        selection.removeAllRanges(); selection.addRange(range)
        this.copyNotice.textContent = 'Copia automatica non disponibile: selezione predisposta, usa Ctrl/Cmd+C.'
      }
    }
  }
  customElements.define('dom-playground', DOMPlayground)
})()
