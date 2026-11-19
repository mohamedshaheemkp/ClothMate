from pathlib import Path
from fastapi.testclient import TestClient
from api.main import app
from core.landmarks import predict_landmarks
from core.specs import load_all_specs

SPECS_DIR = Path(__file__).resolve().parent.parent / "specs"
SPECS, _ = load_all_specs(SPECS_DIR)


def test_predict_landmarks_tshirt():
    spec = SPECS["mens_tshirt"]
    pts = predict_landmarks(spec, image_width=2000, image_height=2000)
    assert "shoulder_left" in pts
    assert "shoulder_right" in pts
    assert "chest_left" in pts
    assert "chest_right" in pts
    assert "hem_center" in pts
    # Shoulder left should be to the left of shoulder right
    assert pts["shoulder_left"][0] < pts["shoulder_right"][0]
    # Hem should be lower (higher Y) than neck_shoulder
    assert pts["hem_center"][1] > pts["neck_shoulder"][1]


def test_predict_landmarks_trousers():
    spec = SPECS["mens_trousers"]
    pts = predict_landmarks(spec, image_width=2000, image_height=3000)
    assert "waist_left" in pts
    assert "crotch" in pts
    assert "hem_outer" in pts
    # Crotch is lower than waist
    assert pts["crotch"][1] > pts["waist_left"][1]


def test_predict_landmarks_api(monkeypatch):
    monkeypatch.setenv("CLOTHMATE_ENV", "dev")
    client = TestClient(app)
    payload = {
        "garment_id": "mens_shirt",
        "image_width": 2980,
        "image_height": 2132,
        "card": {
            "top_left": {"x": 840, "y": 1150},
            "top_right": {"x": 880, "y": 1150},
            "bottom_right": {"x": 880, "y": 1200},
            "bottom_left": {"x": 840, "y": 1200},
        },
    }
    res = client.post("/v1/predict-landmarks", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["garment_id"] == "mens_shirt"
    assert "shoulder_left" in data["points"]
    assert "chest_left" in data["points"]
    assert data["confidence"] > 0.8
