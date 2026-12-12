/**
 * Geometric stiffness model for a coaxial, axisymmetric preloaded joint.
 * Units must be consistent: N, mm, MPa -> stiffness N/mm.
 * This module does not calculate load-introduction stiffness Ka.
 */

const finitePositive = (value) => Number.isFinite(value) && value > 0;

function assertFinitePositive(value, label) {
  if (!finitePositive(value)) {
    throw new RangeError(`${label} must be a finite value greater than zero.`);
  }
}

function frustumStiffness({ elasticModulus, holeDiameter, smallEndDiameter, thickness, coneAngleDeg }) {
  assertFinitePositive(elasticModulus, "elasticModulus");
  assertFinitePositive(holeDiameter, "holeDiameter");
  assertFinitePositive(thickness, "thickness");
  if (!Number.isFinite(smallEndDiameter) || smallEndDiameter <= holeDiameter) {
    throw new RangeError("smallEndDiameter must be greater than holeDiameter.");
  }
  if (!Number.isFinite(coneAngleDeg) || coneAngleDeg < 0 || coneAngleDeg >= 90) {
    throw new RangeError("coneAngleDeg must be in [0, 90).");
  }

  const theta = coneAngleDeg * Math.PI / 180;
  if (coneAngleDeg === 0) {
    return elasticModulus * Math.PI * (smallEndDiameter ** 2 - holeDiameter ** 2) /
      (4 * thickness);
  }

  const tangent = Math.tan(theta);
  const largeEndDiameter = smallEndDiameter + 2 * thickness * tangent;
  const numerator = (largeEndDiameter - holeDiameter) * (smallEndDiameter + holeDiameter);
  const denominator = (largeEndDiameter + holeDiameter) * (smallEndDiameter - holeDiameter);
  const ratio = numerator / denominator;
  if (!Number.isFinite(ratio) || ratio <= 1) {
    throw new RangeError("Frustum geometry produces an invalid logarithm argument.");
  }

  const stiffness = Math.PI * elasticModulus * holeDiameter * tangent / Math.log(ratio);
  if (!finitePositive(stiffness)) {
    throw new RangeError("Frustum stiffness is not finite and positive.");
  }
  return stiffness;
}

function validateLayers(layers) {
  if (!Array.isArray(layers) || layers.length === 0) {
    throw new TypeError("layers must contain at least one material layer.");
  }
  return layers.map((layer, index) => {
    if (!layer || typeof layer !== "object") {
      throw new TypeError(`layers[${index}] must be an object.`);
    }
    assertFinitePositive(layer.thickness, `layers[${index}].thickness`);
    assertFinitePositive(layer.elasticModulus, `layers[${index}].elasticModulus`);
    if (layer.outerDiameter !== undefined) {
      assertFinitePositive(layer.outerDiameter, `layers[${index}].outerDiameter`);
    }
    return {
      id: layer.id ?? `layer-${index + 1}`,
      material: layer.material ?? "Not specified",
      thickness: layer.thickness,
      elasticModulus: layer.elasticModulus,
      outerDiameter: layer.outerDiameter
    };
  });
}

/**
 * Builds the compression cone envelope and calculates Kc.
 *
 * Dtop and Dbottom are the effective bearing diameters at the two ends.
 * The envelope is the smaller of the two expanding cones at each axial
 * position. Each physical layer is split at the cone-intersection plane.
 *
 * Finite plate-edge clipping is not solved: if outerDiameter is supplied,
 * the model rejects any layer where the cone reaches that boundary.
 */
