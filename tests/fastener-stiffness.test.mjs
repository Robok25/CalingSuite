import test from "node:test";
import assert from "node:assert/strict";
import {
  frustumStiffness,
  buildCompressionStack,
  calculateBoltAxialStiffness,
  calculateLoadSharingFactor,
  calculateSblif,
  calculateSblifUsingCompressionApproximation,
  analyzePreloadedJoint
} from "../assets/js/fastener-stiffness.mjs";

function area(diameter, holeDiameter) {
  return Math.PI * (diameter ** 2 - holeDiameter ** 2) / 4;
}

// Independent composite Simpson integration of 1/(E*A(z)).
function simpsonCompliance({ holeDiameter, topSupportDiameter, bottomSupportDiameter,
  coneAngleDeg, layers }, subdivisions = 20000) {
  const totalThickness = layers.reduce((s, layer) => s + layer.thickness, 0);
  const theta = coneAngleDeg * Math.PI / 180;
  const tangent = Math.tan(theta);
  let z0 = 0;
  let compliance = 0;

  for (const layer of layers) {
    const z1 = z0 + layer.thickness;
    const xd = coneAngleDeg === 0 ? null :
      totalThickness / 2 + (bottomSupportDiameter - topSupportDiameter) / (4 * tangent);
    const cuts = [z0];
    if (xd !== null && xd > z0 && xd < z1) cuts.push(xd);
    cuts.push(z1);

    for (let c = 0; c < cuts.length - 1; c += 1) {
      const a = cuts[c], b = cuts[c + 1], h = (b - a) / subdivisions;
      const f = (z) => {
        const d = coneAngleDeg === 0 ? topSupportDiameter :
          Math.min(topSupportDiameter + 2 * z * tangent,
            bottomSupportDiameter + 2 * (totalThickness - z) * tangent);
        return 1 / (layer.elasticModulus * area(d, holeDiameter));
      };
      let sum = f(a) + f(b);
      for (let i = 1; i < subdivisions; i += 1) {
        sum += (i % 2 ? 4 : 2) * f(a + i * h);
      }
      compliance += sum * h / 3;
    }
    z0 = z1;
  }
  return compliance;
}

const multilayerCase = {
  holeDiameter: 10,
  topSupportDiameter: 22,
  bottomSupportDiameter: 18,
  coneAngleDeg: 30,
  layers: [
    { id: "steel-top", material: "Steel", thickness: 12, elasticModulus: 200000 },
    { id: "aluminum", material: "Aluminum", thickness: 16, elasticModulus: 70000 },
    { id: "steel-bottom", material: "Steel", thickness: 12, elasticModulus: 200000 }
  ]
};

test("closed frustum equation agrees with the cylindrical limit", () => {
  const k = frustumStiffness({
    elasticModulus: 200000,
    holeDiameter: 10,
    smallEndDiameter: 20,
    thickness: 15,
    coneAngleDeg: 0
  });
  const expected = 200000 * area(20, 10) / 15;
  assert.ok(Math.abs(k - expected) / expected < 1e-12);
});

test("asymmetric cones intersect away from the package mid-plane", () => {
  const result = buildCompressionStack(multilayerCase);
  assert.ok(result.intersectionPosition < result.totalThickness / 2);
  assert.equal(result.segments.length, 4);
  assert.ok(result.maximumDiameter > Math.max(
    multilayerCase.topSupportDiameter, multilayerCase.bottomSupportDiameter
  ));
});

test("multilayer frustum stack agrees with independent Simpson integration", () => {
  const result = buildCompressionStack(multilayerCase);
  const independentCompliance = simpsonCompliance(multilayerCase);
  assert.ok(Math.abs(result.compressionCompliance - independentCompliance) /
    independentCompliance < 1e-8);
});

test("reversing the stack and support ends preserves Kc", () => {
  const forward = buildCompressionStack(multilayerCase);
  const reversed = buildCompressionStack({
    ...multilayerCase,
    topSupportDiameter: multilayerCase.bottomSupportDiameter,
    bottomSupportDiameter: multilayerCase.topSupportDiameter,
    layers: [...multilayerCase.layers].reverse()
  });
  assert.ok(Math.abs(forward.compressionStiffness - reversed.compressionStiffness) /
    forward.compressionStiffness < 1e-12);
});

