import math

from methods.common import NumericalError, parse_function
from methods.golden_section import golden_section_search
from methods.secant import secant_optimization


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


def test_secant_stationary_minimum():
    result = secant_optimization("(x - 3)^2 + 2", 0, 5, 1e-10, 50)
    assert result["success"]
    assert math.isclose(result["optimal_x"], 3, abs_tol=1e-9)
    assert math.isclose(result["function_value"], 2, abs_tol=1e-9)
    assert result["classification"] == "minimum"


def test_rejects_unsafe_expression():
    try:
        parse_function("__import__('os').system('dir')")
        assert False, "Unsafe input was accepted"
    except NumericalError:
        pass