function buildCompressionStack({
  holeDiameter,
  topSupportDiameter,
  bottomSupportDiameter,
  coneAngleDeg = 30,
  layers,
  splitPositions = []
}) {
  assertFinitePositive(holeDiameter, "holeDiameter");
  assertFinitePositive(topSupportDiameter, "topSupportDiameter");
  assertFinitePositive(bottomSupportDiameter, "bottomSupportDiameter");
  if (topSupportDiameter <= holeDiameter || bottomSupportDiameter <= holeDiameter) {
    throw new RangeError("Both bearing diameters must exceed the through-hole diameter.");
  }
  if (!Number.isFinite(coneAngleDeg) || coneAngleDeg < 0 || coneAngleDeg >= 90) {
    throw new RangeError("coneAngleDeg must be in [0, 90).");
  }

  const stack = validateLayers(layers);
  if (!Array.isArray(splitPositions) || splitPositions.some(x => !Number.isFinite(x) || x < 0)) {
    throw new RangeError("splitPositions must be an array of nonnegative finite coordinates.");
  }
  const totalThickness = stack.reduce((sum, layer) => sum + layer.thickness, 0);
  if (splitPositions.some(x => x > totalThickness)) {
    throw new RangeError("Every split position must lie inside the member stack.");
  }
  const normalizedSplits = [...new Set(splitPositions)].sort((a, b) => a - b);
  const theta = coneAngleDeg * Math.PI / 180;
  const tanTheta = Math.tan(theta);
  let intersectionPosition = null;
  let maximumDiameter = null;

  if (coneAngleDeg === 0) {
    if (Math.abs(topSupportDiameter - bottomSupportDiameter) > 1e-9) {
      throw new RangeError("Parallel cylindrical compression fields require equal support diameters.");
    }
    maximumDiameter = topSupportDiameter;
  } else {
    intersectionPosition = totalThickness / 2 +
      (bottomSupportDiameter - topSupportDiameter) / (4 * tanTheta);
    if (!(intersectionPosition > 0 && intersectionPosition < totalThickness)) {
      const error = new RangeError("The two compression cones do not intersect inside the member stack.");
      error.code = "NO_INTERNAL_CONE_INTERSECTION";
      throw error;
    }
    maximumDiameter = topSupportDiameter + 2 * intersectionPosition * tanTheta;
  }

  const diameterAt = (z) => {
    if (coneAngleDeg === 0) return topSupportDiameter;
    const fromTop = topSupportDiameter + 2 * z * tanTheta;
    const fromBottom = bottomSupportDiameter + 2 * (totalThickness - z) * tanTheta;
    return Math.min(fromTop, fromBottom);
  };

  const segments = [];
  let z0 = 0;
  for (const layer of stack) {
    const z1 = z0 + layer.thickness;
    const cuts = [z0];
    for (const split of normalizedSplits) {
      if (split > z0 + 1e-10 && split < z1 - 1e-10) cuts.push(split);
    }
    if (intersectionPosition !== null &&
        intersectionPosition > z0 + 1e-10 &&
        intersectionPosition < z1 - 1e-10) {
      cuts.push(intersectionPosition);
    }
    cuts.push(z1);
    cuts.sort((a, b) => a - b);

    for (let index = 0; index < cuts.length - 1; index += 1) {
      const start = cuts[index];
      const end = cuts[index + 1];
      const startDiameter = diameterAt(start);
      const endDiameter = diameterAt(end);
      const smallEndDiameter = Math.min(startDiameter, endDiameter);
      const segmentThickness = end - start;

      if (layer.outerDiameter !== undefined) {
        const localMaximum = Math.max(startDiameter, endDiameter);
        if (localMaximum > layer.outerDiameter + 1e-9) {
          const error = new RangeError(
            `Compression cone exceeds the supplied outer diameter in ${layer.id}; edge clipping is outside this model.`
          );
          error.code = "CONE_EXCEEDS_MEMBER_EDGE";
          throw error;
        }
      }

      const stiffness = frustumStiffness({
        elasticModulus: layer.elasticModulus,
        holeDiameter,
        smallEndDiameter,
        thickness: segmentThickness,
        coneAngleDeg
      });

      segments.push({
        id: `${layer.id}-segment-${index + 1}`,
        layerId: layer.id,
        material: layer.material,
        elasticModulus: layer.elasticModulus,
        zStart: start,
        zEnd: end,
        thickness: segmentThickness,
        smallEndDiameter,
        largeEndDiameter: Math.max(startDiameter, endDiameter),
        stiffness
      });
    }
    z0 = z1;
  }

  const totalCompliance = segments.reduce((sum, segment) => sum + 1 / segment.stiffness, 0);
  const compressionStiffness = 1 / totalCompliance;

  return {
    method: "axisymmetric-back-to-back-frusta",
    assumptions: [
      "Coaxial circular through-hole and bearing surfaces.",
      "Linear-elastic isotropic layers with constant modulus per layer.",
      "Common cone semi-angle on both sides.",
      "No plate-edge clipping, adjacent-hole interaction, local bending, or prying.",
      "Kc describes the compression field only; it is not Ka."
    ],
    totalThickness,
    coneAngleDeg,
    intersectionPosition,
    maximumDiameter,
    splitPositions: normalizedSplits,
    segments,
    compressionStiffness,
    compressionCompliance: totalCompliance
  };
}

