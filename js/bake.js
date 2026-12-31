// ============================================================
// SANGRE Y LANA — Fusión de mallas estáticas
// Une piezas del mismo tipo de material en una sola (color por vértice)
// para que el valle entero cueste pocas llamadas de dibujo.
// ============================================================
window.Bake = (function () {
  const keyOf = m => [m.type, m.roughness, m.metalness, m.emissive ? m.emissive.getHex() : 0, m.emissiveIntensity, m.side, m.fog, m.flatShading, m.map ? m.map.uuid : 0, m.normalMap ? m.normalMap.uuid : 0, m.color.getHex() === 0 ? 1 : 0].join("|");
  const mergeable = o => o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.geometry.userData.shared && !o.isSkinnedMesh && !o.material.transparent && !o.material.alphaTest && o.visible;

  function merge(meshes, relativeTo) {
    const pos = [], nor = [], col = [], uvs = [], ends = [], mapped = !!(meshes[0].material.map || meshes[0].material.normalMap);
    const inv = new THREE.Matrix4().copy(relativeTo.matrixWorld).invert(), mat = new THREE.Matrix4();
    for (const m of meshes) {
      const src = m.geometry, g = src.index ? src.toNonIndexed() : src.clone();
      g.applyMatrix4(mat.multiplyMatrices(inv, m.matrixWorld));
      const p = g.attributes.position, n = g.attributes.normal, c = m.material.color, t = g.attributes.uv;
      const flip = mat.determinant() < 0; // una escala negativa invierte las caras
      for (let i = 0; i < p.count; i++) {
        const k = flip ? i - i % 3 + 2 - i % 3 : i;
        pos.push(p.getX(k), p.getY(k), p.getZ(k)); nor.push(n.getX(k), n.getY(k), n.getZ(k)); col.push(c.r, c.g, c.b); if (mapped) uvs.push(t.getX(k), t.getY(k));
      }
      ends.push(pos.length / 3);
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    if (mapped) out.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    const material = meshes[0].material.clone();
    material.color.setHex(0xffffff); material.vertexColors = true; material.userData = {};
    const mesh = new THREE.Mesh(out, material);
    mesh.castShadow = meshes.some(m => m.castShadow); mesh.receiveShadow = meshes.some(m => m.receiveShadow);
    mesh.userData.ends = ends; // último vértice de cada pieza: permite mostrar solo las primeras
    return mesh;
  }

  // Fusiona las mallas que cuelgan de root. deep = también las de sus subgrupos (pierden su movimiento propio)
  function bake(root, keep = new Set(), deep = false) {
    root.updateMatrixWorld(true);
    const groups = {}, visit = (o, top) => {
      for (const c of o.children) {
        if (keep.has(c)) continue;
        if (mergeable(c) && !c.children.length) { const k = keyOf(c.material) + (c.castShadow ? "s" : ""); (groups[k] = groups[k] || []).push(c); }
        else if (deep && c.type === "Group") visit(c, false);
      }
    };
    visit(root, true);
    for (const k in groups) {
      const list = groups[k];
      if (list.length < 2) continue;
      const m = merge(list, root);
      list.forEach(x => { x.parent.remove(x); if (!x.geometry.userData.shared) x.geometry.dispose(); });
      root.add(m);
    }
  }
  function bakeTree(root, keep) { // cada grupo animado se fusiona por separado
    const all = []; root.traverse(o => { if (o.type === "Group") all.push(o); });
    all.forEach(g => bake(g, keep));
  }
  return { bake, bakeTree, merge };
})();
