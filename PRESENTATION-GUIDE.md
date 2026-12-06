# Bengaluru Heat Atlas presentation walkthrough

## Start with the question

“How did land surface temperature vary across the Bengaluru locations observed in 2015, 2020 and 2025, and which land-cover indicators were most closely associated with warmer surfaces?”

Define LST as the temperature of the surface observed by the satellite. Explain that NDVI measures vegetation greenness, NDBI is a built-up index, and NDWI is a water-related spectral index. Elevation is included as an additional predictor. The files contain latitude and longitude, which let you compare the same sampled locations.

## Overall flow

**Import CSVs → align schemas → validate and deduplicate → concatenate with year → pivot and match coordinates → summarize, flag, standardize, bin and cross-tabulate → visualize and interpret → evaluate predictions on held-out geography.**

Spend most of the demo on **Data** and **Insights**. Open **Predictions** near the end.

## Where the DEV units fit

| Course material | How this project applies it |
|---|---|
| Unit 1 — exploratory data analysis | Start with a question, inspect the structure of the dataset, and use graphical exploration to identify patterns. |
| Unit 2 — data transformation, validation, deduplication, restructuring, aggregation and binning | Align field names and types, audit missingness, remove exact duplicates, pivot coordinates, group the data, and discretize NDBI. |
| Unit 3 — descriptive statistics | Use quartiles, spread and distribution shape to describe sampled temperatures and explain why the mean alone hides variation. |

## What to show and what to say

### 1. Audit, clean and validate

Open **Data** and scroll to **Cleaning audit**. Point out that 2015 and 2020 each started with 20,000 rows and 2025 started with 15,000. The 2025 export also has `system:index` and `.geo`. They were excluded because the seven common analytical columns already contain latitude, longitude, LST, the three indices and elevation.

“We converted the required fields to numeric values and checked for missing or non-finite values, valid coordinate bounds and spectral indices between −1 and +1. There were zero invalid rows, so no missing-value imputation was needed. We removed 91, 91 and 51 exact duplicates across the three years because repeated rows would give those locations extra weight. We kept 54,767 observations.”

### 2. Combine and reshape the data

Switch the year in **Cleaned data preview** and point to the cleaned and matched CSV links. In the cleaned CSV, each row is one location in one year. In the matched CSV, each row is one exact latitude–longitude pair with three LST columns.

“We added a year label and stacked the exports. Then we pivoted the temperature values so we could subtract temperatures at the same coordinates. Only 14,949 locations appear in all three snapshots. This comparison controls for differences in which coordinates were sampled. At those sites, 2015 to 2025 increased by about 0.39 °C on average.”

### 3. Describe the distribution and examine outliers

In **Data → Dataset operations in practice**, select 2025 and show **Outlier flags and sensitivity**. Explain that quartiles split the sorted observations into four parts, and IQR = Q3 − Q1 measures the middle half. Values outside Q1 − 1.5×IQR or Q3 + 1.5×IQR are flagged.

“In 2025 the fences were 29.12 °C and 41.04 °C. There were 265 values below the lower fence and 101 above the upper fence. The mean was 35.026 °C for all cleaned locations and 35.121 °C after temporarily excluding flagged observations, a difference of about 0.10 °C. We retained valid extreme observations because they may represent genuinely unusual surfaces. The slightly negative skewness, about −0.31, indicates a longer or heavier left tail.”

### 4. Standardize features

Show **Z-score standardization**. Use the first 2025 elevation value, 781 m, which converts to about −2.217. Explain that it sits about 2.22 population standard deviations below the 2025 sample mean.

“We subtract each variable’s snapshot mean and divide by its population standard deviation. This lets us compare how unusual an elevation or an index is even though their original units differ. The resulting column means are approximately zero and standard deviations are one. This is an exploratory transformation. We retain the original units for maps and the prediction calculator.”

### 5. Bin, group and cross-tabulate

Show **Cross-tabulation**, then the **Built-up index bands** in Insights. The NDBI bands are below 0, 0 to below 0.10, and 0.10 or higher. Show the fixed hotspot cutoff of about 38.18 °C, taken from the 2015 90th percentile.

“Binning turns NDBI into ranges an audience can compare. Grouping gives a count, average LST and hotspot share for each band. Cross-tabulation counts how many sites are above or below the fixed threshold in each band. In 2025, 992 out of 2,820 high-NDBI sites were hot, about 35.2%. In the low band, 55 out of 5,796 were hot, about 0.9%. Using a percentage in each band accounts for their unequal sizes.”

### 6. Explain the visual and statistical relationships

On **Data**, set the scatterplot to NDBI. The 700 plotted points make the graph readable. The Pearson correlation and matrix use the full cleaned snapshot. On **Insights**, compare the histogram and summary table, then switch the year or change-map pair.

“The positive NDBI–LST correlation was about +0.680 in 2025. Pearson measures linear association and Spearman compares ranks. The matrix also shows that NDVI and NDWI had a Pearson correlation of about −0.938, so their individual associations involve overlapping information. These relationships are associations. The scatterplot and heat maps help locate and interpret patterns.”

### 7. Close with prediction and limitations

Open **Predictions** and show the held-out error table. Explain that LST is the target, and NDVI, NDBI, NDWI and elevation are the inputs. The split holds out approximately a quarter of 0.02° geographic blocks. In 2025, the training-mean baseline achieved RMSE 2.410 °C, linear regression 1.622 °C, and histogram gradient boosting 1.600 °C on the same held-out sites. Move one slider and reset it. The slider uses a separate linear refit on the full selected snapshot.

“The model estimates LST from environmental inputs at locations within a snapshot. We have three snapshots and no exact acquisition dates in the supplied CSVs. We can describe sample-level differences and assess held-out spatial predictions. Seasonal consistency and future temperatures would need additional data.”

## Questions you may get

| Question | Answer |
|---|---|
| Why keep an extreme LST? | The IQR rule flags unusual values for inspection. A valid unusually hot or cool surface can be informative. The sensitivity comparison quantifies the effect of excluding flagged values. |
| Why pivot after stacking? | Stacking creates one consistent table. Pivoting places each year beside the others at the same coordinate so paired subtraction is possible. |
| Why use a fixed hotspot cutoff? | Every snapshot is compared against the same temperature. A separate 90th-percentile cutoff for each year would define “hot” relative to that year’s own distribution. |
| Why use a spatial split? | Nearby sites may have similar temperatures and land cover. Holding out whole blocks tests performance on locations from withheld areas. |
| Did you standardize the prediction model inputs? | Z-scores are demonstrated as a separate EDA operation. The regression and what-if tool use the original feature units. |
| Can you say more buildings caused higher LST? | The data show an association. A causal conclusion would require a design that accounts for plausible confounders and comparable observation conditions. |

