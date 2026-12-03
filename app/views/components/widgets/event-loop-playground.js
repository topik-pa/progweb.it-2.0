(() => {
  'use strict'
  const tag = 'event-loop-playground'
  if (customElements.get(tag)) return
  const css = "\n:host{display:block;color:inherit;font:inherit;--accent:var(--playground-accent,#2563eb);--border:var(--playground-border,#b5b5b5);--radius:var(--playground-radius,.5rem)}\n*{box-sizing:border-box} .shell{border:1px solid var(--border);border-radius:var(--radius);padding:1rem;background:var(--playground-background,transparent);display:grid;gap:1rem;min-width:0} h3,h4,p,pre,ol{margin:0} h3{font-size:1.15em} h4{font-size:1em} .muted{font-size:.85em;opacity:.85} .controls{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center} button,select{font:inherit;color:inherit;background:var(--playground-input-background,transparent);border:1px solid var(--border);border-radius:var(--radius);padding:.45rem .65rem;max-width:100%} button{cursor:pointer} button.primary{background:var(--accent);color:var(--playground-accent-text,#fff);border-color:var(--accent)} button:disabled{opacity:.5;cursor:default} button:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:2px} label{display:grid;gap:.3rem;min-width:0} .columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem} .panel{border:1px solid var(--border);border-radius:var(--radius);padding:.75rem;min-width:0;display:grid;align-content:start;gap:.4rem} .queue{display:grid;gap:.25rem;padding:0;list-style:none} .queue li{padding:.35rem .5rem;border:1px solid var(--border);border-radius:.3rem;overflow-wrap:anywhere;font-family:monospace;font-size:.9em} .stack li:first-child{border-color:var(--accent)} pre{white-space:pre-wrap;overflow-wrap:anywhere;max-width:100%;font-size:.85em;line-height:1.5} .output{min-height:3em} .status{min-height:2em} .sample{padding:1rem;border:1px solid var(--border);border-radius:var(--radius);transition:none} .sample.active{background:var(--accent);color:var(--playground-accent-text,#fff)} textarea{width:100%;min-height:8rem;font:inherit;color:inherit;background:transparent} [hidden]{display:none!important} @media(max-width:540px){.columns{grid-template-columns:1fr}.shell{padding:.65rem}}\n"
  // Each experiment is a fixed program, never evaluated from user input.
  const scenarios = [
    { name: 'Task e microtask', run(log) {
      log('Start')
      setTimeout(() => log('Timer'), 0)
      Promise.resolve().then(() => log('Promise'))
      queueMicrotask(() => log('Microtask'))
      log('End')
    }, steps: [
      ['start','script','Avvio dello script'], ['log','Start'], ['timer','Timer'], ['micro','Promise'], ['micro','Microtask'], ['log','End'], ['end'], ['ready'], ['takeMicro','Promise'], ['log','Promise'], ['end'], ['takeMicro','Microtask'], ['log','Microtask'], ['end'], ['takeTask','Timer'], ['log','Timer'], ['end']
    ]},
    { name: 'Microtask annidate', run(log) {
      queueMicrotask(() => {
        log('A')
        queueMicrotask(() => log('C'))
      })
      queueMicrotask(() => log('B'))
      setTimeout(() => log('Timer'), 0)
    }, steps: [
      ['start','script','Avvio dello script'], ['micro','A'], ['micro','B'], ['timer','Timer'], ['end'], ['ready'], ['takeMicro','A'], ['log','A'], ['micro','C'], ['end'], ['takeMicro','B'], ['log','B'], ['end'], ['takeMicro','C'], ['log','C'], ['end'], ['takeTask','Timer'], ['log','Timer'], ['end']
    ]},
    { name: 'Promise chaining', run(log) {
      Promise.resolve().then(() => log('A')).then(() => log('B'))
      queueMicrotask(() => log('C'))
    }, steps: [
      ['start','script','Avvio dello script'], ['micro','then A'], ['micro','C'], ['end'], ['takeMicro','then A'], ['log','A'], ['micro','then B'], ['end'], ['takeMicro','C'], ['log','C'], ['end'], ['takeMicro','then B'], ['log','B'], ['end']
    ]},
    { name: 'Async/await', run(log) {
      async function execute() {
        log('A')
        await 42
        log('B')
      }
      log('Start')
      execute()
      queueMicrotask(() => log('C'))
      log('End')
    }, steps: [
      ['start','script','Avvio dello script'], ['log','Start'], ['start','execute()','Chiamata sincrona della funzione async'], ['log','A'], ['micro','ripresa execute()'], ['end','', 'await sospende execute() e restituisce il controllo'], ['micro','C'], ['log','End'], ['end'], ['takeMicro','ripresa execute()'], ['log','B'], ['end'], ['takeMicro','C'], ['log','C'], ['end']
    ]},
    { name: 'Microtask tra due timer', run(log) {
      setTimeout(() => {
        log('Timer A')
        queueMicrotask(() => log('Micro A'))
      }, 0)
      setTimeout(() => log('Timer B'), 0)
    }, steps: [
      ['start','script','Avvio dello script'], ['timer','Timer A'], ['timer','Timer B'], ['end'], ['ready'], ['takeTask','Timer A'], ['log','Timer A'], ['micro','Micro A'], ['end'], ['takeMicro','Micro A'], ['log','Micro A'], ['end'], ['takeTask','Timer B'], ['log','Timer B'], ['end']
    ]},
    { name: 'Promise executor', run(log) {
      log('A')
      const p = new Promise(resolve => {
        log('B')
        resolve()
      })
      p.then(() => log('C'))
      log('D')
    }, steps: [
      ['start','script','Avvio dello script'], ['log','A'], ['start','executor','Il costruttore Promise invoca subito l’executor'], ['log','B'], ['end'], ['micro','then C'], ['log','D'], ['end'], ['takeMicro','then C'], ['log','C'], ['end']
    ]}
  ]
  function model(scenario, count) {
    const s = {stack:[], timers:[], tasks:[], micros:[], output:[], message:'Premi Avanti per iniziare.'}
    for (const [action, value, note] of scenario.steps.slice(0,count)) {
      const descriptions = {
        start: `Entra in ${value}`, log: `Console: ${value}`, timer: `Timer registrato: ${value}`,
        micro: `Microtask accodata: ${value}`, end:'Il contesto corrente termina o viene sospeso.',
        ready:'Nel modello i timer sono ora pronti. Il checkpoint ha comunque precedenza.',
        takeMicro:`Checkpoint: esegui ${value}`, takeTask:`Seleziona il task ${value}`
      }
      if (action === 'start') s.stack.unshift(value)
      if (action === 'end') s.stack.shift()
      if (action === 'log') s.output.push(value)
      if (action === 'timer') s.timers.push(value)
      if (action === 'micro') s.micros.push(value)
      if (action === 'ready') s.tasks.push(...s.timers.splice(0))
      if (action === 'takeMicro') { if (s.stack.length || s.micros.shift() !== value) throw Error('Invalid microtask'); s.stack.unshift(value) }
      if (action === 'takeTask') { if (s.stack.length || s.micros.length || s.tasks.shift() !== value) throw Error('Invalid task'); s.stack.unshift(value) }
      s.message = note || descriptions[action]
    }
    return s
  }
  function element(tag, text, cls) {
    const e = document.createElement(tag)
    if (text !== undefined) e.textContent = text
    if (cls) e.className = cls
    return e
  }
  function button(text, fn, primary=false) {
    const b = element('button',text,primary?'primary':'')
    b.type = 'button'
    b.addEventListener('click',fn)
    return b
  }
  function select(label, options) {
    const wrap = element('label',label)
    const field = element('select')
    options.forEach((v,i) => {const option=element('option',v);option.value=String(i);field.append(option)})
    wrap.append(field)
    return {wrap,field}
  }
  function codeOf(scenario) {
    // Method source becomes a standalone function, with a bound console logger.
    return 'function ' + scenario.run.toString() + '\n\nrun(console.log.bind(console))'
  }
  class EventLoopPlayground extends HTMLElement {
    constructor() {
      super()
      this.attachShadow({mode:'open'})
      this.position=0; this.scenario=0; this.generation=0; this.autoplay=null
    }
    connectedCallback() {
      if (this.built) return
      this.built=true
      const root=this.shadowRoot
      if (this.hasAttribute('stylesheet')) {
        const link=element('link');link.rel='stylesheet';link.href=this.getAttribute('stylesheet');root.append(link)
      } else {
        const style=element('style',css);if(this.nonce)style.nonce=this.nonce;root.append(style)
      }
      const shell=element('div',undefined,'shell');root.append(shell)
      shell.append(element('h3','JavaScript Event Loop Playground'),element('p','Sei scenari guidati e un esperimento di rendering reale. Il modello delle code è didattico.','muted'))
      const choice=select('Laboratorio',['Call stack, task e microtask','Rendering: osservazione reale'])
      shell.append(choice.wrap)
      this.lab=element('div',undefined,'shell');shell.append(this.lab)
      this.renderLab=element('div',undefined,'shell');shell.append(this.renderLab);this.renderLab.hidden=true
      choice.field.addEventListener('change',()=>{this.stop();this.cancelRun();this.lab.hidden=choice.field.value==='1';this.renderLab.hidden=!this.lab.hidden})
      const scenario=select('Scenario',scenarios.map(x=>x.name));this.lab.append(scenario.wrap)
      scenario.field.addEventListener('change',()=>{this.scenario=Number(scenario.field.value);this.reset()})
      this.source=element('pre');const codeBox=element('div',undefined,'panel');codeBox.append(element('h4','Codice JavaScript'),this.source);this.lab.append(codeBox)
      const controls=element('div',undefined,'controls')
      this.prev=button('Indietro',()=>{this.stop();this.position--;this.draw()})
      this.next=button('Avanti',()=>{this.stop();this.position++;this.draw()},true)
      this.play=button('Riproduci',()=>{if(this.autoplay!==null){this.stop();return}if(this.position===scenarios[this.scenario].steps.length)this.position=0;this.draw();this.play.textContent='Pausa';this.autoplay=setInterval(()=>{this.position++;this.draw();if(this.position===scenarios[this.scenario].steps.length)this.stop()},650)})
      controls.append(this.prev,this.next,this.play,button('Reset',()=>this.reset()),button('Copia codice',()=>this.copy()))
      this.lab.append(controls)
      this.info=element('p',undefined,'status');this.info.setAttribute('role','status');this.lab.append(this.info)
      const columns=element('div',undefined,'columns');this.lab.append(columns)
      this.lists={}
      for(const [key,title,desc] of [['stack','Call stack','Sommità in alto'],['timers','Timer / attesa','Non ancora selezionabili nel modello'],['tasks','Task pronti','Una sola sorgente: timer'],['micros','Microtask','Prima del prossimo task']]){
        const panel=element('div',undefined,'panel');const list=element('ol',undefined,'queue '+key);this.lists[key]=list;panel.append(element('h4',title),element('p',desc,'muted'),list);columns.append(panel)
      }
      const out=element('div',undefined,'panel');this.output=element('pre',undefined,'output');out.append(element('h4','Console simulata'),this.output);this.lab.append(out)
      this.lab.append(element('p','I timer diventano pronti in un punto convenzionale, dopo lo script. Il modello omette i contesti interni e non simula opportunità di rendering.','muted'))
      const real=element('div',undefined,'panel');this.realOutput=element('pre',undefined,'output');this.realStatus=element('p','Esegui il codice per confrontare l’output.','muted');this.realStatus.setAttribute('role','status');this.runBtn=button('Esegui nel browser',()=>this.runReal(),true);real.append(element('h4','Verifica con API native'),this.runBtn,this.realStatus,this.realOutput);this.lab.append(real)
      this.copyFallback=element('textarea');this.copyFallback.readOnly=true;this.copyFallback.setAttribute('aria-label','Codice da copiare manualmente');this.copyFallback.hidden=true;this.lab.append(this.copyFallback)
      this.copyStatus=element('p','', 'muted');this.copyStatus.setAttribute('role','status');this.lab.append(this.copyStatus)
      this.renderLab.append(element('h4','Task, microtask e requestAnimationFrame'),element('p','L’esperimento usa le API native. L’ordine tra timer e frame non è garantito; il callback rAF precede una possibile presentazione del frame. Non misuriamo il paint.','muted'))
      this.renderSource=element('pre',"box.classList.add('active')\nconsole.log('Sync')\nqueueMicrotask(() => console.log('Microtask'))\nsetTimeout(() => console.log('Timer'), 0)\nrequestAnimationFrame(() => {\n  console.log('Frame callback')\n})")
      this.sample=element('div','Elemento da aggiornare','sample');this.renderOutput=element('pre',undefined,'output');this.renderStatus=element('p','', 'muted');this.renderStatus.setAttribute('role','status')
      this.renderBtn=button('Esegui esperimento',()=>this.runRendering(),true)
      this.renderLab.append(this.renderSource,this.renderBtn,this.sample,this.renderOutput,this.renderStatus,button('Reset',()=>this.cancelRun()))
      this.draw()
    }
    disconnectedCallback(){this.stop();this.cancelRun()}
    stop(){if(this.autoplay!==null)clearInterval(this.autoplay);this.autoplay=null;if(this.play)this.play.textContent='Riproduci'}
    cancelRun(){this.generation++;if(this.frame!==undefined)cancelAnimationFrame(this.frame);if(this.watchdog!==undefined)clearTimeout(this.watchdog);if(this.runBtn)this.runBtn.disabled=false;if(this.renderBtn)this.renderBtn.disabled=false;if(this.realOutput)this.realOutput.textContent='';if(this.realStatus)this.realStatus.textContent='Esegui il codice per confrontare l’output.';if(this.renderOutput)this.renderOutput.textContent='';if(this.renderStatus)this.renderStatus.textContent='';if(this.sample)this.sample.classList.remove('active')}
    reset(){this.stop();this.cancelRun();this.position=0;this.copyFallback.hidden=true;this.copyStatus.textContent='';this.draw()}
    draw(){const scenario=scenarios[this.scenario];const s=model(scenario,this.position);this.source.textContent=codeOf(scenario);this.info.textContent=`Passo ${this.position}/${scenario.steps.length} — ${s.message}`;this.prev.disabled=this.position===0;this.next.disabled=this.position===scenario.steps.length;for(const [key,list] of Object.entries(this.lists)){list.replaceChildren(...(s[key].length?s[key]:['—']).map(v=>element('li',v)))}this.output.textContent=s.output.join('\n')}
    async copy(){const code=codeOf(scenarios[this.scenario]);try{await navigator.clipboard.writeText(code);this.copyFallback.hidden=true;this.copyStatus.textContent='Codice copiato.'}catch{this.copyFallback.value=code;this.copyFallback.hidden=false;this.copyFallback.focus();this.copyFallback.select();this.copyStatus.textContent='Copia manualmente il codice selezionato.'}}
    runReal(){this.cancelRun();const generation=this.generation;const scenario=scenarios[this.scenario];const expected=model(scenario,scenario.steps.length).output;const actual=[];this.runBtn.disabled=true;this.realStatus.textContent='Esecuzione…';const log=value=>{if(generation!==this.generation)return;actual.push(value);this.realOutput.textContent=actual.join('\n');if(actual.length===expected.length){clearTimeout(this.watchdog);this.runBtn.disabled=false;this.realStatus.textContent=JSON.stringify(actual)===JSON.stringify(expected)?'Output reale uguale al modello.':'Output differente dal modello.'}};this.watchdog=setTimeout(()=>{if(generation===this.generation){this.runBtn.disabled=false;this.realStatus.textContent='Tempo di verifica scaduto.'}},3000);scenario.run(log)}
    runRendering(){this.cancelRun();const generation=this.generation;this.renderBtn.disabled=true;const values=[];const log=value=>{if(generation!==this.generation)return;values.push(value);this.renderOutput.textContent=values.join('\n');if(values.length===4){clearTimeout(this.watchdog);this.renderBtn.disabled=false;this.renderStatus.textContent='Traccia osservata in questa esecuzione (non una misura del paint).'}};this.sample.classList.add('active');log('Sync');queueMicrotask(()=>log('Microtask'));setTimeout(()=>log('Timer'),0);this.frame=requestAnimationFrame(()=>log('Frame callback'));this.watchdog=setTimeout(()=>{if(generation===this.generation){cancelAnimationFrame(this.frame);this.generation++;this.renderBtn.disabled=false;this.renderStatus.textContent='Frame non osservato entro 3 secondi; riprova con la scheda visibile.'}},3000)}
  }
  customElements.define(tag,EventLoopPlayground)
})()
