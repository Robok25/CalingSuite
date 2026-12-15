// E01 · Motor trifásico de inducción, régimen nominal idealizado.
// Modelos: ABB Motor Coordination Guide (P1=√3 U I cosφ), ISO/IEC 60034: datos de placa.
// No constituye selección de protecciones, conductores o arrancadores.
const positive=(value,label,allowZero=false)=>{
 if(value==null||value==="")throw Error(label+" es obligatorio.");
 const n=Number(value);
 if(!Number.isFinite(n)||(allowZero?n<0:n<=0))throw Error(label+" debe ser "+(allowZero?"no negativo":"mayor que cero")+".");
 return n;
};
const nullable=(value,label)=>value==null||value===""?null:positive(value,label);
const EPS=1e-9;
let e01Published=null;
const clone=x=>x===null?null:JSON.parse(JSON.stringify(x));
export function publishE01Motor(result){
 if(!result?.input||!result?.electrical?.lineCurrentA)throw Error("Calcula E01 antes de transferir.");
 e01Published=clone({source:"E01 · Motor trifásico",ratedOutputKw:result.input.ratedOutputKw,lineVoltageV:result.input.lineVoltageV,lineCurrentA:result.electrical.lineCurrentA,ratedTorqueNm:result.mechanical.ratedTorqueNm,powerFactor:result.input.powerFactor,frequencyHz:result.input.frequencyHz,ratedSpeedRpm:result.input.ratedSpeedRpm,requiredLoadKw:result.input.requiredLoadKw,startCurrentA:result.electrical.estimatedStartCurrentA,startMultiplier:result.input.startMultiplier,scope:"Corriente nominal idealizada; no es corriente tabulada para dimensionamiento normativo de circuitos de motor."});
 return clone(e01Published);
}
export function importedE01Motor(){return clone(e01Published);}
export function calculateThreePhaseMotor(d){
 const outputKw=positive(d.ratedOutputKw,"Potencia nominal mecánica");
 const lineVoltageV=positive(d.lineVoltageV,"Tensión entre líneas");
 const frequencyHz=positive(d.frequencyHz,"Frecuencia");
 const poles=positive(d.poles,"Número de polos");
 if(!Number.isInteger(poles)||poles<2||poles>24||poles%2!==0)throw Error("Número de polos: entero par entre 2 y 24.");
 const efficiency=positive(d.efficiencyPct,"Rendimiento")/100;
 if(efficiency>1)throw Error("El rendimiento debe estar entre 0 y 100 %.");
 const powerFactor=positive(d.powerFactor,"Factor de potencia");
 if(powerFactor>1)throw Error("El factor de potencia debe estar entre 0 y 1.");
 const ratedSpeedRpm=positive(d.ratedSpeedRpm,"Velocidad nominal de placa");
 const synchronousSpeedRpm=120*frequencyHz/poles;
 if(ratedSpeedRpm>=synchronousSpeedRpm)throw Error("Un motor de inducción en régimen motriz nominal debe tener rpm inferiores a la velocidad síncrona. Verifica polos, frecuencia y rpm de placa.");
 const slipPct=(synchronousSpeedRpm-ratedSpeedRpm)/synchronousSpeedRpm*100;
 const requiredLoadKw=nullable(d.requiredLoadKw,"Potencia mecánica requerida");
 const designFactor=positive(d.designFactor??1.15,"Factor de dimensionamiento");
 if(designFactor<1)throw Error("El factor de dimensionamiento debe ser al menos 1.");
 const ratedPlateCurrentA=nullable(d.ratedPlateCurrentA,"Corriente de placa");
 const availableRunningCurrentA=nullable(d.availableRunningCurrentA,"Capacidad continua disponible");
 const startMultiplier=nullable(d.startMultiplier,"Multiplicador de corriente de arranque");
 if(startMultiplier!==null&&startMultiplier<1)throw Error("El multiplicador de arranque debe ser al menos 1.");
 const inputKw=outputKw/efficiency;
 const apparentKva=inputKw/powerFactor;
 const reactiveKvar=Math.sqrt(Math.max(0,apparentKva**2-inputKw**2));
 const lineCurrentA=inputKw*1000/(Math.sqrt(3)*lineVoltageV*powerFactor);
 const ratedTorqueNm=outputKw*9550/ratedSpeedRpm;
 const lossesKw=inputKw-outputKw;
 const loadDesignKw=requiredLoadKw===null?null:requiredLoadKw*designFactor;
 const mechanicalPass=loadDesignKw===null?null:outputKw+EPS>=loadDesignKw;
 const motorLoadingPct=requiredLoadKw===null?null:100*requiredLoadKw/outputKw;
 const powerMarginKw=loadDesignKw===null?null:outputKw-loadDesignKw;
 const currentAvailabilityPass=availableRunningCurrentA===null?null:availableRunningCurrentA+EPS>=lineCurrentA;
 const plateCurrentDifferencePct=ratedPlateCurrentA===null?null:100*(lineCurrentA-ratedPlateCurrentA)/ratedPlateCurrentA;
 const estimatedStartCurrentA=startMultiplier===null?null:startMultiplier*lineCurrentA;
 const startApparentKva=estimatedStartCurrentA===null?null:Math.sqrt(3)*lineVoltageV*estimatedStartCurrentA/1000;
 const checks={mechanicalPass,currentAvailabilityPass,plateCurrentAgreementVerified:false,startingVerified:false,protectionVerified:false,conductorVerified:false,voltageDropVerified:false,thermalVerified:false};
 const failed=mechanicalPass===false||currentAvailabilityPass===false;
 const verified=mechanicalPass!==null&&currentAvailabilityPass!==null;
 const status=failed?"NO CUMPLE · CRITERIOS PRELIMINARES":verified?"VERIFICACIÓN PARCIAL · CRITERIOS INGRESADOS":"CÁLCULO NOMINAL · VERIFICACIÓN PARCIAL";
 const warnings=[
  "Modelo de motor de inducción trifásico equilibrado en régimen nominal. La potencia declarada es potencia mecánica útil en el eje, no potencia eléctrica de entrada.",
  "Rendimiento, cos φ, tensión y rpm deben corresponder al MISMO punto de operación de la placa o ficha técnica. No se extrapolan a carga parcial.",
  "La corriente nominal calculada no certifica la corriente de placa; diferencias requieren revisar la ficha del fabricante y las condiciones nominales.",
  "El factor de dimensionamiento es un criterio del proyecto, NO un factor de servicio normativo ni sustituto de la curva par-velocidad del motor.",
  "NO EVALUABLE: calibre de cable, caída de tensión, interruptores, guardamotor, ajuste de sobrecarga, cortocircuito, coordinación, capacidad de arranque, variador y protecciones.",
  "La velocidad síncrona es 120 f / polos; el deslizamiento es válido para el motor asíncrono en régimen motriz nominal, no para motores síncronos ni variadores fuera de frecuencia nominal."
 ];
 if(requiredLoadKw===null)warnings.push("Sin potencia requerida por la máquina, la suficiencia mecánica permanece NO EVALUABLE.");
 if(availableRunningCurrentA===null)warnings.push("Sin capacidad continua disponible documentada, la comparación de corriente permanece NO EVALUABLE.");
 if(startMultiplier!==null)warnings.push("La corriente de arranque es estimación mediante multiplicador proporcionado por el usuario; NO permite seleccionar protecciones ni verificar capacidad de arranque.");
 if(plateCurrentDifferencePct!==null)warnings.push("Corriente de placa ingresada: la diferencia es solo diagnóstica, sin tolerancia de aceptación inventada.");
 return {input:{ratedOutputKw:outputKw,lineVoltageV,frequencyHz,poles,efficiencyPct:efficiency*100,powerFactor,ratedSpeedRpm,requiredLoadKw,designFactor,ratedPlateCurrentA,availableRunningCurrentA,startMultiplier},electrical:{inputKw,apparentKva,reactiveKvar,lineCurrentA,lossesKw,plateCurrentDifferencePct,estimatedStartCurrentA,startApparentKva},mechanical:{synchronousSpeedRpm,slipPct,ratedTorqueNm,loadDesignKw,motorLoadingPct,powerMarginKw},checks,status,warnings};
}
