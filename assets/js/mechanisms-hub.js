import {mountMechanisms} from "./mechanisms.js";
import {mountFourBar} from "./fourbar.js";
export function mountMechanismsHub(root,notify=()=>{}){
 root.innerHTML='<div class="eyebrow">INGENIERÍA MECÁNICA / BIBLIOTECA DE MECANISMOS</div><div class="unit-toolbar" style="margin-bottom:18px"><span>Tipo de mecanismo</span><div class="unit-switch" role="group" aria-label="Seleccionar mecanismo"><button type="button" class="unit-option active" id="mechSlider">Biela-manivela</button><button type="button" class="unit-option" id="mechFourBar">Cuatro barras</button></div><small>Las dos calculadoras comparten criterios de unidades, documentación y resultados desactualizados.</small></div><div id="mechWorkspace"></div>';
 const workspace=root.querySelector("#mechWorkspace"),slider=root.querySelector("#mechSlider"),fourbar=root.querySelector("#mechFourBar");
 function activate(type){
  slider.classList.toggle("active",type==="slider");
  fourbar.classList.toggle("active",type==="fourbar");
  slider.setAttribute("aria-pressed",String(type==="slider"));
  fourbar.setAttribute("aria-pressed",String(type==="fourbar"));
  if(type==="slider")mountMechanisms(workspace,notify);else mountFourBar(workspace,notify);
 }
 slider.addEventListener("click",()=>activate("slider"));
 fourbar.addEventListener("click",()=>activate("fourbar"));
 activate("slider");
}
