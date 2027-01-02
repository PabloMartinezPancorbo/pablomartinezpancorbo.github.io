// Gives graphics memory back after a place is left. Throwing away its materials and shapes is not enough: pictures painted for its walls and the
// bodies of the people in it stay on the graphics chip. Whatever nothing else is showing is released; if it is ever needed again it is sent up again by itself.
function uses(scene, set) {
  scene.traverse(o => {
    if (o.isSkinnedMesh) set.add(o.geometry);
    for (const m of [].concat(o.material || [])) for (const k in m) { const v = m[k]; if (v?.isTexture && !v.isRenderTargetTexture) set.add(v) }
  });
  return set;
}
export function free(G, scene) {
  const old = uses(scene, new Set()); G.hero?.g && uses(G.hero.g, new Set()).forEach(x => old.delete(x));
  setTimeout(() => {
    const keep = uses(G.scene, new Set()); if (G.hero?.g) uses(G.hero.g, keep);
    for (const r of [G.room, ...G.links?.rooms.values() || []]) if (r && !r.gone_) uses(r.scene, keep);
    for (const x of old) if (!keep.has(x)) x.dispose();
  }, 9000);
}
