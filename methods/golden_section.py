import math

from .common import NumericalError, expression_payload, finite, graph_payload, make_numeric, parse_function, positive_int


def golden_section_search(function, lower, upper, tolerance, max_iterations, objective="min"):
    expr = parse_function(function)
    f = make_numeric(expr)
    a = finite(lower, "Lower bound")
    b = finite(upper, "Upper bound")
    tol = finite(tolerance, "Tolerance")
    max_iter = positive_int(max_iterations, "Maximum iterations", 10000)
    if a >= b:
        raise NumericalError("Lower bound must be less than upper bound.")
    if tol <= 0:
        raise NumericalError("Tolerance must be greater than zero.")
    if tol >= b - a:
        raise NumericalError("Tolerance must be smaller than the initial interval width.")
    if objective not in {"min", "max"}:
        raise NumericalError("Objective must be minimization or maximization.")

    ratio = (math.sqrt(5) - 1) / 2
    x1 = b - ratio * (b - a)
    x2 = a + ratio * (b - a)
    f1, f2 = f(x1), f(x2)
    history = []
    converged = False

    for iteration in range(1, max_iter + 1):
        history.append({
            "iteration": iteration, "a": a, "b": b, "x1": x1, "x2": x2,
            "fx1": f1, "fx2": f2, "width": b - a,
        })
        better_left = f1 <= f2 if objective == "min" else f1 >= f2
        if better_left:
            new_a, new_b = a, x2
        else:
            new_a, new_b = x1, b
        history[-1]["next_a"] = new_a
        history[-1]["next_b"] = new_b
        history[-1]["decision"] = "left" if better_left else "right"
        if new_b - new_a <= tol:
            a, b = new_a, new_b
            converged = True
            break
        if better_left:
            b, x2, f2 = x2, x1, f1
            x1 = b - ratio * (b - a)
            f1 = f(x1)
        else:
            a, x1, f1 = x1, x2, f2
            x2 = a + ratio * (b - a)
            f2 = f(x2)

    if not converged:
        return {
            "success": False,
            "message": f"The interval did not reach the tolerance within {max_iter} iterations.",
            "iterations": history,
            **expression_payload(expr),
        }

    optimum = (a + b) / 2
    value = f(optimum)
    initial_a, initial_b = history[0]["a"], history[0]["b"]
    padding = (initial_b - initial_a) * 0.08
    return {
        "success": True,
        "method": "golden",
        "objective": objective,
        "optimal_x": optimum,
        "function_value": value,
        "final_interval": [a, b],
        "error": (b - a) / 2,
        "total_iterations": len(history),
        "iterations": history,
        "graph": graph_payload(expr, initial_a - padding, initial_b + padding),
        **expression_payload(expr),
    }
