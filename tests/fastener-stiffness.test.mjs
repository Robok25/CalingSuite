import test from "node:test";
import assert from "node:assert/strict";
import {
  frustumStiffness,
  buildCompressionStack,
  calculateBoltAxialStiffness,
  calculateLoadSharingFactor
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

test("load sharing uses explicit Ka and never substitutes Kc", () => {
  assert.equal(calculateLoadSharingFactor({
    boltStiffness: 1000,
    tensileLoadPathStiffness: 3000
  }), 0.25);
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
