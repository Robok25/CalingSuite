import { recommendWeld } from "./weld-symbols.mjs";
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
  panel.style.cssText = "margin:14px 0;overflow:hidden";
  panel.innerHTML = '<style>#wdSymbolAssistant .wsa-result{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin-top:14px}#wdSymbolAssistant .wsa-summary{padding:13px;border:1px solid #725238;border-left:3px solid #f07832;border-radius:9px;background:#20282b}#wdSymbolAssistant .wsa-summary>b{font-size:10px;letter-spacing:.06em;color:#ffbd7e}#wdSymbolAssistant .wsa-summary h3{margin:7px 0;color:#f1f5f7;font-size:16px}#wdSymbolAssistant .wsa-summary p{font-size:11px;color:#c5d1d9}#wdSymbolAssistant .wsa-notes{margin:0;padding:0 0 0 20px;color:#c5d1d9;font-size:11px;line-height:1.6}#wdSymbolAssistant .wsa-check{display:flex;grid-column:1/-1;align-items:center;gap:8px}#wdSymbolAssistant .wsa-check input{width:auto}#wdSymbolAssistant select,#wdSymbolAssistant input[type=number]{box-sizing:border-box;width:100%;min-width:0}</style><div class="section-head"><h2>Asistente de unión y simbología</h2><small>ORIENTACIÓN GUIADA</small></div><p class="hint">Describe la forma de las piezas y el servicio. La app propone una familia de soldadura y un símbolo esquemático; no determina por sí sola el tamaño resistente ni reemplaza el plano/WPS.</p><div class="field-grid bearing-fields"><label>¿Cómo se encuentran las piezas? <span>GEOMETRÍA DE LA UNIÓN</span><select id="wsaJoint"><option value="tee">Una placa contra otra · en T</option><option value="lap">Placas traslapadas</option><option value="butt">Bordes enfrentados · a tope</option><option value="corner">Forman una esquina</option><option value="edge">Bordes paralelos · de borde</option></select></label><label>Espesor de la pieza más delgada <span>mm</span><input id="wsaThickness" type="number" min="0.1" max="500" step="0.1" value="3"></label><label>Acceso para soldar <span>PREPARACIÓN / RAÍZ</span><select id="wsaAccess"><option value="both">Ambos lados</option><option value="one">Solo un lado</option></select></label><label>Penetración necesaria (solo a tope) <span>SI NO SABES, DEJA “NO DEFINIDA”</span><select id="wsaPenetration"><option value="unknown">No definida</option><option value="partial">Parcial</option><option value="full">Completa</option></select></label><label>Tipo de carga <span>SERVICIO</span><select id="wsaLoading"><option value="static">Estática / ocasional</option><option value="cyclic">Repetitiva / vibración</option></select></label><label>Material principal <span>CONFIRMAR ALEACIÓN / GRADO</span><select id="wsaMaterial"><option value="steel">Acero al carbono (referencia)</option><option value="stainless">Acero inoxidable</option><option value="aluminum">Aluminio</option><option value="unknown">No identificado</option></select></label><label class="wsa-check"><input id="wsaSealed" type="checkbox"> Debe impedir fugas (servicio sellado)</label></div><div class="wsa-result" id="wsaResult" aria-live="polite"></div><p class="hint">La simbología se presenta como guía basada en AWS A2.4:2020. El croquis no sustituye un símbolo de plano completo: faltan tamaño calculado, longitud, paso, contorno, acabado, proceso y requisitos de inspección.</p>';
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

if (typeof MutationObserver !== "undefined") {
const observer = new MutationObserver(() => {
  const root = document.getElementById("content");
  if (root?.querySelector('.view-title')?.textContent.trim() === "Uniones soldadas") mountWeldSymbolAssistant(root);
});
observer.observe(document.documentElement, { childList: true, subtree: true });
observer.takeRecords();
const current = document.getElementById("content");
if (current?.querySelector('.view-title')?.textContent.trim() === "Uniones soldadas") mountWeldSymbolAssistant(current);
}
