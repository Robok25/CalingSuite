const JOINTS = {
  butt: { name: "A tope", weld: "Soldadura de ranura (a tope)", symbol: "groove", explain: "Las piezas quedan en el mismo plano y se unen por sus bordes. La preparación puede ser cuadrada, en V u otra; depende del espesor, acceso, proceso y penetración requerida." },
  tee: { name: "En T", weld: "Filete en la unión", symbol: "fillet", explain: "Una pieza llega aproximadamente a 90° contra la cara de otra. Un filete es una opción común cuando el borde y la cara tienen acceso." },
  lap: { name: "Traslapada", weld: "Filete en uno o ambos lados", symbol: "fillet", explain: "Las piezas se superponen. Soldar un lado o ambos cambia la resistencia y la distorsión; la carga y el acceso definen la solución." },
  corner: { name: "De esquina", weld: "Filete o ranura, según el detalle", symbol: "fillet", explain: "Dos piezas forman una esquina. Un filete exterior es habitual; si se necesita continuidad o penetración, se debe detallar una ranura." },
  edge: { name: "De borde", weld: "Borde: revisar uso antes de elegir", symbol: "edge", explain: "Se usa principalmente en bordes próximos de lámina. Por sí sola no es una recomendación para una unión estructural o de carga." }
};
const PART_LABELS = {
  "plate-plate": "Placa con placa",
  "plate-profile": "Placa con perfil",
  "profile-profile": "Perfil con perfil",
  "plate-hollow": "Placa con tubo o perfil hueco",
  "hollow-hollow": "Tubo con tubo / perfil hueco",
  "plate-bar": "Placa con barra redonda",
  unknown: "Tipo de pieza no identificado"
};
const MATERIAL_LABELS = { steel: "Acero al carbono", stainless: "Acero inoxidable", aluminum: "Aluminio", unknown: "No identificado" };
const LOADING_LABELS = { static: "Estática / ocasional", cyclic: "Repetitiva / vibración" };
const PENETRATION_LABELS = { full: "Completa", partial: "Parcial", unknown: "No definida" };
const CONTOUR_LABELS = { unspecified: "Sin especificar", flat: "Plano", convex: "Convexo", concave: "Cóncavo" };
const PROCESS_LABELS = { unspecified: "Sin especificar", smaw: "SMAW · electrodo revestido", gmaw: "GMAW · MIG/MAG", gtaw: "GTAW · TIG", fcaw: "FCAW · tubular" };

