import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSpurGearPair } from '../assets/js/gears.mjs';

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
  allowableBendingPinion: 500,
  allowableBendingGear: 500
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

  close(r.bending.Y1, 0.3405, 1e-12, 'factor geométrico Lewis piñón');
  close(r.bending.Y2, 0.43616666666666665, 1e-12, 'factor geométrico Lewis rueda');
  close(r.bending.stressPinion, 10.745973073179513, 1e-10, 'esfuerzo Lewis piñón');
  close(r.bending.stressGear, 8.389003816777128, 1e-10, 'esfuerzo Lewis rueda');
  close(r.bending.fsPinion, 46.528, 0.01, 'FS piñón');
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
