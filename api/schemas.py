"""Request/response shapes. Pydantic rejects anything that does not match."""
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

MAX_COORD = 20000.0  # pixels; larger than any real photo


class Point(BaseModel):
    model_config = ConfigDict(extra="forbid")
    x: float = Field(ge=0, le=MAX_COORD)  # NaN / inf fail these checks
    y: float = Field(ge=0, le=MAX_COORD)


class CardCorners(BaseModel):
    """Corners of the reference object in photo pixels. 'top' is the LONG edge."""
    model_config = ConfigDict(extra="forbid")
    top_left: Point
    top_right: Point
    bottom_right: Point
    bottom_left: Point


class MeasureRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    garment_id: str = Field(pattern=r"^[a-z0-9_]{1,60}$")
    fit: Literal["slim", "regular", "loose"] = "regular"
    reference: Literal["card", "a4"] = "card"
    user_role: Optional[Literal["customer", "tailor", "staff"]] = None
    points_source: Literal["user_confirmed", "suggested"] = "user_confirmed"
    card: CardCorners
    points: dict[str, Point] = Field(max_length=40)


class MeasurementOut(BaseModel):
    name: str
    tailor_measure: str
    flat_cm: float
    garment_circumference_cm: Optional[float] = None
    ease_cm: Optional[float] = None
    estimated_body_cm: Optional[float] = None


class SizeOut(BaseModel):
    basis: str
    basis_body_cm: float
    basis_inches: float
    letter: str
    number: str
    status: Literal["ok", "between", "out_of_range"]
    alt_letter: Optional[str] = None
    alt_number: Optional[str] = None
    chart_status: str = ""


class MeasureResponse(BaseModel):
    garment_id: str
    fit: str
    method: Optional[str] = "scale"
    reference: str
    unit: Literal["cm", "inch"] = "cm"
    capture_method: str = "photo_garment_flat"
    points_source: Literal["user_confirmed", "suggested"] = "user_confirmed"
    model_version: str = "clothmate-0.2"
    confidence: float
    fallback_to_manual: bool
    cm_per_pixel_at_reference: float
    measurements: list[MeasurementOut]
    size: Optional[SizeOut] = None
    warnings: list[str]
    ease_status: str


class BoundingBox(BaseModel):
    model_config = ConfigDict(extra="forbid")
    x_min: float = Field(ge=0, le=MAX_COORD)
    y_min: float = Field(ge=0, le=MAX_COORD)
    x_max: float = Field(ge=0, le=MAX_COORD)
    y_max: float = Field(ge=0, le=MAX_COORD)


class PredictLandmarksRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    garment_id: str = Field(pattern=r"^[a-z0-9_]{1,60}$")
    image_width: float = Field(gt=0, le=MAX_COORD)
    image_height: float = Field(gt=0, le=MAX_COORD)
    card: Optional[CardCorners] = None
    garment_bbox: Optional[BoundingBox] = None


class PredictLandmarksResponse(BaseModel):
    garment_id: str
    points: dict[str, Point]
    confidence: float
    method: str
