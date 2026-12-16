# ClothMate Sample Dataset (`dataset/images/`)

Sample garment photos are **not committed to git** (excluded via `.gitignore` to keep history clean and avoid storing photos).

To run `tools/test_dataset_auto_measure.py`, download the `clothmate-dataset-images.zip` archive (from the private GitHub Release or company shared drive) and extract it into `dataset/images/` with these exact paths and filenames:

- `dataset/images/t-shirt/blue polo.jpg`
- `dataset/images/t-shirt/white print.jpg`
- `dataset/images/t-shirt/IMG_20261016_113247.jpg`
- `dataset/images/t-shirt/IMG_20261016_113307.jpg`
- `dataset/images/Shirt/lines shirt.jpg`
- `dataset/images/pants/black pant.jpg`
- `dataset/images/pants/line jeans.jpg`
- `dataset/images/trousers/black trouser.jpg`

> **Note:** `tools/test_dataset_auto_measure.py` matches `KNOWN_CARD_BOUNDS` and `get_actual_garment_landmarks` by exact filename, so keep `IMG_20261016_113247.jpg` and `IMG_20261016_113307.jpg` unchanged when zipping/extracting. The API, Angular app, and `pytest` do not require these files.
