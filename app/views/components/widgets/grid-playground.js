(() => {
  'use strict'
  if (customElements.get('grid-playground')) return
  const css = ':host{display:block;color:inherit;font:inherit;--accent:var(--playground-accent,#2563eb);--border:var(--playground-border,#b5b5b5);--radius:var(--playground-radius,.5rem)}\n*,*::before,*::after{box-sizing:border-box}\n.panel{padding:1rem;border:1px solid var(--border);border-radius:var(--radius);background:var(--playground-background,transparent);min-width:0}\nh3,h4,p{margin:0 0 .75rem}h3{font-size:1.15em}h4{font-size:1em}.hint,small{font-size:.875em;line-height:1.45}fieldset{min-width:0;border:1px solid var(--border);border-radius:var(--radius);padding:.75rem;margin:0 0 1rem}legend{padding:0 .25rem;font-weight:600}.controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr));gap:.75rem}.field{display:grid;gap:.25rem;min-width:0;font-size:.875em}.wide{grid-column:1/-1}input,select,textarea,button{font:inherit;color:inherit}input:not([type=checkbox]),select,textarea{width:100%;min-width:0;padding:.4rem;border:1px solid var(--border);border-radius:.25rem;background:var(--playground-input-background,transparent)}input[type=range]{accent-color:var(--accent);padding:0;border:0}textarea{resize:vertical;font-family:monospace}button{cursor:pointer;background:transparent;border:1px solid var(--border);padding:.45rem .7rem;border-radius:.3rem}button:hover{border-color:var(--accent)}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}button:disabled{opacity:.5;cursor:not-allowed}.actions{display:flex;flex-wrap:wrap;gap:.5rem;margin:.75rem 0}.scroll{overflow:auto;max-width:100%;border:1px solid var(--border);border-radius:.25rem;padding:8px;margin-bottom:.75rem}.preview{position:relative;display:grid;min-width:0;outline:1px solid var(--accent);background:var(--playground-background,transparent)}.item{min-width:0;border:1px solid var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent);padding:.35rem;display:grid;place-items:center;overflow-wrap:anywhere;min-height:0;font-size:.85em}.item.long{display:block;white-space:nowrap;overflow-wrap:normal}.grid-lines{position:absolute;inset:0;pointer-events:none;overflow:visible;z-index:1}.line{position:absolute;border-color:var(--accent);border-style:dashed;border-width:0;opacity:.65}.line.x{border-left-width:1px;height:100%}.line.y{border-top-width:1px;width:100%}.line span{position:absolute;font-size:10px;background:var(--playground-background,Canvas);color:var(--accent);padding:0 2px}.line.x span{top:0;left:1px}.line.y span{left:0;top:1px}.metrics{overflow-wrap:anywhere;font-size:.875em;line-height:1.5;margin:0 0 1rem}.error{color:var(--playground-error,#b91c1c);overflow-wrap:anywhere}.code{white-space:pre;overflow:auto;max-width:100%;font-size:.85em;border:1px solid var(--border);border-radius:.3rem;padding:.75rem;margin:.5rem 0 1rem;tab-size:2}.sample-card{display:grid;padding:.65rem;gap:.5rem;border:1px solid var(--accent);min-width:0}.sample-card>*{margin:0;overflow-wrap:anywhere}.sample-card h4{font-size:1em}.sample-card p{font-size:.875em}.sample-card span{font-size:.85em;text-decoration:underline} [hidden]{display:none!important}\n'
  const options = (values) => values.map(v => `<option value="${v}">${v}</option>`).join('')
  const select = (name, values) => `<select name="${name}">${options(values)}</select>`
  const field = (label, input, wide = false) => `<label class="field${wide ? ' wide' : ''}">${label}${input}</label>`
  const number = (name, min, max, value) => `<input type="number" name="${name}" min="${min}" max="${max}" step="1" value="${value}" required>`
  const modes = ['tracks', 'responsive', 'areas', 'subgrid']
  const defaults = { mode: 'tracks', width: '640', gap: '12', count: '6', columns: 'repeat(3, 1fr)', rows: 'repeat(2, 80px)', autoRows: '80px', autoColumns: '120px', flow: 'row', justify: 'stretch', align: 'stretch', justifyContent: 'start', alignContent: 'start', height: '0', item: '1', column: 'auto', row: 'auto', min: '180', areas: 'header header\nnav main\nfooter footer', areaCols: '160px minmax(0, 1fr)', lines: true, long: false }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;' }[c]))
  const track = (s, prop, allowNone = false) => {
    s = s.trim()
    if (!s || s.length > 180 || !/^[a-z0-9.,()%\s-]+$/i.test(s)) throw Error('Sintassi delle tracce non supportata')
    const words = s.match(/[a-z][a-z-]*/gi) || []
    const allowed = ['px','rem','em','fr','auto','min-content','max-content','fit-content','minmax','repeat','min','max','clamp','none']
    if (words.some(w => !allowed.includes(w)) || (!allowNone && words.includes('none'))) throw Error('Usa px, %, rem, fr, auto, dimensioni intrinseche o funzioni supportate')
    if ((s.match(/repeat\(/g) || []).length > 2 || [...s.matchAll(/repeat\(\s*(\d+)/g)].some(m => +m[1] > 12) || [...s.matchAll(/\d+(?:\.\d+)?/g)].some(m => +m[0] > 1200)) throw Error('Valori troppo grandi per la demo')
    if (!CSS.supports(prop,s)) throw Error(`Valore non valido per ${prop}`)
    return s
  }
  const placement = s => {
    s = s.trim()
    if (!/^(?:auto|(?:span )?-?\d{1,2})(?:\s*\/\s*(?:auto|(?:span )?-?\d{1,2}))?$/.test(s) || [...s.matchAll(/-?\d+/g)].some(m => +m[0] === 0 || Math.abs(+m[0]) > 12) || !CSS.supports('grid-column',s)) throw Error('Posizione non valida: usa auto, span 2, 1 / 3 oppure 1 / -1 (limite 12)')
    return s
  }
  const parseAreas = text => {
    const rows = text.trim().split(/\n/).map(r => r.trim().split(/\s+/))
    if (!rows.length || rows.length > 6 || !rows[0].length || rows[0].length > 6 || rows.some(r => r.length !== rows[0].length)) throw Error('La matrice deve avere da 1 a 6 righe e colonne, tutte della stessa lunghezza')
    const names = [...new Set(rows.flat())].filter(n => n !== '.')
    if (names.some(n => !/^[a-z][a-z0-9-]{0,20}$/.test(n) || ['auto','span','none','inherit','initial','unset','revert','revert-layer','default'].includes(n))) throw Error('Usa nomi semplici (es. header, main) oppure un punto')
    for (const n of names) {
      const coords = rows.flatMap((r,y) => r.flatMap((v,x) => v===n ? [[x,y]] : []))
      const xs = coords.map(c => c[0]), ys = coords.map(c => c[1])
      for(let y=Math.min(...ys);y<=Math.max(...ys);y++) for(let x=Math.min(...xs);x<=Math.max(...xs);x++) if(rows[y][x]!==n) throw Error(`L'area ${n} non è rettangolare`)
    }
    const value = rows.map(r => `"${r.join(' ')}"`).join('\n    ')
    if (!CSS.supports('grid-template-areas',value)) throw Error('Matrice non valida')
    return { value,names,rows }
  }
  const block = (selector, props) => `${selector} {\n${Object.entries(props).map(([k,v]) => `  ${k}: ${v};`).join('\n')}\n}`
  const el = (tag, cls, text) => {const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
  class GridPlayground extends HTMLElement {
    constructor(){
      super()
      this.attachShadow({ mode:'open' })
      this.positions = new Map()
      const root=this.shadowRoot
      // Styles are selected when connected, including dynamically created elements.
      const template=document.createElement('template')
      template.innerHTML=`<div class="panel"><h3>CSS Grid Layout Playground</h3><p class="hint">Modifica i parametri e osserva il layout calcolato dal browser. La larghezza di prova è indipendente dalla viewport; scorri l'anteprima se necessario.</p>
      <form><fieldset><legend>Configurazione</legend><div class="controls">
      ${field('Modalità','<select name="mode"><option value="tracks">Tracce e posizionamento</option><option value="responsive">Auto-fit vs auto-fill</option><option value="areas">Template areas</option><option value="subgrid">Subgrid</option></select>')}
      ${field('Larghezza contenitore (px)', '<input type="range" name="width" min="240" max="1000" step="10" value="640"><output data-width>640 px</output>')}
      ${field('Gap (px)',number('gap',0,40,12))}${field('Numero elementi',number('count',1,12,6))}
      ${field('Preset','<select name="preset"><option value="">Personalizzato</option><option value="basic">Griglia base</option><option value="dashboard">Dashboard</option><option value="catalog">Catalogo</option><option value="sidebar">Sidebar</option><option value="gallery">Galleria dense</option><option value="subgrid">Card subgrid</option></select>')}</div></fieldset>
      <fieldset data-mode="tracks"><legend>Tracce e posizionamento</legend><div class="controls">
      ${field('grid-template-columns','<input name="columns" maxlength="180">',true)}${field('grid-template-rows','<input name="rows" maxlength="180">',true)}
      ${field('grid-auto-rows','<input name="autoRows" maxlength="180">')}${field('grid-auto-columns','<input name="autoColumns" maxlength="180">')}
      ${field('grid-auto-flow',select('flow',['row','column','row dense','column dense']))}${field('Altezza contenitore (0 = auto)',number('height',0,800,0))}
      ${field('justify-items',select('justify',['stretch','start','center','end']))}${field('align-items',select('align',['stretch','start','center','end']))}
      ${field('justify-content',select('justifyContent',['start','center','end','stretch','space-between','space-around','space-evenly']))}${field('align-content',select('alignContent',['start','center','end','stretch','space-between','space-around','space-evenly']))}
      ${field('Elemento da posizionare',number('item',1,12,1))}${field('grid-column','<input name="column" maxlength="25">')}${field('grid-row','<input name="row" maxlength="25">')}
      <label class="field"><span><input type="checkbox" name="long"> Contenuto lungo nel primo item</span></label>
      <label class="field"><span><input type="checkbox" name="lines"> Mostra bordi delle tracce (allineamento start)</span></label></div></fieldset>
      <fieldset data-mode="responsive"><legend>Auto-repeat</legend>${field('Larghezza minima (px)',number('min',80,500,180))}<p class="hint">Confronto simultaneo di due griglie native con minmax(min(100%, minimo), 1fr).</p></fieldset>
      <fieldset data-mode="areas"><legend>Aree denominate</legend>${field('Matrice (una riga per linea; punto = cella senza nome)','<textarea name="areas" rows="4" maxlength="500"></textarea>')}${field('grid-template-columns','<input name="areaCols" maxlength="180">')}<p class="hint">Massimo 6 × 6 celle; ciascuna area deve essere rettangolare.</p></fieldset>
      <fieldset data-mode="subgrid"><legend>Subgrid</legend><p class="hint">Confronta le card con righe indipendenti e quelle con tre tracce condivise. Il numero di elementi e la larghezza controllano entrambi gli esempi.</p>${field('Larghezza minima (px)',number('subMin',80,500,180))}</fieldset>
      <div class="actions"><button type="button" data-action="reset">Reset</button></div></form>
      <p class="error" role="status" data-error></p><div data-preview></div><div class="actions"><button type="button" data-action="css">Copia CSS</button><button type="button" data-action="html">Copia HTML</button></div><p role="status" data-copy></p><h4>CSS generato</h4><pre class="code" data-css tabindex="0"></pre><h4>HTML generato</h4><pre class="code" data-html tabindex="0"></pre></div>`
      root.append(template.content.cloneNode(true))
      this.form=root.querySelector('form')
      this.form.addEventListener('submit',e => e.preventDefault())
      this.form.addEventListener('input',e => this.change(e))
      this.form.addEventListener('change',e => {if(e.target.name==='preset')this.preset(e.target.value)})
      root.addEventListener('click',e => {const action=e.target.dataset.action;if(action==='reset')this.reset();else if(action==='css'||action==='html')this.copy(action)})
      this.reset()
    }
    connectedCallback(){this.setAttribute('data-version','1.0.0');if(!this.styleNode){const url=this.getAttribute('stylesheet');const style=url?el('link'):el('style');if(url){style.rel='stylesheet';style.href=url;style.addEventListener('load',() => this.render());style.addEventListener('error',() => {this.q('[data-error]').textContent='Impossibile caricare il foglio di stile esterno.'})}else style.textContent=css;this.shadowRoot.prepend(style);this.styleNode=style}this.render()}
    q(s){return this.shadowRoot.querySelector(s)}
    f(n){return this.form.elements.namedItem(n)}
    v(n){return this.f(n).value}
    num(n){const f=this.f(n);if(!f.checkValidity()||!Number.isInteger(f.valueAsNumber))throw Error(`Valore numerico non valido: ${n}`);return f.valueAsNumber}
    set(n,v){const f=this.f(n);if(f.type==='checkbox')f.checked=v;else f.value=v}
    reset(){this.positions.clear();for(const [k,v] of Object.entries(defaults))this.set(k,v);this.set('subMin','180');this.set('preset','');this.q('[data-copy]').textContent='';this.render()}
    preset(p){if(!p)return;this.reset();const presets={ basic:{},dashboard:{ mode:'areas' },catalog:{ mode:'responsive',count:'4',min:'180' },sidebar:{ mode:'tracks',columns:'160px minmax(0, 1fr)',rows:'120px',count:'2' },gallery:{ mode:'tracks',columns:'repeat(4, 1fr)',count:'7',flow:'row dense',column:'span 3' },subgrid:{ mode:'subgrid' } };for(const [k,v] of Object.entries(presets[p]||{}))this.set(k,v);if(p==='gallery'){this.positions.set(1,{ column:'span 3',row:'auto' });this.positions.set(2,{ column:'span 2',row:'auto' })}this.set('preset',p);this.render()}
    change(e){const name=e.target.name;if(name==='preset')return;this.set('preset','');if(name==='item'&&this.f('item').checkValidity()){const pos=this.positions.get(+this.v('item'))||{ column:'auto',row:'auto' };this.set('column',pos.column);this.set('row',pos.row)}if(['column','row'].includes(name)){try{this.positions.set(this.num('item'),{ column:placement(this.v('column')),row:placement(this.v('row')) })}catch{}}this.render()}
    async copy(kind){const pre=this.q(`[data-${kind}]`);if(!pre.textContent)return;try{await navigator.clipboard.writeText(pre.textContent);this.q('[data-copy]').textContent='Copiato.'}catch{const sel=this.shadowRoot.getSelection?.()||window.getSelection();const range=document.createRange();range.selectNodeContents(pre);sel.removeAllRanges();sel.addRange(range);this.q('[data-copy]').textContent='Testo selezionato: usa Ctrl/Cmd+C.'}}
    createPreview(title,width,props){const container=el('div');container.append(el('h4','',title));const scroll=el('div','scroll');const grid=el('div','preview');grid.style.width=width+'px';for(const [k,v] of Object.entries(props))grid.style.setProperty(k,v);scroll.append(grid);container.append(scroll);const info=el('p','metrics');container.append(info);this.q('[data-preview]').append(container);return { grid,info }}
    measure(grid,info,lines=false){const s=getComputedStyle(grid), tracks=v => v.trim().split(/\s+/).filter(x => /^\d+(?:\.\d+)?px$/.test(x)).map(parseFloat), cols=tracks(s.gridTemplateColumns),rows=tracks(s.gridTemplateRows);const format=a => a.map(x => Math.round(x*100)/100+' px').join(' · ')||'—';info.textContent=`Colonne calcolate (${cols.length}): ${format(cols)} | Righe (${rows.length}): ${format(rows)} | Larghezza: ${grid.clientWidth} px${grid.scrollWidth>grid.clientWidth+1?' | Overflow orizzontale':''}`;if(lines&&s.justifyContent==='start'&&s.alignContent==='start'){const overlay=el('div','grid-lines');overlay.setAttribute('aria-hidden','true');for(const [axis,arr,gap] of [['x',cols,parseFloat(s.columnGap)||0],['y',rows,parseFloat(s.rowGap)||0]]){let offset=0;arr.forEach((v,i) => {const l=el('div','line '+axis);l.style[axis==='x'?'left':'top']=offset+'px';l.append(el('span','',i+1));overlay.append(l);offset+=v+(i<arr.length-1?gap:0)});if(arr.length){const l=el('div','line '+axis);l.style[axis==='x'?'left':'top']=offset+'px';l.append(el('span','',arr.length+1));overlay.append(l)}}grid.append(overlay);info.textContent+=' | Numeri delle linee riferiti alle tracce visualizzate, incluse quelle implicite.'}else if(lines){info.textContent+=' | Linee disponibili con justify-content e align-content impostati su start.'}}
    render(){
      if(!this.form)return
      const mode=this.v('mode');for(const f of this.shadowRoot.querySelectorAll('[data-mode]'))f.hidden=f.dataset.mode!==mode
      const countField=this.f('count');countField.disabled=mode==='areas';this.f('item').max=countField.value||12
      if(mode==='tracks'&&countField.checkValidity()&&+this.v('item')>+countField.value){this.set('item',countField.value);const pos=this.positions.get(+countField.value)||{ column:'auto',row:'auto' };this.set('column',pos.column);this.set('row',pos.row)}
      this.q('[data-width]').textContent=this.v('width')+' px';this.q('[data-copy]').textContent='';this.q('[data-error]').textContent='';this.q('[data-preview]').replaceChildren();this.q('[data-css]').textContent='';this.q('[data-html]').textContent=''
      let code='',html='';const results=[]
      try {
        const width=this.num('width'),gap=this.num('gap'),count=mode==='areas'?0:this.num('count'),base={ display:'grid',gap:gap+'px' }
        if(mode==='tracks'){
          const cols=track(this.v('columns'),'grid-template-columns',true),rows=track(this.v('rows'),'grid-template-rows',true)
          const item=this.num('item');this.positions.set(item,{ column:placement(this.v('column')),row:placement(this.v('row')) })
          const props={ ...base,'grid-template-columns':cols,'grid-template-rows':rows,'grid-auto-rows':track(this.v('autoRows'),'grid-auto-rows'),'grid-auto-columns':track(this.v('autoColumns'),'grid-auto-columns'),'grid-auto-flow':this.v('flow'),'justify-items':this.v('justify'),'align-items':this.v('align'),'justify-content':this.v('justifyContent'),'align-content':this.v('alignContent') }
          const height=this.num('height');if(height)props.height=height+'px'
          const p=this.createPreview('Anteprima',width,props);const probe=el('div');Object.assign(probe.style,{ position:'absolute',visibility:'hidden',width:width+'px' });for(const [k,v] of Object.entries(props))probe.style.setProperty(k,v);p.grid.parentElement.append(probe);const countTracks=v => v.trim().split(/\s+/).filter(x => /^\d+(?:\.\d+)?px$/.test(x)).length;const explicit=[countTracks(getComputedStyle(probe).gridTemplateColumns),countTracks(getComputedStyle(probe).gridTemplateRows)];probe.remove();results.push([p.grid,p.info,this.f('lines').checked,explicit]);code=block('.grid',props)+'\n\n'+block('.grid > div',{ 'min-width':'0','padding':'.35rem','border':'1px solid currentColor','overflow-wrap':'anywhere' })
          html='<div class="grid">\n';for(let i=1;i<=count;i++){const text=i===1&&this.f('long').checked?'ContenutoMoltoLungoSenzaInterruzioni'.repeat(3):String(i);const item=el('div','item'+(i===1&&this.f('long').checked?' long':''),text);const pos=this.positions.get(i)||{ column:'auto',row:'auto' };item.style.gridColumn=pos.column;item.style.gridRow=pos.row;p.grid.append(item);html+=`  <div>${esc(text)}</div>\n`;if(pos.column!=='auto'||pos.row!=='auto')code+='\n\n'+block(`.grid > :nth-child(${i})`,{ 'grid-column':pos.column,'grid-row':pos.row })}html+='</div>';if(this.f('long').checked){p.grid.firstElementChild.style.minWidth='auto';code+='\n\n'+block('.grid > :first-child',{ 'min-width':'auto','white-space':'nowrap','overflow-wrap':'normal' })}
        }else if(mode==='responsive'){
          const min=this.num('min');for(const repeat of ['auto-fill','auto-fit']){const props={ ...base,'grid-template-columns':`repeat(${repeat}, minmax(min(100%, ${min}px), 1fr))`,'grid-auto-rows':'72px' };const p=this.createPreview(repeat,width,props);for(let i=1;i<=count;i++)p.grid.append(el('div','item',String(i)));results.push([p.grid,p.info]);code+=(code?'\n\n':'')+block('.'+repeat,props);html+=`<div class="${repeat}">\n${Array.from({ length:count },(_,i) => `  <div>${i+1}</div>`).join('\n')}\n</div>\n`}
        }else if(mode==='areas'){
          const a=parseAreas(this.v('areas')),props={ ...base,'grid-template-columns':track(this.v('areaCols'),'grid-template-columns',true),'grid-template-areas':a.value,'grid-auto-rows':'80px' };const p=this.createPreview('Template areas',width,props);code=block('.layout',props);html='<div class="layout">\n';for(const name of a.names){const item=el('div','item',name);item.style.gridArea=name;p.grid.append(item);code+='\n\n'+block('.area-'+name,{ 'grid-area':name });html+=`  <div class="area-${name}">${esc(name)}</div>\n`}html+='</div>';results.push([p.grid,p.info])
        }else if(mode==='subgrid'){
          const min=this.num('subMin'),props={ ...base,'grid-template-columns':`repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))` };const supported=CSS.supports('grid-template-rows','subgrid');for(const shared of [false,true]){const p=this.createPreview(shared?'Righe condivise: subgrid':'Righe indipendenti',width,props);if(shared&&!supported){p.info.textContent='Subgrid non supportato da questo browser.';continue}for(let i=0;i<count;i++){const c=el('article','sample-card');c.style.gridTemplateRows=shared?'subgrid':'auto 1fr auto';if(shared)c.style.gridRow='span 3';c.append(el('h4','',i%2?'Titolo più lungo di esempio':'Titolo breve'),el('p','',i%2?'Descrizione lunga con contenuto che occupa più righe e dimostra l’allineamento dei componenti.':'Descrizione breve.'),el('span','','Approfondisci'));p.grid.append(c)}results.push([p.grid,p.info])}
          code=block('.cards',props)+'\n\n'+block('.cards > article',{ display:'grid','grid-template-rows':'auto 1fr auto',gap:'.5rem',padding:'.65rem',border:'1px solid currentColor' })+'\n\n'+block('.cards > article > *',{ margin:'0' })+'\n\n@supports (grid-template-rows: subgrid) {\n'+block('  .cards > article',{ 'grid-row':'span 3','grid-template-rows':'subgrid' }).split('\n').map((l,i) => i?'  '+l:l).join('\n')+'\n}';html='<div class="cards">\n'+Array.from({ length:count },(_,i) => `  <article>\n    <h3>${i%2?'Titolo più lungo di esempio':'Titolo breve'}</h3>\n    <p>${i%2?'Descrizione lunga con contenuto che occupa più righe e dimostra l’allineamento dei componenti.':'Descrizione breve.'}</p>\n    <span>Approfondisci</span>\n  </article>`).join('\n')+'\n</div>'
        }
        if(mode==='responsive')code+='\n\n'+block('.auto-fill > div, .auto-fit > div',{ 'min-width':'0','padding':'.35rem','border':'1px solid currentColor','display':'grid','place-items':'center','overflow-wrap':'anywhere' });if(mode==='areas')code+='\n\n'+block('.layout > div',{ 'min-width':'0','padding':'.35rem','border':'1px solid currentColor','display':'grid','place-items':'center','overflow-wrap':'anywhere' });this.q('[data-css]').textContent=code;this.q('[data-html]').textContent=html
        for(const [grid,info,lines,explicit] of results){this.measure(grid,info,lines);if(explicit){const n=v => v.trim().split(/\s+/).filter(x => /^\d+(?:\.\d+)?px$/.test(x)).length;const st=getComputedStyle(grid);info.textContent+=` | Tracce esplicite: ${explicit[0]} colonne, ${explicit[1]} righe; implicite: ${Math.max(0,n(st.gridTemplateColumns)-explicit[0])} colonne, ${Math.max(0,n(st.gridTemplateRows)-explicit[1])} righe.`}}
      }catch(err){this.q('[data-error]').textContent=err.message;this.q('[data-preview]').replaceChildren()}
      for(const b of this.shadowRoot.querySelectorAll('[data-action=css],[data-action=html]'))b.disabled=!this.q('[data-css]').textContent
    }
  }
  customElements.define('grid-playground',GridPlayground)
})()
