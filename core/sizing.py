"""Turn the estimated body measurement into a clothing size (S/M/L... and 32/34/...)."""
import json
from pathlib import Path

SIZE_FILE = "size_charts.json"
CM_PER_INCH = 2.54
BETWEEN_FRACTION = 0.3     # more than 30% of a size step away from a size = "between"
OUT_OF_RANGE_STEPS = 0.75  # further than this beyond the chart ends = out of range


def load_size_charts(specs_dir):
    return json.loads((Path(specs_dir) / SIZE_FILE).read_text(encoding="utf-8"))


def recommend_size(spec, measurements, charts):
    """Returns a size dict, or None if this garment has no usable body estimate."""
    gender = "women" if spec["gender"] == "women" else "men"   # unisex uses the men's chart
    chart = charts["groups"].get(f"{gender}_{spec['category']}")
    if chart is None:
        return None

    row = next((m for m in measurements
                if m["name"] in chart["measure"] and m.get("estimated_body_cm") is not None),
               None)
    if row is None:
        return None

    sizes = sorted(chart["sizes"], key=lambda s: s["inches"])
    step = sizes[1]["inches"] - sizes[0]["inches"]
    inches = row["estimated_body_cm"] / CM_PER_INCH
    nearest = min(sizes, key=lambda s: abs(s["inches"] - inches))
    offset = inches - nearest["inches"]

    status, alt = "ok", None
    if (inches < sizes[0]["inches"] - OUT_OF_RANGE_STEPS * step
            or inches > sizes[-1]["inches"] + OUT_OF_RANGE_STEPS * step):
        status = "out_of_range"
    elif abs(offset) > BETWEEN_FRACTION * step:
        i = sizes.index(nearest) + (1 if offset > 0 else -1)
        if 0 <= i < len(sizes):
            status, alt = "between", sizes[i]

    return {
        "basis": row["name"],
        "basis_body_cm": row["estimated_body_cm"],
        "basis_inches": round(inches, 1),
        "letter": nearest["letter"],
        "number": str(nearest["inches"]),
        "status": status,
        "alt_letter": alt["letter"] if alt else None,
        "alt_number": str(alt["inches"]) if alt else None,
        "chart_status": charts.get("_status", ""),
    }
