import math

from .common import NumericalError, expression_payload, finite, graph_payload, make_numeric, parse_function, positive_int


def secant_root(function, x0, x1, tolerance, max_iterations):
    expr = parse_function(function)
    f = make_numeric(expr)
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
        f0, f1 = f(previous), f(current)
        denominator = f1 - f0
        scale = max(1.0, abs(f0), abs(f1))
        if abs(denominator) <= 1e-14 * scale:
            return {
                "success": False,
                "message": "The secant slope became zero or numerically indistinguishable from zero.",
                "iterations": history,
                **expression_payload(expr),
            }
        next_x = current - f1 * (current - previous) / denominator
        if not math.isfinite(next_x):
            raise NumericalError("The Secant Method produced a non-finite approximation.")
        next_f = f(next_x)
        error = abs(next_x - current)
        history.append({
            "iteration": iteration, "x_prev": previous, "x_curr": current,
            "f_prev": f0, "f_curr": f1, "x_next": next_x,
            "f_next": next_f, "error": error,
        })
        if abs(next_f) <= tol or error <= tol:
            current = next_x
            converged = True
            break
        previous, current = current, next_x

    if not converged:
        return {
            "success": False,
            "message": f"The function did not converge to a root within {max_iter} iterations.",
            "iterations": history,
            **expression_payload(expr),
        }

    value = f(current)
    approximations = [number for row in history for number in (row["x_prev"], row["x_curr"], row["x_next"])]
    graph_min, graph_max = min(approximations), max(approximations)
    padding = max((graph_max - graph_min) * 0.3, 1.0)
    return {
        "success": True,
        "method": "secant",
        "optimal_x": current,
        "function_value": value,
        "error": history[-1]["error"],
        "residual": abs(value),
        "total_iterations": len(history),
        "iterations": history,
        "graph": graph_payload(expr, graph_min - padding, graph_max + padding),
        **expression_payload(expr),
    }


# Keep the former public name working for any existing callers.
secant_optimization = secant_root
