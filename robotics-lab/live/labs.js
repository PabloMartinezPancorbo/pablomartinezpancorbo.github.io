// Every lab, in the order of the bar. The app and the bar both read this list and know nothing else about a lab.
// Another project adds its own from its own page, before it starts the app (docs/BRING_YOUR_OWN.md):
//   import { addLab } from './labs.js'; addLab({ id: 'boat', title: 'Boat', icon: '<path d="…"/>', load: () => import('./boat.js') }); await import('./shell.js'); await import('./app.js')
// A lab is a module whose default export takes the app and returns { dt, load, open, step, record, draw, read, again, close … }. `physics: false` means it does not need MuJoCo. A page of its own has `href` instead of `load`. `under` names the lab whose button it shares: it has no button of its own.
export const labs = [
  { id: 'walk', title: 'Walk', load: () => import('./walk.js'),
    icon: '<circle cx="13" cy="4" r="2"/><path d="M12.5 8 11 14l3.5 3-.5 5M11 14l-2 3.500L5 20M12.500 8l-4 1.500L7 13M12.500 8l3 3 3.500.5"/>' },
  { id: 'arm', title: 'Arm', load: () => import('./arm.js'),
    icon: '<path d="M4 21h9M8.500 21v-4M8.500 17 6 9.500 14.500 5l3.500 6"/><circle cx="8.500" cy="17" r="1.600"/><circle cx="6" cy="9.500" r="1.600"/><circle cx="14.500" cy="5" r="1.600"/><path d="M15.500 13.500 18 11l3 2"/>' },
  { id: 'hands', title: 'Hands', load: () => import('./hands.js'),
    icon: '<path d="M8 12V5.500a1.500 1.500 0 0 1 3 0V11m0-6.500a1.500 1.500 0 0 1 3 0V11m0-4.500a1.500 1.500 0 0 1 3 0V15c0 4-2.500 6-5.500 6-3 0-4.500-1.500-6-4.500L4 13.500a1.500 1.500 0 0 1 2.600-1.400L8 14"/>' },
  { id: 'drive', title: 'Drive', load: () => import('./drive.js'),
    icon: '<path d="M3 15.500V12l2-1 2-4h8l3 4 2.500 1v3.500h-2M9 15.500h6M12 7v4M5.500 11H18"/><circle cx="7" cy="15.500" r="2"/><circle cx="17" cy="15.500" r="2"/>' },
  { id: 'fly', title: 'Fly', load: () => import('./fly.js'),
    icon: '<circle cx="5.500" cy="6.500" r="3"/><circle cx="18.500" cy="6.500" r="3"/><circle cx="5.500" cy="17.500" r="3"/><circle cx="18.500" cy="17.500" r="3"/><path d="m7.500 8.500 3 2.500h3l3-2.500M7.500 15.500l3-2.500h3l3 2.500"/>' },
  { id: 'relay', title: 'Parcel relay', under: 'drive', physics: false, load: () => import('./relay.js'),
    icon: '<path d="M3 8.500 9 5.500l6 3v6.500l-6 3-6-3zM3 8.500l6 3 6-3M9 11.500V18"/><path d="M18 9h3m-3 4h3m-3 4h3"/>' },
  { id: 'notes', title: 'Notes', href: 'making/',
    icon: '<path d="M6 3.500h9l3.500 3.500v13.500H6zM14.500 3.500V7.500h4M9 11.500h6M9 15h6"/>' }
]
export const lab = id => labs.find(l => l.id == id && l.load)
export function addLab(l) {
  if (!/^[a-z][a-z0-9-]*$/.test(l.id || '')) throw new Error(`"${l.id}" cannot be a lab's id: small letters, digits and - only`)
  if (labs.some(x => x.id == l.id)) throw new Error(`there is already a lab "${l.id}"`)
  if (!l.title || !l.icon || !l.load == !l.href) throw new Error(`the lab "${l.id}" needs a title, an icon, and either load or href`)
  const i = labs.findIndex(x => x.href); labs.splice(l.load && i >= 0 ? i : labs.length, 0, l); return l
}
