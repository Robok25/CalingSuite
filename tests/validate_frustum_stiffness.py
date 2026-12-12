#!/usr/bin/env python3
"""Independent verification oracle for annular frustum axial stiffness.

Run from the repository root:
    python3 tests/validate_frustum_stiffness.py

Uses only the Python standard library. This is a verification oracle, not the
production CalingSuite calculation engine.
"""
from __future__ import annotations

import math
import unittest


def frustum_stiffness_closed(E: float, D1: float, dh: float,
                             thickness: float, theta_rad: float) -> float:
    """Closed-form NASA/TM-20250005284 Eq. (F.27), consistent units."""
    if not all(math.isfinite(v) for v in (E, D1, dh, thickness, theta_rad)):
        raise ValueError("All inputs must be finite.")
    if E <= 0 or thickness <= 0 or dh <= 0 or D1 <= dh:
        raise ValueError("Require E>0, t>0 and D1>dh>0.")
    if theta_rad < 0 or theta_rad >= math.pi / 2:
        raise ValueError("Require 0 <= theta < pi/2.")

    if theta_rad == 0:
        return E * math.pi * (D1 * D1 - dh * dh) / (4 * thickness)

    D2 = D1 + 2 * thickness * math.tan(theta_rad)
    numerator = (D2 - dh) * (D1 + dh)
    denominator = (D2 + dh) * (D1 - dh)
    log_argument = numerator / denominator
    if not math.isfinite(log_argument) or log_argument <= 1:
        raise ValueError("Invalid frustum geometry/logarithm domain.")
    result = math.pi * E * dh * math.tan(theta_rad) / math.log(log_argument)
    if not math.isfinite(result) or result <= 0:
        raise ValueError("Calculated stiffness is not finite and positive.")
    return result


def frustum_stiffness_integral(E: float, D1: float, dh: float,
                               thickness: float, theta_rad: float,
                               intervals: int = 20000) -> float:
    """Independent composite-Simpson integration of integral(dx/(E*A(x)))."""
    if intervals <= 0 or intervals % 2:
        raise ValueError("Simpson integration requires a positive even interval count.")
    dx = thickness / intervals

    def flexibility_density(x: float) -> float:
        diameter = D1 + 2 * x * math.tan(theta_rad)
        area = math.pi / 4 * (diameter * diameter - dh * dh)
        if area <= 0:
            raise ValueError("Cross-sectional area must remain positive.")
        return 1 / (E * area)

    total = flexibility_density(0) + flexibility_density(thickness)
    for i in range(1, intervals):
        total += (4 if i % 2 else 2) * flexibility_density(i * dx)
    flexibility = total * dx / 3
    return 1 / flexibility


def series_stiffness(*stiffnesses: float) -> float:
    if not stiffnesses or any(not math.isfinite(k) or k <= 0 for k in stiffnesses):
        raise ValueError("Every series stiffness must be finite and positive.")
    return 1 / sum(1 / k for k in stiffnesses)


