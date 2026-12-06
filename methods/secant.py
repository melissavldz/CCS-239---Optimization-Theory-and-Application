import math

import sympy as sp

from .common import X, NumericalError, expression_payload, finite, graph_payload, make_numeric, parse_function, positive_int


def secant_optimization(function, x0, x1, tolerance, max_iterations):
    expr = parse_function(function)
    derivative = sp.diff(expr, X)
    second = sp.diff(derivative, X)
    if derivative == 0:
        raise NumericalError("The derivative is identically zero; no isolated stationary point exists.")
    f, df = make_numeric(expr), make_numeric(derivative)
    d2f = make_numeric(second)
    previous = finite(x0, "First guess")
    current = finite(x1, "Second guess")
    tol = finite(tolerance, "Tolerance")
    max_iter = positive_int(max_iterations, "Maximum iterations", 10000)
    if previous == current:
        raise NumericalError("The two initial guesses must be different.")
    if tol <= 0:
        raise NumericalError("Tolerance must be greater than zero.")

    history = []
    converged = False
    for iteration in range(1, max_iter + 1):
        g0, g1 = df(previous), df(current)
        denominator = g1 - g0
        scale = max(1.0, abs(g0), abs(g1))
        if abs(denominator) <= 1e-14 * scale:
            return {
                "success": False,
                "message": "The secant slope became zero or numerically indistinguishable from zero.",
                "iterations": history,
                "derivative": str(derivative), "derivative_latex": sp.latex(derivative),
                **expression_payload(expr),
            }
        next_x = current - g1 * (current - previous) / denominator
        if not math.isfinite(next_x):
            raise NumericalError("The Secant Method produced a non-finite approximation.")
        next_g = df(next_x)
        error = abs(next_x - current)
        history.append({
            "iteration": iteration, "x_prev": previous, "x_curr": current,
            "g_prev": g0, "g_curr": g1, "x_next": next_x,
            "g_next": next_g, "error": error,
        })
        if error <= tol and abs(next_g) <= max(tol, 1e-10):
            current = next_x
            converged = True
            break
        previous, current = current, next_x

    if not converged:
        return {
            "success": False,
            "message": f"The derivative did not converge to zero within {max_iter} iterations.",
            "iterations": history,
            "derivative": str(derivative), "derivative_latex": sp.latex(derivative),
            **expression_payload(expr),
        }

    value = f(current)
    curvature = d2f(current)
    threshold = max(1e-8, math.sqrt(tol) * 1e-3)
    classification = "minimum" if curvature > threshold else "maximum" if curvature < -threshold else "inconclusive"
    approximations = [number for row in history for number in (row["x_prev"], row["x_curr"], row["x_next"])]
    graph_min, graph_max = min(approximations), max(approximations)
    padding = max((graph_max - graph_min) * 0.3, 1.0)
    return {
        "success": True,
        "method": "secant",
        "optimal_x": current,
        "function_value": value,
        "error": history[-1]["error"],
        "derivative_value": df(current),
        "second_derivative_value": curvature,
        "classification": classification,
        "total_iterations": len(history),
        "iterations": history,
        "graph": graph_payload(expr, graph_min - padding, graph_max + padding),
        "derivative": str(derivative), "derivative_latex": sp.latex(derivative),
        **expression_payload(expr),
    }
