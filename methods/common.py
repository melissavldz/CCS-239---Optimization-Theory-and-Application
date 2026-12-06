import math
import re

import numpy as np
import sympy as sp
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)

X = sp.Symbol("x", real=True)
ALLOWED = {
    "x": X,
    "sin": sp.sin,
    "cos": sp.cos,
    "tan": sp.tan,
    "asin": sp.asin,
    "acos": sp.acos,
    "atan": sp.atan,
    "sinh": sp.sinh,
    "cosh": sp.cosh,
    "tanh": sp.tanh,
    "exp": sp.exp,
    "log": sp.log,
    "ln": sp.log,
    "sqrt": sp.sqrt,
    "abs": sp.Abs,
    "Abs": sp.Abs,
    "pi": sp.pi,
    "e": sp.E,
    "E": sp.E,
}
TRANSFORMS = standard_transformations + (convert_xor, implicit_multiplication_application)


class NumericalError(ValueError):
    """A user-facing numerical or validation error."""


def parse_function(source):
    if not isinstance(source, str) or not source.strip():
        raise NumericalError("Enter an objective function.")
    source = source.strip()
    if len(source) > 300:
        raise NumericalError("The expression is too long.")
    if re.search(r"[_\[\]{}'\";:=]|\b(?:import|lambda|exec|eval|open|class)\b", source):
        raise NumericalError("The expression contains unsupported characters or keywords.")
    names = set(re.findall(r"[A-Za-z]+", source))
    unknown = names.difference(ALLOWED)
    if unknown:
        raise NumericalError(f"Unsupported name: {sorted(unknown)[0]}.")
    try:
        expr = parse_expr(
            source,
            local_dict=ALLOWED,
            global_dict={
                "Integer": sp.Integer,
                "Float": sp.Float,
                "Rational": sp.Rational,
                "Symbol": sp.Symbol,
            },
            transformations=TRANSFORMS,
            evaluate=True,
        )
    except Exception as exc:
        raise NumericalError("The function could not be parsed. Check its syntax.") from exc
    if expr.free_symbols - {X}:
        raise NumericalError("The function may only use the variable x.")
    if expr.has(sp.zoo, sp.oo, -sp.oo, sp.nan):
        raise NumericalError("The function is not finite.")
    return expr


def make_numeric(expr):
    raw = sp.lambdify(X, expr, modules=[{"Abs": np.abs}, "numpy"])

    def evaluate(value):
        try:
            with np.errstate(all="ignore"):
                result = raw(value)
        except Exception as exc:
            raise NumericalError("The function is undefined at a required point.") from exc
        array = np.asarray(result, dtype=float)
        if not np.all(np.isfinite(array)):
            raise NumericalError("The function produced an undefined or non-finite value.")
        return float(array) if array.ndim == 0 else array

    return evaluate


def finite(value, name):
    try:
        result = float(value)
    except (TypeError, ValueError) as exc:
        raise NumericalError(f"{name} must be a number.") from exc
    if not math.isfinite(result):
        raise NumericalError(f"{name} must be finite.")
    return result


def positive_int(value, name, limit=1000):
    if isinstance(value, bool):
        raise NumericalError(f"{name} must be a positive integer.")
    try:
        result = int(value)
    except (TypeError, ValueError) as exc:
        raise NumericalError(f"{name} must be a positive integer.") from exc
    if str(value).strip() not in {str(result), f"{result}.0"} or not 1 <= result <= limit:
        raise NumericalError(f"{name} must be an integer from 1 to {limit}.")
    return result


def expression_payload(expr):
    return {"expression": str(expr), "latex": sp.latex(expr)}


def graph_payload(expr, start, end, points=360):
    """Sample an expression through SymPy's numeric callable, preserving domain gaps."""
    raw = sp.lambdify(X, expr, modules=[{"Abs": np.abs}, "numpy"])
    xs, ys = [], []
    for value in np.linspace(float(start), float(end), points):
        try:
            with np.errstate(all="ignore"):
                result = complex(raw(float(value)))
            xs.append(float(value))
            ys.append(float(result.real) if abs(result.imag) < 1e-12 and math.isfinite(result.real) else None)
        except (ArithmeticError, TypeError, ValueError, OverflowError):
            xs.append(float(value))
            ys.append(None)
    if sum(y is not None for y in ys) < 2:
        raise NumericalError("The function has too few finite values in the visualization range.")
    return {"x": xs, "y": ys}
