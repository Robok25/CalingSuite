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
  layers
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
  const totalThickness = stack.reduce((sum, layer) => sum + layer.thickness, 0);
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
    if (intersectionPosition !== null &&
        intersectionPosition > z0 + 1e-10 &&
        intersectionPosition < z1 - 1e-10) {
      cuts.push(intersectionPosition);
    }
    cuts.push(z1);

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

export {
  frustumStiffness,
  buildCompressionStack,
  calculateBoltAxialStiffness,
  calculateLoadSharingFactor
};
