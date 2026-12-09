(() => {
  'use strict'
  const tag = 'responsive-design-playground'
  if (customElements.get(tag)) return
  const css = `:host{display:block;color:inherit;font:inherit;--accent:var(--playground-accent,#2563eb);--border:var(--playground-border,#b5b5b5);--radius:var(--playground-radius,.5rem)}
*{box-sizing:border-box} .panel{border:1px solid var(--border);border-radius:var(--radius);background:var(--playground-background,transparent);padding:1rem;display:grid;gap:1rem;min-width:0} h3,p{margin:0} h3{font-size:1.15em} .row{display:flex;flex-wrap:wrap;gap:.5rem} label{display:grid;gap:.35rem;min-width:0;font-size:.9em} .controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:1rem} input[type=range]{width:100%;margin:0;accent-color:var(--accent)} button,textarea{font:inherit;color:inherit;border:1px solid var(--border);border-radius:var(--radius);background:var(--playground-input-background,transparent);padding:.5rem;max-width:100%} button{cursor:pointer} button.primary{background:var(--accent);color:var(--playground-accent-text,#fff);border-color:var(--accent)} :focus-visible{outline:2px solid var(--accent);outline-offset:3px} .preview{overflow:auto;max-width:100%;border:1px solid var(--border);border-radius:var(--radius);background:#f1f5f9} iframe{display:block;max-width:none;border:0;background:#fff} .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:.5rem} .stat{border:1px solid var(--border);border-radius:var(--radius);padding:.6rem;font-size:.85em} .stat strong{display:block;font-size:1.1em} .note{font-size:.85em} textarea{display:block;width:100%;min-height:12rem;font-family:monospace;font-size:.8em} [hidden]{display:none!important}`
  const defaults = {viewport:960, container:280, media:600, query:360}
  const presets = [
    ['Mobile', {viewport:320,container:280,media:600,query:360}],
    ['Desktop / sidebar', defaults],
    ['Desktop / contenuto', {viewport:960,container:580,media:600,query:360}],
    ['Viewport stretto / card ampia', {viewport:540,container:460,media:600,query:360}]
  ]
  const fields = [
    ['viewport','Larghezza viewport',280,1200,10],
    ['container','Larghezza richiesta del contenitore',180,700,10],
    ['media','Breakpoint Media Query',320,1000,10],
    ['query','Breakpoint Container Query',240,600,10]
  ]
  const make = (name,text=null,attrs={}) => {
    const el = document.createElement(name)
    if (text !== null) el.textContent = text
    for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v)
    return el
  }
  function rules(s) {
    return `* { box-sizing: border-box; }
body { margin: 0; padding: 12px; font: 16px/1.45 system-ui, sans-serif; color: #172033; background: #f1f5f9; }
h2 { font-size: 15px; margin: 0 0 8px; }
section + section { margin-block-start: 20px; }
.wrapper { inline-size: min(100%, ${s.container}px); }
.query-wrapper { container: card / inline-size; }
.card { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 12px; border: 1px solid #94a3b8; border-radius: 8px; background: white; }
.thumbnail { min-inline-size: 0; aspect-ratio: 16 / 9; background: #dbeafe; color: #1e40af; display: grid; place-items: center; border-radius: 4px; font-size: 12px; }
.card > div { min-inline-size: 0; overflow-wrap: anywhere; }
.card h3 { font-size: 16px; margin: 0 0 4px; }
.card p { font-size: 14px; margin: 0; }
@media (min-width: ${s.media}px) {
  .media-card { grid-template-columns: 80px minmax(0, 1fr); align-items: start; }
}
@container card (min-width: ${s.query}px) {
  .container-card { grid-template-columns: 80px minmax(0, 1fr); align-items: start; }
}`
  }
  const card = cls => `<article class="card ${cls}"><div class="thumbnail" aria-hidden="true">Media</div><div><h3>Un componente riutilizzabile</h3><p>Lo stesso contenuto può essere inserito in una sidebar o nell'area principale.</p></div></article>`
  function page(s) {
    return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Confronto responsive</title><style>${rules(s)}</style></head><body><main><section><h2>1. Media Query — dipende dal viewport</h2><div class="wrapper">${card('media-card')}</div></section><section><h2>2. Container Query — dipende dal contenitore</h2><div class="wrapper query-wrapper">${card('container-card')}</div></section></main></body></html>`
  }
  class ResponsivePlayground extends HTMLElement {
    constructor() {
      super()
      this.attachShadow({mode:'open'})
      this.state = {...defaults}
    }
    connectedCallback() {
      if (this.ui) return
      const stylesheet = this.getAttribute('stylesheet')
      const style = stylesheet ? make('link',null,{rel:'stylesheet',href:stylesheet}) : make('style',css)
      if (this.nonce && !stylesheet) style.nonce = this.nonce
      const panel = make('div',null,{class:'panel'})
      panel.append(make('h3','Responsive Design Playground'),make('p','Confronta due card identiche: una reagisce alla larghezza del viewport, l’altra a quella del proprio contenitore.'))
      const buttons = make('div',null,{class:'row'})
      for (const [name,values] of presets) {
        const button = make('button',name,{type:'button'})
        button.addEventListener('click',() => {this.state = {...values}; this.render()})
        buttons.append(button)
      }
      panel.append(buttons)
      const controls = make('div',null,{class:'controls'})
      const inputs = {}, values = {}
      for (const [key,label,min,max,step] of fields) {
        const field = make('label',label)
        const output = make('span','')
        const slider = make('input',null,{type:'range',min,max,step,'aria-label':label})
        slider.addEventListener('input',() => {this.state[key] = Number(slider.value); this.render()})
        field.append(output,slider); controls.append(field)
        inputs[key] = slider; values[key] = output
      }
      panel.append(controls)
      const note = make('p','Il riquadro ha un viewport reale indipendente dalla pagina. Su schermi stretti scorri orizzontalmente il riquadro per esplorare le larghezze maggiori.',{class:'note'})
      const preview = make('div',null,{class:'preview',tabindex:'0','role':'region','aria-label':'Anteprima ridimensionabile'})
      const frame = make('iframe',null,{title:'Confronto reale tra media e container query',sandbox:'allow-same-origin',width:defaults.viewport,height:600})
      preview.append(frame)
      panel.append(note,preview)
      const stats = make('div',null,{class:'stats','aria-live':'polite'})
      const metrics = {}
      for (const [key,label] of [['viewport','Viewport reale'],['container','Contenitore reale'],['media','Layout Media Query'],['query','Layout Container Query']]) {
        const item = make('div',label,{class:'stat'})
        metrics[key] = make('strong','—')
        item.append(metrics[key]); stats.append(item)
      }
      const status = make('p','Caricamento anteprima…',{class:'note',role:'status'})
      panel.append(stats,status)
      const actions = make('div',null,{class:'row'})
      const copy = make('button','Copia HTML e CSS',{type:'button',class:'primary'})
      const reset = make('button','Reset',{type:'button'})
      actions.append(copy,reset)
      const codeLabel = make('label','Esempio HTML autonomo (CSS incluso)')
      const code = make('textarea',null,{readonly:'','aria-label':'Codice HTML e CSS generato'})
      codeLabel.append(code)
      panel.append(actions,codeLabel,make('p','La larghezza del viewport esportato dipenderà dalla finestra del browser. Il CSS usa le soglie e la larghezza del contenitore selezionate. Nessun dispositivo o DPR viene emulato.',{class:'note'}))
      this.ui = {inputs,values,frame,metrics,status,code}
      frame.addEventListener('load',() => this.render())
      copy.addEventListener('click',async () => {
        try { await navigator.clipboard.writeText(code.value); status.textContent = 'Codice copiato.' }
        catch {code.focus(); code.select(); status.textContent = 'Codice selezionato: usa il comando Copia del browser.'}
      })
      reset.addEventListener('click',() => {this.state = {...defaults};this.render()})
      this.shadowRoot.append(style,panel)
      frame.srcdoc = page(this.state)
      this.render()
    }
    render() {
      if (!this.ui) return
      const {inputs,values,frame,code,status,metrics} = this.ui
      const s = this.state
      for (const [key] of fields) {inputs[key].value = s[key];values[key].textContent = `${s[key]} px`}
      frame.setAttribute('width',s.viewport)
      code.value = page(s)
      let doc
      try {doc = frame.contentDocument} catch {doc = null}
      const sheet = doc?.querySelector('style')
      if (!sheet) return
      sheet.textContent = rules(s)
      const win = frame.contentWindow
      const wrapper = doc.querySelector('.query-wrapper')
      const mediaCard = doc.querySelector('.media-card')
      const containerCard = doc.querySelector('.container-card')
      if (!wrapper || !mediaCard || !containerCard || !win) return
      // Force layout, then fit frame height to its contents (no document scroll bar).
      frame.setAttribute('height',Math.max(180,Math.ceil(doc.body.getBoundingClientRect().height + 2)))
      const viewport = win.innerWidth
      const width = Math.round(wrapper.getBoundingClientRect().width)
      const columns = el => win.getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length
      if (win.getComputedStyle(mediaCard).display !== 'grid') {
        status.textContent = 'Gli stili dell’anteprima non sono applicati: verifica la Content Security Policy.'
        for (const metric of Object.values(metrics)) metric.textContent = '—'
        return
      }
      metrics.viewport.textContent = `${viewport} px`
      metrics.container.textContent = `${width} px`
      metrics.media.textContent = columns(mediaCard) === 2 ? 'Orizzontale' : 'Verticale'
      metrics.query.textContent = columns(containerCard) === 2 ? 'Orizzontale' : 'Verticale'
      status.textContent = win.CSS.supports('container-type','inline-size') ? 'Misure e layout letti dal documento nell’iframe.' : 'Container Queries non supportate: rimane il layout verticale di base.'
    }
  }
  customElements.define(tag,ResponsivePlayground)
})()
