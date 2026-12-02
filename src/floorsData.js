/**
 * Floor catalog, apartment typologies, and synchronized 2D SVG blueprint generator
 * calibrated to the exact elevations of assets/x/scene.gltf.
 */

export const TYPOLOGIES = {
  lobby: {
    id: 'lobby',
    code: 'PB-01',
    name: 'Lobby & Galería Comercial',
    shortName: 'Lobby PB',
    area: 410,
    terrace: 85,
    bedrooms: 0,
    bathrooms: 2,
    orientation: 'Acceso Principal Sur (+Z)',
    priceLabel: 'Áreas Comunes & Locales',
    status: 'Disponible Local',
    description:
      'Recepción con doble altura percibida, conserjería 24/7, sala coworking con vista al jardín central y café gourmet conectado a la plaza peatonal.',
    rooms: [
      { label: 'Recepción & Concierge', x: 18, y: 14, w: 64, h: 24, tone: 'living' },
      { label: 'Lounge & Espera', x: 18, y: 40, w: 34, h: 28, tone: 'bed' },
      { label: 'Coworking & Café', x: 54, y: 40, w: 28, h: 28, tone: 'kitchen' },
      { label: 'Núcleo Ascensores', x: 34, y: 72, w: 32, h: 16, tone: 'core' }
    ]
  },
  aptoA: {
    id: 'aptoA',
    code: 'Tipo A',
    name: 'Residencia Vista Parque (Frente)',
    shortName: 'Apto A · 128 m²',
    area: 128,
    terrace: 18,
    bedrooms: 3,
    bathrooms: 3,
    orientation: 'Sur / Poniente',
    priceBase: 285000,
    description:
      'Planta panorámica de esquina con sala-comedor integrada, cocina con isla en cuarzo, suite principal con vestier y balcón corrido hacia los jardines.',
    rooms: [
      { label: 'Sala / Comedor', x: 14, y: 12, w: 46, h: 38, tone: 'living' },
      { label: 'Cocina + Isla', x: 62, y: 12, w: 24, h: 38, tone: 'kitchen' },
      { label: 'Suite Principal', x: 14, y: 52, w: 32, h: 34, tone: 'bed' },
      { label: 'Hab. 2', x: 48, y: 52, w: 19, h: 34, tone: 'bed' },
      { label: 'Estudio', x: 69, y: 52, w: 17, h: 34, tone: 'bath' },
      { label: 'Balcón Perimetral', x: 5.5, y: 16, w: 6.5, h: 66, tone: 'terrace' }
    ]
  },
  aptoB: {
    id: 'aptoB',
    code: 'Tipo B',
    name: 'Apartamento Ala Jardín (Oeste)',
    shortName: 'Apto B · 86 m²',
    area: 86,
    terrace: 11,
    bedrooms: 2,
    bathrooms: 2,
    orientation: 'Oeste · Vista Espejo de Agua',
    priceBase: 198000,
    description:
      'Distribución inteligente sin pasillos perdidos: cocina abierta al estar social, dos alcobas amplias con iluminación natural y loggia privada.',
    rooms: [
      { label: 'Sala Social', x: 16, y: 14, w: 42, h: 38, tone: 'living' },
      { label: 'Cocina Abierta', x: 60, y: 14, w: 26, h: 28, tone: 'kitchen' },
      { label: 'Baño Social', x: 60, y: 44, w: 26, h: 14, tone: 'bath' },
      { label: 'Suite Principal', x: 16, y: 54, w: 38, h: 32, tone: 'bed' },
      { label: 'Alcoba 2', x: 56, y: 60, w: 30, h: 26, tone: 'bed' },
      { label: 'Balcón Oeste', x: 8, y: 20, w: 7, h: 58, tone: 'terrace' }
    ]
  },
  aptoC: {
    id: 'aptoC',
    code: 'Tipo C',
    name: 'Apartamento Ala Pérgola (Este)',
    shortName: 'Apto C · 92 m²',
    area: 92,
    terrace: 12,
    bedrooms: 2,
    bathrooms: 2,
    orientation: 'Este · Sol de Mañana',
    priceBase: 212000,
    description:
      'Orientado al amanecer sobre las zonas verdes y la pérgola lounge. Incluye estudio integrado, barra americana y alcoba principal con baño privado.',
    rooms: [
      { label: 'Estar & Comedor', x: 14, y: 14, w: 44, h: 36, tone: 'living' },
      { label: 'Cocina & Barra', x: 60, y: 14, w: 24, h: 36, tone: 'kitchen' },
      { label: 'Suite Principal', x: 46, y: 52, w: 38, h: 34, tone: 'bed' },
      { label: 'Alcoba 2 / Estudio', x: 14, y: 52, w: 30, h: 34, tone: 'bed' },
      { label: 'Balcón Este', x: 85, y: 20, w: 7, h: 58, tone: 'terrace' }
    ]
  },
  penthouse: {
    id: 'penthouse',
    code: 'PH-11',
    name: 'Penthouse Sky Villa',
    shortName: 'Penthouse · 195 m²',
    area: 195,
    terrace: 44,
    bedrooms: 3,
    bathrooms: 4,
    orientation: '360° Panorámico',
    priceBase: 465000,
    description:
      'Media planta exclusiva en el nivel superior con gran salón esquinero, cocina gourmet, family room, tres suites con baño privado y acceso a terraza panorámica.',
    rooms: [
      { label: 'Gran Salón 360°', x: 14, y: 12, w: 48, h: 36, tone: 'living' },
      { label: 'Cocina Gourmet', x: 64, y: 12, w: 22, h: 36, tone: 'kitchen' },
      { label: 'Master Suite + Vestier', x: 14, y: 50, w: 36, h: 36, tone: 'bed' },
      { label: 'Suite 2', x: 52, y: 50, w: 17, h: 36, tone: 'bed' },
      { label: 'Suite 3 / Family', x: 71, y: 50, w: 15, h: 36, tone: 'bath' },
      { label: 'Terraza Lounge', x: 6, y: 16, w: 7, h: 66, tone: 'terrace' }
    ]
  }
};

