const NTN_SNR='https://www.ntn-snr.com/sites/default/files/2024-05/DOC_I_DGBB_CAT4_A4_GBa-WEB.pdf';
const rows=[
['SKF','6204','ball','Rígido de bolas · abierto · CN','CN',20,47,14,13.5,6.55,32000,20000,13,'https://www.skf.com/hr/products/rolling-bearings/ball-bearings/deep-groove-ball-bearings/productid-6204','SKF · ficha 6204'],
['SKF','6205','ball','Rígido de bolas · abierto · CN','CN',25,52,15,14.8,7.8,28000,18000,14,'https://www.skf.com/dk/products/rolling-bearings/ball-bearings/deep-groove-ball-bearings/productid-6205','SKF · ficha 6205'],
['SKF','6206','ball','Rígido de bolas · abierto · CN','CN',30,62,16,20.3,11.2,24000,15000,13.8,'https://www.skf.com/si/products/rolling-bearings/ball-bearings/deep-groove-ball-bearings/productid-6206','SKF · ficha 6206'],
['SKF','6207','ball','Rígido de bolas · abierto · CN','CN',35,72,17,27,15.3,20000,13000,13.8,'https://www.skf.com/us/products/rolling-bearings/ball-bearings/deep-groove-ball-bearings/productid-6207','SKF · ficha 6207'],
['SKF','6305/C3','ball','Rígido de bolas · abierto · juego C3','C3',25,62,17,23.4,11.6,24000,16000,null,'https://www.skf.com/group/productinfo/productid-6305%2FC3','SKF · ficha 6305/C3'],
['FAG','6203-C-2Z-TVH-C3-V','ball','Rígido de bolas · blindado 2Z · jaula poliamida · C3','C3',17,40,12,11,4.75,20100,24600,null,'https://medias-at.schaeffler.com/en/p/pdf/1959195?timezone=UTC&unit=Metric','Schaeffler/FAG · ficha 6203'],
['FAG','6205-C-2HRS>V','ball','Rígido de bolas · sellado 2HRS · CN','CN',25,52,15,15.9,7.8,null,12200,null,'https://medias-at.schaeffler.com/en/p/pdf/1638158?timezone=UTC&unit=Metric','Schaeffler/FAG · ficha 6205 sellado'],
['FAG','6205-C-TVH-C3>V','ball','Rígido de bolas · abierto · jaula poliamida · C3','C3',25,52,15,15.9,7.8,16000,21600,null,'https://medias-at.schaeffler.com/en/p/pdf/1793788?timezone=UTC&unit=Metric','Schaeffler/FAG · ficha 6205 C3'],
['FAG','6207','ball','Rígido de bolas · abierto · jaula acero · CN','CN',35,72,17,27.5,15.3,10400,13800,null,'https://medias-at.schaeffler.com/en/p/pdf/350809?timezone=UTC&unit=Metric','Schaeffler/FAG · ficha 6207'],
['NTN','6000','ball','Rígido de bolas · abierto · CN','CN',10,26,8,4.8,1.97,28000,51000,12.4,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6001','ball','Rígido de bolas · abierto · CN','CN',12,28,8,5.4,2.39,24000,45000,13.2,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6002','ball','Rígido de bolas · abierto · CN','CN',15,32,9,5.9,2.85,22000,39000,13.9,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6003','ball','Rígido de bolas · abierto · CN','CN',17,35,10,6.3,3.25,20000,35000,14.4,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6004','ball','Rígido de bolas · abierto · CN','CN',20,42,12,9.9,5.1,18000,29000,13.9,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6005','ball','Rígido de bolas · abierto · CN','CN',25,47,12,10.6,5.9,15000,25000,14.5,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6006','ball','Rígido de bolas · abierto · CN','CN',30,55,13,13.9,8.3,13000,21000,14.8,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6007','ball','Rígido de bolas · abierto · CN','CN',35,62,14,16.8,10.3,12000,19000,14.8,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6204','ball','Rígido de bolas · abierto · CN','CN',20,47,14,14.4,6.7,16000,25000,12.6,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6205','ball','Rígido de bolas · abierto · CN','CN',25,52,15,14.8,7.9,14000,22000,13.9,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6206','ball','Rígido de bolas · abierto · CN','CN',30,62,16,20.5,11.3,12000,18000,13.8,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6207','ball','Rígido de bolas · abierto · CN','CN',35,72,17,27.1,15.3,10000,16000,13.8,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6304','ball','Rígido de bolas · abierto · CN','CN',20,52,15,16.8,7.9,14000,24000,12.4,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6305','ball','Rígido de bolas · abierto · CN','CN',25,62,17,23.6,11.5,12000,19000,12.4,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6306','ball','Rígido de bolas · abierto · CN','CN',30,72,19,28.1,15,11000,16000,13.3,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['NTN','6307','ball','Rígido de bolas · abierto · CN','CN',35,80,21,35.2,19.3,9900,14000,13.2,NTN_SNR,'NTN/SNR · catálogo bolas 2024'],
['SKF','7205 BECBPH','angular','Bolas de contacto angular · 40° · abierto','N/A',25,52,15,15.6,10,17000,17000,null,'https://www.skf.com/group/products/rolling-bearings/ball-bearings/angular-contact-ball-bearings/single-row-angular-contact-ball-bearings/productid-7205%20BECBPH?Information=true','SKF · ficha 7205 BECBPH'],
['SKF','NU 205 ECP/C3','cylindrical','Rodillos cilíndricos · diseño NU · C3','C3',25,52,15,32.5,27,15000,16000,null,'https://www.skf.com/us/productinfo/productid-NU%20205%20ECP%2FC3','SKF · ficha NU 205 ECP/C3'],
['SKF','30205 J2/Q','tapered','Rodillos cónicos · una hilera','N/A',25,52,16.25,33.1,33.5,10000,13000,null,'https://www.skf.com/sg/productinfo/productid-30205%20J2%2FQ','SKF · ficha 30205 J2/Q'],
['SKF','22205 E','spherical','Rodillos esféricos · dos hileras · agujero cilíndrico','CN',25,52,18,49.9,44,13000,17000,null,'https://www.skf.com/sg/products/rolling-bearings/roller-bearings/spherical-roller-bearings/productid-22205%20E','SKF · ficha 22205 E']
];
export const bearingCatalog=rows.map(([brand,designation,family,description,clearance,d,D,B,C,C0,referenceSpeed,limitSpeed,f0,source,sourceLabel])=>({id:brand+'-'+designation.replace(/[^A-Za-z0-9]/g,''),brand,designation,family,description,clearance,d,D,B,C,C0,referenceSpeed,limitSpeed,f0,source,sourceLabel,...(brand==='FAG'&&designation==='6205-C-2HRS>V'?{speedNote:'Velocidad límite publicada: 12 200 rpm. La ficha no publica velocidad de referencia.'}:{})}));
export const bearingBrands=['SKF','FAG','NTN'];
