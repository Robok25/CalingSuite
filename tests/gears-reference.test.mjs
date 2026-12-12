import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSpurGearPair, lewisFormFactor20FullDepth } from '../assets/js/gears.mjs';

// Numerical benchmark independently evaluated from the equations documented in
// docs/modelo-engranes-rectos.md. Units: kW, rpm, mm, N, N·m and MPa.
const benchmark = {
  powerKW: 1.5,
  inputRPM: 1450,
  pinonTeeth: 20,
  gearTeeth: 60,
  module: 3,
  faceWidth: 30,
  pressureAngleDeg: 20,
  serviceFactor: 1,
  dynamicFactor: 1,
  loadDistributionFactor: 1,
  requiredSafetyFactor: 1.5,
  requiredContactSafetyFactor: 1.5,
  allowableBendingPinion: 500,
  allowableBendingGear: 500,
  elasticModulusPinion: 207000,
  poissonPinion: 0.3,
  elasticModulusGear: 207000,
  poissonGear: 0.3,
  allowableContactPinion: 500,
  allowableContactGear: 500,
  contactSizeFactor: 1,
  surfaceConditionFactor: 1
};

function close(actual, expected, tolerance, label) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: esperado ${expected}, obtenido ${actual}, tolerancia ${tolerance}`
  );
}

test('benchmark independiente: geometría, cinemática y fuerzas', () => {
  const r = calculateSpurGearPair(benchmark);

  close(r.geometry.ratio, 3, 1e-12, 'relación');
  close(r.geometry.centerDistance, 120, 1e-12, 'distancia entre centros');
  close(r.geometry.pitch1, 60, 1e-12, 'diámetro primitivo piñón');
  close(r.geometry.pitch2, 180, 1e-12, 'diámetro primitivo rueda');
  close(r.geometry.outside1, 66, 1e-12, 'diámetro exterior piñón');
  close(r.geometry.outside2, 186, 1e-12, 'diámetro exterior rueda');
  close(r.geometry.root1, 52.5, 1e-12, 'diámetro raíz piñón');
  close(r.geometry.root2, 172.5, 1e-12, 'diámetro raíz rueda');
  close(r.geometry.base1, 56.381557247154504, 1e-10, 'diámetro base piñón');
  close(r.geometry.base2, 169.14467174146353, 1e-10, 'diámetro base rueda');

  close(r.kinematics.torque1, 9.879310344827585, 1e-10, 'par de entrada');
  close(r.kinematics.outputRPM, 483.3333333333333, 1e-10, 'RPM de salida');
  close(r.kinematics.torque2, 29.637931034482754, 1e-10, 'par ideal de salida');
  close(r.kinematics.pitchVelocity, 4.5553093477052, 1e-10, 'velocidad periférica');

  close(r.forces.tangential, 329.31034482758616, 1e-9, 'fuerza tangencial');
  close(r.forces.radial, 119.8591633531804, 1e-9, 'fuerza radial');
  close(r.forces.axial, 0, 0, 'fuerza axial');
  close(r.geometry.contactRatio, 1.6707764325273948, 1e-10, 'relación de contacto');
});

test('benchmark independiente: Lewis y esfuerzos de flexión', () => {
  const r = calculateSpurGearPair(benchmark);

  close(r.bending.Y1, 0.322, 1e-12, 'factor tabulado Lewis piñón');
  close(r.bending.Y2, 0.422, 1e-12, 'factor tabulado Lewis rueda');
  close(r.bending.stressPinion, 11.363365936079578, 1e-10, 'esfuerzo Lewis piñón');
  close(r.bending.stressGear, 8.670625192932759, 1e-10, 'esfuerzo Lewis rueda');
  close(r.bending.fsPinion, 44.00104712041885, 1e-10, 'FS piñón');
  assert.equal(r.bendingEvaluable, true);
  assert.equal(r.checks.bending, true);
});

test('conservación de potencia ideal entre entrada y salida', () => {
  const r = calculateSpurGearPair(benchmark);
  close(
    r.kinematics.torque1 * r.kinematics.inputRPM,
    r.kinematics.torque2 * r.kinematics.outputRPM,
    1e-9,
    'T·n entrada = T·n salida'
  );
});

test('los factores de carga solo escalan la carga y el esfuerzo de Lewis', () => {
  const nominal = calculateSpurGearPair(benchmark);
  const factored = calculateSpurGearPair({
    ...benchmark,
    serviceFactor: 1.5,
    dynamicFactor: 1.2,
    loadDistributionFactor: 1.1
  });
  const expectedK = 1.5 * 1.2 * 1.1;

  close(factored.bending.K, expectedK, 1e-12, 'factor combinado');
  close(factored.forces.designTangential, nominal.forces.tangential * expectedK, 1e-9, 'fuerza de diseño');
  close(factored.bending.stressPinion, nominal.bending.stressPinion * expectedK, 1e-10, 'esfuerzo piñón');
  close(factored.bending.stressGear, nominal.bending.stressGear * expectedK, 1e-10, 'esfuerzo rueda');
  close(factored.kinematics.outputRPM, nominal.kinematics.outputRPM, 1e-12, 'RPM no cambia');
});

test('umbral aproximado de socavado para cremallera estándar de 20 grados', () => {
  const seventeen = calculateSpurGearPair({ ...benchmark, pinonTeeth: 17 });
  const eighteen = calculateSpurGearPair({ ...benchmark, pinonTeeth: 18 });

  assert.equal(seventeen.geometry.undercutRisk1, true);
  assert.equal(eighteen.geometry.undercutRisk1, false);
  close(seventeen.geometry.minTeeth, 17.09726434082606, 1e-10, 'umbral teórico aproximado');
});

test('sin admisibles de material la resistencia no se declara evaluada ni aprobada', () => {
  const r = calculateSpurGearPair({
    ...benchmark,
    allowableBendingPinion: '',
    allowableBendingGear: ''
  });

  assert.equal(r.bendingEvaluable, false);
  assert.equal(r.checks.bending, null);
  assert.equal(r.passes, false);
});

test('tabla Lewis de Shigley: interpolación, límites y asíntota de cremallera', () => {
  close(lewisFormFactor20FullDepth(12), 0.245, 1e-12, 'Y para 12 dientes');
  close(lewisFormFactor20FullDepth(23), 0.334, 1e-12, 'interpolación entre 22 y 24 dientes');
  close(lewisFormFactor20FullDepth(60), 0.422, 1e-12, 'Y para 60 dientes');
  close(lewisFormFactor20FullDepth(400), 0.480, 1e-12, 'Y para 400 dientes');
  close(lewisFormFactor20FullDepth(401), 0.485, 1e-12, 'límite de cremallera');
  assert.equal(lewisFormFactor20FullDepth(11), null);
});

test('fuera del rango tabulado la flexión queda no evaluable, sin extrapolación', () => {
  const r = calculateSpurGearPair({ ...benchmark, pinonTeeth: 10 });
  assert.equal(r.bending.Y1, null);
  assert.equal(r.bending.stressPinion, null);
  assert.equal(r.bending.fsPinion, null);
  assert.equal(r.bendingEvaluable, false);
  assert.equal(r.checks.bending, null);
  assert.equal(r.passes, false);
});

test('benchmark AGMA independiente: esfuerzo Hertz/AGMA y factor superficial',()=>{
 const r=calculateSpurGearPair(benchmark);
 close(r.contact.elasticCoefficient,190.27185068963752,1e-10,'coeficiente elástico ZE');
 close(r.contact.geometryFactor,0.12052267681622614,1e-12,'factor geométrico I');
 close(r.contact.stress,234.4264399262998,1e-9,'esfuerzo de contacto AGMA');
 close(r.contact.fsPinion,2.1328652184335204,1e-10,'FS contacto piñón');
 close(r.contact.fsGear,2.1328652184335204,1e-10,'FS contacto rueda');
 assert.equal(r.checks.contact,true);
});
