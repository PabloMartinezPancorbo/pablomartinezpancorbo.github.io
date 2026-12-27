// The active life is one atomic browser write. Keep failed writes in memory for the next
// checkpoint. A damaged or unreadable save must never be replaced by an empty one.
export function gameStore(storage, retired, status, delay = 1200) {
  const key = 'madrid-libre';
  let data, timer, blocked = false, failed = false;
  function report(error) {
    if (failed !== error) { failed = error; status(error) }
    return !error;
  }
  function get() {
    if (data) return data;
    try {
      const current = JSON.parse(storage().getItem(key) ?? '{}');
      if (!current || typeof current !== 'object' || Array.isArray(current)) throw Error('Invalid save');
      data = current;
    } catch {
      data = {};
      blocked = true;
      report(true);
    }
    return data;
  }
  function flush() {
    clearTimeout(timer);
    timer = null;
    if (blocked || retired()) return false;
    try { if (data) storage().setItem(key, JSON.stringify(data)) }
    catch { return report(true) }
    return report(false);
  }
  function set(changes) {
    Object.assign(get(), changes);
    if (!timer && !blocked) timer = setTimeout(flush, delay);
  }
  return { get, flush, set };
}