class FrustumStiffnessTests(unittest.TestCase):
    def test_nasa_tm_2025_appendix_c_example(self):
        # NASA/TM-20250005284, Appendix C, element I (values reproduced in project spec).
        E = 10.6e6       # psi
        D1 = 0.54375     # in
        dh = 0.3835      # in
        t = 0.21         # in
        theta = math.radians(30)
        expected = 10_697_723.5641  # lbf/in
        actual = frustum_stiffness_closed(E, D1, dh, t, theta)
        self.assertAlmostEqual(actual, expected, delta=expected * 1e-8)


    def test_nasa_appendix_c_seven_element_compression_zone(self):
        # NASA/TM-20250005284 Appendix C, Eqs. (C.5) through (C.27), and (C.29).
        # The source rounds some intermediate diameters and element stiffnesses.
        dh = 0.3835
        theta = math.radians(30)
        elements = [
            ("I",   1.06e7, 0.54375, 0.2100, 10_697_723.5641),
            ("II",  1.06e7, 0.78624, 0.2100, 26_060_911.7106),
            ("III", 1.06e7, 1.0287,  0.0500, 161_571_728.376),
            ("IV",  2.90e7, 1.0864,  0.5675, 69_552_630.2608),
            ("V",   2.90e7, 1.5311,  0.1825, 314_376_726.529),
            ("VI",  2.90e7, 0.66507, 0.7500, 25_122_134.4416),
            ("VII", 2.91e7, 0.5750,  0.0780, 68_460_194.9079),
        ]
        calculated = []
        for name, E, D1, thickness, published in elements:
            with self.subTest(element=name):
                actual = frustum_stiffness_closed(E, D1, dh, thickness, theta)
                self.assertAlmostEqual(actual, published, delta=published * 1e-8)
                calculated.append(actual)

        # Seven frusta are in series. The small residual is caused by rounded
        # dimensions/stiffnesses printed in the NASA worked example.
        reproduced_kc = series_stiffness(*calculated)
        nasa_reported_kc = 4_761_678.0  # lbf/in, Eq. (C.29)
        self.assertAlmostEqual(reproduced_kc, nasa_reported_kc,
                               delta=nasa_reported_kc * 2e-6)

    def test_closed_form_matches_independent_integral(self):
        cases = [
            (200_000.0, 18.0, 11.0, 10.0, math.radians(30)),
            (70_000.0, 20.0, 12.0, 8.0, math.radians(21.8)),
            (200_000.0, 20.0, 12.0, 5.0, 0.0),
        ]
        for case in cases:
            with self.subTest(case=case):
                closed = frustum_stiffness_closed(*case)
                integrated = frustum_stiffness_integral(*case)
                self.assertAlmostEqual(closed, integrated, delta=closed * 2e-9)

    def test_cylindrical_limit(self):
        E, D1, dh, t = 200_000.0, 20.0, 12.0, 5.0
        expected = E * math.pi * (D1**2 - dh**2) / (4 * t)
        self.assertAlmostEqual(frustum_stiffness_closed(E, D1, dh, t, 0), expected)

    def test_series_layers_and_material_change(self):
        k_steel = frustum_stiffness_closed(
            200_000, 18, 11, 10, math.radians(30))
        k_aluminum = frustum_stiffness_closed(
            70_000, 18, 11, 12, math.radians(30))
        combined = series_stiffness(k_steel, k_aluminum)
        self.assertAlmostEqual(combined, 1_509_991.2171079111, delta=0.02)
        self.assertLess(combined, min(k_steel, k_aluminum))

    def test_stiffness_scales_linearly_with_modulus(self):
        base = frustum_stiffness_closed(100_000, 18, 11, 10, math.radians(30))
        doubled = frustum_stiffness_closed(200_000, 18, 11, 10, math.radians(30))
        self.assertAlmostEqual(doubled, 2 * base, delta=base * 1e-12)

    def test_invalid_geometry_is_rejected(self):
        invalid_cases = [
            (200_000, 10, 10, 5, math.radians(30)),
            (200_000, 10, 11, 5, math.radians(30)),
            (200_000, 12, 10, 0, math.radians(30)),
            (200_000, 12, 10, 5, math.pi / 2),
            (0, 12, 10, 5, math.radians(30)),
        ]
        for case in invalid_cases:
            with self.subTest(case=case), self.assertRaises(ValueError):
                frustum_stiffness_closed(*case)

    def test_unit_conversion_invariance(self):
        # 1 in = 25.4 mm; 1 psi = 0.006894757293168 MPa.
        psi_to_mpa = 0.006894757293168
        inch_to_mm = 25.4
        imperial = frustum_stiffness_closed(
            10.6e6, 0.54375, 0.3835, 0.21, math.radians(30))
        metric = frustum_stiffness_closed(
            10.6e6 * psi_to_mpa,
            0.54375 * inch_to_mm,
            0.3835 * inch_to_mm,
            0.21 * inch_to_mm,
            math.radians(30))
        # N/mm to lbf/in conversion: multiply by 4.4482216152605 / 25.4.
        n_per_mm_to_lbf_per_in = 25.4 / 4.4482216152605
        self.assertAlmostEqual(
            metric * n_per_mm_to_lbf_per_in, imperial, delta=imperial * 2e-12)


if __name__ == "__main__":
    unittest.main(verbosity=2)
