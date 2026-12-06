(function () {
"use strict";
const D = window.heatData;
const years = [2015, 2020, 2025];
const fields = ["NDVI", "NDBI", "NDWI", "Elevation (m)"];
const palette = ["#7cd6cb", "#e0d4a1", "#ff976d"];
const $ = id => document.getElementById(id);
const fmt = (value, digits = 2) => Number(value).toFixed(digits);
const count = value => value.toLocaleString("en-IN");
const pct = value => `${fmt(value * 100, 1)}%`;
const signed = value => `${value >= 0 ? "+" : "−"}${fmt(Math.abs(value))}`;
const table = (headers, rows) => `<div class="table-scroll"><table><thead><tr>${headers.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const select = (id, label, values, chosen) => `<label for="${id}">${label} <select id="${id}">${values.map(([key, text]) => `<option value="${key}" ${String(key) === String(chosen) ? "selected" : ""}>${text}</option>`).join("")}</select></label>`;
const yearList = years.map(y => [y, y]);
const intro = (label, title, copy) => `<div class="intro"><div class="eyebrow">${label}</div><h1>${title}</h1><p class="lede">${copy}</p></div>`;
const card = (title, body) => `<article class="card"><h2>${title}</h2>${body}</article>`;
const stat = (value, label, detail) => `<article class="card"><span class="metric">${value}</span><strong>${label}</strong><p>${detail}</p></article>`;
const map = (id, lo, hi, delta = false) => `<div class="mapbox"><canvas id="${id}" width="620" height="445" role="img" aria-label="Geographic plot of sampled sites. Longitude runs left to right and latitude increases upward."></canvas><div class="gradient ${delta ? "delta" : ""}"></div><div class="legend"><span>${lo}</span><span>North ↑</span><span>${hi}</span></div></div>`;
const tempMap = id => map(id, `≤ ${fmt(D.color[0], 1)} °C`, `≥ ${fmt(D.color[1], 1)} °C`);
const total = name => years.reduce((sum, y) => sum + D.audit[y][name], 0);
const delta = D.changes["2015-2025"].mean;
$("overview").innerHTML = `<div class="hero"><div><div class="eyebrow">2015 / 2020 / 2025 · Bengaluru</div><h1>Where Bengaluru heats up</h1><p class="lede">Explore land surface temperature and its relationship with vegetation, built-up land, and water-related spectral indices across three satellite snapshots.</p><a class="button" href="#insights">Explore the findings →</a></div><div>${tempMap("hero-map")}<p class="note">2025 sampled locations · colour scale clipped at the pooled 5th and 95th percentiles.</p></div></div>
<div class="grid three">${stat(`${signed(delta)} °C`, "2015–2025 matched change", "Mean difference at locations observed in both years and in 2020.")}${stat(count(D.matched), "Locations in all three snapshots", "Latitude and longitude matched exactly.")}${stat(fmt(D.annual[2025].pearson[1],3), "NDBI and LST in 2025", "Pearson correlation. Built-up index had the strongest association of the three spectral indices.")}</div>
<div class="grid">${card("What does LST measure?", "<p>Land surface temperature describes the surface observed by the satellite, such as roofs, pavement, soil, or vegetation. Air temperature is a separate measurement.</p>")}${card("What can three snapshots tell us?", "<p>They show where sampled sites were hotter and how the same locations changed. Exact acquisition dates, seasonal comparability, and a rural reference are unavailable in the supplied files.</p>")}</div>`;
$("data").innerHTML = `${intro("Data", "From exports to analysis", "Three Google Earth Engine CSVs share seven useful numeric fields. Follow the operations and inspect their results.")}
${card("Cleaning audit", table(["Snapshot","Raw rows","Invalid","Exact duplicates","Kept","Export fields excluded"],years.map(y=>{const a=D.audit[y];return [y,count(a.raw),a.invalid,a.duplicates,count(a.kept),a.excluded.join(", ")||"—"];})) + `<p class="band">${count(total("raw"))} imported → ${count(total("kept"))} retained. Valid extremes were kept.</p>`)}
<div class="grid">${card("Operations performed", `<ol><li>Select shared fields and convert to numeric.</li><li>Check finite values, geographic coordinate bounds, and index bounds of −1 to +1.</li><li>Remove exact duplicates within each snapshot and check for conflicting values at the same coordinate.</li><li>Add a year field and concatenate observations.</li><li>Pivot on exact coordinates and keep the ${count(D.matched)} locations observed in all three years for paired comparisons.</li><li>Calculate distributions, group by built-up bands, and count hotspots.</li></ol>`)}
${card("Data dictionary", table(["Field","Meaning"],[["latitude / longitude","Coordinates in decimal degrees"],["LST_C","Surface temperature in °C"],["NDVI","Vegetation and greenness index"],["NDBI","Built-up index"],["NDWI","Water-related spectral index"],["elevation_m","Elevation in metres"],["year","Snapshot label added during processing"]]))}</div>
${card("Cleaned data preview", `<div class="controls">${select("data-year","Snapshot",yearList,2025)}</div><div id="sample"></div><p class="note">First 12 cleaned rows, rounded for display.</p><div class="links"><a download href="cleaned_observations.csv">Cleaned CSV</a><a download href="matched_locations.csv">Matched CSV</a>${years.map(y=>`<a download href="Urban_Heat_Bengaluru_${y}.csv">${y} raw CSV</a>`).join("")}</div>`)}`;
function updateSample() {
  $("sample").innerHTML = table(["Latitude","Longitude","LST (°C)",...fields],D.annual[$("data-year").value].sample.map(r=>r.map((v,i)=>fmt(v,i<2?5:i===6?0:3))));
}
$("data-year").addEventListener("change",updateSample);
updateSample();
function chart() {
  const max = Math.ceil(Math.max(...years.flatMap(y => D.annual[y].hist.map(n => 100*n/D.audit[y].kept)))/5)*5;
  const x = i => 52 + i*572/(D.edges.length-1);
  const y = n => 240 - n*194/max;
  const lines = Array.from({length:max/5+1},(_,i)=>i*5).map(v=>`<line x1="52" x2="624" y1="${y(v)}" y2="${y(v)}" class="gridline"/><text x="7" y="${y(v)+4}">${v}%</text>`).join("");
  const ticks = D.edges.map((v,i)=>v%5===0 ? `<text x="${x(i)}" y="262" text-anchor="middle">${v}°</text>`:"").join("");
  const paths = years.map((year,i)=>`<path stroke="${palette[i]}" d="${D.annual[year].hist.map((n,j)=>`${j?"L":"M"}${x(j+.5)},${y(100*n/D.audit[year].kept)}`).join(" ")}"/>`).join("");
  return `<svg viewBox="0 0 650 280" class="chart" role="img" aria-label="Share of observations in each one degree temperature band. All three distributions strongly overlap.">${lines}${ticks}${paths}</svg><div class="chartkey">${years.map((v,i)=>`<span><i style="background:${palette[i]}"></i>${v}</span>`).join("")}</div>`;
}
$("insights").innerHTML = `${intro("Insights","How surface heat changed","Compare distributions, look for relationships with spectral indices, and explore changes at the same coordinates.")}
<div class="grid">${card("Temperature distribution", chart()+"<p class='note'>Share of each year’s cleaned sample in common 1 °C bins.</p>")}${card("Snapshot summaries",table(["Year","All mean °C","Matched mean °C","Median °C","IQR °C","SD °C"],years.map(y=>{const a=D.annual[y];return [y,fmt(a.mean),fmt(a.matched),fmt(a.seven[2]),fmt(a.seven[6]),fmt(a.seven[5])];}))+"<p class='note'>IQR is the spread of the middle 50%. The matched mean uses the same sites across all years.</p>")}</div>
${card("Relationships and grouping", `<div class="controls">${select("insight-year","Snapshot",yearList,2025)}</div><div class="grid"><div><h3>Correlation with LST</h3><div id="corr"></div></div><div><h3>Built-up index bands</h3><div id="bands"></div></div></div><p id="relationship" class="band"></p>`)}
<div class="grid"><div><h2>Observed surface heat</h2>${tempMap("heat-map")}</div><div><h2>Matched change</h2><div class="controls">${select("pair","Compare years",[["2015-2025","2015 → 2025"],["2015-2020","2015 → 2020"],["2020-2025","2020 → 2025"]],"2015-2025")}</div>${map("change-map","≤ −4 °C","≥ +4 °C",true)}<p id="pair-summary"></p></div></div>
${card("Persistent hotspots", `<p><strong>${count(D.recurrent)} matched locations</strong> were at or above ${fmt(D.threshold)} °C in all three snapshots. The cutoff is the 2015 90th percentile and is held fixed across years.</p><p>Share above or equal to the same cutoff: ${years.map(y=>`${y} ${pct(D.annual[y].hot)}`).join(" · ")}.</p>`)}`;
function draw(id, points, lo, hi, isChange) {
  const canvas = $(id);
  const ctx = canvas.getContext("2d");
  const [south,north,west,east] = D.bounds;
  const x = lon => 56 + (lon-west)/(east-west)*529;
  const y = lat => 385 - (lat-south)/(north-south)*353;
  ctx.fillStyle = "#101b23";
  ctx.fillRect(0,0,620,445);
  ctx.font = "12px Segoe UI";
  for (let i=0; i<=4; i++) {
    const lon=west+(east-west)*i/4, lat=south+(north-south)*i/4;
    ctx.strokeStyle = "#304550";
    ctx.beginPath(); ctx.moveTo(x(lon),32); ctx.lineTo(x(lon),385);
    ctx.moveTo(56,y(lat)); ctx.lineTo(585,y(lat)); ctx.stroke();
    ctx.fillStyle = "#bac9ca";
    ctx.fillText(fmt(lon,2),x(lon)-13,406);
    ctx.fillText(fmt(lat,2),12,y(lat)+4);
  }
  const colors = isChange ? [[71,201,186],[213,212,196],[245,106,70]] : [[71,201,186],[244,206,136],[245,106,70]];
  const ramp = Array.from({length:65},(_,i)=>{
    const index=i<32?0:1, a=colors[index], b=colors[index+1], t=(i%32)/32;
    return `rgb(${(i===64?colors[2]:a.map((v,j)=>Math.round(v+(b[j]-v)*t))).join(",")})`;
  });
  ctx.globalAlpha = .77;
  for(const [lat,lon,value] of points) {
    ctx.fillStyle = ramp[Math.round(64*Math.max(0,Math.min(1,(value-lo)/(hi-lo))))];
    ctx.fillRect(x(lon),y(lat),2.3,2.3);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#bac9ca";
  ctx.fillText("Longitude (°E)",265,430);
  ctx.fillText("Latitude (°N)",12,18);
}
function updateInsights() {
  const year=$("insight-year").value, a=D.annual[year];
  $("corr").innerHTML=table(["Variable","Pearson r","Spearman ρ"],fields.map((f,i)=>[f,fmt(a.pearson[i],3),fmt(a.spearman[i],3)]));
  $("bands").innerHTML=table(["NDBI range","Sites","Mean LST","Hot share"],a.bands.map(([n,m,h],i)=>[["Below 0","0 to below 0.10","0.10 or higher"][i],count(n),`${fmt(m)} °C`,pct(h)]));
  $("relationship").textContent=`In ${year}, the highest NDBI band averaged ${fmt(a.bands[2][1]-a.bands[0][1])} °C warmer than the lowest. NDVI and NDWI were strongly related to each other (Pearson r = ${fmt(a.vegetation_water,3)}), so their individual associations should be interpreted together.`;
  draw("heat-map",a.points,...D.color,false);
  $("heat-map").setAttribute("aria-label",`Surface temperature at ${count(D.audit[year].kept)} sampled locations in ${year}.`);
}
function updatePair() {
  const pair=$("pair").value, a=D.changes[pair];
  draw("change-map",a.points,-4,4,true);
  $("pair-summary").textContent=`Mean ${signed(a.mean)} °C · Median ${signed(a.median)} °C · ${pct(a.warmer)} of matched locations warmed.`;
  $("change-map").setAttribute("aria-label",`Matched surface temperature change for ${pair}. ${pct(a.warmer)} of locations warmed.`);
}
$("insight-year").addEventListener("change",updateInsights);
$("pair").addEventListener("change",updatePair);
$("predictions").innerHTML = `${intro("Predictions","Estimate surface temperature","Compare models on held-out Bengaluru locations, then try same-snapshot estimates from NDVI, NDBI, NDWI, and elevation.")}
<div class="controls">${select("model-year","Snapshot",yearList,2025)}</div>
<div class="grid"><div class="card"><h2>Errors on unseen areas</h2><p id="split-info"></p><div id="metrics"></div><p class="note">Cells are 0.02° × 0.02°. A seeded split holds out around 25% of geographic blocks, with the same held-out geography across years. MAE and RMSE are in °C. Lower is better; higher R² is better.</p></div>
<div class="card"><h2>Try a what-if</h2><p class="note">Linear regression fitted to all cleaned locations in the selected snapshot. Sliders cover the observed 5th–95th percentiles for each input.</p><div id="sliders"></div><button id="reset" type="button">Reset to medians</button><div aria-live="polite"><output id="estimate" class="metric"></output><p id="estimate-delta"></p></div></div></div>
${card("How to interpret an estimate","<p>These estimates describe how the fitted model responds to inputs within the selected snapshot. They do not forecast future weather or show how much an intervention would cool a site. Independently changing strongly related indices can create combinations rarely observed together.</p>")}
<details class="card reference"><summary>Earlier SHAP plots and model reference</summary><p>These plots come from a previous analysis that used a different 2025 export with 20,000 raw rows. The current dashboard uses the supplied 15,000-row export and recomputes prediction scores for all three snapshots. SHAP values describe contributions to the earlier model’s predictions.</p>${select("shap-year","Archived plot",yearList,2025)}<img id="shap-image" loading="lazy" src="Bengaluru_SHAP_2025.png" alt="Archived SHAP summary for Bengaluru 2025"><p><a href="Bengaluru_Three_Year_Analysis_Summary.md">Read the earlier analysis summary</a></p></details>`;
const keys=["NDVI","NDBI","NDWI","elevation_m"];
function changeEstimate() {
  const model=D.annual[$("model-year").value].model;
  let estimate=model.intercept, reference=model.intercept;
  keys.forEach((key,i)=>{
    const value=Number($(`input-${key}`).value);
    $(`value-${key}`).textContent=fmt(value,i===3?1:3);
    estimate+=value*model.coefficients[i];
    reference+=model.inputs[key][1]*model.coefficients[i];
  });
  $("estimate").textContent=`${fmt(estimate)} °C`;
  $("estimate-delta").textContent=`Estimated LST · ${signed(estimate-reference)} °C versus median inputs.`;
}
function updateModel() {
  const model=D.annual[$("model-year").value].model;
  const names=["Training mean","Linear regression","Histogram gradient boosting"];
  $("split-info").textContent=`${count(model.train)} training sites · ${count(model.test)} test sites in ${model.blocks} held-out blocks.`;
  $("metrics").innerHTML=table(["Model","MAE","RMSE","R²"],model.metrics.map((r,i)=>[names[i],...r.map(v=>fmt(v,3))]));
  $("sliders").innerHTML=keys.map((key,i)=>{
    const [min,median,max]=model.inputs[key];
    return `<label class="slider" for="input-${key}">${fields[i]}<output id="value-${key}" for="input-${key}"></output><input id="input-${key}" type="range" min="${min}" max="${max}" value="${median}" step="any"></label>`;
  }).join("");
  changeEstimate();
}
$("model-year").addEventListener("change",updateModel);
$("sliders").addEventListener("input",changeEstimate);
$("reset").addEventListener("click",updateModel);
$("shap-year").addEventListener("change",event=>{
  const year=event.target.value;
  $("shap-image").src=`Bengaluru_SHAP_${year}.png`;
  $("shap-image").alt=`Archived SHAP summary for Bengaluru ${year}`;
});
updateModel();
function route() {
  const allowed=["overview","data","insights","predictions"];
  const hash=window.location.hash.slice(1);
  const current=allowed.includes(hash)?hash:"overview";
  allowed.forEach(id=>{$(id).hidden=id!==current;});
  document.querySelectorAll("nav a").forEach(a=>{
    if(a.hash===`#${current}`) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  if(current==="insights"){updateInsights();updatePair();}
  window.scrollTo(0,0);
}
draw("hero-map",D.annual[2025].points,...D.color,false);
window.addEventListener("hashchange",route);
route();
})();
