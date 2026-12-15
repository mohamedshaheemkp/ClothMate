from pathlib import Path

from core.sizing import load_size_charts, recommend_size
from core.specs import load_all_specs

DIR = Path(__file__).resolve().parent.parent / "specs"
SPECS, _ = load_all_specs(DIR)
CHARTS = load_size_charts(DIR)


def rows(**body):
    return [{"name": n, "estimated_body_cm": v} for n, v in body.items()]


def test_polo_chest_96_8_is_medium():
    s = recommend_size(SPECS["mens_tshirt"], rows(chest=96.8), CHARTS)
    assert (s["letter"], s["number"], s["status"]) == ("M", "38", "ok")


def test_between_two_sizes_gives_an_alternative():
    s = recommend_size(SPECS["mens_tshirt"], rows(chest=100.0), CHARTS)   # 39.4 in
    assert s["status"] == "between"
    assert {s["letter"], s["alt_letter"]} == {"L", "M"}


def test_womens_top_uses_bust():
    s = recommend_size(SPECS["womens_top"], rows(bust=86.4), CHARTS)      # 34 in
    assert (s["letter"], s["number"]) == ("M", "34")


def test_trousers_use_waist():
    s = recommend_size(SPECS["mens_trousers"], rows(waist=81.3), CHARTS)  # 32 in
    assert (s["letter"], s["number"]) == ("M", "32")


def test_far_outside_chart_is_flagged():
    s = recommend_size(SPECS["mens_tshirt"], rows(chest=150.0), CHARTS)
    assert s["status"] == "out_of_range"


def test_no_body_estimate_gives_none():
    assert recommend_size(SPECS["mens_tshirt"], [], CHARTS) is None


def test_every_spec_has_a_chart_and_a_primary_measure():
    for spec in SPECS.values():
        group = f"{'women' if spec['gender'] == 'women' else 'men'}_{spec['category']}"
        chart = CHARTS["groups"][group]
        names = {m["name"] for m in spec["measurements"] if m.get("ease_key")}
        assert names & set(chart["measure"]), spec["id"]
