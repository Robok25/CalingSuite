import { recommendWeld } from "./weld-symbols.mjs";

function symbolSvg(result) {
  const line = '<path d="M28 55 H340" stroke="#dbe6ec" stroke-width="2"/><path d="M28 55 L8 80" stroke="#dbe6ec" stroke-width="2"/><path d="M8 80 L18 75 L14 69 Z" fill="#dbe6ec"/>';
  const shapes = above => {
    const dir = above ? -1 : 1;
    if (result.symbol === "fillet") return '<path d="M180 55 v'+(dir*20)+' h25 z" fill="none" stroke="#ff9a5c" stroke-width="3"/>';
    if (result.symbol === "v" || result.symbol === "double-v") return '<path d="M180 55 l14 '+(dir*18)+' 14 '+(-dir*18)+'" fill="none" stroke="#ff9a5c" stroke-width="3"/>';
    if (result.symbol === "square") return '<path d="M184 55 v'+(dir*18)+' h20 v'+(-dir*18)+'" fill="none" stroke="#ff9a5c" stroke-width="3"/>';
    return '<path d="M185 55 v'+(dir*18)+' h20" fill="none" stroke="#ff9a5c" stroke-width="3"/>';
  };
  const above = result.side === "both";
  const below = result.side === "arrow" || result.side === "both";
  const sizeTop = above && result.sizeMm !== null ? '<text x="145" y="38" fill="#e5edf2" font-size="11">'+result.sizeMm+' mm</text>' : "";
  const sizeBottom = below && result.sizeMm !== null ? '<text x="145" y="78" fill="#e5edf2" font-size="11">'+result.sizeMm+' mm</text>' : "";
  const lengthPitch = result.lengthMm === null ? "" : '<text x="214" y="51" fill="#e5edf2" font-size="11">L='+result.lengthMm+(result.pitchMm === null ? "" : ' · p='+result.pitchMm)+' mm</text>';
  const tail = result.processShort === "—" ? "" : '<path d="M340 55 L355 42 L370 55" fill="none" stroke="#dbe6ec" stroke-width="2"/><text x="365" y="38" fill="#aebdca" font-size="10">'+result.processShort+'</text>';
  return '<svg viewBox="0 0 400 108" role="img" aria-label="Símbolo '+result.symbolName+'; '+result.sideLabel+'; '+(result.sizeMm === null ? "tamaño sin definir" : "tamaño "+result.sizeMm+" mm")+'" style="display:block;width:100%;max-width:520px;height:auto">'+line+(above?shapes(true):"")+(below?shapes(false):"")+sizeTop+sizeBottom+lengthPitch+tail+'<text x="235" y="91" fill="#aebdca" font-size="11">SÍMBOLO ESQUEMÁTICO · '+result.symbolName.toUpperCase()+'</text></svg>';
}

function formatNumber(value) {
  if (value === null || value === undefined || value === "") return "Sin especificar";
  return Number(value).toLocaleString("es-MX", { maximumFractionDigits: 4 });
}