test("cylindrical compression field accepts equal support diameters only", () => {
  const result = buildCompressionStack({
    holeDiameter: 8,
    topSupportDiameter: 18,
    bottomSupportDiameter: 18,
    coneAngleDeg: 0,
    layers: [{ thickness: 20, elasticModulus: 200000 }]
  });
  assert.equal(result.intersectionPosition, null);
  assert.equal(result.segments.length, 1);
  assert.throws(() => buildCompressionStack({
    holeDiameter: 8,
    topSupportDiameter: 18,
    bottomSupportDiameter: 20,
    coneAngleDeg: 0,
    layers: [{ thickness: 20, elasticModulus: 200000 }]
  }), /equal support diameters/);
});

test("rejects cone intersection outside the member stack", () => {
  assert.throws(() => buildCompressionStack({
    holeDiameter: 10,
    topSupportDiameter: 40,
    bottomSupportDiameter: 12,
    coneAngleDeg: 30,
    layers: [{ thickness: 10, elasticModulus: 200000 }]
  }), (error) => error.code === "NO_INTERNAL_CONE_INTERSECTION");
});

test("rejects cone clipping at a supplied plate edge", () => {
  assert.throws(() => buildCompressionStack({
    holeDiameter: 10,
    topSupportDiameter: 20,
    bottomSupportDiameter: 20,
    coneAngleDeg: 30,
    layers: [{ thickness: 20, elasticModulus: 200000, outerDiameter: 25 }]
  }), (error) => error.code === "CONE_EXCEEDS_MEMBER_EDGE");
});

test("bolt stiffness combines threaded and shank segments in series", () => {
  const k = calculateBoltAxialStiffness([
    { length: 20, area: 58, elasticModulus: 200000 },
    { length: 30, area: Math.PI * 10 ** 2 / 4, elasticModulus: 200000 }
  ]);
  const expected = 1 / (
    20 / (58 * 200000) +
    30 / (Math.PI * 10 ** 2 / 4 * 200000)
  );
  assert.ok(Math.abs(k - expected) / expected < 1e-12);
});

test("preloaded joint bolt stiffness separates smooth shank and threaded grip lengths", () => {
  const result = analyzePreloadedJoint({
    boltCount: 4, nominalDiameter: 10, tensileStressArea: 58,
    proofStrength: 580, yieldStrength: 640, preloadPercent: 0.5,
    nutFactor: 0.2, gripLength: 30, threadedGripLength: 12,
    boltElasticModulus: 200000, holeDiameter: 11,
    topSupportDiameter: 18, bottomSupportDiameter: 18,
    coneAngleDeg: 30, layers: [{ thickness: 30, elasticModulus: 200000 }],
    axialLoad: 0, shearLoad: 0
  });
  const shankArea = Math.PI * 10 ** 2 / 4;
  const expectedCompliance =
    18 / (200000 * shankArea) +
    17 / (200000 * 58);
  assert.equal(result.shankGripLength, 18);
  assert.equal(result.threadedGripLength, 12);
  assert.equal(result.effectiveThreadLength, 17);
  assert.equal(result.boltGripLength, 35);
  assert.equal(result.boltStiffnessSegments.length, 2);
  assert.ok(Math.abs(result.boltStiffness - 1 / expectedCompliance) < 1e-9);
});

test("preloaded joint rejects threaded grip length greater than total grip", () => {
  assert.throws(() => analyzePreloadedJoint({
    boltCount: 4, nominalDiameter: 10, tensileStressArea: 58,
    proofStrength: 580, yieldStrength: 640, preloadPercent: 0.5,
    nutFactor: 0.2, gripLength: 30, threadedGripLength: 31,
    boltElasticModulus: 200000, holeDiameter: 11,
    topSupportDiameter: 18, bottomSupportDiameter: 18,
    coneAngleDeg: 30, layers: [{ thickness: 30, elasticModulus: 200000 }]
  }), /threadedGripLength/);
});

test("load sharing uses explicit Ka and never substitutes Kc", () => {
  assert.equal(calculateLoadSharingFactor({
    boltStiffness: 1000,
    tensileLoadPathStiffness: 3000
  }), 0.25);
});

test("homogeneous tensile path reduces SBLIF to the geometric thickness ratio", () => {
  const result = calculateSblif({
    members: [{ thickness: 30, elasticModulus: 200000, tensileArea: 1000 }],
    loadingPlaneStart: 5,
    loadingPlaneEnd: 25,
    boltStiffness: 10000000
  });
  assert.ok(Math.abs(result.sblif - (20 / 30)) < 1e-12);
  assert.ok(Math.abs(result.sblif -
    (1 - result.totalPathStiffness / result.compressedRegionStiffness)) < 1e-12);
});

