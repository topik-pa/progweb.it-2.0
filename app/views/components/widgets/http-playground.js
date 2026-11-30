(() => {
  'use strict'
  if (customElements.get('http-playground')) return

  const methods = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
  const reasons = { 200: 'OK', 201: 'Created', 204: 'No Content', 304: 'Not Modified', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 406: 'Not Acceptable', 412: 'Precondition Failed', 415: 'Unsupported Media Type', 422: 'Unprocessable Content', 500: 'Internal Server Error', 503: 'Service Unavailable' }
  const bytes = value => new TextEncoder().encode(value).length
  const json = value => JSON.stringify(value, null, 2)
  const hasBody = method => ['POST', 'PUT', 'PATCH'].includes(method)
  const quote = value => '\'' + String(value).replace(/'/g, '\'\\\'\'') + '\''
  const css = `
:host{display:block;color:inherit;font:inherit;--accent:var(--playground-accent,#2563eb);--border:var(--playground-border,#b5b5b5);--radius:var(--playground-radius,.5rem);--error:var(--playground-error,#b91c1c)}
*,*::before,*::after{box-sizing:border-box} .wrap{border:1px solid var(--border);border-radius:var(--radius);padding:clamp(.75rem,2vw,1.25rem);background:var(--playground-background,transparent);min-width:0}
h3,h4,p{margin:0 0 .7rem} h3{font-size:1.2em} h4{font-size:1em} .hint,small{font-size:.85em;line-height:1.5;opacity:.86}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.85rem} .fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem} .full{grid-column:1/-1} .panel{min-width:0;border:1px solid var(--border);border-radius:var(--radius);padding:.85rem;margin-block:.65rem}
label{display:block;font-size:.85em;font-weight:600} input,select,textarea,button{font:inherit;color:inherit} input,select,textarea{display:block;width:100%;min-width:0;border:1px solid var(--border);border-radius:.3rem;background:var(--playground-input-background,transparent);padding:.45rem .55rem;margin-top:.25rem} textarea,pre{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.83em;line-height:1.55} textarea{resize:vertical} option{color:CanvasText;background:Canvas} pre{margin:.5rem 0;white-space:pre-wrap;overflow-wrap:anywhere;max-height:24rem;overflow:auto;background:color-mix(in srgb,currentColor 5%,transparent);padding:.7rem;border-radius:.25rem;min-width:0} button{border:1px solid var(--border);background:transparent;border-radius:.3rem;padding:.48rem .75rem;cursor:pointer} button.primary{background:var(--accent);color:var(--playground-accent-text,#fff);border-color:var(--accent)} button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px} button:disabled{opacity:.5;cursor:default}.actions{display:flex;flex-wrap:wrap;gap:.5rem;margin-block:.75rem}.status{font-size:1.35em;font-weight:700;overflow-wrap:anywhere}.status[data-kind=error]{color:var(--error)}.status[data-kind=ok]{color:var(--http-success,#15803d)}.status[data-kind=warning]{color:var(--http-warning,#a16207)}.muted{opacity:.8}.endpoint-hint{margin-top:.65rem}.count{font-variant-numeric:tabular-nums} ol{padding-inline-start:1.5rem;margin:.5rem 0} li{margin-block:.25rem;overflow-wrap:anywhere} [hidden]{display:none!important} .error{color:var(--error)} @media(max-width:640px){.grid,.fields{grid-template-columns:minmax(0,1fr)}}
`
  const markup = `
<div class="wrap">
  <h3>HTTP Request &amp; Response Playground</h3>
  <p class="hint">Server simulato nel browser. Nessuna richiesta di rete reale. Le modifiche ai prodotti persistono fino al reset.</p>
  <div class="panel">
    <h4>1. Configura la richiesta</h4>
    <div class="fields">
      <label>Metodo<select id="method">${methods.map(m => `<option>${m}</option>`).join('')}</select></label>
      <label>Endpoint<input id="path" value="/api/products/42" maxlength="180" spellcheck="false"></label>
      <label>Autenticazione<select id="auth"><option value="admin">Admin — lettura e scrittura</option><option value="reader">Reader — sola lettura</option><option value="none">Nessuna credenziale</option></select></label>
      <label>Accept<select id="accept"><option>application/json</option><option>text/plain</option><option>*/*</option><option>application/xml</option></select></label>
      <label>If-None-Match (opzionale)<input id="noneMatch" maxlength="100" placeholder='"product-42-v1-json"'></label>
      <label>If-Match (opzionale)<input id="match" maxlength="100" placeholder='"product-42-v1-json"'></label>
      <div id="bodyFields" class="full" hidden>
        <label>Content-Type<select id="type"><option>application/json</option><option>text/plain</option></select></label>
        <label>Request body<textarea id="payload" rows="5" maxlength="10000" spellcheck="false">{"name":"Monitor","price":149}</textarea></label>
      </div>
      <label>Condizione simulata<select id="fault"><option value="none">Normale</option><option value="before">Timeout prima dell'elaborazione</option><option value="after">Timeout dopo l'elaborazione</option><option value="503">Servizio non disponibile (503)</option><option value="500">Errore interno (500)</option></select></label>
      <label>Cache-Control della risposta GET/HEAD<select id="cache"><option>no-cache</option><option>private, max-age=60</option><option>no-store</option></select></label>
    </div>
    <p class="hint endpoint-hint">Endpoint disponibili: /api/products e /api/products/:id (ID interi positivi). La query ?limit=N limita la lista. Le credenziali sono esclusivamente dimostrative.</p>
    <div class="actions"><button class="primary" id="send" type="button">Invia richiesta simulata</button><button id="reset" type="button">Reset completo</button><button id="useTag" type="button" disabled>Usa ultimo ETag in If-None-Match</button><button id="useMatch" type="button" disabled>Usa ultimo ETag in If-Match</button></div>
    <p id="validation" class="error" role="status"></p>
  </div>
  <div class="grid">
    <div class="panel"><h4>2. HTTP Request</h4><pre id="request"></pre><p class="hint">Rappresentazione HTTP/1.1 didattica; gli header gestiti dal trasporto sono semplificati.</p></div>
    <div class="panel"><h4>3. HTTP Response</h4><p class="status" id="status" role="status">In attesa</p><pre id="response">Invia una richiesta.</pre><p id="explanation" class="hint"></p><p id="stale" class="hint" hidden>Risposta precedente: la configurazione della richiesta è cambiata.</p></div>
  </div>
  <div class="grid">
    <div class="panel"><h4>4. Stato del server</h4><p class="hint">Prima e dopo l'ultima operazione. Ripeti POST, PUT o DELETE per confrontarne gli effetti.</p><p id="change" class="count"></p><pre id="state"></pre></div>
    <div class="panel"><h4>5. Registro delle richieste</h4><ol id="history"></ol><button id="clear" type="button">Svuota registro</button></div>
  </div>
  <div class="panel"><h4>6. Codice riproducibile</h4><p class="hint">Esempi di richiesta per un tuo server compatibile su localhost:3000. Non sono collegati al simulatore; sostituisci le credenziali fittizie. Le condizioni di errore e la cache simulate non fanno parte del codice client.</p>
    <label>Formato<select id="format"><option value="fetch">Fetch API</option><option value="curl">cURL</option></select></label><pre id="code"></pre><div class="actions"><button id="copy" type="button">Copia codice</button><button id="copyReq" type="button">Copia richiesta HTTP</button><button id="copyRes" type="button" disabled>Copia risposta HTTP</button></div><p id="copyStatus" class="hint" role="status"></p>
  </div>
</div>`
  const initial = () => ({ products: new Map([[42, { id: 42, name: 'Monitor', price: 149, version: 1 }]]), nextId: 43, revision: 1, clock: 1 })
  const tag = product => `"product-${product.id}-v${product.version}"`
  const publicProduct = ({ id, name, price }) => ({ id, name, price })
  const snapshot = state => ({ products: [...state.products.values()].sort((a,b) => a.id-b.id).map(p => ({ ...publicProduct(p), etagJSON: tag(p).slice(0,-1) + '-json"', etagText: tag(p).slice(0,-1) + '-txt"' })) })
  const weak = value => value.replace(/^W\//, '')
  // Deliberately accepts a single entity-tag or *, not the full RFC list grammar.
  const validTag = value => !value || value === '*' || /^(?:W\/)?"[\x21\x23-\x7e]*"$/.test(value)
  function simulate(state, req) {
    const { method, url, auth, accept, type, payload, noneMatch, match, fault, cache } = req
    const head = method === 'HEAD'
    const result = (status, data, explanation, extra = {}) => {
      const headers = { ...extra }
      let body = ''
      if (data !== undefined && ![204,304].includes(status)) {
        const plain = accept === 'text/plain' && status < 400
        body = plain ? (Array.isArray(data) ? data.map(p => `${p.id}: ${p.name} (${p.price})`).join('\n') : `${data.id}: ${data.name} (${data.price})`) : json(data)
        headers['Content-Type'] = plain ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8'
        headers['Content-Length'] = String(bytes(body))
      }
      return { status, headers, body: head ? '' : body, explanation }
    }
    const error = (status, message, headers = {}) => result(status, { error: reasons[status], message }, message, { 'Cache-Control': 'no-store', ...headers })
    if (fault === 'before') return { status: null, headers: {}, body: '', explanation: 'Timeout simulato prima che la richiesta venga elaborata. Nessuna risposta HTTP e nessuna modifica.' }
    if (fault === '503') return error(503, 'Servizio temporaneamente indisponibile. Considera Retry-After prima di ritentare.', { 'Retry-After': '3' })
    if (fault === '500') return error(500, 'Errore interno simulato. Nessuna modifica alla risorsa.')
    const collection = url.pathname === '/api/products'
    const itemMatch = /^\/api\/products\/([1-9]\d{0,8})$/.exec(url.pathname)
    const id = itemMatch ? Number(itemMatch[1]) : null
    const product = state.products.get(id)
    if (auth === 'none') return error(401, 'Credenziali mancanti o non valide.', { 'WWW-Authenticate': 'Bearer realm="demo"' })
    if (!collection && !itemMatch) return error(404, 'Endpoint inesistente.')
    const allowed = collection ? ['GET','HEAD','POST','OPTIONS'] : ['GET','HEAD','PUT','PATCH','DELETE','OPTIONS']
    if (!allowed.includes(method)) return error(405, 'Metodo non consentito per questo endpoint.', { Allow: allowed.join(', ') })
    if (['POST','PUT','PATCH','DELETE'].includes(method) && auth !== 'admin') return error(403, 'Il ruolo reader non può modificare le risorse.')
    if (method === 'OPTIONS') return result(204, undefined, 'Metodi supportati per questo endpoint. Nessun body.', { Allow: allowed.join(', ') })
    if (!collection && !product && method !== 'PUT') return error(404, 'Prodotto inesistente.')
    if (hasBody(method) && type !== 'application/json') return error(415, 'Questo endpoint accetta solo application/json.')
    let data
    if (hasBody(method)) {
      try { data = JSON.parse(payload) } catch { return error(400, 'JSON sintatticamente non valido.') }
      const object = data && typeof data === 'object' && !Array.isArray(data)
      const keys = object ? Object.keys(data) : []
      const valid = object && keys.length > 0 && keys.every(k => ['name','price'].includes(k)) && (!keys.includes('name') || typeof data.name === 'string' && data.name.trim().length > 0 && data.name.length <= 120) && (!keys.includes('price') || typeof data.price === 'number' && Number.isFinite(data.price) && data.price >= 0) && (method === 'PATCH' || keys.includes('name') && keys.includes('price'))
      if (!valid) return error(422, 'Sono ammessi name (stringa non vuota) e price (numero non negativo). POST e PUT richiedono entrambi; PATCH almeno uno.')
    }
    if (['GET','HEAD','POST','PUT','PATCH'].includes(method) && !['application/json','text/plain','*/*'].includes(accept)) return error(406, 'Nessuna rappresentazione compatibile con Accept.')
    // Strong validators differ by representation; the collection has its own revision.
    const representationTag = accept === 'text/plain' ? '-txt' : '-json'
    const limitValue = url.searchParams.get('limit')
    let limit = Infinity
    if (collection && ['GET','HEAD'].includes(method) && limitValue !== null) {
      if (!/^\d{1,3}$/.test(limitValue) || Number(limitValue) < 1) return error(400, 'limit deve essere un intero compreso tra 1 e 999.')
      limit = Number(limitValue)
    }
    const currentTag = collection ? `"products-v${state.revision}-${limit === Infinity ? 'all' : limit}${representationTag}"` : product ? tag(product).slice(0,-1) + representationTag + '"' : null
    const exists = collection || Boolean(product)
    if (match && !(match === '*' ? exists : currentTag && !match.startsWith('W/') && match === currentTag)) return error(412, 'If-Match non corrisponde alla rappresentazione corrente (confronto forte).')
    const noneMatches = noneMatch && (noneMatch === '*' ? exists : currentTag && weak(noneMatch) === currentTag)
    if (noneMatches) {
      if (['GET','HEAD'].includes(method)) return result(304, undefined, 'Il validatore coincide: riutilizza la rappresentazione memorizzata. Nessun body.', { ETag: currentTag, 'Cache-Control': cache, Vary: 'Accept' })
      return error(412, 'If-None-Match impedisce la modifica perché la rappresentazione esiste già.')
    }
    if (['GET','HEAD'].includes(method)) {
      const value = collection ? [...state.products.values()].sort((a,b) => a.id-b.id).slice(0,limit).map(publicProduct) : publicProduct(product)
      return result(200, value, head ? 'HEAD restituisce gli header della corrispondente GET, senza body.' : 'Rappresentazione restituita. La cache è descritta dagli header; non viene simulata la freshness del browser.', { ETag: currentTag, 'Cache-Control': cache, Vary: 'Accept' })
    }
    if (method === 'DELETE') {
      state.products.delete(id)
      state.revision++
      return result(204, undefined, 'Risorsa rimossa. Ripetere DELETE non cambia ulteriormente lo stato.', { 'Cache-Control': 'no-store' })
    }
    if (method === 'POST') {
      if (state.products.size >= 100) return error(503, 'Limite didattico di 100 prodotti raggiunto. Esegui un reset.')
      if (state.nextId > 999999999) return error(503, 'Limite degli ID raggiunto. Esegui un reset.')
      const next = state.nextId++
      const created = { id: next, name: data.name, price: data.price, version: ++state.clock }
      state.products.set(next, created)
      state.revision++
      return result(201, publicProduct(created), 'POST crea una nuova risorsa a ogni richiesta valida.', { Location: `/api/products/${next}`, 'Cache-Control': 'no-store', Vary: 'Accept' })
    }
    if (!product && state.products.size >= 100) return error(503, 'Limite didattico di 100 prodotti raggiunto. Esegui un reset.')
    const updated = { id, name: data.name ?? product?.name, price: data.price ?? product?.price }
    const changed = !product || product.name !== updated.name || product.price !== updated.price
    if (changed) {
      updated.version = ++state.clock
      state.products.set(id, updated)
      state.revision++
      state.nextId = Math.max(state.nextId,id+1)
    }
    return result(product ? 200 : 201, updated, changed ? 'Risorsa salvata. PUT sostituisce la rappresentazione; PATCH modifica solo i campi indicati.' : 'Nessuna modifica: i valori sono già uguali.', { ...(!product ? { Location: `/api/products/${id}` } : {}), 'Cache-Control': 'no-store', Vary: 'Accept' })
  }
  function responseText(res) {
    if (res.status === null) return 'Nessuna risposta HTTP (errore di trasporto simulato)'
    return [`HTTP/1.1 ${res.status} ${reasons[res.status]}`, ...Object.entries(res.headers).map(([k,v]) => `${k}: ${v}`)].join('\r\n') + '\r\n\r\n' + res.body
  }
  class HttpPlayground extends HTMLElement {
    constructor() {
      super()
      this.attachShadow({ mode:'open' })
      this.state = initial()
      this.history = []
      this.seq = 0
      this.last = null
      this.lastTag = ''
      this.shadowRoot.innerHTML = markup
      this.$ = id => this.shadowRoot.getElementById(id)
      this.shadowRoot.addEventListener('input', e => {
        if (e.target.id === 'format') { this.preview(false); return }
        this.preview(true)
      })
      this.$('send').addEventListener('click',() => this.send())
      this.$('reset').addEventListener('click',() => this.reset())
      this.$('clear').addEventListener('click',() => {this.history=[];this.renderHistory()})
      this.$('useTag').addEventListener('click',() => {this.$('noneMatch').value=this.lastTag;this.preview(true)})
      this.$('useMatch').addEventListener('click',() => {this.$('match').value=this.lastTag;this.preview(true)})
      this.$('copy').addEventListener('click',() => this.copy(this.$('code').textContent))
      this.$('copyReq').addEventListener('click',() => this.copy(this.$('request').textContent))
      this.$('copyRes').addEventListener('click',() => this.copy(this.$('response').textContent))
      this.reset()
    }
    connectedCallback() {
      this.dataset.version = '1.0.0'
      if (this.shadowRoot.querySelector('style, link[rel=stylesheet]')) return
      const sheet = this.getAttribute('stylesheet')
      if (sheet) {
        const link = document.createElement('link')
        link.rel = 'stylesheet'
        link.href = sheet
        this.shadowRoot.prepend(link)
      } else {
        const style = document.createElement('style')
        style.textContent = css
        this.shadowRoot.prepend(style)
      }
    }
    read() {
      const val = id => this.$(id).value
      const path = val('path').trim()
      const method = val('method')
      if (!path.startsWith('/') || path.startsWith('//') || /[\s\\#\x00-\x1f\x7f]/.test(path)) throw new Error('Inserisci un percorso relativo, senza spazi o frammento, ad esempio /api/products/42.')
      const url = new URL(path, 'http://localhost:3000')
      if (url.origin !== 'http://localhost:3000') throw new Error('Sono ammessi solo percorsi locali.')
      const match=val('match').trim(), noneMatch=val('noneMatch').trim()
      if (!validTag(match) || !validTag(noneMatch)) throw new Error('Usa un singolo ETag tra virgolette (eventualmente W/) oppure *. Le liste di ETag non sono supportate.')
      const auth=val('auth'), accept=val('accept'), type=val('type'), payload=hasBody(method)?val('payload'):''
      const headers = { Accept: accept }
      if(auth!=='none') headers.Authorization=`Bearer demo-${auth}`
      if(match) headers['If-Match']=match
      if(noneMatch) headers['If-None-Match']=noneMatch
      if(hasBody(method)) headers['Content-Type']=type
      return { method, url, auth, accept, type, payload, match, noneMatch, headers, fault:val('fault'), cache:val('cache') }
    }
    preview(dirty) {
      this.$('bodyFields').hidden = !hasBody(this.$('method').value)
      if(dirty && this.last) this.$('stale').hidden=false
      try {
        const r=this.read()
        const headers={ Host:'localhost:3000',...r.headers }
        if(hasBody(r.method)) headers['Content-Length']=String(bytes(r.payload))
        this.$('request').textContent=[`${r.method} ${r.url.pathname}${r.url.search} HTTP/1.1`,...Object.entries(headers).map(([k,v]) => `${k}: ${v}`)].join('\r\n')+'\r\n\r\n'+r.payload
        if(this.$('format').value==='curl') {
          const parts=['curl -i', r.method==='HEAD'?'--head':`-X ${r.method}`, ...Object.entries(r.headers).map(([k,v]) => `-H ${quote(k+': '+v)}`)]
          if(hasBody(r.method)) parts.push(`--data-binary ${quote(r.payload)}`)
          parts.push(quote(r.url.href))
          this.$('code').textContent=parts.join(' \\\n  ')
        } else {
          const options={ method:r.method,headers:r.headers,...(hasBody(r.method)?{ body:r.payload }:{}) }
          this.$('code').textContent=`// Esegui contro un server compatibile, non contro il simulatore.\nconst response = await fetch(${JSON.stringify(r.url.href)}, ${json(options)})\n\nconsole.log(response.status, [...response.headers])\nconsole.log(await response.text())`
        }
        this.$('validation').textContent=''
        this.$('send').disabled=false
        this.$('copy').disabled=false
        this.$('copyReq').disabled=false
      } catch(error) {
        this.$('validation').textContent=error.message
        this.$('request').textContent='Richiesta non valida.'
        this.$('code').textContent=''
        this.$('send').disabled=true
        this.$('copy').disabled=true
        this.$('copyReq').disabled=true
      }
    }
    send() {
      let req
      try { req=this.read() } catch { this.preview(true); return }
      const before=snapshot(this.state)
      let res=simulate(this.state,req)
      if(req.fault==='after') res={ status:null,headers:{},body:'',explanation:'Timeout simulato dopo l’elaborazione: il client non riceve la risposta. Il server potrebbe aver modificato lo stato. Ripeti la richiesta per osservare le conseguenze.' }
      const after=snapshot(this.state)
      this.last=res
      this.lastTag=res.headers.ETag || ''
      this.$('useTag').disabled=!this.lastTag
      this.$('useMatch').disabled=!this.lastTag
      this.$('copyRes').disabled=false
      this.$('status').textContent=res.status===null?'Errore di rete / timeout':`${res.status} ${reasons[res.status]}`
      this.$('status').dataset.kind=res.status===null||res.status>=400?'error':res.status>=300?'warning':'ok'
      this.$('response').textContent=responseText(res)
      this.$('explanation').textContent=res.explanation
      this.$('stale').hidden=true
      this.$('change').textContent=json(before)===json(after)?'Stato invariato':'Stato modificato'
      this.$('state').textContent=json({ before,after })
      this.history.push(`${++this.seq}. ${req.method} ${req.url.pathname}${req.url.search} → ${res.status===null?'Timeout':res.status} · ${json(before)===json(after)?'stato invariato':'stato modificato'}`)
      if(this.history.length>40) this.history.shift()
      this.renderHistory()
    }
    renderHistory() {
      const list=this.$('history')
      list.replaceChildren()
      for(const entry of this.history){const li=document.createElement('li');li.textContent=entry.replace(/^\d+\. /,'');list.append(li)}
      list.start=this.history.length?this.seq-this.history.length+1:1
    }
    reset() {
      this.state=initial();this.history=[];this.seq=0;this.last=null;this.lastTag=''
      const defaults={ method:'GET',path:'/api/products/42',auth:'admin',accept:'application/json',noneMatch:'',match:'',type:'application/json',payload:'{"name":"Monitor","price":149}',fault:'none',cache:'no-cache',format:'fetch' }
      for(const [key,value] of Object.entries(defaults))this.$(key).value=value
      this.$('status').textContent='In attesa';delete this.$('status').dataset.kind
      this.$('response').textContent='Invia una richiesta.';this.$('explanation').textContent='';this.$('stale').hidden=true
      this.$('change').textContent='Stato iniziale';this.$('state').textContent=json(snapshot(this.state))
      this.$('useTag').disabled=true;this.$('useMatch').disabled=true;this.$('copyRes').disabled=true;this.$('copyStatus').textContent=''
      this.renderHistory();this.preview(false)
    }
    async copy(value) {
      try { await navigator.clipboard.writeText(value);this.$('copyStatus').textContent='Copiato negli appunti.' }
      catch { this.$('copyStatus').textContent='Copia non disponibile: seleziona il testo e copialo manualmente.' }
    }
  }
  customElements.define('http-playground',HttpPlayground)
})()
