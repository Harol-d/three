import * as THREE from 'three';

// Module-level shared architectural materials (reused across floor switches)
const MATS = {
  wood: new THREE.MeshStandardMaterial({ color: 0xc59b6d, roughness: 0.62, metalness: 0.04 }),
  stone: new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.45, metalness: 0.05 }),
  wall: new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.78, metalness: 0.02 }),
  wallTop: new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.5, metalness: 0.1 }),
  sofa: new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.85 }),
  sofaAccent: new THREE.MeshStandardMaterial({ color: 0xc8a27a, roughness: 0.75 }),
  bed: new THREE.MeshStandardMaterial({ color: 0xeae5dc, roughness: 0.82 }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.55 }),
  kitchen: new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.3 }),
  rug: new THREE.MeshStandardMaterial({ color: 0xb59c82, roughness: 0.92 }),
  highlight: new THREE.MeshStandardMaterial({
    color: 0xd9a76a,
    emissive: 0xc88d44,
    emissiveIntensity: 0.25,
    roughness: 0.5,
    transparent: true,
    opacity: 0.34
  })
};

/** Disposes geometries of a procedurally generated interior group (materials are shared). */
export function disposeInteriorGroup(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      obj.geometry.dispose();
    }
  });
}

/**
 * Builds a procedural 3D architectural floorplan interior fitted cleanly
 * inside the axis-aligned envelope (X: [-7.55, 7.55], Z: [-28.8, 28.8]).
 * Returns { group, anchors } where anchors are 3D local points for room labels.
 */
