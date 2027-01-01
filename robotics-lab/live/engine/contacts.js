// MuJoCo's list of contacts lives in the memory of the WebAssembly module: whatever is taken from it has to be given back.

/** Calls `visit` for every contact until it returns true. */
export function eachContact(d, visit) {
  if (!d.ncon) return
  const list = d.contact
  for (let i = 0; i < d.ncon; i++) {
    const contact = list.get(i), enough = visit(contact)
    contact.delete?.()
    if (enough) break
  }
  list.delete?.()
}

/** What touches the floor in this contact, or -1. */
export const onFloor = (contact, floor) => contact.geom1 == floor ? contact.geom2 : contact.geom2 == floor ? contact.geom1 : -1

/** How hard it presses (N). With a round friction cone that is one number, with an edged one the sum along its edges. */
export function pressing(d, contact, roundCone) {
  const forces = d.efc_force // asked for again each time: the memory may have moved
  const edges = roundCone ? 1 : 2 * (contact.dim - 1) || 1
  let sum = 0
  for (let i = 0; i < edges; i++) sum += forces[contact.efc_address + i]
  return sum
}
