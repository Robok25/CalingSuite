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

function symbolSvg(result) {
  const below = result.side === "arrow" || result.side === "both";
  const above = result.side === "both";
  const line = '<path d="M28 55 H375" stroke="#dbe6ec" stroke-width="2"/><path d="M28 55 L8 80" stroke="#dbe6ec" stroke-width="2"/><path d="M8 80 L18 75 L14 69 Z" fill="#dbe6ec"/>';
  const shapes = (y) => {
    if (result.symbol === "fillet") return '<path d="M180 '+y+' v-20 h25 z" fill="none" stroke="#ff9a5c" stroke-width="3"/>';
    if (result.symbol === "v") return '<path d="M180 '+(y-18)+' l14 18 14 -18" fill="none" stroke="#ff9a5c" stroke-width="3"/>';
    if (result.symbol === "double-v") return '<path d="M180 '+(y-18)+' l14 18 14 -18 M180 '+(y+18)+' l14 -18 14 18" fill="none" stroke="#ff9a5c" stroke-width="3"/>';
    if (result.symbol === "square") return '<path d="M184 '+(y-18)+' v18 h20 v-18" fill="none" stroke="#ff9a5c" stroke-width="3"/>';
    return '<path d="M185 '+(y-18)+' v18 h20" fill="none" stroke="#ff9a5c" stroke-width="3"/>';
  };
  return '<svg viewBox="0 0 400 108" role="img" aria-label="Representación esquemática: '+result.symbolName+', '+(result.side === "both" ? "ambos lados" : "lado de la flecha")+'" style="display:block;width:100%;max-width:520px;height:auto">'+line+(above?shapes(36):"")+(below?shapes(74):"")+'<text x="235" y="91" fill="#aebdca" font-size="11">SÍMBOLO ESQUEMÁTICO · '+result.symbolName.toUpperCase()+'</text></svg>';
}

export function mountWeldSymbolAssistant(root) {
  if (!root || root.querySelector("#wdSymbolAssistant")) return;
  const panel = document.createElement("section");
  panel.className = "panel wd-symbol-assistant";
  panel.id = "wdSymbolAssistant";
  panel.innerHTML = '<div class="section-head"><h2>Asistente de unión y simbología</h2><small>ORIENTACIÓN GUIADA</small></div><p class="hint">Describe la forma de las piezas y el servicio. La app propone una familia de soldadura y un símbolo esquemático; no determina por sí sola el tamaño resistente ni reemplaza el plano/WPS.</p><div class="field-grid bearing-fields"><label>¿Cómo se encuentran las piezas? <span>GEOMETRÍA DE LA UNIÓN</span><select id="wsaJoint"><option value="tee">Una placa contra otra · en T</option><option value="lap">Placas traslapadas</option><option value="butt">Bordes enfrentados · a tope</option><option value="corner">Forman una esquina</option><option value="edge">Bordes paralelos · de borde</option></select></label><label>Espesor de la pieza más delgada <span>mm</span><input id="wsaThickness" type="number" min="0.1" max="500" step="0.1" value="3"></label><label>Acceso para soldar <span>PREPARACIÓN / RAÍZ</span><select id="wsaAccess"><option value="both">Ambos lados</option><option value="one">Solo un lado</option></select></label><label>Penetración necesaria (solo a tope) <span>SI NO SABES, DEJA “NO DEFINIDA”</span><select id="wsaPenetration"><option value="unknown">No definida</option><option value="partial">Parcial</option><option value="full">Completa</option></select></label><label>Tipo de carga <span>SERVICIO</span><select id="wsaLoading"><option value="static">Estática / ocasional</option><option value="cyclic">Repetitiva / vibración</option></select></label><label>Material principal <span>CONFIRMAR ALEACIÓN / GRADO</span><select id="wsaMaterial"><option value="steel">Acero al carbono (referencia)</option><option value="stainless">Acero inoxidable</option><option value="aluminum">Aluminio</option><option value="unknown">No identificado</option></select></label><label class="wsa-check"><input id="wsaSealed" type="checkbox"> Debe impedir fugas (servicio sellado)</label></div><div class="wsa-result" id="wsaResult" aria-live="polite"></div><p class="hint">La simbología se presenta como guía basada en AWS A2.4:2020. El croquis no sustituye un símbolo de plano completo: faltan tamaño calculado, longitud, paso, contorno, acabado, proceso y requisitos de inspección.</p>';
  const anchor = root.querySelector(".mechanical-banner") || root.querySelector(".shaft-head");
  if (anchor) anchor.insertAdjacentElement("afterend", panel); else root.prepend(panel);
  const $ = (id) => panel.querySelector("#"+id);
  const render = () => {
    try {
      const r = recommendWeld({ joint: $("wsaJoint").value, thicknessMm: $("wsaThickness").value, penetration: $("wsaPenetration").value, access: $("wsaAccess").value, loading: $("wsaLoading").value, material: $("wsaMaterial").value, sealed: $("wsaSealed").checked });
      $("wsaResult").innerHTML = '<div class="wsa-summary"><b>'+r.status+'</b><h3>'+r.type+'</h3><p>Unión: '+r.joint+' · símbolo de '+r.symbolName+' · '+(r.side === "both" ? "ambos lados" : "lado de la flecha")+'</p>'+symbolSvg(r)+'</div><ul class="wsa-notes">'+r.notes.map(n=>"<li>"+n+"</li>").join("")+'</ul>';
    } catch (error) { $("wsaResult").innerHTML = '<p class="chain-error" role="alert">'+error.message+'</p>'; }
  };
  panel.addEventListener("input", render); panel.addEventListener("change", render); render();
}

const observer = new MutationObserver(() => {
  const root = document.getElementById("content");
  if (root?.querySelector('.view-title')?.textContent.trim() === "Uniones soldadas") mountWeldSymbolAssistant(root);
});
observer.observe(document.documentElement, { childList: true, subtree: true });
observer.takeRecords();
const current = document.getElementById("content");
if (current?.querySelector('.view-title')?.textContent.trim() === "Uniones soldadas") mountWeldSymbolAssistant(current);
