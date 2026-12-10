// XSS Prevention Playground — Programmazione Web Italia
// ES module, no dependencies. The unsafe sink is simulated, never executed.
const examples = [
  '<strong>Hello World</strong>',
  '<h2>Titolo dinamico</h2>',
  '<em>Testo formattato</em>',
  'Tom & Jerry'
]

const escapeHTML = value => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;'
})[char])

const modes = {
  html: { label: 'innerHTML — Interpretazione del markup', processing: 'Nessun filtro', sink: 'innerHTML', code: 'element.innerHTML = userInput' },
  text: { label: 'textContent — Contenuto testuale', processing: 'Text API', sink: 'textContent', code: 'element.textContent = userInput' },
  escape: { label: 'HTML encoding — Codifica dell’output', processing: 'HTML encoding', sink: 'innerHTML', code: 'element.innerHTML = escapeHTML(userInput)' }
}

class XSSPlayground extends HTMLElement {
  constructor() {
    super()
    const root = this.attachShadow({ mode: 'open' })
    // Only a constant, developer-controlled template is parsed as HTML.
    root.innerHTML = `
      <style>
        :host { display:block; font:inherit; color:inherit; line-height:1.5; }
        * { box-sizing:border-box; }
        .panel { border:1px solid #8886; border-radius:12px; padding:clamp(1rem, 3vw, 1.5rem); }
        h3 { margin:0 0 .25rem; font-size:1.25rem; }
        p { margin:.4rem 0 1rem; }
        label, legend, .label { font-weight:600; }
        textarea { display:block; width:100%; min-height:6rem; resize:vertical; margin:.4rem 0 .75rem; padding:.75rem; font:inherit; font-family:monospace; color:inherit; background:transparent; border:1px solid #8889; border-radius:6px; }
        button { font:inherit; color:inherit; background:transparent; padding:.35rem .7rem; border:1px solid #8889; border-radius:6px; cursor:pointer; }
        button:hover { background:#8882; }
        :focus-visible { outline:2px solid currentColor; outline-offset:3px; }
        .examples { display:flex; flex-wrap:wrap; gap:.4rem; margin-bottom:1rem; }
        fieldset { border:0; margin:0; padding:0; }
        fieldset label { display:flex; align-items:baseline; gap:.5rem; font-weight:400; margin:.4rem 0; }
        fieldset input { flex:none; }
        .flow { display:flex; align-items:center; gap:.45rem; margin:1.2rem 0; }
        .node { flex:1; min-width:0; border:1px solid #8886; border-radius:8px; padding:.65rem .25rem; text-align:center; overflow-wrap:anywhere; }
        .node small { display:block; font-size:.8rem; }
        .arrow { flex:none; }
        pre, .preview { margin:.4rem 0 1rem; border:1px solid #8886; border-radius:6px; padding:.8rem; white-space:pre-wrap; overflow-wrap:anywhere; min-height:3rem; }
        pre { background:#8881; font: .9rem/1.5 monospace; }
        .preview h2 { font-size:1.5rem; margin:0; }
        .status { padding:.65rem .8rem; border-inline-start:4px solid; margin:.75rem 0; }
        .status[data-risk="true"] { border-color:#c77d24; }
        .status[data-risk="false"] { border-color:#27875d; }
        .status p { margin:.2rem 0 0; }
        .note { font-size:.85rem; opacity:.85; }
        @media(max-width:440px) { .flow { flex-direction:column; align-items:stretch; } .arrow { text-align:center; transform:rotate(90deg); } }
      </style>
      <div class="panel">
        <h3>XSS Prevention Playground</h3>
        <p>Esplora la differenza tra dati e markup HTML.</p>
        <label for="source">Source — Input non attendibile</label>
        <textarea id="source" spellcheck="false" maxlength="10000"></textarea>
        <div class="examples" aria-label="Esempi predefiniti"></div>
        <fieldset><legend>Strategia di rendering</legend><div class="modes"></div></fieldset>
        <div class="flow" aria-label="Flusso dei dati">
          <div class="node"><strong>Source</strong><small>User input</small></div>
          <span class="arrow" aria-hidden="true">→</span>
          <div class="node"><strong>Processing</strong><small class="processing"></small></div>
          <span class="arrow" aria-hidden="true">→</span>
          <div class="node"><strong>Sink</strong><small class="sink"></small></div>
        </div>
        <div class="label">Codice JavaScript</div><pre><code class="code"></code></pre>
        <div class="label">Valore passato al sink</div><pre><code class="value"></code></pre>
        <div class="label">Risultato nel browser (simulazione)</div><div class="preview" aria-label="Anteprima simulata"></div>
        <p class="preview-note note" hidden>Markup non supportato dalla simulazione: mostrato come testo, senza eseguirlo.</p>
        <div class="status" role="status"><strong></strong><p></p></div>
        <p class="note">Simulazione didattica: non esegue codice arbitrario, non carica risorse esterne e non è uno scanner di vulnerabilità.</p>
        <button type="button" class="reset">Ripristina</button>
      </div>`
    const $ = selector => root.querySelector(selector)
    const source = $('#source')
    const preview = $('.preview')
    let mode = 'html'
    const render = () => {
      const input = source.value
      const config = modes[mode]
      $('.processing').textContent = config.processing
      $('.sink').textContent = config.sink
      $('.code').textContent = config.code
      $('.value').textContent = mode === 'escape' ? escapeHTML(input) : input
      preview.replaceChildren()
      $('.preview-note').hidden = true
      // Deliberately limited simulation: only three fixed, attribute-free tags.
      // Arbitrary input is never parsed or passed to an HTML sink.
      const match = mode === 'html' && input.match(/^<(strong|em|h2)>([^<>]*)<\/\1>$/i)
      if (match) {
        const node = document.createElement(match[1].toLowerCase())
        node.textContent = match[2]
        preview.append(node)
      } else {
        preview.textContent = input
        $('.preview-note').hidden = !(mode === 'html' && /<[^>]+>/.test(input))
      }
      const risk = mode === 'html'
      $('.status').dataset.risk = String(risk)
      $('.status strong').textContent = risk ? 'Sink potenzialmente vulnerabile' : 'Protezione nel contesto mostrato'
      $('.status p').textContent = risk ? 'Il browser potrebbe interpretare dati non attendibili come markup attivo.' : mode === 'text' ? 'Il contenuto viene trattato come testo, non come HTML.' : 'I caratteri significativi sono codificati per il contesto testuale HTML.'
    }
    examples.forEach((value, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = `Esempio ${index + 1}`
      button.addEventListener('click', () => { source.value = value; render() })
      $('.examples').append(button)
    })
    Object.entries(modes).forEach(([key, config]) => {
      const label = document.createElement('label')
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = 'rendering'
      radio.value = key
      radio.checked = key === mode
      radio.addEventListener('change', () => { if (radio.checked) { mode = key; render() } })
      label.append(radio, document.createTextNode(config.label))
      $('.modes').append(label)
    })
    source.addEventListener('input', render)
    $('.reset').addEventListener('click', () => {
      source.value = examples[0]
      mode = 'html'
      root.querySelector('input[value="html"]').checked = true
      render()
    })
    source.value = examples[0]
    render()
  }
}

if (!customElements.get('xss-playground')) customElements.define('xss-playground', XSSPlayground)
