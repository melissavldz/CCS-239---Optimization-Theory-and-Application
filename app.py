from flask import Flask, jsonify, render_template, request

from methods.common import NumericalError
from methods.golden_section import golden_section_search
from methods.secant import secant_optimization

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/api/solve")
def solve():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(success=False, message="Send a valid JSON request."), 400
    try:
        method = data.get("method")
        if method == "golden":
            result = golden_section_search(
                data.get("function"), data.get("lower"), data.get("upper"),
                data.get("tolerance"), data.get("max_iterations"), data.get("objective", "min"),
            )
        elif method == "secant":
            result = secant_optimization(
                data.get("function"), data.get("x0"), data.get("x1"),
                data.get("tolerance"), data.get("max_iterations"),
            )
        else:
            raise NumericalError("Select a supported optimization method.")
        return jsonify(result), 200 if result.get("success") else 422
    except NumericalError as exc:
        return jsonify(success=False, message=str(exc)), 400
    except Exception:
        app.logger.exception("Unexpected solver error")
        return jsonify(success=False, message="An unexpected numerical error occurred."), 500


if __name__ == "__main__":
    app.run(debug=True)
