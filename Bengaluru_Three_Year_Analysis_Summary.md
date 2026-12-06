# Bengaluru Urban Heat: 2015, 2020 and 2025

## Best models (held-out spatial test)

|   Year | Model                  |       R2 |   MAE_C |   RMSE_C |
|-------:|:-----------------------|---------:|--------:|---------:|
|   2015 | Hist Gradient Boosting | 0.370843 | 1.687   |  2.17361 |
|   2020 | Hist Gradient Boosting | 0.50536  | 1.43363 |  1.83607 |
|   2025 | Hist Gradient Boosting | 0.573208 | 1.21826 |  1.5825  |

## Mean LST and SHAP

|   Year | File                          |   Rows |   Duplicates |   Final |   Mean_LST |   Median_LST |   Std_LST |   Min_LST |   Max_LST |   Mean_NDVI |   Mean_NDBI |   Mean_NDWI |   Mean_Elevation |
|-------:|:------------------------------|-------:|-------------:|--------:|-----------:|-------------:|----------:|----------:|----------:|------------:|------------:|------------:|-----------------:|
|   2015 | Urban_Heat_Bengaluru_2015.csv |  20000 |           91 |   19909 |    34.6246 |      34.576  |   2.75695 |   22.3668 |   46.3186 |    0.339121 |   0.0277446 |   -0.429093 |          876.198 |
|   2020 | Urban_Heat_Bengaluru_2020.csv |  20000 |           91 |   19909 |    34.4287 |      34.4564 |   2.39928 |   23.8178 |   48.0857 |    0.328366 |   0.0281808 |   -0.420537 |          876.198 |
|   2025 | Urban_Heat_Bengaluru.csv      |  20000 |           91 |   19909 |    35.0204 |      34.9452 |   2.44192 |   23.9323 |   46.8911 |    0.357713 |   0.0075905 |   -0.422165 |          876.198 |

| Feature     |   2015 |   2020 |   2025 |
|:------------|-------:|-------:|-------:|
| NDBI        | 0.8854 | 1.2412 | 1.0303 |
| NDVI        | 0.4484 | 0.6785 | 0.6976 |
| NDWI        | 0.3461 | 0.6001 | 0.6407 |
| elevation_m | 0.4588 | 0.1861 | 0.2746 |

## Method
All years used the same four predictors (NDVI, NDBI, NDWI, elevation_m), 0.02-degree spatial blocks and a shared train/validation/test geography. 12 regression methods were compared. RMSE ranks models; MAE and R² are also reported. SHAP explains model contributions, not causality.

## Limitations
CSV files lack acquisition dates and scene identifiers. The Jan–Mar period is based on project generation instructions, not date fields in the files. One spatial split is not repeated spatial cross-validation. Mean sampled LST is not alone proof of a city-wide warming trend.
