"""
Plant Disease Detection API — Flask Backend
==========================================
Serves the trained PlantDetectionModel.h5 predictions via a clean JSON API.

Endpoints:
  GET  /health          → Check if server and model are running
  POST /predict-json    → Upload leaf image, get JSON disease prediction
  GET  /                → Legacy HTML interface (index.html)
  POST /predict         → Legacy HTML prediction route

Run:
  pip install -r requirements.txt
  python app.py
"""

from flask import Flask, request, jsonify, send_from_directory, render_template_string, render_template
from flask_cors import CORS
import numpy as np
import os
from werkzeug.utils import secure_filename

# TensorFlow import — handle gracefully if not installed
try:
    import tensorflow as tf
    TF_AVAILABLE = True
    TF_ERROR = None
except Exception as e:
    TF_AVAILABLE = False
    TF_ERROR = str(e)
    print(f"⚠  TensorFlow failed to load: {e}")

# ─── Flask App Setup ──────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
app = Flask(__name__, static_folder=BASE_DIR, static_url_path="", template_folder=BASE_DIR)

# Enable CORS for all routes
CORS(app, resources={r"/*": {"origins": "*"}})

UPLOAD_FOLDER = os.path.join(BASE_DIR, "static", "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ─── Security Headers ────────────────────────────────────────────────────────
@app.after_request
def add_security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    return response


# ─── Model Setup ──────────────────────────────────────────────────────────────
MODEL_PATH = os.path.join(BASE_DIR, "PlantDetectionModel.h5")
_model = None


def get_model():
    """Load the trained model lazily (once, on first prediction request)."""
    global _model
    if _model is not None:
        return _model

    if not TF_AVAILABLE:
        raise RuntimeError("TensorFlow is not installed. Run: pip install tensorflow")

    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(
            f"Model file not found: {MODEL_PATH}\n"
            "Make sure 'PlantDetectionModel.h5' is in the same folder as app.py."
        )

    try:
        _model = tf.keras.models.load_model(MODEL_PATH)
        print(f"✅ Model loaded from: {MODEL_PATH}")
        print(f"   Input shape : {_model.input_shape}")
        print(f"   Output shape: {_model.output_shape}")
        return _model
    except Exception as exc:
        raise RuntimeError(f"Failed to load model: {exc}") from exc


# Try to load model at startup (non-fatal if it fails)
try:
    get_model()
except Exception as e:
    print(f"⚠  Startup model load skipped: {e}")

# ─── Class Labels ─────────────────────────────────────────────────────────────
CLASS_NAMES = [
    "Pepper__bell___Bacterial_spot",
    "Pepper__bell___healthy",
    "Potato__Early_blight",
    "Potato__healthy",
    "Potato__Late_blight",
    "Tomato_Bacterial_spot",
    "Tomato_Early_blight",
    "Tomato_healthy",
    "Tomato_Late_blight",
    "Tomato_Leaf_Mold",
    "Tomato_Septoria_leaf_spot",
    "Tomato_Spider_mites_Two_spotted_spider_mite",
    "Tomato_Target_Spot",
    "Tomato_Tomato_mosaic_virus",
    "Tomato_Tomato_YellowLeaf_Curl_Virus",
]

# ─── Solutions per class ──────────────────────────────────────────────────────
SOLUTIONS = {
    "Pepper__bell___Bacterial_spot": {
        "steps": [
            "Remove all infected leaves and dispose of them far from the field",
            "Spray Copper Oxychloride 50% WP @ 3g/L as a copper bactericide",
            "Ensure proper plant spacing (45–60 cm) for good air circulation",
            "Switch to drip irrigation to keep foliage dry",
        ],
        "pesticide": "Copper Oxychloride 50% WP @ 3 g/L — every 7–10 days for 3 cycles",
    },
    "Pepper__bell___healthy": {
        "steps": [
            "Plant is healthy — continue current care routine",
            "Monitor weekly for early disease or pest signs",
            "Maintain proper fertilization schedule",
            "Ensure adequate spacing and ventilation",
        ],
        "pesticide": "No pesticide needed — plant is healthy",
    },
    "Potato__Early_blight": {
        "steps": [
            "Remove and destroy all affected leaves immediately",
            "Apply Mancozeb 75% WP @ 2.5 g/L on all leaf surfaces",
            "Follow up with Chlorothalonil 75% WP @ 2 g/L after 7 days",
            "Avoid overhead irrigation; maintain good field drainage",
        ],
        "pesticide": "Mancozeb 75% WP @ 2.5 g/L — every 7–10 days for 3 cycles",
    },
    "Potato__healthy": {
        "steps": [
            "Plant is healthy — continue proper hilling and irrigation",
            "Apply balanced NPK fertilizer as per soil test",
            "Monitor regularly for pest activity",
            "Ensure proper drainage to prevent waterlogging",
        ],
        "pesticide": "No pesticide needed — plant is healthy",
    },
    "Potato__Late_blight": {
        "steps": [
            "Remove and destroy infected leaves and stems IMMEDIATELY",
            "Spray Metalaxyl + Mancozeb (Ridomil Gold) @ 2.5 g/L urgently",
            "Destroy all infected plant debris — do not compost",
            "Improve drainage and reduce field humidity with better spacing",
        ],
        "pesticide": "Metalaxyl + Mancozeb (Ridomil Gold) @ 2.5 g/L — every 5–7 days",
    },
    "Tomato_Bacterial_spot": {
        "steps": [
            "Remove infected leaves and stems immediately",
            "Apply Copper Hydroxide 53.8% DF @ 2 g/L as bactericide",
            "Rotate crops — avoid planting tomatoes in the same field for 2 years",
            "Use certified disease-free transplants next season",
        ],
        "pesticide": "Copper Hydroxide 53.8% DF @ 2 g/L — every 7 days for 4 cycles",
    },
    "Tomato_Early_blight": {
        "steps": [
            "Remove and destroy all affected leaves immediately to stop spread",
            "Apply Mancozeb 75% WP @ 2.5 g/L on both leaf surfaces",
            "Follow up with Copper Oxychloride 50% WP @ 3 g/L after 7 days",
            "Switch to drip or furrow irrigation — avoid wetting leaves",
        ],
        "pesticide": "Mancozeb 75% WP @ 2.5 g/L — every 7–10 days for 3 cycles",
    },
    "Tomato_healthy": {
        "steps": [
            "Plant is healthy — maintain current watering and fertilization",
            "Stake or cage plants for proper support",
            "Monitor regularly for early signs of pest or disease",
            "Apply mulch to reduce soil splash and moisture loss",
        ],
        "pesticide": "No pesticide needed — plant is healthy",
    },
    "Tomato_Late_blight": {
        "steps": [
            "Act IMMEDIATELY — remove all infected parts and destroy them",
            "Spray Metalaxyl + Mancozeb (Ridomil Gold) @ 2.5 g/L on all plants",
            "Do NOT leave infected debris in the field — it spreads fast",
            "Improve drainage and spacing; avoid wetting foliage",
        ],
        "pesticide": "Metalaxyl + Mancozeb (Ridomil Gold) @ 2.5 g/L — every 5–7 days urgently",
    },
    "Tomato_Leaf_Mold": {
        "steps": [
            "Remove infected leaves carefully and dispose away from field",
            "Spray Mancozeb 75% WP @ 2.5 g/L or Chlorothalonil @ 2 g/L",
            "Improve greenhouse ventilation — keep humidity below 85%",
            "Increase plant spacing to 50–60 cm for better airflow",
        ],
        "pesticide": "Mancozeb 75% WP @ 2.5 g/L — every 7 days for 3 cycles",
    },
    "Tomato_Septoria_leaf_spot": {
        "steps": [
            "Remove affected leaves carefully starting from the bottom",
            "Apply Chlorothalonil 75% WP @ 2 g/L or Mancozeb @ 2.5 g/L",
            "Mulch soil surface to reduce pathogen splash",
            "Avoid working in the field when plants are wet",
        ],
        "pesticide": "Chlorothalonil 75% WP @ 2 g/L — every 7–10 days for 3 cycles",
    },
    "Tomato_Spider_mites_Two_spotted_spider_mite": {
        "steps": [
            "Apply Abamectin 1.8% EC @ 0.5 mL/L as a miticide spray",
            "Remove and destroy heavily infested leaves",
            "Increase humidity around plants — spider mites prefer dry conditions",
            "Introduce beneficial predators like Phytoseiulus persimilis if available",
        ],
        "pesticide": "Abamectin 1.8% EC @ 0.5 mL/L — every 5 days for 3 cycles",
    },
    "Tomato_Target_Spot": {
        "steps": [
            "Remove and destroy infected leaves and debris",
            "Apply Tebuconazole 25.9% EC @ 1 mL/L or Azoxystrobin @ 1 mL/L",
            "Water at soil level — keep foliage dry at all times",
            "Ensure good plant spacing (45–60 cm) for air circulation",
        ],
        "pesticide": "Tebuconazole 25.9% EC @ 1 mL/L — every 7–10 days for 3 cycles",
    },
    "Tomato_Tomato_mosaic_virus": {
        "steps": [
            "Remove and destroy ALL infected plants immediately — virus spreads fast",
            "Disinfect all tools with 10% bleach solution between plants",
            "Control aphids and insect vectors with Imidacloprid @ 0.3 mL/L",
            "Use virus-resistant certified varieties for the next season",
        ],
        "pesticide": "Imidacloprid 17.8% SL @ 0.3 mL/L for vector control — no direct cure for virus",
    },
    "Tomato_Tomato_YellowLeaf_Curl_Virus": {
        "steps": [
            "Remove and destroy infected plants to prevent further spread",
            "Control whitefly vectors with Thiamethoxam 25% WG @ 0.3 g/L immediately",
            "Install reflective silver mulch to repel whiteflies",
            "Plant resistant varieties like Arka Rakshak next season",
        ],
        "pesticide": "Thiamethoxam 25% WG @ 0.3 g/L for whitefly control — every 7 days",
    },
}

ECO_TIP = (
    "Eco Tip: Prefer organic alternatives where possible. "
    "Avoid overuse of chemical pesticides to protect soil health and nature."
)

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "bmp", "webp"}


def allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def run_prediction(img_path: str):
    """
    Load the image, preprocess, and run inference.
    Returns (class_name, confidence_pct, solution_dict, top3_list).
    """
    loaded_model = get_model()

    input_shape = loaded_model.input_shape
    img_h = int(input_shape[1])
    img_w = int(input_shape[2])

    img = tf.keras.utils.load_img(img_path, target_size=(img_h, img_w))
    img_array = tf.keras.utils.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0).astype("float32") / 255.0

    preds = loaded_model.predict(img_array, verbose=0)
    probs = preds[0]

    top3_idx = np.argsort(probs)[::-1][:3]
    top3 = [
        {"class": CLASS_NAMES[int(i)], "confidence": round(float(probs[i]) * 100.0, 2)}
        for i in top3_idx
    ]

    best_idx   = int(top3_idx[0])
    class_name = CLASS_NAMES[best_idx]
    confidence = round(float(probs[best_idx]) * 100.0, 2)

    solution = SOLUTIONS.get(
        class_name,
        {
            "steps": ["No specific solution available. Consult a local agricultural officer."],
            "pesticide": "Consult local agricultural officer",
        },
    )

    return class_name, confidence, solution, top3


# ─── Routes ───────────────────────────────────────────────────────────────────

@app.route("/health", methods=["GET"])
def health():
    """Health-check for the React frontend."""
    loaded = _model is not None
    return jsonify({
        "status": "ok",
        "model_loaded": loaded,
        "model_path": MODEL_PATH,
        "supported_classes": len(CLASS_NAMES),
        "tf_available": TF_AVAILABLE,
    })


