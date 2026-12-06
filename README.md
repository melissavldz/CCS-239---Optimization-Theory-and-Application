# OptiLab

Interactive numerical optimization and visualization tool for Golden Section Search and derivative-based Secant optimization.

## Run locally

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000`.

## Supported input

Use `x` as the variable. Supported functions include powers (`^` or `**`), `sin`, `cos`, `tan`, inverse/hyperbolic trigonometric functions, `exp`, `log`/`ln`, `sqrt`, and `abs`, plus constants `pi` and `e`.

Golden Section Search assumes the objective is unimodal on the supplied interval. The Secant Method finds a zero of the automatically computed first derivative and may fail if the derivative secant slope degenerates or the guesses do not approach a stationary point.
