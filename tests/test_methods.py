import math

from methods.common import NumericalError, parse_function
from methods.golden_section import golden_section_search
from methods.secant import secant_root
import pytest


def test_golden_section_minimum():
    result = golden_section_search("(x - 2.4)^2 + 1.2", 0, 5, 1e-7, 100, "min")
    assert result["success"]
    assert abs(result["optimal_x"] - 2.4) < 1e-6
    assert abs(result["function_value"] - 1.2) < 1e-10
    assert result["final_interval"][1] - result["final_interval"][0] <= 1e-7


def test_golden_section_maximum():
    result = golden_section_search("-(x - 1)^2 + 4", -2, 3, 1e-7, 100, "max")
    assert result["success"]
    assert abs(result["optimal_x"] - 1) < 1e-6
    assert abs(result["function_value"] - 4) < 1e-10


def test_secant_polynomial_root():
    result = secant_root("x^2 - 2", 1, 2, 1e-10, 50)
    assert result["success"]
    assert math.isclose(result["optimal_x"], math.sqrt(2), abs_tol=1e-9)
    assert abs(result["function_value"]) <= 1e-10


def test_secant_trigonometric_root():
    result = secant_root("cos(x) - x", 0, 1, 1e-9, 50)
    assert result["success"]
    assert math.isclose(result["optimal_x"], 0.7390851332, abs_tol=1e-8)


def test_invalid_golden_interval_and_tolerance():
    with pytest.raises(NumericalError):
        golden_section_search("x^2", 2, 1, 1e-3, 100)
    with pytest.raises(NumericalError):
        golden_section_search("x^2", 0, 2, 0, 100)


def test_secant_equal_guesses_and_zero_slope():
    with pytest.raises(NumericalError):
        secant_root("x^2 - 2", 1, 1, 1e-6, 50)
    result = secant_root("x^2 + 1", -1, 1, 1e-6, 50)
    assert not result["success"]


def test_non_convergence_respects_iteration_limit():
    result = secant_root("x^2 - 2", 1, 2, 1e-15, 1)
    assert not result["success"]
    assert len(result["iterations"]) == 1


def test_rejects_unsafe_expression():
    try:
        parse_function("__import__('os').system('dir')")
        assert False, "Unsafe input was accepted"
    except NumericalError:
        pass