@app.route("/predict-json", methods=["POST"])
def predict_json():
    """
    Primary endpoint used by the React frontend.
    Accepts multipart/form-data with a field named 'file'.
    Returns structured JSON prediction result.
    """
    if "file" not in request.files:
        return jsonify({"error": "No file part in request. Send file as 'file' field."}), 400

    file = request.files["file"]
    if not file or file.filename == "":
        return jsonify({"error": "No file selected."}), 400

    if not allowed_file(file.filename):
        return jsonify({
            "error": f"File type not allowed. Accepted: {', '.join(ALLOWED_EXTENSIONS)}"
        }), 400

    filename  = secure_filename(file.filename)
    file_path = os.path.join(UPLOAD_FOLDER, filename)
    file.save(file_path)

    try:
        class_name, confidence, solution, top3 = run_prediction(file_path)
        is_healthy = "healthy" in class_name.lower()

        confidence_level = (
            "High"   if confidence >= 80 else
            "Medium" if confidence >= 60 else
            "Low"
        )

        return jsonify({
            "success":               True,
            "class_name":            class_name,
            "confidence":            confidence,
            "confidence_level":      confidence_level,
            "is_healthy":            is_healthy,
            "treatment_steps":       solution["steps"],
            "pesticide":             solution["pesticide"],
            "eco_tip":               ECO_TIP,
            "top3_predictions":      top3,
            "low_confidence_warning": confidence < 70,
        })

    except FileNotFoundError as e:
        return jsonify({"error": str(e)}), 503
    except RuntimeError as e:
        return jsonify({"error": str(e)}), 503
    except Exception as e:
        return jsonify({"error": f"Prediction failed: {str(e)}"}), 500


