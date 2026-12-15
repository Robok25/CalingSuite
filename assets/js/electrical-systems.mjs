// CalingSuite electrical core E02–E06. Preliminary engineering screens, not installation approvals.
// Every external rating is user supplied and every unsupported safety check remains NO EVALUABLE.
const n=(v,key,zero=false)=>{if(v===null||v===undefined||v==="")throw Error(key+" es obligatorio.");const x=Number(v);if(!Number.isFinite(x)||(zero?x<0:x<=0))throw Error(key+" debe ser "+(zero?"no negativo":"positivo")+".");return x};
const opt=(v,key)=>v==null||v===""?null:n(v,key,true);
const eq=(v,a)=>a.includes(v);
const fail=(v)=>v===false;
const status=(checks)=>Object.values(checks).some(fail)?"NO CUMPLE · VERIFICACIÓN PARCIAL":"VERIFICACIÓN PARCIAL · CRITERIOS INGRESADOS";
let transfer={};
const copy=x=>x==null?null:JSON.parse(JSON.stringify(x));
export function publishElectrical(id,r){
 if(!r?.checks||!r?.input)throw Error("Calcula un módulo válido antes de transferir.");
 transfer[id]=copy({source:id,...r.handoff});return copy(transfer[id]);
}
export function importedElectrical(id){return copy(transfer[id]??null);}