/** Exact building levels matched to scene.gltf slab elevations. */
export const FLOORS = [
  {
    id: 'pb',
    level: 0,
    label: 'PB',
    title: 'Planta Baja · Lobby & Plaza',
    subtitle: 'Acceso principal, coworking y galería comercial',
    baseY: 0.02,
    topY: 3.82,
    heightLabel: '0.0 m – 4.0 m',
    status: 'Áreas Comunes',
    statusTone: 'neutral',
    units: ['lobby']
  },
  {
    id: 'p1',
    level: 1,
    label: 'P1',
    title: 'Piso 1 · Nivel Jardín',
    subtitle: 'Conexión visual directa con copas de árboles y jardines',
    baseY: 4.02,
    topY: 6.82,
    heightLabel: '4.0 m – 6.8 m',
    status: '3 Disponibles',
    statusTone: 'available',
    units: ['aptoA', 'aptoB', 'aptoC']
  },
  {
    id: 'p2',
    level: 2,
    label: 'P2',
    title: 'Piso 2 · Residencial',
    subtitle: 'Apartamentos de 2 y 3 habitaciones con balcón',
    baseY: 7.02,
    topY: 9.82,
    heightLabel: '7.0 m – 9.8 m',
    status: '2 Disponibles',
    statusTone: 'available',
    units: ['aptoA', 'aptoB', 'aptoC']
  },
  {
    id: 'p3',
    level: 3,
    label: 'P3',
    title: 'Piso 3 · Residencial',
    subtitle: 'Vista equilibrada sobre senderos y parque central',
    baseY: 10.02,
    topY: 12.82,
    heightLabel: '10.0 m – 12.8 m',
    status: 'Disponible',
    statusTone: 'available',
    units: ['aptoA', 'aptoB', 'aptoC']
  },
  {
    id: 'p4',
    level: 4,
    label: 'P4',
    title: 'Piso 4 · Residencial',
    subtitle: 'Planta tipo con doble orientación solar',
    baseY: 13.02,
    topY: 15.82,
    heightLabel: '13.0 m – 15.8 m',
    status: 'Última Unidad',
    statusTone: 'limited',
    units: ['aptoB', 'aptoA', 'aptoC']
  },
  {
    id: 'p5',
    level: 5,
    label: 'P5',
    title: 'Piso 5 · Altura Media',
    subtitle: 'Excelente aislamiento acústico y vistas despejadas',
    baseY: 16.02,
    topY: 18.82,
    heightLabel: '16.0 m – 18.8 m',
    status: 'Disponible',
    statusTone: 'available',
    units: ['aptoA', 'aptoB', 'aptoC']
  },
  {
    id: 'p6',
    level: 6,
    label: 'P6',
    title: 'Piso 6 · Altura Media',
    subtitle: 'Apartamentos iluminados con terrazas perimetrales',
    baseY: 19.02,
    topY: 21.82,
    heightLabel: '19.0 m – 21.8 m',
    status: 'Disponible',
    statusTone: 'available',
    units: ['aptoC', 'aptoA', 'aptoB']
  },
  {
    id: 'p7',
    level: 7,
    label: 'P7',
    title: 'Piso 7 · Vista Panorámica',
    subtitle: 'Dominio visual sobre el horizonte urbano y parque',
    baseY: 22.02,
    topY: 24.82,
    heightLabel: '22.0 m – 24.8 m',
    status: '2 Disponibles',
    statusTone: 'available',
    units: ['aptoA', 'aptoB', 'aptoC']
  },
  {
    id: 'p8',
    level: 8,
    label: 'P8',
    title: 'Piso 8 · Vista Panorámica',
    subtitle: 'Acabados premium en roble europeo y piedra natural',
    baseY: 25.02,
    topY: 27.82,
    heightLabel: '25.0 m – 27.8 m',
    status: 'Última Unidad',
    statusTone: 'limited',
    units: ['aptoA', 'aptoC', 'aptoB']
  },
  {
    id: 'p9',
    level: 9,
    label: 'P9',
    title: 'Piso 9 · Nivel Alto',
    subtitle: 'Ventilación cruzada e iluminación de piso a techo',
    baseY: 28.02,
    topY: 30.82,
    heightLabel: '28.0 m – 30.8 m',
    status: 'Disponible',
    statusTone: 'available',
    units: ['aptoA', 'aptoB', 'aptoC']
  },
  {
    id: 'p10',
    level: 10,
    label: 'P10',
    title: 'Piso 10 · Sky Residences',
    subtitle: 'Antesala del penthouse con vistas privilegiadas',
    baseY: 31.02,
    topY: 33.82,
    heightLabel: '31.0 m – 33.8 m',
    status: 'Última Unidad',
    statusTone: 'limited',
    units: ['aptoA', 'aptoB']
  },
  {
    id: 'p11',
    level: 11,
    label: 'PH',
    title: 'Piso 11 · Penthouse',
    subtitle: 'Dos residencias exclusivas bajo la terraza coronación',
    baseY: 34.02,
    topY: 37.0,
    heightLabel: '34.0 m – 37.0 m',
    status: 'Preventa Exclusiva',
    statusTone: 'exclusive',
    units: ['penthouse']
  }
];

