// The bar that ties the lab together. Every page of the lab shows it: <lab-nav current="walk">.
const root = new URL('..', import.meta.url), I = {
  walk: '<circle cx="13" cy="4" r="2"/><path d="M12.5 8 11 14l3.5 3-.5 5M11 14l-2 3.500L5 20M12.500 8l-4 1.500L7 13M12.500 8l3 3 3.500.5"/>',
  arm: '<path d="M4 21h9M8.500 21v-4M8.500 17 6 9.500 14.500 5l3.500 6"/><circle cx="8.500" cy="17" r="1.600"/><circle cx="6" cy="9.500" r="1.600"/><circle cx="14.500" cy="5" r="1.600"/><path d="M15.500 13.500 18 11l3 2"/>',
  fly: '<circle cx="5.500" cy="6.500" r="3"/><circle cx="18.500" cy="6.500" r="3"/><circle cx="5.500" cy="17.500" r="3"/><circle cx="18.500" cy="17.500" r="3"/><path d="m7.500 8.500 3 2.500h3l3-2.500M7.500 15.500l3-2.500h3l3 2.500"/>',
  relay: '<path d="M3 8.500 9 5.500l6 3v6.500l-6 3-6-3zM3 8.500l6 3 6-3M9 11.500V18"/><path d="M18 9h3m-3 4h3m-3 4h3"/>',
  hands: '<path d="M8 12V5.500a1.500 1.500 0 0 1 3 0V11m0-6.500a1.500 1.500 0 0 1 3 0V11m0-4.500a1.500 1.500 0 0 1 3 0V15c0 4-2.500 6-5.500 6-3 0-4.500-1.500-6-4.500L4 13.500a1.500 1.500 0 0 1 2.600-1.400L8 14"/>',
  notes: '<path d="M6 3.500h9l3.500 3.500v13.500H6zM14.500 3.500V7.500h4M9 11.500h6M9 15h6"/>' }
const to = { walk: 'live/#walk', arm: 'live/#arm', fly: 'live/#fly', relay: 'live/#relay', hands: 'hands.html', notes: 'making/' }, name = { walk: 'Walk', arm: 'Arm', fly: 'Fly', relay: 'Relay', hands: 'Hands', notes: 'Notes' }
customElements.define('lab-nav', class extends HTMLElement {
  static observedAttributes = ['current']
  connectedCallback() { if (this.firstChild) return; this.setAttribute('role', 'navigation'); this.setAttribute('aria-label', 'The lab'); for (const k in to) { const a = document.createElement('a'); a.href = new URL(to[k], root); a.dataset.k = k; a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>${name[k]}`; this.append(a) } this.attributeChangedCallback() }
  attributeChangedCallback() { const c = this.getAttribute('current'); for (const a of this.querySelectorAll('a')) a.dataset.k == c ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current') }
})