test("heterogeneous tensile path accounts for E, area, and loading-plane position", () => {
  const members = [
    { id: "steel-a", thickness: 10, elasticModulus: 200000, tensileArea: 1000 },
    { id: "aluminum", thickness: 20, elasticModulus: 70000, tensileArea: 2000 },
    { id: "steel-b", thickness: 10, elasticModulus: 200000, tensileArea: 1000 }
  ];
  const result = calculateSblif({
    members, loadingPlaneStart: 5, loadingPlaneEnd: 35, boltStiffness: 5000000
  });
  const fullCompliance =
    10 / (200000 * 1000) +
    20 / (70000 * 2000) +
    10 / (200000 * 1000);
  const relievingCompliance =
    5 / (200000 * 1000) +
    20 / (70000 * 2000) +
    5 / (200000 * 1000);
  const expectedN = relievingCompliance / fullCompliance;
  const expectedKa = 1 / fullCompliance;
  const expectedPhi = 5000000 / (5000000 + expectedKa);
  assert.ok(Math.abs(result.sblif - expectedN) < 1e-12);
  assert.ok(Math.abs(result.totalPathStiffness - expectedKa) / expectedKa < 1e-12);
  assert.ok(Math.abs(result.stiffnessFactor - expectedPhi) < 1e-12);
  assert.ok(Math.abs(result.boltLoadFraction - expectedN * expectedPhi) < 1e-12);
  assert.equal(result.paths.relieving.length, 3);
});

test("loading planes at both bearing faces produce n equal to one", () => {
  const result = calculateSblif({
    members: [{ thickness: 30, elasticModulus: 200000, tensileArea: 1000 }],
    loadingPlaneStart: 0,
    loadingPlaneEnd: 30,
    boltStiffness: 10000000
  });
  assert.equal(result.sblif, 1);
  assert.equal(result.compressedRegionStiffness, Infinity);
});

test("rejects invalid loading-plane positions", () => {
  assert.throws(() => calculateSblif({
    members: [{ thickness: 30, elasticModulus: 200000, tensileArea: 1000 }],
    loadingPlaneStart: 20,
    loadingPlaneEnd: 10,
    boltStiffness: 10000000
  }), /Loading planes/);
});

test("NASA Appendix C geometry generates seven elements and SBLIF near 0.30", () => {
  const compressionStack = buildCompressionStack({
    holeDiameter: 0.3835,
    topSupportDiameter: 0.54375,
    bottomSupportDiameter: 0.575,
    coneAngleDeg: 30,
    splitPositions: [0.21, 1.22],
    layers: [
      { id: "flange-1-effective", thickness: 0.42, elasticModulus: 1.06e7 },
      { id: "flange-2", thickness: 0.05, elasticModulus: 1.06e7 },
      { id: "flange-3", thickness: 1.50, elasticModulus: 2.90e7 },
      { id: "washer", thickness: 0.078, elasticModulus: 2.91e7 }
    ]
  });
  assert.equal(compressionStack.segments.length, 7);
  assert.ok(Math.abs(compressionStack.totalThickness - 2.048) < 1e-12);
  assert.ok(Math.abs(compressionStack.intersectionPosition - 1.0375) < 5e-5);
  assert.ok(Math.abs(compressionStack.compressionStiffness - 4_761_678.0) /
    4_761_678.0 < 1e-5);

  const sblif = calculateSblifUsingCompressionApproximation({
    compressionStack,
    loadingPlaneStart: 0.21,
    loadingPlaneEnd: 1.22,
    boltStiffness: 1e8
  });
  assert.equal(sblif.isApproximation, true);
  assert.equal(sblif.relievingSegments.length, 4);
  assert.ok(Math.abs(sblif.sblif - 0.2958) < 1e-4);
  assert.ok(sblif.warning.includes("Ka is approximated by Kc"));
});

test("compression-based SBLIF requires loading planes to split frustum elements", () => {
  const compressionStack = buildCompressionStack({
    holeDiameter: 8,
    topSupportDiameter: 18,
    bottomSupportDiameter: 18,
    coneAngleDeg: 30,
    layers: [{ thickness: 20, elasticModulus: 200000 }]
  });
  assert.throws(() => calculateSblifUsingCompressionApproximation({
    compressionStack,
    loadingPlaneStart: 3,
    loadingPlaneEnd: 17,
    boltStiffness: 1e6
  }), (error) => error.code === "LOAD_PLANES_MUST_SPLIT_ELEMENTS");
});