export function recommendWeld({ joint = "tee", thicknessMm = 3, partType = "plate-plate", penetration = "unknown", access = "both", loading = "static", material = "steel", sealed = false, sizeMm = "", lengthMm = "", pitchMm = "", contour = "unspecified", process = "unspecified" } = {}) {
  const rule = JOINTS[joint] || JOINTS.tee;
  const t = Number(thicknessMm);
  if (!Number.isFinite(t) || t <= 0 || t > 500) throw new Error("Indica un espesor mayor que 0 y menor o igual a 500 mm.");
  let type = rule.weld, symbol = rule.symbol;
  const notes = [rule.explain];
  const side = joint === "butt" ? (access === "both" ? "both" : "arrow") : (access === "one" ? "arrow" : "both");
  if (joint === "butt") {
    type = penetration === "full" ? "Ranura a tope con penetración completa especificada" : penetration === "partial" ? "Ranura a tope con penetración parcial especificada" : (t <= 6 ? "Ranura a tope; preparar y definir penetración" : "Ranura a tope; definir preparación y penetración");
    symbol = t <= 6 ? "square" : (access === "both" ? "double-v" : "v");
    notes.push("La penetración completa no se infiere por espesor: debe indicarse en el plano y sustentarse con preparación, procedimiento calificado y acceso a raíz.");
    if (access === "one" && penetration === "full") notes.push("Con acceso por un solo lado, la penetración completa requiere un detalle de raíz compatible, respaldo o saneado posterior, y procedimiento validado.");
  }
  if (joint === "corner" && sealed) {
    type = "Unión de esquina sellada: filete o ranura continua, detalle por definir";
    notes.push("La hermeticidad depende de continuidad, defectos admisibles, prueba y servicio; este asistente no certifica una unión a presión.");
  }
  if (joint === "edge") notes.push("Para transmitir carga, considera rediseñar como traslape, T, esquina o tope y verificar la unión.");
  if (partType === "plate-hollow" || partType === "hollow-hollow") notes.push("En tubo o perfil hueco, usa el espesor de pared. Verifica acceso a la raíz y riesgo de perforación o deformación.");
  if (partType === "plate-profile" || partType === "profile-profile") notes.push("En perfiles, ubica el cordón respecto al alma, patines y radios; el croquis no determina por sí solo qué caras soldar.");
  if (loading === "cyclic") notes.push("Carga cíclica: requiere verificación de fatiga, detalle, calidad e inspección; esta sugerencia geométrica no dimensiona la unión.");
  if (material === "aluminum") notes.push("Aluminio: confirmar aleación y temple, consumible compatible, aporte de calor y procedimiento; no usar automáticamente el electrodo de acero del cálculo existente.");
  if (material === "stainless") notes.push("Acero inoxidable: confirmar grado, consumible y procedimiento para conservar la resistencia a la corrosión requerida.");
  if (material === "unknown") notes.push("Material sin identificar: detener selección de consumible hasta confirmar material y compatibilidad.");
  if (t > 6 && joint !== "butt") notes.push("Con espesor mayor a 6 mm, revisar acceso, tamaño mínimo/máximo, distorsión y capacidad antes de especificar el filete.");
  const optionalPositive = (value, label) => {
    if (value === "" || value === null || value === undefined) return null;
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 0) throw new Error(label + " debe ser mayor que cero o dejarse vacío.");
    return number;
  };
  const size = optionalPositive(sizeMm, "El tamaño");
  const length = optionalPositive(lengthMm, "La longitud");
  const pitch = optionalPositive(pitchMm, "El paso");
  if (pitch !== null && length === null) throw new Error("Indica la longitud del cordón para poder mostrar el paso.");
  if (pitch !== null && pitch < length) throw new Error("El paso entre centros no puede ser menor que la longitud indicada.");
  const symbol = { fillet: "Filete", groove: "Ranura", square: "Ranura cuadrada", v: "Ranura en V", "double-v": "Ranura en doble V", edge: "Borde" }[symbol];
  const status = loading === "cyclic" || material === "unknown" || joint === "edge" || (penetration === "unknown" && joint === "butt") ? "ORIENTACIÓN PRELIMINAR · REVISAR DETALLE" : "PROPUESTA GEOMÉTRICA PRELIMINAR";
  return {
    joint: rule.name, type, symbolName: symbol, symbol: Object.keys({ fillet: 1, groove: 1, square: 1, v: 1, "double-v": 1, edge: 1 }).find(key => ({ fillet: "Filete", groove: "Ranura", square: "Ranura cuadrada", v: "Ranura en V", "double-v": "Ranura en doble V", edge: "Borde" }[key]) === symbol),
    side, notes, partLabel: PART_LABELS[partType] || PART_LABELS.unknown, materialLabel: MATERIAL_LABELS[material] || MATERIAL_LABELS.unknown,
    loadingLabel: LOADING_LABELS[loading] || "No especificada", accessLabel: access === "one" ? "Un lado (flecha)" : "Ambos lados",
    penetrationLabel: PENETRATION_LABELS[penetration] || PENETRATION_LABELS.unknown, thicknessMm: t, sealed: Boolean(sealed),
    sizeMm: size, lengthMm: length, pitchMm: pitch, contourLabel: CONTOUR_LABELS[contour] || CONTOUR_LABELS.unspecified,
    processLabel: PROCESS_LABELS[process] || PROCESS_LABELS.unspecified, status
  };
}
