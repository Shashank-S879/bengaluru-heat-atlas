"""Rebuild dashboard data from the three supplied Earth Engine exports."""
import json
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import GroupShuffleSplit

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
YEARS = (2015, 2020, 2025)
KEY = ["latitude", "longitude"]
FEATURES = ["NDVI", "NDBI", "NDWI", "elevation_m"]
FIELDS = [*KEY, "LST_C", *FEATURES]

def load(year):
    raw = pd.read_csv(DATA / f"Urban_Heat_Bengaluru_{year}.csv")
    numeric = raw[FIELDS].apply(pd.to_numeric, errors="coerce")
    finite = np.isfinite(numeric).all(axis=1)
    ranges = (numeric.latitude.between(-90, 90) & numeric.longitude.between(-180, 180)
              & numeric[FEATURES[:3]].abs().le(1).all(axis=1))
    valid = numeric[finite & ranges]
    clean = valid.drop_duplicates()
    if clean.duplicated(KEY).any():
        raise ValueError(f"Conflicting records at the same coordinate in {year}")
    audit = dict(raw=len(raw), invalid=len(raw)-len(valid), duplicates=len(valid)-len(clean),
                 kept=len(clean), excluded=list(raw.columns.difference(FIELDS)))
    return clean, audit

def evaluate(frame, test_blocks):
    groups = (np.floor(frame.latitude / .02).astype(int).astype(str) + "_" +
              np.floor(frame.longitude / .02).astype(int).astype(str))
    test = groups.isin(test_blocks)
    train_x, test_x = frame.loc[~test, FEATURES], frame.loc[test, FEATURES]
    train_y, test_y = frame.loc[~test, "LST_C"], frame.loc[test, "LST_C"]
    def scores(pred):
        error = test_y.to_numpy() - pred
        return [float(np.mean(np.abs(error))), float(np.sqrt(np.mean(error**2))),
                float(1 - np.sum(error**2)/np.sum((test_y-test_y.mean())**2))]
    linear = LinearRegression().fit(train_x, train_y)
    boost = HistGradientBoostingRegressor(max_iter=140, max_leaf_nodes=20, random_state=42)
    boost.fit(train_x, train_y)
    final = LinearRegression().fit(frame[FEATURES], frame.LST_C)
    return dict(train=int((~test).sum()), test=int(test.sum()), blocks=int(groups[test].nunique()),
                metrics=[scores(train_y.mean()), scores(linear.predict(test_x)), scores(boost.predict(test_x))],
                coefficients=final.coef_.tolist(), intercept=float(final.intercept_),
                inputs={f: frame[f].quantile([.05,.5,.95]).tolist() for f in FEATURES})

def operations(frame, threshold):
    """Compute classroom EDA examples from the complete cleaned snapshot."""
    measures = ["LST_C", *FEATURES]
    lst = frame.LST_C
    q1, q3 = lst.quantile([.25, .75])
    iqr = q3 - q1
    lower, upper = q1 - 1.5*iqr, q3 + 1.5*iqr
    flagged = lst.lt(lower) | lst.gt(upper)
    z = (frame[measures] - frame[measures].mean()) / frame[measures].std(ddof=0)
    band = pd.cut(frame.NDBI, [-np.inf, 0, .1, np.inf], right=False, labels=["Low","Mid","High"])
    cross = pd.crosstab(band, lst.ge(threshold)).reindex(
        index=["Low","Mid","High"], columns=[False, True], fill_value=0)
    sample = frame[[*FEATURES, "LST_C"]].sample(n=min(700,len(frame)), random_state=42)
    return dict(fences=[float(lower),float(upper)], low=int(lst.lt(lower).sum()),
        high=int(lst.gt(upper).sum()), skew=float(lst.skew()),
        mean_without_flags=float(lst[~flagged].mean()),
        z_check=np.column_stack([z.mean(), z.std(ddof=0), z.iloc[0]]).round(8).tolist(),
        first=frame[measures].iloc[0].tolist(), cross=cross.values.tolist(),
        scatter=sample.round(5).values.tolist(),
        matrix=frame[measures].corr().round(4).values.tolist())

def main():
    frames, audit = {}, {}
    for year in YEARS:
        frames[year], audit[year] = load(year)
    combined = pd.concat([frames[y].assign(year=y) for y in YEARS], ignore_index=True)
    combined.to_csv(DATA / "cleaned_observations.csv", index=False)
    wide = combined.pivot(index=KEY, columns="year", values="LST_C").dropna()
    wide.to_csv(DATA / "matched_locations.csv")
    threshold = float(frames[2015].LST_C.quantile(.9))
    latitude = np.floor(combined.latitude / .02).astype(int).astype(str)
    longitude = np.floor(combined.longitude / .02).astype(int).astype(str)
    blocks = latitude + "_" + longitude
    _, test = next(GroupShuffleSplit(n_splits=1, test_size=.25, random_state=42).split(combined, groups=blocks))
    test_blocks = set(blocks.iloc[test])
    clipped = combined.LST_C.quantile([.05,.95]).tolist()
    edges = np.arange(np.floor(combined.LST_C.min()), np.ceil(combined.LST_C.max())+1)
    annual = {}
    for year, f in frames.items():
        lst = f.LST_C
        bands = pd.cut(f.NDBI, [-np.inf, 0, .1, np.inf], right=False)
        grouped = f.assign(hot=lst.ge(threshold)).groupby(bands, observed=False).agg(
            count=("LST_C","size"), mean=("LST_C","mean"), hot=("hot","mean"))
        annual[year] = dict(mean=float(lst.mean()), matched=float(wide[year].mean()),
            seven=[float(lst.min()), *lst.quantile([.25,.5,.75]).tolist(), float(lst.max()),
                   float(lst.std()), float(lst.quantile(.75)-lst.quantile(.25))],
            hot=float(lst.ge(threshold).mean()), hist=np.histogram(lst, edges)[0].tolist(),
            pearson=f[["LST_C",*FEATURES]].corr().iloc[0,1:].tolist(),
            spearman=f[["LST_C",*FEATURES]].corr(method="spearman").iloc[0,1:].tolist(),
            vegetation_water=float(f.NDVI.corr(f.NDWI)), bands=grouped.round(6).values.tolist(),
            sample=f[FIELDS].head(12).round(5).values.tolist(),
            points=f[KEY+["LST_C"]].round(5).values.tolist(), model=evaluate(f,test_blocks),
            operations=operations(f,threshold))
    changes = {}
    for a,b in [(2015,2020),(2020,2025),(2015,2025)]:
        delta = wide[b] - wide[a]
        changes[f"{a}-{b}"] = dict(mean=float(delta.mean()), median=float(delta.median()),
            warmer=float((delta>0).mean()), points=delta.rename("change").reset_index().round(5).values.tolist())
    result = dict(audit=audit, annual=annual, changes=changes, edges=edges.tolist(), matched=len(wide),
        threshold=threshold, recurrent=int(wide.ge(threshold).all(axis=1).sum()), color=clipped,
        bounds=[float(combined[f].agg(op)) for f in KEY for op in ("min","max")])
    (ROOT / "dist" / "dataset.js").write_text(
        "window.heatData = " + json.dumps(result, allow_nan=False, separators=(",",":")) + ";\n", encoding="utf-8")

if __name__ == "__main__":
    main()