export function mountWeldSymbolAssistant(root) {
  if (!root || root.querySelector("#wdSymbolAssistant")) return;
  const panel = document.createElement("section");
  panel.className = "panel wd-symbol-assistant";
  panel.id = "wdSymbolAssistant";
  panel.style.cssText = "margin:14px 0;overflow:hidden";
  panel.innerHTML = '<style>#wdSymbolAssistant .wsa-result{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin-top:14px}#wdSymbolAssistant .wsa-summary{padding:13px;border:1px solid #725238;border-left:3px solid #f07832;border-radius:9px;background:#20282b}#wdSymbolAssistant .wsa-summary>b{font-size:10px;letter-spacing:.06em;color:#ffbd7e}#wdSymbolAssistant .wsa-summary h3{margin:7px 0;color:#f1f5f7;font-size:16px}#wdSymbolAssistant .wsa-summary p{font-size:11px;color:#c5d1d9}#wdSymbolAssistant .wsa-spec{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,175px),1fr));gap:7px;margin-top:12px}#wdSymbolAssistant .wsa-spec>div{min-width:0;padding:8px 10px;background:#15232d;border:1px solid #304654;border-radius:7px;overflow-wrap:anywhere}#wdSymbolAssistant .wsa-spec span{display:block;color:#9fb0bd;font-size:9px;margin-bottom:3px}#wdSymbolAssistant .wsa-spec b{font-size:11px;color:#edf2f5}#wdSymbolAssistant .wsa-notes{margin:0;padding:0 0 0 20px;color:#c5d1d9;font-size:11px;line-height:1.6}#wdSymbolAssistant .wsa-check{display:flex;grid-column:1/-1;align-items:center;gap:8px}#wdSymbolAssistant .wsa-check input{width:auto}#wdSymbolAssistant select,#wdSymbolAssistant input[type=number]{box-sizing:border-box;width:100%;min-width:0}</style><div class="section-head"><h2>Asistente de unión y simbología</h2><small>ORIENTACIÓN GUIADA</small></div><p class="hint">Primero indica qué piezas vas a unir. Al cambiar cualquier dato se actualizan la recomendación, las anotaciones y la vista del símbolo.</p><div class="field-grid bearing-fields"><label>Tipo de piezas <span>FORMA DE LOS COMPONENTES</span><select id="wsaParts"><option value="plate-plate">Placa con placa</option><option value="plate-profile">Placa con perfil</option><option value="profile-profile">Perfil con perfil</option><option value="plate-hollow">Placa con tubo o perfil hueco</option><option value="hollow-hollow">Tubo con tubo / perfil hueco</option><option value="plate-bar">Placa con barra redonda</option><option value="unknown">No lo sé</option></select></label><label>¿Cómo se encuentran las piezas? <span>GEOMETRÍA DE LA UNIÓN</span><select id="wsaJoint"><option value="tee">Una pieza contra otra · en T</option><option value="lap">Placas traslapadas</option><option value="butt">Bordes enfrentados · a tope</option><option value="corner">Forman una esquina</option><option value="edge">Bordes paralelos · de borde</option></select></label><label>Espesor de la parte más delgada <span>mm · EN TUBO, ESPESOR DE PARED</span><input id="wsaThickness" type="number" min="0.1" max="500" step="any" value="3"></label><label>Acceso para soldar <span>RAÍZ / LADO DE TRABAJO</span><select id="wsaAccess"><option value="both">Ambos lados</option><option value="one">Solo un lado</option></select></label><label>Penetración necesaria (solo a tope) <span>SI NO SABES, DEJA “NO DEFINIDA”</span><select id="wsaPenetration"><option value="unknown">No definida</option><option value="partial">Parcial</option><option value="full">Completa</option></select></label><label>Tipo de carga <span>SERVICIO</span><select id="wsaLoading"><option value="static">Estática / ocasional</option><option value="cyclic">Repetitiva / vibración</option></select></label><label>Material base <span>CONFIRMAR GRADO / ALEACIÓN</span><select id="wsaMaterial"><option value="steel">Acero al carbono</option><option value="stainless">Acero inoxidable</option><option value="aluminum">Aluminio</option><option value="unknown">No identificado</option></select></label><label>Tamaño del cordón (cateto o ranura) <span>mm · OPCIONAL / POR DEFINIR</span><input id="wsaSize" type="number" min="0.1" step="any" placeholder="Sin definir"></label><label>Longitud de cada cordón <span>mm · OPCIONAL</span><input id="wsaLength" type="number" min="0.1" step="any" placeholder="Sin definir"></label><label>Paso entre cordones intermitentes <span>mm · OPCIONAL</span><input id="wsaPitch" type="number" min="0.1" step="any" placeholder="Sin definir"></label><label>Contorno final <span>SI APLICA</span><select id="wsaContour"><option value="unspecified">Sin especificar</option><option value="flat">Plano</option><option value="convex">Convexo</option><option value="concave">Cóncavo</option></select></label><label>Proceso (si ya se conoce) <span>OPCIONAL</span><select id="wsaProcess"><option value="unspecified">Sin especificar</option><option value="smaw">SMAW · electrodo revestido</option><option value="gmaw">GMAW · MIG/MAG</option><option value="gtaw">GTAW · TIG</option><option value="fcaw">FCAW · tubular</option></select></label><label class="wsa-check"><input id="wsaSealed" type="checkbox"> Debe impedir fugas (servicio sellado)</label></div><div class="wsa-result" id="wsaResult" aria-live="polite"></div><p class="hint">La simbología es una guía basada en AWS A2.4:2020. Las dimensiones opcionales se dibujan tal como se capturan; el asistente no verifica si el tamaño resiste la carga. Un símbolo completo puede requerir más datos de proceso, preparación, respaldo, acabado e inspección.</p>';
  const $ = id => panel.querySelector("#"+id);
  const render = () => {
    try {
      const r = recommendWeld({ joint: $("wsaJoint").value, thicknessMm: $("wsaThickness").value, partType: $("wsaParts").value, penetration: $("wsaPenetration").value, access: $("wsaAccess").value, loading: $("wsaLoading").value, material: $("wsaMaterial").value, sealed: $("wsaSealed").checked, sizeMm: $("wsaSize").value, lengthMm: $("wsaLength").value, pitchMm: $("wsaPitch").value, contour: $("wsaContour").value, process: $("wsaProcess").value });
      const size = r.sizeMm === null ? "Sin definir" : formatNumber(r.sizeMm)+" mm";
      const length = r.lengthMm === null ? "Sin definir" : formatNumber(r.lengthMm)+" mm";
      const pitch = r.pitchMm === null ? "No intermitente / sin definir" : formatNumber(r.pitchMm)+" mm";
      const specs = [["Piezas",r.partLabel],["Geometría",r.joint],["Tipo sugerido",r.type],["Lado",r.accessLabel],["Tamaño",size],["Longitud",length],["Paso",pitch],["Material",r.materialLabel],["Espesor",formatNumber(r.thicknessMm)+" mm"],["Carga",r.loadingLabel],["Penetración",r.penetrationLabel],["Contorno",r.contourLabel],["Proceso",r.processLabel],["Sellado",r.sealed?"Sí":"No"]];
      $("wsaResult").innerHTML = '<div class="wsa-summary"><b>'+r.status+'</b><h3>'+r.type+'</h3>'+symbolSvg({...r,sideLabel:r.accessLabel,processShort:r.processLabel==="Sin especificar"?"—":r.processLabel.split(" · ")[0]})+'<div class="wsa-spec">'+specs.map(([name,value])=>'<div><span>'+name+'</span><b>'+value+'</b></div>').join("")+'</div></div><ul class="wsa-notes">'+r.notes.map(note=>"<li>"+note+"</li>").join("")+'</ul>';
    } catch (error) { $("wsaResult").innerHTML = '<p class="chain-error" role="alert">'+error.message+'</p>'; }
  };
  panel.addEventListener("input", render);
  panel.addEventListener("change", render);
  render();
}

if (typeof MutationObserver !== "undefined") {
  const observer = new MutationObserver(() => {
    const root = document.getElementById("content");
    if (root?.querySelector(".view-title")?.textContent.trim() === "Uniones soldadas") mountWeldSymbolAssistant(root);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  const current = document.getElementById("content");
  if (current?.querySelector(".view-title")?.textContent.trim() === "Uniones soldadas") mountWeldSymbolAssistant(current);
}