/**
 * Axial bolt stiffness from serial shank/thread segments.
 * Each segment: { length, area, elasticModulus }.
 */
function calculateBoltAxialStiffness(segments) {
  if (!Array.isArray(segments) || segments.length === 0) {
    throw new TypeError("Bolt segments must contain at least one segment.");
  }
  const compliance = segments.reduce((sum, segment, index) => {
    assertFinitePositive(segment.length, `segments[${index}].length`);
    assertFinitePositive(segment.area, `segments[${index}].area`);
    assertFinitePositive(segment.elasticModulus, `segments[${index}].elasticModulus`);
    return sum + segment.length / (segment.elasticModulus * segment.area);
  }, 0);
  return 1 / compliance;
}

/**
 * Ideal load-sharing factor for a separately established Ka.
 * This deliberately does not infer Ka from Kc.
 */
function calculateLoadSharingFactor({ boltStiffness, tensileLoadPathStiffness }) {
  assertFinitePositive(boltStiffness, "boltStiffness");
  assertFinitePositive(tensileLoadPathStiffness, "tensileLoadPathStiffness");
  return boltStiffness / (boltStiffness + tensileLoadPathStiffness);
}

/**
 * Calculates SBLIF from an explicit one-dimensional tensile load path.
 * NASA/TM-20250005284 Eqs. (30)-(33), (51)-(53).
 * Coordinates are measured from the first bearing plane.
 * Member areas are analyst-defined tensile-path effective areas, not Kc areas.
 */
function calculateSblif({ members, loadingPlaneStart, loadingPlaneEnd, boltStiffness }) {
  if (!Array.isArray(members) || members.length === 0) {
    throw new TypeError("members must contain at least one tensile-path member.");
  }
  assertFinitePositive(boltStiffness, "boltStiffness");
  const normalized = members.map((member, index) => {
    if (!member || typeof member !== "object") throw new TypeError(`members[${index}] must be an object.`);
    assertFinitePositive(member.thickness, `members[${index}].thickness`);
    assertFinitePositive(member.elasticModulus, `members[${index}].elasticModulus`);
    assertFinitePositive(member.tensileArea, `members[${index}].tensileArea`);
    return {
      id: member.id ?? `member-${index + 1}`,
      thickness: member.thickness,
      elasticModulus: member.elasticModulus,
      tensileArea: member.tensileArea
    };
  });
  const totalThickness = normalized.reduce((sum, member) => sum + member.thickness, 0);
  if (!Number.isFinite(loadingPlaneStart) || !Number.isFinite(loadingPlaneEnd) ||
      loadingPlaneStart < 0 || loadingPlaneEnd > totalThickness ||
      loadingPlaneEnd <= loadingPlaneStart) {
    throw new RangeError("Loading planes must satisfy 0 <= start < end <= totalThickness.");
  }

  const path = (from, to) => {
    let z0 = 0;
    let compliance = 0;
    const segments = [];
    for (const member of normalized) {
      const z1 = z0 + member.thickness;
      const a = Math.max(z0, from);
      const b = Math.min(z1, to);
      if (b > a) {
        const length = b - a;
        const flexibility = length / (member.elasticModulus * member.tensileArea);
        compliance += flexibility;
        segments.push({
          memberId: member.id, zStart: a, zEnd: b, length,
          elasticModulus: member.elasticModulus,
          tensileArea: member.tensileArea,
          compliance: flexibility
        });
      }
      z0 = z1;
    }
    return { compliance, stiffness: compliance === 0 ? Infinity : 1 / compliance, segments };
  };

  const full = path(0, totalThickness);
  const relieving = path(loadingPlaneStart, loadingPlaneEnd);
  const upper = path(0, loadingPlaneStart);
  const lower = path(loadingPlaneEnd, totalThickness);
  const compressedCompliance = upper.compliance + lower.compliance;
  const compressedStiffness = compressedCompliance === 0 ? Infinity : 1 / compressedCompliance;
  const n = full.stiffness / relieving.stiffness;
  const nCheck = compressedCompliance === 0 ? 1 : 1 - full.stiffness / compressedStiffness;
  if (!Number.isFinite(n) || n <= 0 || n > 1 + 1e-10 || Math.abs(n - nCheck) > 1e-9) {
    throw new RangeError("The tensile load-path stiffness partition is not physically consistent.");
  }
  // NASA/TM-20250005284 Eq. (25): phi = Kb / (Kb + Ka).
  // Ka is the full clamped-member tensile load-path stiffness.
  const phi = boltStiffness / (boltStiffness + full.stiffness);
  return {
    method: "stiffness-based-load-introduction-factor",
    totalThickness,
    loadingPlaneStart,
    loadingPlaneEnd,
    totalPathStiffness: full.stiffness,
    relievingPathStiffness: relieving.stiffness,
    compressedRegionStiffness: compressedStiffness,
    sblif: Math.min(1, n),
    stiffnessFactor: phi,
    boltLoadFraction: Math.min(1, n) * phi,
    paths: {
      total: full.segments,
      relieving: relieving.segments,
      compressedUpper: upper.segments,
      compressedLower: lower.segments
    },
    assumptions: [
      "One-dimensional axial tensile load path with piecewise-constant E and effective area.",
      "Two loading planes perpendicular to the bolt axis, selected by engineering judgment.",
      "No bending, prying, multiple non-collinear load-introduction regions, or nonlinear contact.",
      "Tensile-path areas are explicit inputs and are not inferred from compression-zone Kc."
    ]
  };
}