/** Formats USD price scaled realistically by floor height. */
export function getUnitPrice(floor, unitId) {
  const unit = TYPOLOGIES[unitId];
  if (!unit) return '';
  if (unit.priceLabel) return unit.priceLabel;
  const floorPremium = floor.level * 4800;
  const total = unit.priceBase + floorPremium;
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(total);
}

/** Finds the closest floor object given a world-space Y hit on the building. */
export function findFloorByY(y) {
  for (const floor of FLOORS) {
    if (y >= floor.baseY - 0.15 && y <= floor.topY + 0.25) {
      return floor;
    }
  }
  if (y > 37.0) return FLOORS[FLOORS.length - 1];
  return FLOORS[0];
}

/** Generates a crisp architectural SVG floorplan for the selected unit. */
export function renderBlueprintSVG(floor, unitId) {
  const unit = TYPOLOGIES[unitId] || TYPOLOGIES.aptoA;
  const toneColors = {
    living: 'rgba(200, 162, 122, 0.24)',
    kitchen: 'rgba(130, 178, 168, 0.22)',
    bed: 'rgba(148, 168, 198, 0.20)',
    bath: 'rgba(190, 196, 206, 0.16)',
    terrace: 'rgba(136, 176, 114, 0.24)',
    core: 'rgba(255, 255, 255, 0.10)'
  };

  const roomsMarkup = unit.rooms
    .map((r) => {
      const fill = toneColors[r.tone] || 'rgba(255,255,255,0.08)';
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const isVerticalStrip = r.w < 12 && r.h > 25;
      const fontSize = isVerticalStrip ? 2.7 : r.w < 20 ? 2.8 : 3.1;
      const transformAttr = isVerticalStrip ? `transform="rotate(-90 ${cx} ${cy})"` : '';
      return `
        <g class="bp-room">
          <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="1.2"
                fill="${fill}" stroke="rgba(232, 214, 192, 0.72)" stroke-width="0.6" />
          <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" ${transformAttr}
                fill="#f6efe6" font-size="${fontSize}" font-family="Plus Jakarta Sans, sans-serif" font-weight="600">
            ${r.label}
          </text>
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 100 96" class="blueprint-svg" role="img" aria-label="Plano arquitectónico ${unit.name}">
      <defs>
        <pattern id="bpGrid" width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M 8 0 L 0 0 0 8" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="0.35"/>
        </pattern>
      </defs>
      <rect x="0" y="0" width="100" height="96" fill="url(#bpGrid)" rx="4"/>
      <rect x="13" y="11" width="74" height="76" fill="none" stroke="rgba(200,162,122,0.45)" stroke-width="0.9" stroke-dasharray="2 1.2"/>
      ${roomsMarkup}
      <text x="50" y="92.5" text-anchor="middle" fill="rgba(232,214,192,0.75)" font-size="2.8" font-family="JetBrains Mono, monospace">
        ${floor.label} · ${unit.code} · ${unit.area} m² + ${unit.terrace} m² Balcón
      </text>
    </svg>
  `;
}