export function buildFloorInterior(floor, activeUnitId) {
  const group = new THREE.Group();
  group.name = 'ProceduralFloorInterior';

  const anchors = [];
  const wallH = floor.level === 0 ? 3.25 : 2.35;
  const isLobby = floor.level === 0;
  const isPenthouse = floor.level === 11;

  const {
    wood: matWood,
    stone: matStone,
    wall: matWall,
    wallTop: matWallTop,
    sofa: matSofa,
    sofaAccent: matSofaAccent,
    bed: matBed,
    darkWood: matDarkWood,
    kitchen: matKitchen,
    rug: matRug,
    highlight: matHighlight
  } = MATS;

  // Helper primitives
  function addBox(w, h, d, x, y, z, mat, cast = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addWall(x1, z1, x2, z2, thickness = 0.2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, thickness), matWall);
    wall.position.set((x1 + x2) / 2, wallH / 2, (z1 + z2) / 2);
    wall.rotation.y = -Math.atan2(dz, dx);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Dark architectural section cap on top of each wall for crisp maqueta look
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, thickness + 0.02), matWallTop);
    cap.position.set((x1 + x2) / 2, wallH + 0.03, (z1 + z2) / 2);
    cap.rotation.y = wall.rotation.y;
    group.add(cap);
  }

  function addSofa(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 1.0), matSofa);
    base.position.y = 0.21;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.24), matSofa);
    back.position.set(0, 0.55, -0.38);
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.3, 0.75), matDarkWood);
    table.position.set(0, 0.15, 1.15);
    const rug = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 2.5), matRug);
    rug.position.set(0, 0.02, 0.7);
    [base, back, table].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
    });
    g.add(base, back, table, rug);
    group.add(g);
  }

  function addDining(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 1.05), matDarkWood);
    top.position.y = 0.74;
    top.castShadow = true;
    g.add(top);
    for (const cx of [-0.65, 0.65]) {
      for (const cz of [-0.72, 0.72]) {
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.42), matSofaAccent);
        chair.position.set(cx, 0.24, cz);
        chair.castShadow = true;
        g.add(chair);
      }
    }
    group.add(g);
  }

  function addKitchen(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.88, 0.75), matKitchen);
    counter.position.set(0, 0.44, -0.9);
    const island = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.88, 0.9), matKitchen);
    island.position.set(0, 0.44, 0.55);
    [counter, island].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
    });
    g.add(counter, island);
    group.add(g);
  }

  function addBed(x, z, rotY = 0, doubleBed = true) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const w = doubleBed ? 1.85 : 1.25;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, 2.15), matDarkWood);
    frame.position.y = 0.14;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.24, 1.95), matBed);
    mattress.position.set(0, 0.38, 0.04);
    const head = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, 0.14), matSofaAccent);
    head.position.set(0, 0.48, -1.02);
    [frame, mattress, head].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
    });
    g.add(frame, mattress, head);
    group.add(g);
  }

  // Base floor slab inside walls
  addBox(15.1, 0.08, 57.6, 0, -0.04, 0, isLobby ? matStone : matWood, false);

  // Warm interior lights so the sliced maqueta glows softly
  const lightA = new THREE.PointLight(0xffdfb8, 18, 36, 1.6);
  lightA.position.set(0, wallH + 1.4, 16);
  const lightB = new THREE.PointLight(0xffdfb8, 18, 36, 1.6);
  lightB.position.set(0, wallH + 1.4, -14);
  group.add(lightA, lightB);

  if (isLobby) {
    // Ground-floor Lobby & Coworking layout
    addBox(14.5, 0.02, 54.0, 0, 0.01, 0, matHighlight, false);
    addWall(-7.4, 8.0, -1.8, 8.0);
    addWall(1.8, 8.0, 7.4, 8.0);
    addWall(-2.2, -5.0, 2.2, -5.0);
    addWall(-2.2, -5.0, -2.2, 2.0);
    addWall(2.2, -5.0, 2.2, 2.0);

    // Reception desk near +Z entrance
    addBox(5.2, 1.05, 1.1, 0, 0.525, 18.5, matDarkWood);
    addSofa(-4.2, 14.0, Math.PI / 2);
    addSofa(4.2, 14.0, -Math.PI / 2);
    addDining(-4.2, -14.0, 0);
    addDining(4.2, -14.0, 0);
    addKitchen(0, -22.0, 0);

    anchors.push(
      { label: 'Recepción & Concierge', pos: new THREE.Vector3(0, 1.6, 19.5) },
      { label: 'Lounge Acceso', pos: new THREE.Vector3(-4.2, 1.5, 12.0) },
      { label: 'Coworking & Café', pos: new THREE.Vector3(2.8, 1.5, -16.0) },
      { label: 'Núcleo Ascensores', pos: new THREE.Vector3(0, 1.5, -1.5) }
    );
    return { group, anchors };
  }

  // Central elevator & corridor spine for residential floors
  addBox(2.6, 0.03, 28.0, 0, 0.015, 0, matStone, false);
  // Core shafts
  addWall(-1.4, -3.2, 1.4, -3.2);
  addWall(-1.4, 3.2, 1.4, 3.2);
  addWall(-1.4, -3.2, -1.4, -0.6);
  addWall(-1.4, 0.8, -1.4, 3.2);
  addWall(1.4, -3.2, 1.4, -0.6);
  addWall(1.4, 0.8, 1.4, 3.2);
  anchors.push({ label: 'Núcleo Ascensores', pos: new THREE.Vector3(0, 1.8, 0) });

  if (isPenthouse) {
    // Two expansive full-width Sky Villas (South +Z and North -Z)
    addWall(-7.4, 1.5, -1.4, 1.5);
    addWall(1.4, 1.5, 7.4, 1.5);
    addBox(14.8, 0.02, 24.5, 0, 0.02, 15.0, matHighlight, false);

    // South Sky Villa (+Z)
    addWall(-1.2, 14.0, 7.4, 14.0);
    addWall(-1.2, 14.0, -1.2, 24.5);
    addSofa(3.0, 21.0, Math.PI);
    addDining(-4.3, 22.0, 0);
    addKitchen(-4.3, 15.8, 0);
    addBed(3.6, 8.8, -Math.PI / 2, true);
    addBed(-4.2, 8.8, Math.PI / 2, true);

    // North Sky Villa (-Z)
    addWall(-7.4, -14.0, 1.2, -14.0);
    addSofa(-3.0, -21.0, 0);
    addDining(4.3, -22.0, 0);
    addKitchen(4.3, -15.8, Math.PI);
    addBed(-3.6, -8.8, Math.PI / 2, true);
    addBed(4.2, -8.8, -Math.PI / 2, true);

    anchors.push(
      { label: 'Gran Salón 360°', pos: new THREE.Vector3(3.0, 1.8, 21.0) },
      { label: 'Cocina Gourmet', pos: new THREE.Vector3(-4.3, 1.8, 16.0) },
      { label: 'Master Suite', pos: new THREE.Vector3(3.6, 1.8, 8.8) },
      { label: 'Sky Villa Norte', pos: new THREE.Vector3(-3.0, 1.8, -20.0) }
    );
    return { group, anchors };
  }

  // Standard Floor (Pisos 1–10):
  // - Apto A (Front South +Z, full width Z in [13.5, 28.4])
  // - Apto B (West Wing -X, Z in [-13.5, 13.5])
  // - Apto C (East Wing +X, Z in [-13.5, 13.5])
  // - Rear Residence (North -Z, Z in [-28.4, -13.5])

  // Demising walls between apartments
  addWall(-7.4, 13.5, -1.2, 13.5);
  addWall(1.2, 13.5, 7.4, 13.5);
  addWall(-7.4, -13.5, -1.2, -13.5);
  addWall(1.2, -13.5, 7.4, -13.5);
  addWall(-1.2, -13.5, -1.2, -3.2);
  addWall(-1.2, 3.2, -1.2, 13.5);
  addWall(1.2, -13.5, 1.2, -3.2);
  addWall(1.2, 3.2, 1.2, 13.5);

  // Highlight active apartment zone on the floor
  if (activeUnitId === 'aptoA') {
    addBox(14.8, 0.025, 14.5, 0, 0.02, 21.0, matHighlight, false);
  } else if (activeUnitId === 'aptoB') {
    addBox(6.1, 0.025, 26.6, -4.4, 0.02, 0, matHighlight, false);
  } else if (activeUnitId === 'aptoC') {
    addBox(6.1, 0.025, 26.6, 4.4, 0.02, 0, matHighlight, false);
  }

  // Apto A (+Z Front Panoramic Apartment)
  addWall(0.6, 17.5, 0.6, 28.4);
  addWall(-7.4, 20.5, -2.5, 20.5);
  addSofa(4.0, 23.0, Math.PI);
  addDining(4.0, 17.5, 0);
  addKitchen(-4.3, 24.5, 0);
  addBed(-4.5, 16.8, Math.PI / 2, true);

  // Apto B (-X West Wing Apartment)
  addWall(-7.4, 2.5, -3.2, 2.5);
  addWall(-7.4, -4.5, -3.2, -4.5);
  addSofa(-4.5, 8.0, Math.PI / 2);
  addKitchen(-4.5, 4.2, 0);
  addBed(-4.6, -1.0, Math.PI / 2, true);
  addBed(-4.6, -9.2, Math.PI / 2, false);

  // Apto C (+X East Wing Apartment)
  addWall(3.2, 2.5, 7.4, 2.5);
  addWall(3.2, -4.5, 7.4, -4.5);
  addSofa(4.5, 8.0, -Math.PI / 2);
  addKitchen(4.5, 4.2, 0);
  addBed(4.6, -1.0, -Math.PI / 2, true);
  addBed(4.6, -9.2, -Math.PI / 2, false);

  // North Wing (-Z Rear Apartment)
  addWall(0, -17.5, 0, -28.4);
  addSofa(-3.8, -22.5, 0);
  addKitchen(3.8, -24.0, Math.PI);
  addBed(3.8, -17.2, -Math.PI / 2, true);

  if (activeUnitId === 'aptoA') {
    anchors.push(
      { label: 'Sala Apto A', pos: new THREE.Vector3(4.0, 1.8, 23.0) },
      { label: 'Cocina + Isla', pos: new THREE.Vector3(-4.3, 1.8, 24.5) },
      { label: 'Suite Principal', pos: new THREE.Vector3(-4.5, 1.8, 16.8) }
    );
  } else if (activeUnitId === 'aptoB') {
    anchors.push(
      { label: 'Sala Apto B', pos: new THREE.Vector3(-4.5, 1.8, 8.0) },
      { label: 'Suite Oeste', pos: new THREE.Vector3(-4.6, 1.8, -1.0) },
      { label: 'Alcoba 2', pos: new THREE.Vector3(-4.6, 1.8, -9.2) }
    );
  } else {
    anchors.push(
      { label: 'Sala Apto C', pos: new THREE.Vector3(4.5, 1.8, 8.0) },
      { label: 'Suite Este', pos: new THREE.Vector3(4.6, 1.8, -1.0) },
      { label: 'Alcoba 2', pos: new THREE.Vector3(4.6, 1.8, -9.2) }
    );
  }

  return { group, anchors };
}
