class CssTokensPlayground extends HTMLElement {
  constructor() {
    super()
    const root = this.attachShadow({ mode: 'open' })
    root.innerHTML = `
<style>
:host { display:block; font: 1rem/1.5 system-ui,sans-serif; color:inherit; }
* { box-sizing:border-box; }
.shell { border:1px solid #87909a; border-radius:.75rem; padding:1rem; }
h3 { margin:0 0 .75rem; font-size:1.15rem; }
.controls { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%, 12rem),1fr)); gap:.8rem; margin-bottom:1rem; }
label { display:grid; gap:.3rem; font-size:.9rem; }
select, input, button { font:inherit; }
select, .reset { padding:.4rem; border:1px solid #87909a; border-radius:.3rem; }
input[type=range] { width:100%; }
.preview {
    --blue-600:#2563eb; --blue-400:#60a5fa; --green-700:#15803d; --green-300:#86efac;
    --color-action-primary:var(--blue-600); --color-on-action-primary:#fff;
    --color-surface:#fff; --color-background:#f3f4f6; --color-text:#111827; --color-border:#cbd5e1;
    --button-background:var(--color-action-primary);
    --button-radius:.5rem; --button-padding:.75rem;
    background:var(--color-background); color:var(--color-text); border:1px solid var(--color-border);
    padding:1rem; border-radius:.5rem;
}
.preview[data-theme=dark] { --color-action-primary:var(--blue-400); --color-on-action-primary:#030712; --color-surface:#1f2937; --color-background:#111827; --color-text:#f9fafb; --color-border:#64748b; color-scheme:dark; }
.preview[data-brand=green] { --color-action-primary:var(--green-700); }
.preview[data-theme=dark][data-brand=green] { --color-action-primary:var(--green-300); }
.cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%, 14rem),1fr)); gap:.75rem; }
.sample { background:var(--color-surface); border:1px solid var(--color-border); border-radius:.5rem; padding:1rem; min-width:0; }
.sample h4 { margin:0 0 .5rem; }
.sample p { margin:.5rem 0; font-size:.9rem; }
.sample button { background:var(--button-background); color:var(--color-on-action-primary); border:0; border-radius:var(--button-radius); padding:var(--button-padding); cursor:pointer; }
.local[data-override=true] { --color-action-primary:#7c3aed; }
.local[data-override=true][data-rebind=true] { --button-background:var(--color-action-primary); --color-on-action-primary:#fff; }
.readout { font: .8rem/1.5 ui-monospace,monospace; overflow-wrap:anywhere; white-space:pre-wrap; margin:.6rem 0 0; }
pre { white-space:pre-wrap; overflow-wrap:anywhere; border:1px solid #87909a; border-radius:.4rem; padding:.75rem; font-size:.8rem; }
:focus-visible { outline:2px solid currentColor; outline-offset:3px; }
.status { font-size:.9rem; }
</style>
<div class="shell">
<h3>CSS Custom Properties &amp; Design Tokens Playground</h3>
<p>Modifica i token semantici, poi confronta l'override locale con e senza una nuova risoluzione dell'alias.</p>
<div class="controls">
<label>Tema<select name="theme"><option value="light">Light</option><option value="dark">Dark</option></select></label>
<label>Palette<select name="brand"><option value="blue">Blu</option><option value="green">Verde</option></select></label>
<label>Border radius <span data-value="radius">8 px</span><input name="radius" type="range" min="0" max="28" value="8"></label>
<label>Padding <span data-value="padding">12 px</span><input name="padding" type="range" min="4" max="24" value="12"></label>
<label><span>Override semantico locale</span><span><input name="override" type="checkbox" checked> Usa il viola nella card locale</span></label>
<label><span>Risoluzione locale</span><span><input name="rebind" type="checkbox"> Ridefinisci l'alias del pulsante</span></label>
</div>
<div class="preview" data-theme="light" data-brand="blue">
<div class="cards">
<section class="sample"><h4>Componente standard</h4><p>Utilizza i token ereditati dal tema.</p><button type="button">Azione primaria</button><p class="readout" data-read="standard"></p></section>
<section class="sample local" data-override="true" data-rebind="false"><h4>Componente locale</h4><p>Può ridefinire il token semantico e l'alias.</p><button type="button">Azione primaria</button><p class="readout" data-read="local"></p></section>
</div></div>
<p class="status" role="status"></p>
<pre aria-label="Codice CSS generato"><code></code></pre>
<button class="reset" type="button">Ripristina</button>
</div>`
    this.render = () => {
      const control = name => root.querySelector(`[name="${name}"]`)
      const preview = root.querySelector('.preview')
      const local = root.querySelector('.local')
      const theme = control('theme').value
      const brand = control('brand').value
      const radius = Number(control('radius').value)
      const padding = Number(control('padding').value)
      const override = control('override').checked
      const rebind = control('rebind').checked
      control('rebind').disabled = !override
      preview.dataset.theme = theme
      preview.dataset.brand = brand
      preview.style.setProperty('--button-radius', `${radius}px`)
      preview.style.setProperty('--button-padding', `${padding}px`)
      local.dataset.override = String(override)
      local.dataset.rebind = String(override && rebind)
      root.querySelector('[data-value=radius]').textContent = `${radius} px`
      root.querySelector('[data-value=padding]').textContent = `${padding} px`
      for (const [selector, name] of [['.sample:not(.local)', 'standard'], ['.local','local']]) {
        const card = root.querySelector(selector)
        const style = getComputedStyle(card.querySelector('button'))
        root.querySelector(`[data-read=${name}]`).textContent = `--color-action-primary: ${style.getPropertyValue('--color-action-primary').trim()}\n--button-background: ${style.getPropertyValue('--button-background').trim()}\nbackground-color: ${style.backgroundColor}`
      }
      root.querySelector('.status').textContent = !override ? 'Nessun override locale: entrambi i pulsanti ereditano lo stesso valore.' : rebind ? 'Alias ridefinito: il pulsante locale usa il nuovo token viola.' : 'Alias ereditato: il pulsante locale mantiene il colore del tema, anche se il token semantico è viola.'
      const primitive = brand === 'blue' ? (theme === 'dark' ? '--blue-400' : '--blue-600') : (theme === 'dark' ? '--green-300' : '--green-700')
      root.querySelector('code').textContent = `.preview {\n  --color-action-primary: var(${primitive});\n  --button-background: var(--color-action-primary);\n  --button-radius: ${radius}px;\n  --button-padding: ${padding}px;\n}\n\n.local {${override ? '\n  --color-action-primary: #7c3aed;' : ''}${override && rebind ? '\n  --button-background: var(--color-action-primary);\n  --color-on-action-primary: #fff;' : ''}\n}\n\nbutton {\n  background-color: var(--button-background);\n  border-radius: var(--button-radius);\n  padding: var(--button-padding);\n}`
    }
    root.addEventListener('input', this.render)
    root.querySelector('.reset').addEventListener('click', () => {
      root.querySelector('[name=theme]').value = 'light'
      root.querySelector('[name=brand]').value = 'blue'
      root.querySelector('[name=radius]').value = '8'
      root.querySelector('[name=padding]').value = '12'
      root.querySelector('[name=override]').checked = true
      root.querySelector('[name=rebind]').checked = false
      this.render()
    })
  }
  connectedCallback() { this.render() }
}
if (!customElements.get('css-tokens-playground')) customElements.define('css-tokens-playground', CssTokensPlayground)
