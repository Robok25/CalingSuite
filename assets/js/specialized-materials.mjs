// Catálogo de propiedades especializadas: no equivale a una ficha de material genérico.
// Valores de clase para tornillos métricos de acero; comprobar norma, tamaño y certificado.
export const boltPropertyClasses=Object.freeze({
 "4.6":Object.freeze({rm:400,ry:240,proof:225}),
 "5.8":Object.freeze({rm:500,ry:400,proof:380}),
 "8.8":Object.freeze({rm:800,ry:640,proof:580}),
 "10.9":Object.freeze({rm:1000,ry:900,proof:830}),
 "12.9":Object.freeze({rm:1200,ry:1080,proof:970})
});
export const boltCatalogSource=Object.freeze({standard:"ISO 898-1",note:"Valores nominales de referencia por clase. Confirmar marcado, tamaño, producto y certificado; no incluyen resistencia de rosca, placa ni fatiga."});
export function boltClass(id){
 const m=boltPropertyClasses[String(id)];
 if(!m)throw Error("Clase ISO 898-1 no incluida en el catálogo.");
 return {...m,id:String(id),standard:boltCatalogSource.standard};
}
// Todas las familias especializadas se consultan en su origen y no se convierten
// automáticamente en tensión admisible de otro módulo.
export function specializedEntry(kind,id,{springs=[],gears={}}={}){
 if(kind==="bolt")return boltClass(id);
 if(kind==="spring"){const item=springs.find(m=>m.id===id);if(!item)throw Error("Alambre no catalogado.");return {...item};}
 if(kind==="gear"){const item=gears[id];if(!item)throw Error("Material de engrane no catalogado.");return {...item};}
 throw Error("Familia especializada no reconocida.");
}