/**
 * NASA-style analytical approximation: use the compression-zone frusta as
 * surrogates for Ka and its subregions. This is explicitly approximate.
 * Loading planes must coincide with segment boundaries; pass them as
 * splitPositions to buildCompressionStack.
 */
function calculateSblifUsingCompressionApproximation({
  compressionStack,
  loadingPlaneStart,
  loadingPlaneEnd,
  boltStiffness
}) {
  if (!compressionStack || !Array.isArray(compressionStack.segments) ||
      compressionStack.segments.length === 0) {
    throw new TypeError("compressionStack must be a result from buildCompressionStack.");
  }
  assertFinitePositive(boltStiffness, "boltStiffness");
  const totalThickness = compressionStack.totalThickness;
  if (!Number.isFinite(loadingPlaneStart) || !Number.isFinite(loadingPlaneEnd) ||
      loadingPlaneStart < 0 || loadingPlaneEnd > totalThickness ||
      loadingPlaneEnd <= loadingPlaneStart) {
    throw new RangeError("Loading planes must satisfy 0 <= start < end <= totalThickness.");
  }
  const tol = 1e-8 * Math.max(1, totalThickness);
  const boundaries = new Set([0, totalThickness]);
  for (const segment of compressionStack.segments) {
    boundaries.add(segment.zStart);
    boundaries.add(segment.zEnd);
  }
  const isBoundary = (x) => [...boundaries].some(b => Math.abs(b - x) <= tol);
  if (!isBoundary(loadingPlaneStart) || !isBoundary(loadingPlaneEnd)) {
    const error = new RangeError("Loading planes must coincide with segment boundaries; rebuild with splitPositions.");
    error.code = "LOAD_PLANES_MUST_SPLIT_ELEMENTS";
    throw error;
  }

  let totalCompliance = 0;
  let relievingCompliance = 0;
  let compressedCompliance = 0;
  const relievingSegments = [];
  const compressedSegments = [];
  for (const segment of compressionStack.segments) {
    const flexibility = 1 / segment.stiffness;
    totalCompliance += flexibility;
    if (segment.zStart >= loadingPlaneStart - tol &&
        segment.zEnd <= loadingPlaneEnd + tol) {
      relievingCompliance += flexibility;
      relievingSegments.push(segment);
    } else {
      compressedCompliance += flexibility;
      compressedSegments.push(segment);
    }
  }
  const relievingLength = relievingSegments.reduce((sum, s) => sum + s.thickness, 0);
  if (Math.abs(relievingLength - (loadingPlaneEnd - loadingPlaneStart)) > tol) {
    throw new RangeError("Compression segments do not continuously cover the relieving load path.");
  }
  const Kc = 1 / totalCompliance;
  const Krel = 1 / relievingCompliance;
  const Kcomp = compressedCompliance === 0 ? Infinity : 1 / compressedCompliance;
  const n = Kc / Krel;
  const nCheck = compressedCompliance === 0 ? 1 : 1 - Kc / Kcomp;
  if (!Number.isFinite(n) || n <= 0 || n > 1 + 1e-10 || Math.abs(n - nCheck) > 1e-9) {
    throw new RangeError("Compression-zone SBLIF approximation is not physically consistent.");
  }
  const phi = boltStiffness / (boltStiffness + Kc);
  return {
    method: "compression-zone-surrogate-sblif",
    isApproximation: true,
    compressionStiffness: Kc,
    relievingPathStiffness: Krel,
    compressedRegionStiffness: Kcomp,
    sblif: Math.min(1, n),
    stiffnessFactor: phi,
    boltLoadFraction: Math.min(1, n) * phi,
    relievingSegments,
    compressedSegments,
    warning: "Ka is approximated by Kc and the tensile load-path subregions by compression-zone frusta. This is not a physically exact tensile-path model."
  };
}