test("guided and advanced representations produce identical results for identical effective inputs", () => {
  const common = {
    boltCount: 4, nominalDiameter: 10, tensileStressArea: 58,
    proofStrength: 580, yieldStrength: 640, preloadPercent: 0.5,
    nutFactor: 0.2, gripLength: 30, boltElasticModulus: 200000,
    holeDiameter: 11, topSupportDiameter: 18, bottomSupportDiameter: 18,
    coneAngleDeg: 30, loadingPlaneStart: 0, loadingPlaneEnd: 30,
    axialLoad: 20000, shearLoad: 4000, frictionCoefficient: 0.15,
    frictionPlanes: 1, requiredSafetyFactor: 2, shearPlane: "thread"
  };
  const guided = analyzePreloadedJoint({
    ...common,
    layers: [{ id: "homogeneous", thickness: 30, elasticModulus: 200000 }]
  });
  const advanced = analyzePreloadedJoint({
    ...common,
    layers: [
      { id: "plate-1", thickness: 15, elasticModulus: 200000 },
      { id: "plate-2", thickness: 15, elasticModulus: 200000 }
    ]
  });
  for (const key of [
    "boltStiffness", "compressionStiffness", "sblif", "stiffnessFactor",
    "loadFraction", "preload", "torque", "boltTension", "vonMises",
    "separationLoad", "slipCapacity"
  ]) {
    assert.ok(Math.abs(guided[key] - advanced[key]) <= 1e-10 * Math.max(1, Math.abs(guided[key])), key);
  }
  assert.deepEqual(guided.checks, advanced.checks);
});

test("preloaded joint integrates the explicit tensile path for Ka, SBLIF and phi", () => {
  const result = analyzePreloadedJoint({
    boltCount: 4, nominalDiameter: 10, tensileStressArea: 58,
    proofStrength: 580, yieldStrength: 640, preloadPercent: 0.5,
    nutFactor: 0.2, gripLength: 30, threadedGripLength: 12,
    boltElasticModulus: 200000, holeDiameter: 11,
    topSupportDiameter: 18, bottomSupportDiameter: 18,
    coneAngleDeg: 30,
    layers: [
      { id: "plate", thickness: 15, elasticModulus: 200000 },
      { id: "frame", thickness: 15, elasticModulus: 200000 }
    ],
    tensilePathMembers: [
      { id: "plate", thickness: 15, elasticModulus: 200000, tensileArea: 1000 },
      { id: "frame", thickness: 15, elasticModulus: 200000, tensileArea: 2000 }
    ],
    loadingPlaneStart: 5, loadingPlaneEnd: 25,
    axialLoad: 20000, shearLoad: 0
  });
  const fullCompliance =
    15 / (200000 * 1000) +
    15 / (200000 * 2000);
  const relievingCompliance =
    10 / (200000 * 1000) +
    10 / (200000 * 2000);
  const expectedKa = 1 / fullCompliance;
  const expectedKrel = 1 / relievingCompliance;
  const expectedN = expectedKa / expectedKrel;
  const expectedPhi = result.boltStiffness / (result.boltStiffness + expectedKa);
  assert.equal(result.isApproximation, false);
  assert.equal(result.method, "stiffness-based-load-introduction-factor");
  assert.ok(Math.abs(result.loadIntroduction.totalPathStiffness - expectedKa) / expectedKa < 1e-12);
  assert.ok(Math.abs(result.loadIntroduction.relievingPathStiffness - expectedKrel) / expectedKrel < 1e-12);
  assert.ok(Math.abs(result.sblif - expectedN) < 1e-12);
  assert.ok(Math.abs(result.stiffnessFactor - expectedPhi) < 1e-12);
  assert.ok(Math.abs(result.loadFraction - expectedN * expectedPhi) < 1e-12);
});

test("preloaded joint rejects tensile path thickness inconsistent with compression stack", () => {
  assert.throws(() => analyzePreloadedJoint({
    boltCount: 4, nominalDiameter: 10, tensileStressArea: 58,
    proofStrength: 580, yieldStrength: 640, preloadPercent: 0.5,
    nutFactor: 0.2, gripLength: 30, boltElasticModulus: 200000,
    holeDiameter: 11, topSupportDiameter: 18, bottomSupportDiameter: 18,
    layers: [{ thickness: 30, elasticModulus: 200000 }],
    tensilePathMembers: [{ thickness: 29, elasticModulus: 200000, tensileArea: 1000 }]
  }), /thicknesses must sum/);
});

