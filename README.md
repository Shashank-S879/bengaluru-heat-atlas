# Bengaluru Heat Atlas

Explore Bengaluru's sampled land surface temperature (LST) in 2015, 2020 and 2025. The site has four pages: Overview, Data, Insights and Predictions.

## Open the website

[Open the live atlas](https://shashank-s879.github.io/bengaluru-heat-atlas/) or [download the complete source project](Bengaluru-Heat-Atlas-Source.zip) for offline use. Follow the steps below with the source ZIP.

1. Download the source ZIP linked above, then extract it with **Extract All** in Windows File Explorer.
2. Open the extracted folder containing **OPEN WEBSITE.html**.
3. Double-click **OPEN WEBSITE.html**. The website opens in your browser and works offline.

To edit in VS Code, open the extracted project folder. The website files are in `dist/`. To serve them from VS Code, open **Terminal → New Terminal**, run `python -m http.server 8000 --bind 127.0.0.1` from the project folder, and go to http://127.0.0.1:8000/dist/. Press Ctrl+C to stop.

## Demonstrate the data operations

Use [PRESENTATION-GUIDE.md](PRESENTATION-GUIDE.md) for a step-by-step demo, course unit mapping, and answers to likely questions. In VS Code, open that file and press Ctrl+Shift+V for a formatted preview.

1. On **Data**, show the raw, invalid, duplicate, and retained counts for each year. Switch the snapshot in the preview and open the cleaned CSV.
2. On **Insights**, compare the full-sample and exact-coordinate means. Change the snapshot to compare the correlations and NDBI bins. Use the matched change map to see how different sites warmed or cooled.
3. On **Predictions**, compare the training-mean baseline, linear regression, and histogram gradient boosting using the same held-out geographic blocks. Move the NDVI, NDBI, NDWI and elevation sliders to see how the fitted linear estimate changes.

## Reproduce the analysis

Python is only needed to recompute the results. From the extracted project folder in the VS Code terminal:

```
python -m pip install -r requirements.txt
python analysis.py
```

The script reads the three original Earth Engine CSVs in `data/`. It writes `data/cleaned_observations.csv`, `data/matched_locations.csv`, and `dist/dataset.js`. The last file embeds the computed results so the site works without a server.

## Method and sources

- `data/` contains the supplied CSVs and the original EDA script. The companion reports and slides are kept with the local coursework.
- Snapshot comparisons cover sampled locations. Paired comparisons require the same exact coordinate in all three snapshots. The hotspot cutoff is fixed at the cleaned 2015 90th percentile. Maps plot individual sample coordinates with no interpolation or administrative boundaries.
- The regression evaluation uses NDVI, NDBI, NDWI and elevation as covariates. The target is LST_C. Coordinate blocks are defined by flooring latitude and longitude divided by 0.02. A seeded group split holds out the same block IDs across years. The browser calculator uses a separate linear refit on all cleaned rows for the chosen snapshot.
- The earlier SHAP results are in `dist/reference/`. The archive used a different 2025 export. The website's current statistics and model scores are calculated from the three supplied CSVs.
- Three snapshots with unavailable acquisition dates and season comparability support sampled comparisons. The what-if estimates are conditional model outputs, and there is no future-year weather forecast.