/**
 * Complete linear-elastic preloaded-joint analysis used by the UI.
 * When tensilePathMembers are supplied, SBLIF and Ka are calculated from
 * the explicit one-dimensional tensile load path. Otherwise the function
 * retains the labelled compression-cone surrogate for backward compatibility.
 * Neither method is a 3-D tensile-path solution.
 * Units: N, mm, MPa -> N/mm, N·mm, MPa.
 */
function analyzePreloadedJoint(input) {
  const {
    boltCount, nominalDiameter, tensileStressArea, proofStrength, yieldStrength,
    preloadPercent, nutFactor, gripLength, threadedGripLength = gripLength, boltElasticModulus,
    holeDiameter, topSupportDiameter, bottomSupportDiameter, coneAngleDeg = 30,
    layers, tensilePathMembers = null, loadingPlaneStart = 0, loadingPlaneEnd,
    axialLoad = 0, shearLoad = 0, frictionCoefficient = 0.15,
    frictionPlanes = 1, requiredSafetyFactor = 2, shearPlane = "thread"
  } = input ?? {};

  for (const [value, name] of [
    [boltCount, "boltCount"], [nominalDiameter, "nominalDiameter"],
    [tensileStressArea, "tensileStressArea"], [proofStrength, "proofStrength"],
    [yieldStrength, "yieldStrength"], [nutFactor, "nutFactor"],
    [gripLength, "gripLength"], [boltElasticModulus, "boltElasticModulus"],
    [holeDiameter, "holeDiameter"], [topSupportDiameter, "topSupportDiameter"],
    [bottomSupportDiameter, "bottomSupportDiameter"], [requiredSafetyFactor, "requiredSafetyFactor"]
  ]) assertFinitePositive(value, name);
  if (!Number.isInteger(boltCount)) throw new RangeError("boltCount must be an integer.");
  if (!Number.isFinite(preloadPercent) || preloadPercent < 0.1 || preloadPercent > 0.85) {
    throw new RangeError("preloadPercent must be between 0.1 and 0.85.");
  }
  if (!Number.isFinite(axialLoad) || axialLoad < 0 || !Number.isFinite(shearLoad) || shearLoad < 0) {
    throw new RangeError("External loads must be finite and nonnegative.");
  }
  if (!Number.isFinite(frictionCoefficient) || frictionCoefficient < 0 || frictionCoefficient > 1) {
    throw new RangeError("frictionCoefficient must be between 0 and 1.");
  }
  if (!Number.isInteger(frictionPlanes) || frictionPlanes < 1) {
    throw new RangeError("frictionPlanes must be a positive integer.");
  }
  if (!["thread", "shank"].includes(shearPlane)) throw new RangeError("shearPlane must be thread or shank.");
  if (!Number.isFinite(threadedGripLength) || threadedGripLength < 0 || threadedGripLength > gripLength) {
    throw new RangeError("threadedGripLength must satisfy 0 <= threadedGripLength <= gripLength.");
  }
  const totalThickness = layers?.reduce((sum, layer) => sum + layer.thickness, 0);
  const loadEnd = loadingPlaneEnd ?? totalThickness;
  const compressionStack = buildCompressionStack({
    holeDiameter, topSupportDiameter, bottomSupportDiameter, coneAngleDeg, layers,
    splitPositions: [loadingPlaneStart, loadEnd]
  });
  // Shigley-style effective bolt length: grip plus half a nominal diameter.
  // The 0.5d head/nut engagement allowance is assigned to the threaded segment.
  const shankGripLength = gripLength - threadedGripLength;
  const effectiveThreadLength = threadedGripLength + 0.5 * nominalDiameter;
  const boltStiffnessSegments = [];
  if (shankGripLength > 0) {
    boltStiffnessSegments.push({
      id: "smooth-shank",
      length: shankGripLength,
      area: Math.PI * nominalDiameter ** 2 / 4,
      elasticModulus: boltElasticModulus
    });
  }
  boltStiffnessSegments.push({
    id: "threaded-section-and-engagement",
    length: effectiveThreadLength,
    area: tensileStressArea,
    elasticModulus: boltElasticModulus
  });
  const boltGripLength = gripLength + 0.5 * nominalDiameter;
  const boltStiffness = calculateBoltAxialStiffness(boltStiffnessSegments);
  let loadIntroduction;
  if (tensilePathMembers !== null) {
    if (!Array.isArray(tensilePathMembers) || tensilePathMembers.length === 0) {
      throw new TypeError("tensilePathMembers must be a nonempty array when supplied.");
    }
    const tensilePathThickness = tensilePathMembers.reduce((sum, member) => sum + member.thickness, 0);
    if (!Number.isFinite(tensilePathThickness) ||
        Math.abs(tensilePathThickness - compressionStack.totalThickness) >
          1e-8 * Math.max(1, compressionStack.totalThickness)) {
      throw new RangeError("Tensile-path member thicknesses must sum to the compressed package thickness.");
    }
    loadIntroduction = calculateSblif({
      members: tensilePathMembers, loadingPlaneStart, loadingPlaneEnd: loadEnd, boltStiffness
    });
  } else {
    loadIntroduction = calculateSblifUsingCompressionApproximation({
      compressionStack, loadingPlaneStart, loadingPlaneEnd: loadEnd, boltStiffness
    });
  }
  const phi = loadIntroduction.stiffnessFactor;
  const loadFraction = loadIntroduction.boltLoadFraction;
  const preload = preloadPercent * proofStrength * tensileStressArea;
  const torque = nutFactor * preload * nominalDiameter / 1000;
  const axialPerBolt = axialLoad / boltCount;
  const shearPerBolt = shearLoad / boltCount;
  const clampTheoretical = preload - (1 - loadFraction) * axialPerBolt;
  const separated = clampTheoretical <= 0;
  const clampPerBolt = Math.max(0, clampTheoretical);
  const boltTension = separated ? axialPerBolt : preload + loadFraction * axialPerBolt;
  const shearArea = shearPlane === "shank"
    ? Math.PI * nominalDiameter ** 2 / 4
    : tensileStressArea;
  const axialStress = boltTension / tensileStressArea;
  const shearStress = shearPerBolt / shearArea;
  const vonMises = Math.sqrt(axialStress ** 2 + 3 * shearStress ** 2);
  const separationLoad = boltCount * preload / (1 - loadFraction);
  const separationSafetyFactor = axialLoad === 0 ? Infinity : separationLoad / axialLoad;
  const totalClamp = boltCount * clampPerBolt;
  const slipCapacity = frictionCoefficient * totalClamp * frictionPlanes;
  const slipApplicable = shearLoad > 0;
  const slipSafetyFactor = !slipApplicable || separated ? NaN : slipCapacity / shearLoad;
  const yieldSafetyFactor = vonMises === 0 ? Infinity : yieldStrength / vonMises;
  const proofSafetyFactor = vonMises === 0 ? Infinity : proofStrength / vonMises;
  const checks = {
    boltYield: yieldSafetyFactor >= requiredSafetyFactor,
    boltProof: proofSafetyFactor >= requiredSafetyFactor,
    separation: !separated && separationSafetyFactor >= requiredSafetyFactor,
    slip: !slipApplicable || separated || slipSafetyFactor >= requiredSafetyFactor
  };
  return {
    method: loadIntroduction.method,
    isApproximation: Boolean(loadIntroduction.isApproximation),
    compressionStack,
    loadIntroduction,
    boltGripLength,
    threadedGripLength,
    shankGripLength,
    effectiveThreadLength,
    boltStiffnessSegments,
    boltStiffness,
    compressionStiffness: compressionStack.compressionStiffness,
    sblif: loadIntroduction.sblif,
    stiffnessFactor: phi,
    loadFraction,
    preload,
    torque,
    axialPerBolt,
    shearPerBolt,
    clampTheoretical,
    separated,
    clampPerBolt,
    boltTension,
    shearArea,
    axialStress,
    shearStress,
    vonMises,
    separationLoad,
    separationSafetyFactor,
    totalClamp,
    slipCapacity,
    slipApplicable,
    slipSafetyFactor,
    yieldSafetyFactor,
    proofSafetyFactor,
    checks,
    passes: Object.values(checks).every(Boolean)
  };
}

export {
  frustumStiffness,
  buildCompressionStack,
  calculateBoltAxialStiffness,
  calculateLoadSharingFactor,
  calculateSblif,
  calculateSblifUsingCompressionApproximation,
  analyzePreloadedJoint
};
