# OptiLab

OptiLab is an interactive Flask application for numerical optimization and root-finding. It implements Golden Section Search for finding a minimum or maximum and the Secant Method for finding a root of `f(x) = 0`.

## Requirements

- Python 3.10 or newer
- An internet connection for Plotly.js, MathJax, Lucide icons, and the Inter font

## Installation and running

Open PowerShell in the project folder, then run:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python app.py
```

Open <http://127.0.0.1:5000> in a browser. Stop the server with `Ctrl+C`.

## How to use it

1. Select **Golden Section Search** or **Secant Method**.
2. Enter a function using `x` as its variable.
3. Enter the interval or two initial guesses, tolerance, and maximum iterations.
4. Select **Solve**.
5. Review the approximation, function value, error, iteration table, graph, and step-by-step solution. Use the graph controls to replay the iterations.

## How the methods work

**Golden Section Search** repeatedly reduces a unimodal interval while preserving the part most likely to contain the minimum or maximum. It stops when the remaining interval width meets the requested tolerance.

**Secant Method** starts with two guesses and uses the secant line through their function values to predict a root. It repeats until the function value or change in approximation meets the tolerance.

## Supported expressions

Use `x` as the variable. Powers may use `^` or `**`. Supported functions and constants include:

- `sin`, `cos`, `tan`, `asin`, `acos`, `atan`
- `sinh`, `cosh`, `tanh`
- `exp`, `log`, `ln`, `sqrt`, `abs`
- `pi` and `e`

Examples: `x^2 - 2`, `cos(x) - x`, `(x - 2.4)^2 + 1.2`.

Golden Section Search assumes the function is unimodal on the selected interval. The Secant Method can fail when the secant slope becomes zero or the starting guesses do not approach a root.

## Tests

With the virtual environment active, run:

```powershell
python -m pytest -q
```