export function calculateElectricalCable(d){
 const phase=d.phase||"three";if(!eq(phase,["single","three","dc"]))throw Error("Sistema eléctrico inválido.");
 const material=d.material||"Cu";if(!eq(material,["Cu","Al"]))throw Error("Material no válido.");
 const loadA=n(d.loadA,"Corriente de carga"),voltageV=n(d.voltageV,"Tensión de servicio"),lengthM=n(d.lengthM,"Longitud de ida"),areaMm2=n(d.areaMm2,"Sección conductora");
 const rho20=material==="Cu"?.017241:.028264; // Ω·mm²/m a 20 °C, valores de referencia orientativos.
 const tempC=n(d.conductorTempC??70,"Temperatura del conductor",true);
 if(tempC>150)throw Error("Temperatura fuera del modelo de resistividad.");
 const alpha=material==="Cu"?.00393:.00403;
 const rPerM=rho20*(1+alpha*(tempC-20))/areaMm2;
 if(rPerM<=0)throw Error("La temperatura genera resistividad no física.");
 const cosPhi=phase==="dc"?1:n(d.powerFactor??.85,"Factor de potencia");
 if(cosPhi>1)throw Error("Factor de potencia debe ser como máximo 1.");
 const xOhmKm=phase==="dc"?0:opt(d.reactanceOhmKm,"Reactancia");
 const factor=phase==="three"?Math.sqrt(3):2;
 const resistanceV=factor*loadA*lengthM*rPerM*cosPhi;
 const reactanceV=xOhmKm===null?null:factor*loadA*lengthM*(xOhmKm/1000)*Math.sqrt(Math.max(0,1-cosPhi*cosPhi));
 const dropV=reactanceV===null?null:resistanceV+reactanceV;
 const dropPct=dropV===null?null:dropV/voltageV*100;
 const resistiveOnlyPct=resistanceV/voltageV*100;
 const maxDropPct=n(d.maxDropPct??3,"Límite de caída",true);
 const correctedBase=opt(d.tableAmpacityA,"Ampacidad tabulada");
 const tempFactor=n(d.tempCorrection??1,"Factor temperatura");
 const grouping=n(d.groupingCorrection??1,"Factor agrupamiento");
 const terminalLimitA=opt(d.terminalLimitA,"Límite térmico terminal");
 if(tempFactor>1.5||grouping>1.5)throw Error("Factores de corrección fuera de rango preliminar.");
 const correctedAmpacityA=correctedBase===null?null:correctedBase*tempFactor*grouping;
 const effectiveAmpacityA=correctedAmpacityA===null?null:Math.min(correctedAmpacityA,terminalLimitA??Infinity);
 const ampacityPass=effectiveAmpacityA===null||terminalLimitA===null?null:effectiveAmpacityA>=loadA;
 const voltageDropPass=dropPct===null?null:dropPct<=maxDropPct;
 const notes=[
  "La longitud indicada es DE IDA; el coeficiente 2 monofásico/DC incluye regreso y √3 trifásico representa un sistema equilibrado.",
  "La resistencia se corrige por temperatura estimada. No se conocen las temperaturas reales de operación ni se incluyen armónicos, contactos o transitorios.",
  ...(phase!=="dc"&&xOhmKm===null?["Falta reactancia por km: la caída de tensión AC completa NO EVALUABLE; solo se informa la parte resistiva."]:[]),
  ...(phase!=="dc"&&xOhmKm!==null?["La reactancia ingresada se utiliza como dato aportado para estimar la caída AC completa; confirma que corresponde a la instalación."]:[]),
  ...(correctedBase===null?["Sin ampacidad tabulada aplicable, la comprobación de capacidad de conducción queda NO EVALUABLE."]:[]),
  ...(correctedBase!==null&&terminalLimitA===null?["Falta el límite térmico de terminal documentado: la verificación de ampacidad queda NO EVALUABLE."]:[]),
  ...(correctedBase!==null&&terminalLimitA!==null?["La ampacidad efectiva combina la ampacidad tabulada, los factores aportados y el límite de terminal. Es una comparación preliminar, no una certificación."]:[]),
  "E02 no verifica sección mínima reglamentaria, conductor de protección, capacidad de cortocircuito, aislamiento o seguridad de instalación."
 ];
 return {input:{phase,material,loadA,voltageV,lengthM,areaMm2,conductorTempC:tempC,powerFactor:cosPhi,reactanceOhmKm:xOhmKm,maxDropPct,tableAmpacityA:correctedBase,tempCorrection:tempFactor,groupingCorrection:grouping,terminalLimitA},metrics:{resistivityOhmMm2M:rPerM*areaMm2,resistanceOhmPerM:rPerM,resistiveDropV:resistanceV,reactiveDropV:reactanceV,voltageDropV:dropV,voltageDropPct:dropPct,resistiveDropPct:resistiveOnlyPct,correctedAmpacityA,effectiveAmpacityA},checks:{voltageDropPass,ampacityPass,installationVerified:null},handoff:{loadA,voltageV,phase,correctedAmpacityA:ampacityPass===null?null:effectiveAmpacityA},status:status({voltageDropPass,ampacityPass}),notes};
}
export function calculateElectricalProtection(d){
 const loadA=n(d.loadA,"Corriente de diseño"),deviceNominalA=n(d.deviceNominalA,"Corriente nominal del dispositivo");
 const cableAmpacityA=opt(d.cableAmpacityA,"Ampacidad corregida del cable");
 const prospectiveFaultKa=opt(d.prospectiveFaultKa,"Cortocircuito prospectivo");
 const breakingCapacityKa=opt(d.breakingCapacityKa,"Poder de corte del interruptor");
 const voltageV=n(d.voltageV??230,"Tensión de instalación");
 const ratedVoltageV=opt(d.deviceRatedVoltageV,"Tensión nominal del interruptor");
 const ibIn=loadA<=deviceNominalA;
 const inIz=cableAmpacityA===null?null:deviceNominalA<=cableAmpacityA;
 const breaking=prospectiveFaultKa===null||breakingCapacityKa===null?null:breakingCapacityKa>=prospectiveFaultKa;
 const voltage=ratedVoltageV===null?null:ratedVoltageV>=voltageV;
 const notes=["Ib ≤ In ≤ Iz es una primera criba para circuitos generales; las protecciones de motores y situaciones especiales tienen reglas específicas.","La capacidad de corte debe comprobarse en la tensión real y norma/condición de ensayo del dispositivo.","NO EVALUABLE: disparo térmico/magnético, I2 ≤ 1.45 Iz, curva tiempo-corriente, energía pasante I²t, coordinación/selectividad y puesta a tierra.","Ninguna comparación numérica constituye elección certificada de interruptor, fusible o protección contra contacto eléctrico."];
 return {input:{loadA,deviceNominalA,cableAmpacityA,prospectiveFaultKa,breakingCapacityKa,voltageV,ratedVoltageV},metrics:{marginNominalA:deviceNominalA-loadA,cableMarginA:cableAmpacityA===null?null:cableAmpacityA-deviceNominalA,faultBreakingMarginKa:breaking===null?null:breakingCapacityKa-prospectiveFaultKa},checks:{ibIn,inIz,breaking,voltage,protectionVerified:null},handoff:{loadA,deviceNominalA,voltageV,cableAmpacityA},status:status({ibIn,inIz,breaking,voltage}),notes};
}
export function calculateMotorStarting(d){
 const ratedCurrentA=n(d.ratedCurrentA,"Corriente nominal"),ratedTorqueNm=n(d.ratedTorqueNm,"Par nominal");
 const multiple=n(d.startCurrentMultiplier,"Multiplicador de arranque");
 if(multiple<1)throw Error("El multiplicador de arranque debe ser al menos 1.");
 const startingTorqueFactor=n(d.startTorqueFactor,"Factor de par de arranque");
 const loadStartingTorqueNm=opt(d.loadStartingTorqueNm,"Par de carga al arranque");
 const loadInertiaKgM2=opt(d.loadInertiaKgM2,"Inercia total");
 const voltageV=n(d.voltageV??230,"Tensión");
 const voltageDipPct=opt(d.voltageDipPct,"Caída de tensión de arranque");
 if(voltageDipPct!==null&&voltageDipPct>=100)throw Error("Caída de tensión inválida.");
 const starter=d.starter||"direct";if(!eq(starter,["direct","star-delta","soft","vfd"]))throw Error("Método de arranque inválido.");
 const reduced=starter==="star-delta"?1/3:starter==="direct"?1:null;
 const estimatedLineStartA=reduced===null?null:ratedCurrentA*multiple*reduced;
 const estimatedStartTorqueNm=reduced===null?null:ratedTorqueNm*startingTorqueFactor*reduced;
 const loadTorquePass=loadStartingTorqueNm===null||estimatedStartTorqueNm===null?null:estimatedStartTorqueNm>loadStartingTorqueNm;
 const voltageDropPass=voltageDipPct===null?null:voltageDipPct<=n(d.allowedDipPct??10,"Caída permitida",true);
 const notes=["Comparación simplificada DOL: Iarr=In × multiplicador y Tarr=Tn × factor de par aportado.","Arranque estrella-triángulo: 1/3 de I línea y 1/3 de par frente a arranque directo solo en condiciones ideales y motor compatible con funcionamiento en triángulo a la tensión de red.","Soft starter y VFD requieren curvas, parámetros y control concretos: arranque y par NO EVALUABLE por no asumir un factor arbitrario.","Sin curvas par-velocidad de motor y carga e inercia total, el tiempo de aceleración y la aptitud real de arranque NO EVALUABLE.","El par de arranque estático supera al par resistente si se cumple la comparación; no garantiza aceleración en todo el intervalo ni verifica calentamiento del rotor."];
 return {input:{ratedCurrentA,ratedTorqueNm,multiple,startingTorqueFactor,loadStartingTorqueNm,loadInertiaKgM2,voltageV,starter,voltageDipPct},metrics:{estimatedLineStartA,estimatedStartTorqueNm,currentReductionFactor:reduced},checks:{loadTorquePass,voltageDropPass,accelerationVerified:null,thermalVerified:null},handoff:{ratedCurrentA,estimatedLineStartA,voltageV},status:status({loadTorquePass,voltageDropPass}),notes};
}
export function calculateTransformer(d){
 const phase=d.phase||"three";if(!eq(phase,["single","three"]))throw Error("Sistema monofásico o trifásico.");
 const ratedKva=n(d.ratedKva,"Potencia aparente nominal"),primaryV=n(d.primaryV,"Tensión primaria"),secondaryV=n(d.secondaryV,"Tensión secundaria");
 const loadKva=n(d.loadKva,"Carga aparente",true),efficiencyPct=n(d.efficiencyPct??97,"Rendimiento") ;
 if(efficiencyPct>100)throw Error("Rendimiento superior al 100 %.");
 const factor=phase==="three"?Math.sqrt(3):1;
 const inPrimaryA=ratedKva*1000/(factor*primaryV),inSecondaryA=ratedKva*1000/(factor*secondaryV);
 const actualSecondaryA=loadKva*1000/(factor*secondaryV),loadPct=100*loadKva/ratedKva;
 const powerFactor=n(d.powerFactor??.85,"Factor de potencia");
 if(powerFactor>1)throw Error("Factor de potencia mayor a 1.");
 const outputKw=loadKva*powerFactor,lossKw=outputKw*(100/efficiencyPct-1);
 const impedancePct=opt(d.impedancePct,"Impedancia porcentual");
 const faultKa=impedancePct===null||impedancePct===0?null:inSecondaryA/(impedancePct/100)/1000;
 const notes=["Modelo ideal de transformación a tensión de placa con carga equilibrada. No se calcula regulación real de tensión ni calentamiento.","Cortocircuito aproximado calculado como In / Zpu para fuente idealmente rígida; NO incluye impedancia aguas arriba ni componente asimétrica.","NO EVALUABLE: protección primaria/secundaria, capacidad de corte, corriente de energización, pérdidas de vacío, clase térmica, conexión delta/estrella ni puesta a tierra."];
 return {input:{phase,ratedKva,primaryV,secondaryV,loadKva,efficiencyPct,powerFactor,impedancePct},metrics:{ratio:primaryV/secondaryV,ratedPrimaryA:inPrimaryA,ratedSecondaryA:inSecondaryA,actualSecondaryA,loadPct,outputKw,lossKw,idealSecondaryFaultKa:faultKa},checks:{loadPass:loadKva<=ratedKva,protectionVerified:null,thermalVerified:null},handoff:{voltageV:secondaryV,phase,powerFactor,loadA:actualSecondaryA,loadKva,ratedKva},status:status({loadPass:loadKva<=ratedKva}),notes};
}
export function calculateElectricalLoads(d){
 const phase=d.phase||"three";if(!eq(phase,["single","three"]))throw Error("Sistema inválido.");
 const voltageV=n(d.voltageV,"Tensión de suministro"),powerFactor=n(d.powerFactor,"Factor de potencia");
 if(powerFactor>1)throw Error("Factor de potencia mayor a 1.");
 const motorKw=n(d.motorKw??0,"Motores kW",true),otherKw=n(d.otherKw??0,"Otras cargas kW",true),motorFactor=n(d.motorFactor??1,"Factor simultaneidad motores",true),otherFactor=n(d.otherFactor??1,"Factor simultaneidad generales",true);
 if(motorFactor>1||otherFactor>1)throw Error("Factores de simultaneidad deben ser entre 0 y 1.");
 const pKw=motorKw*motorFactor+otherKw*otherFactor;
 const kva=pKw/powerFactor;
 const iA=kva*1000/((phase==="three"?Math.sqrt(3):1)*voltageV);
 const sourceKva=opt(d.sourceKva,"Capacidad nominal de fuente");
 const sourcePass=sourceKva===null?null:sourceKva>=kva;
 const notes=["Los valores motorKw y otherKw son potencias ELÉCTRICAS activas, no potencias mecánicas de eje.","Los factores de simultaneidad son hipótesis de demanda proporcionadas por el usuario; no se aplican factores normativos de demanda ni reglas especiales para múltiples motores.","Un solo cos φ para el conjunto es una aproximación; sin características individuales no se predice demanda reactiva ni desbalance de fases.","NO EVALUABLE: corriente de neutro, armónicos, arranques simultáneos, cortocircuito, selección de tableros y protecciones."];
 return {input:{phase,voltageV,powerFactor,motorKw,otherKw,motorFactor,otherFactor,sourceKva},metrics:{totalActiveKw:pKw,totalKva:kva,designCurrentA:iA,reactiveKvar:Math.sqrt(Math.max(0,kva*kva-pKw*pKw))},checks:{sourcePass,balanceVerified:null},handoff:{phase,voltageV,powerFactor,loadA:iA,loadKva:kva},status:status({sourcePass}),notes};
}
