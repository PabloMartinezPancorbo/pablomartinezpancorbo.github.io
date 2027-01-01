// The bar that ties the lab together. Every page of the lab shows it: <lab-nav current="walk">.
import { labs } from './labs.js'
const root = new URL('..', import.meta.url)
customElements.define('lab-nav', class extends HTMLElement {
  static observedAttributes = ['current']
  connectedCallback() { if (this.firstChild) return; this.setAttribute('role', 'navigation'); this.setAttribute('aria-label', 'The lab'); for (const l of labs) { if (l.under) continue; const a = document.createElement('a'); a.href = l.load && document.body.classList.contains('app') ? '#' + l.id : new URL(l.href || `live/#${l.id}`, root); a.dataset.k = l.id; a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${l.icon}</svg>`; a.append(l.title); this.append(a) } this.attributeChangedCallback() }
  attributeChangedCallback() { const c = this.getAttribute('current'); for (const a of this.querySelectorAll('a')) a.dataset.k == c ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current') }
})
