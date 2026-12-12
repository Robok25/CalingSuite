#!/usr/bin/env python3
"""Geometry-driven reconstruction of NASA/TM-20250005284 Appendix C.

This is an independent verification oracle, not the production JS engine.
It starts from the dimensions/materials of the joint sketch and derives the
seven frustum elements; it does not enter their published diameters/thicknesses.
"""
from __future__ import annotations

import math
import unittest


def frustum_stiffness(E: float, D1: float, dh: float,
                      thickness: float, theta: float) -> float:
    if not all(math.isfinite(v) for v in (E, D1, dh, thickness, theta)):
        raise ValueError("Inputs must be finite.")
    if E <= 0 or D1 <= dh or dh <= 0 or thickness <= 0:
        raise ValueError("Require E>0, D1>dh>0 and thickness>0.")
    if theta < 0 or theta >= math.pi / 2:
        raise ValueError("Require 0 <= theta < pi/2.")
    if theta == 0:
        return E * math.pi * (D1**2 - dh**2) / (4 * thickness)
    D2 = D1 + 2 * thickness * math.tan(theta)
    arg = ((D2 - dh) * (D1 + dh)) / ((D2 + dh) * (D1 - dh))
    if not math.isfinite(arg) or arg <= 1:
        raise ValueError("Invalid frustum geometry.")
    result = math.pi * E * dh * math.tan(theta) / math.log(arg)
    if not math.isfinite(result) or result <= 0:
        raise ValueError("Invalid calculated stiffness.")
    return result


def build_nasa_appendix_c_geometry():
    """Build Appendix C elements from Figure C.1 dimensions and material data.

    Lengths/diameters are inches; E is psi; resulting stiffness is lbf/in.
    """
    # Source dimensions: NASA/TM-20250005284, Appendix C, Figure C.1,
    # Eqs. C.3-C.27. The dimensions below are inputs, not prebuilt elements.
    dh = 0.3835
    head_diameter = 0.704
    nut_diameter = 0.575
    countersink_depth = 0.16
    flange_1 = 0.50
    flange_2 = 0.05
    flange_3 = 1.50
    washer_thickness = 0.078
    theta = math.radians(30.0)

    E_flange_1 = 1.06e7
    E_flange_2 = 1.06e7
    E_flange_3 = 2.90e7
    E_washer = 2.91e7

    # Compression-zone length measured from half the countersink depth
    # to the nut/washer interface (NASA Eq. C.12).
    Lc = (-countersink_depth / 2 + flange_1 + flange_2
          + flange_3 + washer_thickness)
    D_top = (head_diameter + dh) / 2  # NASA engineering idealization, Eq. C.3
    D_bottom = nut_diameter

    # NASA Appendix D, Eq. D.6: nonsymmetric back-to-back frusta.
    Xd = Lc / 2 + (D_bottom - D_top) / (4 * math.tan(theta))

    # Top-side elements I-IV, derived from the countersink and flange stack.
    t_I = (flange_1 - countersink_depth / 2) / 2
    t_II = t_I
    t_III = flange_2
    t_IV = Xd - t_I - t_II - t_III

    D_I = D_top
    D_II = D_I + 2 * t_I * math.tan(theta)
    D_III = D_II + 2 * t_II * math.tan(theta)
    D_IV = D_III + 2 * t_III * math.tan(theta)

    # Bottom-side elements V-VII, built outward from the nut/washer.
    t_VII = washer_thickness
    D_VII = D_bottom
    t_VI = flange_3 / 2
    D_VI = D_VII + 2 * t_VII * math.tan(theta)
    t_V = flange_3 - t_IV - t_VI
    D_V = D_VI + 2 * t_VI * math.tan(theta)

    elements = [
        ("I", E_flange_1, D_I, t_I),
        ("II", E_flange_1, D_II, t_II),
        ("III", E_flange_2, D_III, t_III),
        ("IV", E_flange_3, D_IV, t_IV),
        ("V", E_flange_3, D_V, t_V),
        ("VI", E_flange_3, D_VI, t_VI),
        ("VII", E_washer, D_VII, t_VII),
    ]
    return {
        "dh": dh, "theta": theta, "Lc": Lc, "Xd": Xd,
        "D_top": D_top, "D_bottom": D_bottom,
        "elements": elements,
    }


class NasaGeometryReconstructionTests(unittest.TestCase):
    def test_asymmetric_maximum_diameter_location(self):
        # Appendix C, Eq. C.14: Xd = 1.0375 in, not Lc/2.
        case = build_nasa_appendix_c_geometry()
        self.assertAlmostEqual(case["Lc"], 2.048, places=12)
        self.assertAlmostEqual(case["Xd"], 1.0375, delta=5e-5)
        self.assertNotAlmostEqual(case["Xd"], case["Lc"] / 2, places=5)

    def test_derived_seven_element_geometry_matches_published_dimensions(self):
        case = build_nasa_appendix_c_geometry()
        expected = [
            # name, minor diameter (in), thickness (in), E (psi)
            ("I",   0.54375, 0.2100, 1.06e7),
            ("II",  0.78624, 0.2100, 1.06e7),
            ("III", 1.0287,  0.0500, 1.06e7),
            ("IV",  1.0864,  0.5675, 2.90e7),
            ("V",   1.5311,  0.1825, 2.90e7),
            ("VI",  0.66507, 0.7500, 2.90e7),
            ("VII", 0.5750,  0.0780, 2.91e7),
        ]
        self.assertEqual(len(case["elements"]), 7)
        for actual, target in zip(case["elements"], expected):
            name, E, D, t = actual
            exp_name, exp_D, exp_t, exp_E = target
            with self.subTest(element=name):
                self.assertEqual(name, exp_name)
                self.assertAlmostEqual(E, exp_E, delta=abs(exp_E) * 1e-12)
                self.assertAlmostEqual(D, exp_D, delta=7e-5)
                self.assertAlmostEqual(t, exp_t, delta=7e-5)

    def test_derived_element_stiffnesses_match_nasa(self):
        case = build_nasa_appendix_c_geometry()
        expected = {
            "I": 10_697_723.5641,
            "II": 26_060_911.7106,
            "III": 161_571_728.376,
            "IV": 69_552_630.2608,
            "V": 314_376_726.529,
            "VI": 25_122_134.4416,
            "VII": 68_460_194.9079,
        }
        for name, E, D, t in case["elements"]:
            with self.subTest(element=name):
                actual = frustum_stiffness(E, D, case["dh"], t, case["theta"])
                self.assertAlmostEqual(actual, expected[name],
                                       delta=expected[name] * 2e-4)

    def test_total_compression_stiffness_matches_nasa(self):
        case = build_nasa_appendix_c_geometry()
        stiffnesses = [
            frustum_stiffness(E, D, case["dh"], t, case["theta"])
            for _, E, D, t in case["elements"]
        ]
        kc = 1 / sum(1 / k for k in stiffnesses)
        self.assertAlmostEqual(kc, 4_761_678.0, delta=4_761_678.0 * 1e-5)

    def test_geometry_rejects_nonphysical_intersection(self):
        # If the computed maximum diameter lies outside the compression zone,
        # the assumed back-to-back frusta do not intersect within the stack.
        Lc, Du, Dl, theta = 2.0, 2.0, 0.1, math.radians(30)
        xd = Lc / 2 + (Dl - Du) / (4 * math.tan(theta))
        self.assertFalse(0 < xd < Lc)


if __name__ == "__main__":
    unittest.main(verbosity=2)
