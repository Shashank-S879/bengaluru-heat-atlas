(function(){
"use strict";
const D=window.heatData;
const data=document.getElementById("data");
const years=[2015,2020,2025];
const names=["LST (°C)","NDVI","NDBI","NDWI","Elevation (m)"];
const fmt=(v,n=2)=>Number(v).toFixed(n);
const count=n=>n.toLocaleString("en-IN");
const operations=[
 ["Inspect the raw exports","Read each CSV and compare columns and row counts.","The 2025 file has two export metadata fields and fewer rows. Select the same seven analytical fields for all years."],
 ["Clean and validate","Convert the seven fields to numeric, check finite values and coordinate/index bounds, and remove exact duplicates.","A repeated record would give that location extra weight. There were no invalid values, so imputation was unnecessary."],
 ["Concatenate, pivot and match","Add a year field, stack the observations, pivot coordinates into rows and years into columns, and retain complete records.","The full sample shows each export’s coverage. Using identical sites isolates changes from changes in sample coverage."],
 ["Describe and flag unusual values","Compute quartiles, IQR, and sample skewness. Flag values outside Q1 − 1.5×IQR and Q3 + 1.5×IQR.","Inspect unusually hot or cool samples. Compare means with and without flags to check sensitivity while retaining valid observations in the analysis."],
 ["Standardize numeric columns","Calculate z = (value − mean) / population standard deviation for each continuous column within a year.","Express elevation, indices and LST in standard deviations for comparison. The standardized data are a demonstration. LST maps and prediction errors remain in °C."],
 ["Discretize, group and cross-tabulate","Bin NDBI at 0 and 0.10, group by band, and count hot versus below-threshold observations.","Show how hotspot prevalence differs across bands. Use row percentages because bands have different sizes, and use one fixed 2015 cutoff across years."],
 ["Plot and compare associations","Use a reproducible 700-point scatterplot, then calculate the Pearson matrix and compare with Spearman on the full sample.","The scatterplot shows spread and direction. The matrix reveals that NDVI and NDWI move together, so their associations with LST can overlap."],
 ["Fit and evaluate predictions","Train on some geographic blocks and evaluate on held-out blocks. Compare MAE, RMSE and R² with a training-mean baseline.","Nearby sites can resemble one another. A spatial split gives a better test of estimating LST in withheld parts of the study area."]
];
const table=(headers,rows)=>`<div class="table-scroll"><table><thead><tr>${headers.map(v=>`<th scope="col">${v}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const html=document.createElement("div");
html.innerHTML=`<article class="card" id="project-flow"><div class="eyebrow">Project flow</div><h2>From raw CSVs to predictions</h2><p>Follow the data through the project and use the results below to explain each operation.</p><ol class="operation-flow">${operations.map(([name,what,why])=>`<li><strong>${name}</strong><p>${what}</p><p><b>Why:</b> ${why}</p></li>`).join("")}</ol><a href="PRESENTATION-GUIDE.md">Open the presentation walkthrough</a></article>
<div class="split"><div><div class="eyebrow">Worked examples</div><h2>Dataset operations in practice</h2></div><label for="ops-year">Snapshot <select id="ops-year">${years.map(y=>`<option ${y===2025?"selected":""}>${y}</option>`).join("")}</select></label></div>
<div class="grid">
<article class="card"><h3>Outlier flags and sensitivity</h3><p>Compare the full mean with a mean excluding flagged values. The cleaned CSV retains the flags’ underlying observations.</p><div id="ops-outliers"></div></article>
<article class="card"><h3>Z-score standardization</h3><p>The first cleaned row shows the conversion. The full-column checks use all cleaned rows for that year.</p><div id="ops-z"></div></article>
</div>
<div class="grid">
<article class="card"><h3>Cross-tabulation</h3><p>Each cell counts sites by built-up band and hotspot status. A hotspot has LST ≥ ${fmt(D.threshold,4)} °C (shown rounded).</p><div id="ops-cross"></div></article>
<article class="card"><h3>Pearson correlation matrix</h3><p>Compare linear associations among LST and all four predictors on the full cleaned sample.</p><div id="ops-matrix"></div></article>
</div>
<article class="card"><div class="split"><h3>Scatterplot of an index against LST</h3><label for="ops-var">Horizontal axis <select id="ops-var">${names.slice(1).map((n,i)=>`<option value="${i}" ${i===1?"selected":""}>${n}</option>`).join("")}</select></label></div><p>700 locations are sampled with a fixed seed for readability. The correlation uses all cleaned locations.</p><canvas class="ops-scatter" id="ops-scatter" width="800" height="320" role="img"></canvas><p id="ops-scatter-note"></p></article>`;
data.querySelector(".intro").after(html);
const $=id=>document.getElementById(id);
function scatter(o,a){
 const index=Number($("ops-var").value), canvas=$("ops-scatter"), ctx=canvas.getContext("2d");
 const values=o.scatter.map(r=>r[index]), temps=o.scatter.map(r=>r[4]);
 const lo=Math.min(...values), hi=Math.max(...values), low=Math.floor(Math.min(...temps)), high=Math.ceil(Math.max(...temps));
 const x=v=>63+(v-lo)/(hi-lo)*695, y=v=>266-(v-low)/(high-low)*220;
 ctx.fillStyle="#101b23";ctx.fillRect(0,0,800,320);ctx.font="13px Segoe UI";
 for(let i=0;i<=4;i++){
  const temp=low+(high-low)*i/4, v=lo+(hi-lo)*i/4;
  ctx.strokeStyle="#334650";ctx.beginPath();ctx.moveTo(63,y(temp));ctx.lineTo(758,y(temp));ctx.moveTo(x(v),46);ctx.lineTo(x(v),266);ctx.stroke();
  ctx.fillStyle="#b9c7c9";ctx.fillText(fmt(temp,1),14,y(temp)+4);ctx.fillText(fmt(v,index===3?0:2),x(v)-12,285);
 }
 ctx.fillStyle="#b9c7c9";ctx.fillText("LST (°C)",14,24);ctx.fillText(names[index+1],380,308);
 ctx.fillStyle="#ffbc85";
 ctx.globalAlpha=.55;
 for(const r of o.scatter)ctx.fillRect(x(r[index])-1,y(r[4])-1,3,3);
 ctx.globalAlpha=1;
 const summary=`${names[index+1]} and LST · full-sample Pearson r = ${fmt(a.pearson[index],3)}.`;
 canvas.setAttribute("aria-label",summary);$("ops-scatter-note").textContent=summary;
}
function render(){
 const year=$("ops-year").value,a=D.annual[year],o=a.operations;
 $("ops-outliers").innerHTML=table(["Measure","Result"],[
  ["Q1 / Q3",`${fmt(a.seven[1])} / ${fmt(a.seven[3])} °C`],["IQR",`${fmt(a.seven[6])} °C`],
  ["Lower / upper fences",`${fmt(o.fences[0])} / ${fmt(o.fences[1])} °C`],
  ["Below / above fences",`${count(o.low)} / ${count(o.high)}`],["Sample skewness",fmt(o.skew,3)],
  ["Full mean / excluding flags",`${fmt(a.mean,3)} / ${fmt(o.mean_without_flags,3)} °C`]]);
 $("ops-z").innerHTML=table(["Variable","First raw","First z","z mean","z SD"],o.z_check.map(([mean,sd,first],i)=>[names[i],fmt(o.first[i],3),fmt(first,3),fmt(mean,3),fmt(sd,3)]));
 $("ops-cross").innerHTML=table(["NDBI band","Below","Hot","Hot share"],o.cross.map(([below,hot],i)=>[["Low (<0)","Mid (0 to <0.10)","High (≥0.10)"][i],count(below),count(hot),`${fmt(hot/(below+hot)*100,1)}%`]));
 $("ops-matrix").innerHTML=table(["",...names],o.matrix.map((row,i)=>[names[i],...row.map(v=>fmt(v,3))]));
 scatter(o,a);
}
$("ops-year").addEventListener("change",render);
$("ops-var").addEventListener("change",()=>{const a=D.annual[$("ops-year").value];scatter(a.operations,a);});
render();
})();