@app.route("/predict", methods=["POST"])
def predict_legacy():
    """
    Legacy HTML prediction route — renders result.html with Jinja2.
    Used if someone accesses the Flask server directly via browser.
    """
    if "file" not in request.files:
        return "No file uploaded", 400

    file = request.files["file"]
    if not file or file.filename == "":
        return "No file selected", 400

    if not allowed_file(file.filename):
        return f"File type not allowed. Accepted: {', '.join(ALLOWED_EXTENSIONS)}", 400

    filename = secure_filename(file.filename)
    file_path = os.path.join(UPLOAD_FOLDER, filename)
    file.save(file_path)

    try:
        class_name, confidence, solution, top3 = run_prediction(file_path)
        warning = "Low confidence — result may be inaccurate." if confidence < 70 else ""
        solution_text = "\n".join(
            [f"Step {i+1}: {s}" for i, s in enumerate(solution["steps"])]
            + [f"\nPesticide: {solution['pesticide']}", f"\n{ECO_TIP}"]
        )
        image_url = f"/static/uploads/{filename}"

        # Try result.html template, fall back to inline HTML
        try:
            return render_template(
                "result.html",
                disease=class_name,
                confidence=confidence,
                solution=solution_text,
                warning=warning,
                image_path=image_url,
            )
        except Exception:
            return render_template_string(
                """<!DOCTYPE html>
<html><head><title>Prediction Result</title></head>
<body style="font-family:sans-serif;max-width:800px;margin:40px auto;padding:16px">
<h1>Prediction Result</h1>
<p><strong>Disease:</strong> {{ disease }}</p>
<p><strong>Confidence:</strong> {{ confidence }}%</p>
{% if warning %}<p style="color:orange">{{ warning }}</p>{% endif %}
<h3>Treatment</h3><pre>{{ solution }}</pre>
<a href="/">New Prediction</a>
</body></html>""",
                disease=class_name,
                confidence=confidence,
                solution=solution_text,
                warning=warning,
            )

    except Exception as e:
        return f"Prediction failed: {str(e)}", 500


@app.route("/", methods=["GET"])
def index():
    """Serve the legacy HTML upload page."""
    index_path = os.path.join(BASE_DIR, "index.html")
    if os.path.exists(index_path):
        return send_from_directory(BASE_DIR, "index.html")
    return render_template_string(
        """<!DOCTYPE html>
<html><head><title>Plant Disease Detection</title></head>
<body style="font-family:sans-serif;max-width:600px;margin:80px auto;text-align:center">
<h1>Plant Disease Detection</h1>
<p>Upload a leaf image for disease prediction.</p>
<form action="/predict" method="post" enctype="multipart/form-data">
  <input type="file" name="file" accept="image/*" required style="margin:12px">
  <br><button type="submit" style="padding:10px 24px;font-size:16px;cursor:pointer">Predict</button>
</form>
<hr style="margin:30px 0">
<p style="color:gray;font-size:13px">API endpoint: POST /predict-json</p>
</body></html>"""
    )


# ─── Entry Point ──────────────────────────────────────────────────────────────
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print("\n🌿 Plant Disease Detection Engine")
    print("=" * 50)
    print("  Status: RUNNING")
    print(f"  Web UI:        http://0.0.0.0:{port}/")
    print(f"  JSON API:      http://0.0.0.0:{port}/predict-json")
    print(f"  Health check:  http://0.0.0.0:{port}/health")
    print("=" * 50 + "\n")
    app.run(debug=False, host="0.0.0.0", port=port)
