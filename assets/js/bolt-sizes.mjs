// Única fuente de medidas comerciales básicas de rosca métrica para
// Tornillo individual y Unión atornillada. Área As en mm².
export const metricBoltSizes=Object.freeze([
 ["M3",5.03],["M4",8.78],["M5",14.2],["M6",20.1],
 ["M8",36.6],["M10",58],["M12",84.3],["M14",115],
 ["M16",157],["M18",192],["M20",245],["M22",303],
 ["M24",353],["M27",459],["M30",561],["M33",694],["M36",817]
].map(([size,areaMm2])=>Object.freeze([size,areaMm2])));
