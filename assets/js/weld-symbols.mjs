const JOINTS = {
  butt: { name: "A tope", weld: "Soldadura de ranura (a tope)", symbol: "groove", explain: "Las piezas quedan en el mismo plano y se unen por sus bordes. La preparación puede ser cuadrada, en V u otra; depende del espesor, acceso, proceso y penetración requerida." },
  tee: { name: "En T", weld: "Filete en la unión", symbol: "fillet", explain: "Una pieza llega aproximadamente a 90° contra la cara de otra. Un filete es una opción común cuando el borde y la cara tienen acceso." },
  lap: { name: "Traslapada", weld: "Filete en uno o ambos lados", symbol: "fillet", explain: "Las piezas se superponen. Soldar un lado o ambos cambia la resistencia y la distorsión; la carga y el acceso definen la solución." },
  corner: { name: "De esquina", weld: "Filete o ranura, según el detalle", symbol: "fillet", explain: "Dos piezas forman una esquina. Un filete exterior es habitual; si se necesita continuidad o penetración, se debe detallar una ranura." },
  edge: { name: "De borde", weld: "Borde: revisar uso antes de elegir", symbol: "edge", explain: "Se usa principalmente en bordes próximos de lámina. Por sí sola no es una recomendación para una unión estructural o de carga." }
};

export function recommendWeld({ joint = "tee", thicknessMm = 3, penetration = "unknown", access = "both", loading = "static", material = "steel", sealed = false } = {}) {
  const rule = JOINTS[joint] || JOINTS.tee;
  const t = Number(thicknessMm);
  if (!Number.isFinite(t) || t <= 0 || t > 500) throw new Error("Indica un espesor mayor que 0 y menor o igual a 500 mm.");
  let type = rule.weld, symbol = rule.symbol;
  let notes = [rule.explain];
  let side = access === "one" ? "arrow" : "both";
  if (joint === "butt") {
    type = penetration === "full" ? "Ranura a tope con penetración completa especificada" : penetration === "partial" ? "Ranura a tope con penetración parcial especificada" : (t <= 6 ? "Ranura a tope; preparar y definir penetración" : "Ranura a tope; definir preparación y penetración");
    symbol = t <= 6 ? "square" : (access === "both" ? "double-v" : "v");
    side = access === "both" ? "both" : "arrow";
    notes.push("La penetración completa no se infiere por espesor: debe indicarse en el plano y sustentarse con preparación, procedimiento calificado y acceso a raíz.");
  }
  if (joint === "corner" && sealed) {
    type = "Unión de esquina sellada: filete o ranura continua, detalle por definir";
    notes.push("La hermeticidad depende de continuidad, defectos admisibles, prueba y servicio; este asistente no certifica una unión a presión.");
  }
  if (joint === "edge") notes.push("Para transmitir carga, considera rediseñar como traslape, T, esquina o tope y verificar la unión.");
  if (loading === "cyclic") notes.push("Carga cíclica: requiere verificación de fatiga, detalle, calidad e inspección; esta sugerencia geométrica no dimensiona la unión.");
  if (material === "aluminum") notes.push("Aluminio: confirmar aleación y temple, consumible compatible, aporte de calor y procedimiento; no usar automáticamente el electrodo de acero del cálculo existente.");
  if (material === "unknown") notes.push("Material sin identificar: detener selección de consumible hasta confirmar material y compatibilidad.");
  if (t > 6 && joint !== "butt") notes.push("Con espesor mayor a 6 mm, revisar acceso, tamaño mínimo/máximo, distorsión y capacidad antes de especificar el filete.");
  const symbolName = { fillet: "Filete", groove: "Ranura", square: "Ranura cuadrada", v: "Ranura en V", "double-v": "Ranura en doble V", edge: "Borde" }[symbol];
  return { joint: rule.name, type, symbol, symbolName, side, notes, status: loading === "cyclic" || material === "unknown" || joint === "edge" || penetration === "unknown" && joint === "butt" ? "ORIENTACIÓN PRELIMINAR · REVISAR DETALLE" : "PROPUESTA GEOMÉTRICA PRELIMINAR" };
}