test("two-layer material change affects compression stiffness through series frusta", () => {
  const common = {
    boltCount: 4, nominalDiameter: 10, tensileStressArea: 58,
    proofStrength: 580, yieldStrength: 640, preloadPercent: 0.5,
    nutFactor: 0.2, gripLength: 30, boltElasticModulus: 200000,
    holeDiameter: 11, topSupportDiameter: 18, bottomSupportDiameter: 18,
    coneAngleDeg: 30, loadingPlaneStart: 0, loadingPlaneEnd: 30,
    axialLoad: 0, shearLoad: 0, frictionCoefficient: 0.15,
    frictionPlanes: 1, requiredSafetyFactor: 2
  };
  const steel = analyzePreloadedJoint({
    ...common,
    layers: [{ thickness: 30, elasticModulus: 200000 }]
  });
  const mixed = analyzePreloadedJoint({
    ...common,
    layers: [
      { thickness: 15, elasticModulus: 200000 },
      { thickness: 15, elasticModulus: 70000 }
    ]
  });
  assert.ok(mixed.compressionStiffness < steel.compressionStiffness);
  assert.notEqual(mixed.loadFraction, steel.loadFraction);
});


test("zero shear makes slip verification not applicable and does not fail the joint", () => {
  const result = analyzePreloadedJoint({
    boltCount: 4, nominalDiameter: 10, tensileStressArea: 58,
    proofStrength: 580, yieldStrength: 640, preloadPercent: 0.5,
    nutFactor: 0.2, gripLength: 30, boltElasticModulus: 200000,
    holeDiameter: 11, topSupportDiameter: 18, bottomSupportDiameter: 18,
    coneAngleDeg: 30, layers: [{ thickness: 30, elasticModulus: 200000 }],
    axialLoad: 0, shearLoad: 0, frictionCoefficient: 0.15,
    frictionPlanes: 1, requiredSafetyFactor: 2
  });
  assert.equal(result.slipApplicable, false);
  assert.ok(Number.isNaN(result.slipSafetyFactor));
  assert.equal(result.checks.slip, true);
});

test("nonzero shear keeps the slip safety-factor check active", () => {
  const result = analyzePreloadedJoint({
    boltCount: 4, nominalDiameter: 10, tensileStressArea: 58,
    proofStrength: 580, yieldStrength: 640, preloadPercent: 0.5,
    nutFactor: 0.2, gripLength: 30, boltElasticModulus: 200000,
    holeDiameter: 11, topSupportDiameter: 18, bottomSupportDiameter: 18,
    coneAngleDeg: 30, layers: [{ thickness: 30, elasticModulus: 200000 }],
    axialLoad: 0, shearLoad: 1000, frictionCoefficient: 0.15,
    frictionPlanes: 1, requiredSafetyFactor: 2
  });
  assert.equal(result.slipApplicable, true);
  assert.ok(Number.isFinite(result.slipSafetyFactor));
});

test("a separated joint marks friction slip as not applicable without adding a false failure", () => {
  const result = analyzePreloadedJoint({
    boltCount: 4, nominalDiameter: 10, tensileStressArea: 58,
    proofStrength: 580, yieldStrength: 640, preloadPercent: 0.5,
    nutFactor: 0.2, gripLength: 30, boltElasticModulus: 200000,
    holeDiameter: 11, topSupportDiameter: 18, bottomSupportDiameter: 18,
    coneAngleDeg: 30, layers: [{ thickness: 30, elasticModulus: 200000 }],
    axialLoad: 80000, shearLoad: 1000, frictionCoefficient: 0.15,
    frictionPlanes: 1, requiredSafetyFactor: 2
  });
  assert.equal(result.separated, true);
  assert.equal(result.slipApplicable, true);
  assert.ok(Number.isNaN(result.slipSafetyFactor));
  assert.equal(result.checks.slip, true);
  assert.equal(result.checks.separation, false);
  assert.equal(result.passes, false);
});

test("preloaded-joint engine rejects nonphysical cone geometry instead of extrapolating", () => {
  assert.throws(() => analyzePreloadedJoint({
    boltCount: 4, nominalDiameter: 10, tensileStressArea: 58,
    proofStrength: 580, yieldStrength: 640, preloadPercent: 0.5,
    nutFactor: 0.2, gripLength: 30, boltElasticModulus: 200000,
    holeDiameter: 11, topSupportDiameter: 18, bottomSupportDiameter: 40,
    coneAngleDeg: 30, layers: [{ thickness: 5, elasticModulus: 200000 }]
  }), /do not intersect inside/);
});

