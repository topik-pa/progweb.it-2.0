(() => {
  'use strict'
  if (customElements.get('git-workflow-visualizer')) return
  const TAG = 'git-workflow-visualizer'
  const CSS = ':host{display:block;color:inherit;font:inherit;--g-accent:var(--playground-accent,#2563eb);--g-border:var(--playground-border,#b5b5b5);--g-radius:var(--playground-radius,.5rem)}\n*,*::before,*::after{box-sizing:border-box}\n.panel{border:1px solid var(--g-border);border-radius:var(--g-radius);background:var(--playground-background,transparent);padding:1rem;min-width:0}\n.h{font-size:1.15rem;font-weight:650;margin:0 0 .4rem}.small{font-size:.875rem;line-height:1.5;margin:.4rem 0}.muted{opacity:.8}.row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:end;margin:.7rem 0}.row>label{flex:1 1 11rem;min-width:0}.row>button{flex:0 1 auto}.controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:.75rem;margin:.75rem 0}label{display:grid;gap:.25rem;font-size:.875rem;min-width:0}input,select,textarea,button{font:inherit;color:inherit;border:1px solid var(--g-border);border-radius:.3rem;background:var(--playground-input-background,transparent);padding:.5rem;min-width:0;max-width:100%}select option{color:CanvasText;background:Canvas}button{cursor:pointer;font-size:.875rem}button:disabled{opacity:.5;cursor:default}button.primary,button[aria-pressed=true]{background:var(--g-accent);color:var(--playground-accent-text,#fff);border-color:var(--g-accent)}:focus-visible{outline:2px solid var(--g-accent);outline-offset:2px}hr{border:0;border-top:1px solid var(--g-border);margin:1rem 0}.graph{overflow:auto;max-width:100%;border:1px solid var(--g-border);border-radius:.3rem;min-height:110px}.graph svg{display:block;max-width:none}.edge{stroke:currentColor;opacity:.5;fill:none;stroke-width:1.6}.dot{fill:Canvas;stroke:var(--g-accent);stroke-width:2}.old{stroke:var(--g-border);stroke-dasharray:3 2}.head{fill:var(--g-accent);stroke:var(--g-accent)}.nodeText{fill:currentColor;font:12px system-ui,sans-serif}.headText{fill:var(--playground-accent-text,#fff);font:11px system-ui,sans-serif}.refText{fill:currentColor;font:11px system-ui,sans-serif}.refs{display:flex;flex-wrap:wrap;gap:.35rem .7rem;font-size:.85rem;overflow-wrap:anywhere}.refs span{border:1px solid var(--g-border);border-radius:.3rem;padding:.25rem .4rem}.status{border-inline-start:3px solid var(--g-accent);padding:.5rem .75rem;overflow-wrap:anywhere;min-height:2rem;font-size:.9rem}.error{border-color:var(--playground-error,#b91c1c)}pre{font: .85rem/1.5 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid var(--g-border);border-radius:.3rem;padding:.65rem;max-height:14rem;overflow:auto;margin:.5rem 0}.stages{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));gap:.5rem}.stages>div{border:1px solid var(--g-border);border-radius:.3rem;padding:.6rem;min-width:0}.stages pre{margin-bottom:0}.stages strong{font-size:.85rem}.loghead{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap;margin-top:.75rem}[hidden]{display:none!important}.sub{font-size:1rem;margin:1rem 0 .3rem}.tablewrap{overflow:auto;max-width:100%}table{border-collapse:collapse;font-size:.85rem;width:100%}th,td{text-align:left;padding:.35rem;border-bottom:1px solid var(--g-border);overflow-wrap:anywhere}td:first-child{white-space:nowrap}textarea{resize:vertical;min-height:4rem;width:100%}\n'
  const html = `
    <div class="panel">
      <p class="h">Git Workflow Visualizer</p>
      <p class="small muted">Simulatore locale: nessun comando Git viene eseguito. I commit hanno identificatori simbolici, non hash reali.</p>
      <div class="row" role="group" aria-label="Modalità">
        <button data-mode="graph" aria-pressed="true">Branch e cronologia</button>
        <button data-mode="stage" aria-pressed="false">Working tree e index</button>
      </div>
      <div data-view="graph">
        <div class="row">
          <label>Scenario iniziale<select data-id="preset"><option value="diverged">Branch divergenti</option><option value="linear">Fast-forward</option><option value="basic">Repository iniziale</option></select></label>
          <button data-action="reset">Ripristina scenario</button>
          <button data-action="undo">Annulla simulazione</button>
        </div>
        <div class="graph" tabindex="0" aria-label="Grafo dei commit, scorribile" data-id="graph"></div>
        <p class="small muted">Da sinistra a destra: ordine di creazione. Le linee collegano ogni commit ai suoi genitori. Il cerchio pieno indica HEAD; il tratteggio indica commit non raggiungibili dai branch attuali.</p>
        <div class="refs" data-id="refs"></div>
        <div class="controls">
          <label>Nuovo branch<input data-id="branchName" value="feature/ui" maxlength="24"></label>
          <label>Messaggio del commit<input data-id="message" value="Update application" maxlength="80"></label>
          <label>Branch di destinazione / sorgente<select data-id="branchTarget"></select></label>
          <label>Commit di riferimento<select data-id="commitTarget"></select></label>
        </div>
        <div class="row" role="group" aria-label="Operazioni sui branch">
          <button data-action="branch">git branch</button>
          <button data-action="switch">git switch</button>
          <button data-action="commit" class="primary">git commit</button>
          <button data-action="detach">switch --detach</button>
        </div>
        <div class="row" role="group" aria-label="Operazioni di integrazione">
          <button data-action="merge">git merge</button>
          <button data-action="ff">merge --ff-only</button>
          <button data-action="noff">merge --no-ff</button>
          <button data-action="rebase">git rebase</button>
          <button data-action="pick">git cherry-pick</button>
          <button data-action="resetref">reset (solo ref)</button>
        </div>
        <div class="status" role="status" data-id="status"></div>
        <p class="small muted">Branch/merge/rebase usano il branch selezionato; detach, cherry-pick e reset usano il commit selezionato. Il branch nuovo nasce da HEAD. Il reset del grafo sposta soltanto il riferimento, senza modellare file o index. Rebase riproduce solo sequenze lineari; merge e cherry-pick assumono modifiche applicabili senza conflitti.</p>
        <p class="sub">Commit e genitori</p>
        <div class="tablewrap"><table><thead><tr><th scope="col">Commit</th><th scope="col">Genitori</th><th scope="col">Messaggio</th></tr></thead><tbody data-id="commits"></tbody></table></div>
        <div class="loghead"><strong>Cronologia dei comandi illustrativi</strong><button data-action="copy">Copia</button></div>
        <pre data-id="log"></pre>
        <p class="small muted">Non è uno script eseguibile: C1, C2 ecc. sono riferimenti simbolici al repository di esempio.</p>
      </div>
      <div data-view="stage" hidden>
        <p class="small">Esperimento indipendente dal grafo, con un solo file tracciato, app.js. Modifica il contenuto, esegui add, poi modificalo di nuovo prima del commit.</p>
        <label>Modifica working directory<textarea data-id="working" maxlength="500" rows="3"></textarea></label>
        <div class="stages" aria-label="Contenuto nelle tre aree">
          <div><strong>Working directory</strong><pre data-id="workView"></pre></div>
          <div><strong>Index</strong><pre data-id="indexView"></pre></div>
          <div><strong>HEAD</strong><pre data-id="headView"></pre></div>
        </div>
        <div class="row" role="group" aria-label="Operazioni sull'index">
          <button data-action="add">git add app.js</button>
          <button data-action="stageCommit" class="primary">git commit</button>
          <button data-action="unstage">restore --staged</button>
          <button data-action="restore">git restore</button>
          <button data-action="stageReset">Reset esperimento</button>
        </div>
        <div class="status" role="status" data-id="stageStatus"></div>
        <pre data-id="stageDiff"></pre>
        <p class="small muted">Le differenze sono mostrate come confronto tra contenuti completi, non come unified diff. Restore sovrascrive soltanto i contenuti dimostrativi.</p>
      </div>
    </div>`
  const ns = 'http://www.w3.org/2000/svg'
  function svgEl(tag, attrs, value) {
    const el = document.createElementNS(ns, tag)
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)))
    if (value !== undefined) el.textContent = value
    return el
  }
  const clone = obj => JSON.parse(JSON.stringify(obj))
  const quote = value => '\'' + value.replace(/'/g, '\'\\\'\'') + '\''
  class GitWorkflowVisualizer extends HTMLElement {
    constructor() {
      super()
      this.attachShadow({ mode: 'open' })
      const wrapper = document.createElement('div')
      // Static, trusted markup only. User input is assigned through textContent.
      wrapper.innerHTML = html
      this.shadowRoot.append(wrapper)
      this.$ = id => this.shadowRoot.querySelector(`[data-id="${id}"]`)
      this.shadowRoot.addEventListener('click', event => {
        const button = event.target.closest('button')
        if (!button) return
        if (button.dataset.mode) this.mode(button.dataset.mode)
        else if (button.dataset.action) this.action(button.dataset.action)
      })
      this.$('preset').addEventListener('change', () => this.reset())
      this.$('working').addEventListener('input', () => this.renderStage('Working directory modificata.'))
      this.reset()
      this.resetStage()
    }
    connectedCallback() {
      if (this.styled) return
      this.styled = true
      const path = this.getAttribute('stylesheet')
      const style = document.createElement(path ? 'link' : 'style')
      if (path) { style.rel = 'stylesheet'; style.href = path }
      else style.textContent = CSS
      this.shadowRoot.prepend(style)
    }
    mode(mode) {
      this.shadowRoot.querySelectorAll('[data-mode]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.mode === mode)))
      this.shadowRoot.querySelectorAll('[data-view]').forEach(el => { el.hidden = el.dataset.view !== mode })
    }
    reset() {
      this.state = { commits: [], refs: {}, lanes: {}, current: 'main', detached: null, log: [] }
      this.undoStack = []
      const s = this.state
      s.lanes.main = 0
      s.refs.main = this.newCommit([], 'Initial commit', 0)
      s.refs.main = this.newCommit([s.refs.main], 'Application skeleton', 0)
      const preset = this.$('preset').value
      if (preset !== 'basic') {
        s.lanes.feature = 1
        s.refs.feature = s.refs.main
        if (preset === 'diverged') s.refs.main = this.newCommit([s.refs.main], 'Update configuration', 0)
        s.refs.feature = this.newCommit([s.refs.feature], 'Add feature', 1)
        s.refs.feature = this.newCommit([s.refs.feature], 'Add feature tests', 1)
      }
      this.$('branchName').value = 'feature/ui'
      this.$('message').value = 'Update application'
      this.render('Scenario inizializzato.')
    }
    newCommit(parents, message, lane) {
      const id = 'C' + (this.state.commits.length + 1)
      this.state.commits.push({ id, parents, message, lane })
      return id
    }
    getCommit(id) { return this.state.commits.find(c => c.id === id) }
    head() { return this.state.current === null ? this.state.detached : this.state.refs[this.state.current] }
    setHead(id) {
      if (this.state.current === null) this.state.detached = id
      else this.state.refs[this.state.current] = id
    }
    lane() { return this.state.current === null ? this.getCommit(this.head()).lane : this.state.lanes[this.state.current] }
    ancestors(id) {
      const seen = new Set(), stack = [id]
      while (stack.length) {
        const next = stack.pop()
        if (!next || seen.has(next)) continue
        seen.add(next)
        stack.push(...this.getCommit(next).parents)
      }
      return seen
    }
    action(action) {
      if (action === 'reset') return this.reset()
      if (action === 'stageReset') return this.resetStage()
      if (['add','stageCommit','unstage','restore'].includes(action)) return this.stageAction(action)
      if (action === 'copy') return this.copy()
      if (action === 'undo') {
        if (!this.undoStack.length) return this.render('Nessuna operazione da annullare.', true)
        this.state = this.undoStack.pop()
        return this.render('Ultimo passaggio della simulazione annullato (non è un comando Git).')
      }
      const before = clone(this.state)
      try {
        const result = this.perform(action)
        if (result.changed) {
          this.undoStack.push(before)
          this.state.log.push(result.command)
        }
        this.render(result.message)
      } catch (error) {
        this.state = before
        this.render(error.message, true)
      }
    }
    perform(action) {
      const s = this.state, head = this.head(), target = this.$('branchTarget').value
      const selected = this.$('commitTarget').value
      const targetId = Object.hasOwn(s.refs, target) ? s.refs[target] : null
      const lane = this.lane()
      const done = (command, message, changed = true) => ({ command, message, changed })
      const fail = message => { throw new Error(message) }
      const ensureSpace = n => { if (s.commits.length + n > 40) fail('Limite didattico: 40 commit. Ripristina lo scenario o annulla operazioni.') }
      const requireBranch = () => { if (!targetId) fail('Seleziona un branch esistente.') }
      const requireCommit = () => { if (!this.getCommit(selected)) fail('Seleziona un commit esistente.') }
      if (action === 'branch') {
        const name = this.$('branchName').value.trim()
        if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*(\/[a-zA-Z0-9][a-zA-Z0-9_-]*)*$/.test(name) || name.length > 24 || ['HEAD','constructor','prototype'].includes(name)) fail('Nome non supportato: usa lettere, numeri, trattini, underscore e slash.')
        if (Object.hasOwn(s.refs, name) || Object.keys(s.refs).some(n => n.startsWith(name + '/') || name.startsWith(n + '/'))) fail('Nome già utilizzato o in conflitto con un riferimento.')
        if (Object.keys(s.refs).length >= 6) fail('Limite didattico: 6 branch.')
        s.refs[name] = head
        s.lanes[name] = Object.keys(s.lanes).length
        return done(`git branch ${name}`, `${name} ora punta a ${head}. HEAD non cambia.`)
      }
      if (action === 'switch') {
        requireBranch()
        if (s.current === target) return done('', 'Branch già selezionato.', false)
        s.current = target; s.detached = null
        return done(`git switch ${target}`, `HEAD ora identifica ${target} → ${targetId}.`)
      }
      if (action === 'commit') {
        ensureSpace(1)
        const message = this.$('message').value.trim()
        if (!message) fail('Inserisci un messaggio di commit.')
        const id = this.newCommit([head], message.slice(0, 80), lane)
        this.setHead(id)
        return done(`git commit -m ${quote(message)}`, `Creato ${id}, genitore ${head}. ${s.current || 'HEAD detached'} avanza.`)
      }
      if (action === 'detach') {
        requireCommit()
        s.current = null; s.detached = selected
        return done(`git switch --detach ${selected}`, `HEAD detached: punta direttamente a ${selected}.`)
      }
      if (action === 'resetref') {
        requireCommit()
        if (head === selected) return done('', 'HEAD punta già a questo commit.', false)
        this.setHead(selected)
        return done(`git reset --soft ${selected}`, `Riferimento spostato da ${head} a ${selected}. Il modello non rappresenta index e working tree per questa operazione.`)
      }
      if (action === 'pick') {
        requireCommit()
        const original = this.getCommit(selected)
        if (original.parents.length !== 1) fail('Il simulatore consente cherry-pick solo di commit con un genitore.')
        if (this.ancestors(head).has(selected)) fail('Commit già antenato di HEAD: questo caso non è modellato.')
        ensureSpace(1)
        const id = this.newCommit([head], original.message, lane)
        this.setHead(id)
        return done(`git cherry-pick ${selected}`, `${selected} riprodotto come ${id} sopra ${head} (nessun conflitto simulato).`)
      }
      if (['merge','ff','noff','rebase'].includes(action)) {
        requireBranch()
        const headAnc = this.ancestors(head), targetAnc = this.ancestors(targetId)
        if (action === 'rebase') {
          if (targetAnc.has(head)) {
            if (targetId === head) return done('', 'I due riferimenti coincidono.', false)
            this.setHead(targetId)
            return done(`git rebase ${target}`, `Fast-forward: HEAD avanza a ${targetId}.`)
          }
          if (headAnc.has(targetId)) return done('', 'Il branch è già basato su questa cronologia.', false)
          const chain = []
          let cursor = head
          while (!targetAnc.has(cursor)) {
            const c = this.getCommit(cursor)
            if (!c || c.parents.length !== 1) fail('Rebase non supportato: la sequenza da riprodurre non è lineare.')
            chain.unshift(c)
            cursor = c.parents[0]
          }
          ensureSpace(chain.length)
          let parent = targetId
          for (const c of chain) parent = this.newCommit([parent], c.message, lane)
          this.setHead(parent)
          return done(`git rebase ${target}`, `Riprodotti ${chain.length} commit sopra ${targetId}. Nuovo HEAD: ${parent}. Gli originali restano nel grafo.`)
        }
        if (headAnc.has(targetId)) return done('', 'Already up to date: il commit sorgente è già un antenato di HEAD.', false)
        const fastForward = targetAnc.has(head)
        if (fastForward && action !== 'noff') {
          this.setHead(targetId)
          return done(`git merge${action === 'ff' ? ' --ff-only' : ''} ${target}`, `Fast-forward: ${head} → ${targetId}. Nessun nuovo commit.`)
        }
        if (action === 'ff') fail('Fast-forward impossibile: le cronologie sono divergenti. Nessuna modifica.')
        ensureSpace(1)
        const id = this.newCommit([head, targetId], `Merge ${target}`, lane)
        this.setHead(id)
        return done(`git merge${action === 'noff' ? ' --no-ff' : ''} ${target}`, `Merge commit ${id} creato con genitori ${head} e ${targetId}.`)
      }
      fail('Operazione non supportata.')
    }
    render(message, error = false) {
      const s = this.state, head = this.head()
      this.$('status').textContent = message
      this.$('status').classList.toggle('error', error)
      this.shadowRoot.querySelector('[data-action="undo"]').disabled = !this.undoStack.length
      const refill = (el, values, preferred) => {
        const old = el.value
        el.replaceChildren(...values.map(([value, label]) => new Option(label, value)))
        if (values.some(([v]) => v === old)) el.value = old
        else if (values.some(([v]) => v === preferred)) el.value = preferred
      }
      refill(this.$('branchTarget'), Object.entries(s.refs).map(([name,id]) => [name, `${name} → ${id}`]), s.current === 'main' && s.refs.feature ? 'feature' : 'main')
      refill(this.$('commitTarget'), [...s.commits].reverse().map(c => [c.id, `${c.id} — ${c.message}`]), head)
      const refs = this.$('refs')
      refs.replaceChildren()
      for (const text of [`HEAD → ${s.current || '(detached)'} → ${head}`, ...Object.entries(s.refs).map(([n,id]) => `${n} → ${id}`)]) {
        const span = document.createElement('span'); span.textContent = text; refs.append(span)
      }
      const tbody = this.$('commits')
      tbody.replaceChildren(...s.commits.map(c => {
        const tr = document.createElement('tr')
        for (const value of [c.id, c.parents.join(', ') || '—', c.message]) {
          const td = document.createElement('td'); td.textContent = value; tr.append(td)
        }
        return tr
      }))
      this.$('log').textContent = s.log.join('\n') || '# Nessuna operazione dopo il preset'
      this.draw()
    }
    draw() {
      const s = this.state, head = this.head(), graph = this.$('graph')
      const reachable = new Set()
      for (const id of [...Object.values(s.refs), head]) for (const ancestor of this.ancestors(id)) reachable.add(ancestor)
      const width = Math.max(300, 100 + (s.commits.length - 1) * 100)
      const height = 80 + Math.max(...s.commits.map(c => c.lane)) * 84
      const svg = svgEl('svg', { width, height, viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': 'Grafo dei commit; tabella equivalente disponibile sotto' })
      const pos = id => { const c = this.getCommit(id); return [50 + s.commits.indexOf(c) * 100, 34 + c.lane * 84] }
      for (const c of s.commits) for (const parent of c.parents) {
        const [x,y] = pos(parent), [x2,y2] = pos(c.id), mid = (x + x2) / 2
        svg.append(svgEl('path', { d: `M${x} ${y} C${mid} ${y},${mid} ${y2},${x2} ${y2}`, class: 'edge' }))
      }
      for (const c of s.commits) {
        const [x,y] = pos(c.id), current = c.id === head
        const node = svgEl('g', {})
        node.append(svgEl('title', {}, `${c.id}: ${c.message}; genitori: ${c.parents.join(', ') || 'nessuno'}`))
        node.append(svgEl('circle', { cx:x, cy:y, r:16, class:`dot${current?' head':''}${reachable.has(c.id)?'':' old'}` }))
        node.append(svgEl('text', { x,y:y+4,'text-anchor':'middle',class:current?'headText':'nodeText' }, c.id))
        const labels = Object.entries(s.refs).filter(([,id]) => id===c.id).map(([name]) => name)
        if (current) labels.unshift('HEAD')
        if (labels.length) {
          const label = labels.join(' · ')
          node.append(svgEl('text', { x,y:y+31,'text-anchor':'middle',class:'refText' }, label.length>15?label.slice(0,13)+'…':label))
        }
        svg.append(node)
      }
      graph.replaceChildren(svg)
    }
    resetStage() {
      this.stage = { head: 'const version = 1', index: 'const version = 1', count: 0 }
      this.$('working').value = 'const version = 2'
      this.renderStage('Modifica non ancora preparata.')
    }
    stageAction(action) {
      const s = this.stage, work = this.$('working')
      let message
      if (action === 'add') { s.index = work.value; message = 'Index aggiornato con il contenuto corrente.' }
      if (action === 'stageCommit') {
        if (s.index === s.head) message = 'Nothing to commit: index uguale a HEAD.'
        else { s.head = s.index; s.count++; message = `Commit ${s.count} creato dal contenuto dell’index. Working directory invariata.` }
      }
      if (action === 'unstage') { s.index = s.head; message = 'Index ripristinato da HEAD. Working directory invariata.' }
      if (action === 'restore') { work.value = s.index; message = 'Working directory ripristinata dall’index.' }
      this.renderStage(message)
    }
    renderStage(message) {
      const s = this.stage, work = this.$('working').value
      this.$('workView').textContent = work || '(vuoto)'
      this.$('indexView').textContent = s.index || '(vuoto)'
      this.$('headView').textContent = s.head || '(vuoto)'
      const staged = s.head !== s.index, modified = s.index !== work
      this.$('stageStatus').textContent = message
      this.$('stageDiff').textContent = `git status --short (modello)\n${staged || modified ? `${staged?'M':' '}${modified?'M':' '} app.js` : 'Working tree clean'}\n\ngit diff (index → working directory)\n${modified ? `Prima: ${s.index}\nDopo:  ${work}` : 'Nessuna differenza'}\n\ngit diff --staged (HEAD → index)\n${staged ? `Prima: ${s.head}\nDopo:  ${s.index}` : 'Nessuna differenza'}`
    }
    async copy() {
      const text = this.state.log.join('\n')
      if (!text) return this.render('Nessun comando da copiare.')
      try { await navigator.clipboard.writeText(text); this.render('Cronologia copiata.') }
      catch {
        const selection = this.ownerDocument.getSelection(), range = this.ownerDocument.createRange()
        range.selectNodeContents(this.$('log'))
        if (selection) { selection.removeAllRanges(); selection.addRange(range) }
        this.renderCopyFallback()
      }
    }
    renderCopyFallback() { this.$('status').textContent = 'Copia automatica non disponibile. Seleziona il registro e copia manualmente.' }
  }
  customElements.define(TAG, GitWorkflowVisualizer)
})()