test("rejects invalid layer properties", () => {
  assert.throws(() => buildCompressionStack({
    holeDiameter: 10,
    topSupportDiameter: 20,
    bottomSupportDiameter: 20,
    coneAngleDeg: 30,
    layers: [{ thickness: 0, elasticModulus: 200000 }]
  }), /thickness/);
});

function explicitJointCase(overrides = {}) {
  return {
    boltCount: 4,
    nominalDiameter: 10,
    tensileStressArea: 58,
    proofStrength: 580,
    yieldStrength: 640,
    preloadPercent: 0.5,
    nutFactor: 0.2,
    gripLength: 30,
    threadedGripLength: 12,
    boltElasticModulus: 200000,
    holeDiameter: 11,
    topSupportDiameter: 18,
    bottomSupportDiameter: 18,
    coneAngleDeg: 30,
    layers: [
      { id: "plate", thickness: 15, elasticModulus: 200000 },
      { id: "frame", thickness: 15, elasticModulus: 200000 }
    ],
    tensilePathMembers: [
      { id: "plate", thickness: 15, elasticModulus: 200000, tensileArea: 1000 },
      { id: "frame", thickness: 15, elasticModulus: 200000, tensileArea: 2000 }
    ],
    loadingPlaneStart: 5,
    loadingPlaneEnd: 25,
    axialLoad: 0,
    shearLoad: 0,
    frictionCoefficient: 0.15,
    frictionPlanes: 1,
    requiredSafetyFactor: 1,
    ...overrides
  };
}

test("complete joint agrees with independent spring-equilibrium equations before separation", () => {
  const input = explicitJointCase({ axialLoad: 20000, shearLoad: 0 });
  const result = analyzePreloadedJoint(input);
  const preload = input.preloadPercent * input.proofStrength * input.tensileStressArea;
  const axialPerBolt = input.axialLoad / input.boltCount;
  const expectedBoltTension = preload + result.loadFraction * axialPerBolt;
  const expectedClamp = preload - (1 - result.loadFraction) * axialPerBolt;
  assert.equal(result.separated, false);
  assert.ok(Math.abs(result.preload - preload) < 1e-10);
  assert.ok(Math.abs(result.boltTension - expectedBoltTension) < 1e-10);
  assert.ok(Math.abs(result.clampPerBolt - expectedClamp) < 1e-10);
  assert.ok(Math.abs(result.boltTension + result.clampPerBolt -
    (2 * preload + (2 * result.loadFraction - 1) * axialPerBolt)) < 1e-8);
});

test("joint load transfer is continuous at the analytical separation threshold", () => {
  const base = analyzePreloadedJoint(explicitJointCase());
  const preload = base.preload;
  const fraction = base.loadFraction;
  const perBoltAtSeparation = preload / (1 - fraction);
  const totalAtSeparation = perBoltAtSeparation * 4;
  const below = analyzePreloadedJoint(explicitJointCase({
    axialLoad: totalAtSeparation * (1 - 1e-8)
  }));
  const at = analyzePreloadedJoint(explicitJointCase({
    axialLoad: totalAtSeparation
  }));
  const above = analyzePreloadedJoint(explicitJointCase({
    axialLoad: totalAtSeparation * (1 + 1e-8)
  }));
  assert.equal(below.separated, false);
  assert.equal(at.separated, true);
  assert.equal(above.separated, true);
  assert.ok(below.clampPerBolt > 0);
  assert.equal(at.clampPerBolt, 0);
  assert.equal(above.clampPerBolt, 0);
  assert.ok(Math.abs(below.boltTension - perBoltAtSeparation) /
    perBoltAtSeparation < 2e-8);
  assert.ok(Math.abs(at.boltTension - perBoltAtSeparation) /
    perBoltAtSeparation < 1e-10);
  assert.ok(Math.abs(above.boltTension - perBoltAtSeparation * (1 + 1e-8)) /
    perBoltAtSeparation < 2e-8);
});

test("after separation the complete external axial load is carried by each bolt share", () => {
  const input = explicitJointCase({ axialLoad: 80000, shearLoad: 0 });
  const result = analyzePreloadedJoint(input);
  assert.equal(result.separated, true);
  assert.equal(result.clampPerBolt, 0);
  assert.equal(result.boltTension, input.axialLoad / input.boltCount);
  assert.equal(result.checks.separation, false);
  assert.equal(result.passes, false);
});

