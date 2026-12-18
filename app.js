const LIMITS = {
  ph: {label:"pH",unit:"",min:6.5,max:8.5,permissibleMin:6.5,permissibleMax:8.5,display:"6.5–8.5"},
  turbidity:{label:"Turbidity",unit:"NTU",max:1,permissibleMax:5,display:"≤ 1 (permissible 5)"},
  tds:{label:"TDS",unit:"mg/L",max:500,permissibleMax:2000,display:"≤ 500 (permissible 2,000)"},
  nitrate:{label:"Nitrate",unit:"mg/L",max:45,permissibleMax:45,display:"≤ 45"},
  fluoride:{label:"Fluoride",unit:"mg/L",max:1,permissibleMax:1.5,display:"≤ 1 (permissible 1.5)"},
  chloride:{label:"Chloride",unit:"mg/L",max:250,permissibleMax:1000,display:"≤ 250 (permissible 1,000)"}
};
const SAMPLES = {
  river:{name:"Yamuna · Demo station",values:{ph:7.4,turbidity:2.8,tds:420,nitrate:18,fluoride:.7,chloride:180},history:[1.1,1.4,1.8,2.2,2.5,2.8]},
  lake:{name:"Community lake · Demo station",values:{ph:8.1,turbidity:.7,tds:680,nitrate:28,fluoride:1.1,chloride:230},history:[.8,.9,.8,.6,.7,.7]},
  well:{name:"Groundwater well · Demo station",values:{ph:7.0,turbidity:.4,tds:1150,nitrate:52,fluoride:1.7,chloride:390},history:[.3,.4,.4,.5,.4,.4]}
};
const $ = id => document.getElementById(id);
let currentSample = "river";
let latestAnalysis = null;
let reviewCount = 24;
const number = value => Number(value).toLocaleString("en-IN",{maximumFractionDigits:2});
function readValues(){return Object.fromEntries(Object.keys(LIMITS).map(k=>[k,$(k).value.trim()===""?NaN:Number($(k).value)]));}
function validate(values){
  const errors=[];
  for(const [key,value] of Object.entries(values)){
    if(!Number.isFinite(value)||value<0) errors.push(LIMITS[key].label+" must be a valid non-negative number.");
    if(key==="ph"&&value>14) errors.push("pH must be between 0 and 14.");
  }
  return errors;
}
function evaluate(values){
  const findings=[];let weightedDeviation=0;let totalWeight=0;
  for(const [key,rule] of Object.entries(LIMITS)){
    const value=values[key];let state="within";
    if(key==="ph"&&(value<rule.min||value>rule.max)) state="outside";
    else if(key!=="ph"&&value>rule.permissibleMax) state="beyond";
    else if(key!=="ph"&&value>rule.max) state="elevated";
    const weight={ph:1.2,turbidity:1.2,tds:1,nitrate:1.4,fluoride:1.3,chloride:.8}[key];
    const deviation=key==="ph"?(value<rule.min?(rule.min-value)/2:(value>rule.max?(value-rule.max)/2:0)):Math.max(0,(value-rule.max)/Math.max(rule.max,1));
    weightedDeviation+=Math.min(deviation,2)*weight;totalWeight+=weight;
    findings.push({key,label:rule.label,value,unit:rule.unit,state,reference:rule.display});
  }
  const flagged=findings.filter(x=>x.state!=="within");
  const severe=flagged.some(x=>x.state==="beyond"||x.state==="outside");
  const index=Math.max(0,Math.round(100-(weightedDeviation/totalWeight)*100));
  const status=severe?"high":flagged.length?"review":"good";
  return {findings,flagged,index,status};
}
function statusText(state){return state==="within"?"Within reference":state==="elevated"?"Above acceptable":"Outside permissible";}
function renderResult(values,result){
  const title=result.status==="good"?"No selected-limit flags":result.status==="review"?"Review recommended":"Further assessment required";
  $("resultTitle").textContent=title;
  $("resultBadge").textContent=result.status==="good"?"NO FLAGS":result.status==="review"?"ATTENTION":"HIGH DEVIATION";
  $("resultBadge").className="result-badge "+result.status;
  $("resultSummary").textContent=result.status==="good"?"All entered parameters are within the selected acceptable reference values. This limited screening cannot establish that the water is safe to drink.":result.status==="review"?"One or more readings exceed an acceptable reference value. Confirm the measurement and investigate the source before drawing conclusions.":"At least one reading is outside the selected permissible reference range. Avoid relying on this sample for safety decisions; arrange confirmatory laboratory testing.";
  $("flaggedCount").textContent=result.flagged.length+" of 6";
  $("riskIndex").innerHTML=result.index+' <small>/ 100</small>';
  $("findings").innerHTML=result.findings.map(f=>'<div class="finding '+(f.state==="within"?"pass":"")+'"><strong>'+f.label+' · '+number(f.value)+' '+f.unit+'</strong><span>'+statusText(f.state)+'</span></div>').join("");
  $("attentionCount").textContent=String(result.flagged.length?1:0).padStart(2,"0");
  renderProfile(values,result);
  renderActions(result);
}
function renderProfile(values,result){
  $("profileChart").innerHTML=Object.entries(LIMITS).map(([key,rule])=>{
    const value=values[key],limit=key==="ph"?14:rule.permissibleMax;
    const percent=Math.min(100,(value/limit)*100);
    const flagged=result.findings.find(f=>f.key===key).state!=="within";
    return '<div class="bar-row"><span class="bar-label">'+rule.label+'</span><div class="bar-track"><div class="bar-fill '+(flagged?"flagged":"")+'" style="width:'+percent+'%"></div></div><span class="bar-value">'+number(value)+'</span></div>';
  }).join("");
}
function renderActions(result){
  const actions=[];
  if(!result.flagged.length) actions.push(["01","Keep a dated record","Retain the sample result and repeat monitoring at a consistent interval."]);
  result.flagged.forEach((f,i)=>actions.push([String(actions.length+1).padStart(2,"0"),"Verify "+f.label.toLowerCase()+" reading","Repeat the measurement with a calibrated instrument and confirm sample handling."]));
  actions.push([String(actions.length+1).padStart(2,"0"),"Arrange complete laboratory testing","Include microbiological and chemical parameters not measured by this prototype."]);
  actions.push([String(actions.length+1).padStart(2,"0"),"Document local conditions","Record rainfall, nearby discharge, source changes, and the sample collection time."]);
  $("actionList").innerHTML=actions.slice(0,4).map(a=>'<div class="action-item"><span class="action-number">'+a[0]+'</span><div><b>'+a[1]+'</b><p>'+a[2]+'</p></div></div>').join("");
}
function renderTrend(data){
  const w=600,h=150,pad={l:35,r:12,t:12,b:27},max=Math.max(5,...data)*1.12;
  const x=i=>pad.l+i*(w-pad.l-pad.r)/(data.length-1);
  const y=v=>h-pad.b-(v/max)*(h-pad.t-pad.b);
  const points=data.map((v,i)=>x(i)+","+y(v)).join(" ");
  const area=pad.l+","+y(0)+" "+points+" "+x(data.length-1)+","+(h-pad.b);
  let grid="";
  [0,1,2,3,4].forEach(i=>{const gy=pad.t+i*(h-pad.t-pad.b)/4;grid+='<line x1="'+pad.l+'" y1="'+gy+'" x2="'+(w-pad.r)+'" y2="'+gy+'" stroke="#edf2f1" stroke-dasharray="3 4"/><text x="3" y="'+(gy+3)+'" fill="#9aa8aa" font-size="9">'+number(max*(1-i/4))+'</text>';});
  const circles=data.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3.5" fill="#fff" stroke="#279d89" stroke-width="2"/>').join("");
  const labels=data.map((v,i)=>'<text x="'+x(i)+'" y="'+(h-7)+'" text-anchor="middle" fill="#9aa8aa" font-size="9">S'+(i+1)+'</text>').join("");
  $("trendChart").innerHTML='<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true">'+grid+'<polygon points="'+area+'" fill="#e6f5f0" opacity=".9"/><polyline points="'+points+'" fill="none" stroke="#279d89" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'+circles+labels+'</svg>';
}
function analyze(){
  const values=readValues(),errors=validate(values);
  if(errors.length){alert(errors.join("\n"));return;}
  latestAnalysis=evaluate(values);renderResult(values,latestAnalysis);reviewCount++;$("sampleCount").textContent=reviewCount;
}
function loadSample(key){
  if(key==="custom"){
    currentSample="custom";
    $("loadBtn").disabled=false;
    $("loadBtn").textContent="Load sample ↗";
    Object.keys(LIMITS).forEach(k=>$(k).value="");
    latestAnalysis=null;
    $("resultTitle").textContent="Enter sample readings";
    $("resultBadge").textContent="CUSTOM INPUT";
    $("resultBadge").className="result-badge";
    $("resultSummary").textContent="Custom sample selected. Enter all six measurements, then choose Analyze sample.";
    $("flaggedCount").textContent="—";
    $("riskIndex").innerHTML="—";
    $("findings").innerHTML="";
    $("profileChart").innerHTML="";
    $("actionList").innerHTML='<div class="action-item"><span class="action-number">01</span><div><b>Enter and verify measurements</b><p>Use calibrated equipment or a qualified laboratory.</p></div></div>';
    return;
  }
  const sample=SAMPLES[key];
  if(!sample){console.warn("Unknown demo sample:",key);return;}
  currentSample=key;
  $("siteSelect").value=key;
  Object.entries(sample.values).forEach(([k,v])=>{$(k).value=String(v);});
  renderTrend(sample.history);
  analyze();
  const loadButton=$("loadBtn");
  loadButton.textContent="Sample loaded ✓";
  loadButton.disabled=true;
  loadButton.setAttribute("aria-live","polite");
}
function exportReport(){
  if(!latestAnalysis){alert("Analyze a sample before exporting a report.");return;}
  const values=readValues(),rows=[["AquaSentinel AI — Preliminary Water Screening Report"],["Generated",new Date().toISOString()],["Sample",SAMPLES[currentSample]?.name||"Custom sample"],["Important","Screening aid only. Not a drinking-water safety certificate."],[],["Parameter","Reading","Unit","Selected reference","Result"]];
  latestAnalysis.findings.forEach(f=>rows.push([f.label,f.value,f.unit,f.reference,statusText(f.state)]));
  rows.push([],["Screening index (not a certified water quality index)",latestAnalysis.index+"/100"],["Flagged parameters",latestAnalysis.flagged.length+"/6"],["Method","Deterministic comparison against selected BIS IS 10500:2012 reference values. Confirm with a qualified laboratory."]);
  const csv=rows.map(row=>row.map(cell=>'"'+String(cell??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="aquasentinel-screening-report.csv";a.click();URL.revokeObjectURL(url);
}
$("siteSelect").addEventListener("change",e=>{
  const loadButton=$("loadBtn");
  loadButton.disabled=false;
  loadButton.textContent="Load sample ↗";
  if(e.target.value==="custom"){loadSample("custom");return;}
  loadSample(e.target.value);
});
$("loadBtn").addEventListener("click",event=>{
  event.preventDefault();
  const selected=$("siteSelect").value;
  if(selected==="custom"){loadSample("custom");return;}
  loadSample(selected);
});
$("analyzeBtn").addEventListener("click",analyze);
$("clearBtn").addEventListener("click",()=>Object.keys(LIMITS).forEach(k=>$(k).value=""));
$("reportBtn").addEventListener("click",exportReport);
$("resetBtn").addEventListener("click",()=>{$("siteSelect").value="river";reviewCount=24;$("sampleCount").textContent=reviewCount;loadSample("river");});
$("todayLabel").textContent=new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",year:"numeric"}).format(new Date()).toUpperCase();
loadSample("river");
/* CPCB/NWDP CSV station intelligence — client-side, transparent historical screening. */
let cpcbRows=[];
let cpcbHeaders=[];
let cpcbGroups={};
function parseCsv(text){
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i],next=text[i+1];
    if(ch==='"'&&quoted&&next==='"'){cell+='"';i++;}
    else if(ch==='"') quoted=!quoted;
    else if(ch===','&&!quoted){row.push(cell.trim());cell="";}
    else if((ch==="\n"||ch==="\r")&&!quoted){if(ch==="\r"&&next==="\n")i++;row.push(cell.trim());if(row.some(v=>v!==""))rows.push(row);row=[];cell="";}
    else cell+=ch;
  }
  row.push(cell.trim());if(row.some(v=>v!==""))rows.push(row);
  if(rows.length<2)throw new Error("CSV has no data rows.");
  return {headers:rows[0].map(h=>h.replace(/^\uFEFF/,"").trim()),records:rows.slice(1)};
}
function parseObservationDate(value){
  const text=String(value||"").trim();
  // CPCB/NWDP exports dates as DD-MM-YYYY HH:mm (not US MM-DD-YYYY).
  const match=text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if(match){
    const day=Number(match[1]),month=Number(match[2]),year=Number(match[3]);
    const date=new Date(year,month-1,day,Number(match[4]||0),Number(match[5]||0),Number(match[6]||0));
    if(date.getFullYear()===year&&date.getMonth()===month-1&&date.getDate()===day)return date;
    return new Date(NaN);
  }
  const native=new Date(text);
  return Number.isFinite(native.getTime())?native:new Date(NaN);
}
function headerIndex(headers,patterns){
  const normalized=headers.map(h=>h.toLowerCase().replace(/[^a-z0-9]/g,""));
  for(const p of patterns){const idx=normalized.findIndex(h=>h===p||h.includes(p));if(idx>=0)return idx;}
  return -1;
}
function loadCpcbText(csvText,fileName){
    try{
      const parsed=parseCsv(String(csvText));cpcbHeaders=parsed.headers;
      const stationIdx=headerIndex(cpcbHeaders,["station"]);
      const dateIdx=headerIndex(cpcbHeaders,["dataacquisitiontime","sampledate","date"]);
      if(stationIdx<0||dateIdx<0)throw new Error("Required Station and Data Acquisition Time/date columns were not found.");
      cpcbRows=parsed.records.map(cells=>({cells,station:(cells[stationIdx]||"").trim(),date:parseObservationDate(cells[dateIdx]),rawDate:cells[dateIdx]})).filter(r=>r.station&&Number.isFinite(r.date.getTime()));
      if(!cpcbRows.length)throw new Error("No rows with a valid station and date were found.");
      const stations=[...new Set(cpcbRows.map(r=>r.station))].sort();
      $("stationSelect").innerHTML=stations.map(s=>'<option value="'+escapeHtml(s)+'">'+escapeHtml(s)+'</option>').join("");
      $("stationSelect").disabled=false;$("runAnomalyBtn").disabled=false;
      $("importStatus").textContent=cpcbRows.length+" dated records · "+stations.length+" stations loaded from "+fileName;
      $("stationResult").innerHTML='<div class="empty-intelligence"><b>Dataset loaded successfully</b><p>Select a parameter and station, then run the historical comparison. The app uses only the rows in your uploaded file.</p></div>';
    }catch(err){$("importStatus").textContent="Could not read dataset: "+err.message;cpcbRows=[];$("stationSelect").disabled=true;$("runAnomalyBtn").disabled=true;}
}
function loadCpcbCsv(file){
  const reader=new FileReader();
  reader.onload=()=>loadCpcbText(String(reader.result),file.name);
  reader.onerror=()=>{$("importStatus").textContent="Could not read this file."};
  reader.readAsText(file);
}
async function fetchOfficialCpcb(){
  const button=$("fetchCpcbBtn");
  button.disabled=true;button.textContent="Fetching official data…";
  $("importStatus").textContent="Connecting to NWDP/CPCB…";
  try{
    const response=await fetch("/api/cpcb?state=UP",{headers:{"Accept":"text/csv"}});
    if(!response.ok){
      let detail="HTTP "+response.status;
      try{const body=await response.json();detail=body.details||body.error||detail;}catch{}
      throw new Error(detail);
    }
    const csv=await response.text();
    loadCpcbText(csv,"NWDP CPCB Uttar Pradesh · 2021–2025");
  }catch(error){
    $("importStatus").textContent="Direct fetch failed: "+error.message+" · You can still import a downloaded CSV.";
  }finally{
    button.disabled=false;button.textContent="↻ Fetch official CPCB data";
  }
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function median(values){const s=[...values].sort((a,b)=>a-b),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2;}
function runStationAnalysis(){
  const parameter=$("stationParameter").value,station=$("stationSelect").value;
  const col=headerIndex(cpcbHeaders,[parameter.toLowerCase().replace(/[^a-z0-9]/g,"")]);
  if(col<0){$("stationResult").innerHTML='<div class="empty-intelligence"><b>Parameter column not found</b><p>This CSV does not contain the selected column. Choose a parameter that exists in the imported file.</p></div>';return;}
  const series=cpcbRows.filter(r=>r.station===station).map(r=>({date:r.date,value:Number(String(r.cells[col]||"").replace(/,/g,""))})).filter(r=>Number.isFinite(r.value)).sort((a,b)=>a.date-b.date);
  if(series.length<7){$("stationResult").innerHTML='<div class="empty-intelligence"><b>Not enough history</b><p>Found '+series.length+' valid observations. At least 7 are required: 6 for baseline and 1 latest observation.</p></div>';return;}
  const history=series.slice(0,-1),latest=series[series.length-1],base=history.map(x=>x.value),med=median(base),mad=median(base.map(v=>Math.abs(v-med)));
  const robustSigma=1.4826*mad,threshold=Math.max(3*robustSigma,Math.abs(med)*.25,0.000001),delta=latest.value-med;
  const anomaly=Math.abs(delta)>threshold;
  const pct=Math.abs(med)>0?delta/Math.abs(med)*100:null;
  const direction=delta>0?"higher":"lower";
  const unit=parameter.match(/\((.*?)\)/)?.[1]||"unit not specified";
  const chartData=series.slice(-12),min=Math.min(...chartData.map(x=>x.value)),max=Math.max(...chartData.map(x=>x.value)),range=Math.max(max-min,Math.abs(max)*.08,0.000001);
  const pts=chartData.map((x,i)=>{const px=25+i*550/(chartData.length-1),py=116-(x.value-min)/range*90;return px+","+py;}).join(" ");
  const dateLabel=d=>d.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
  $("stationResult").innerHTML='<div class="anomaly-summary"><div><div class="section-kicker">LATEST OBSERVATION · '+escapeHtml(dateLabel(latest.date))+'</div><h3>'+(anomaly?"Unusual change detected":"No strong anomaly detected")+'</h3><p>'+escapeHtml(station)+' · '+escapeHtml(parameter)+'</p></div><span class="anomaly-pill '+(anomaly?"alert":"stable")+'">'+(anomaly?"ANOMALY FLAG":"WITHIN BASELINE")+'</span></div><div class="anomaly-metrics"><div><small>LATEST VALUE</small><b>'+number(latest.value)+' <small>'+escapeHtml(unit)+'</small></b></div><div><small>HISTORICAL MEDIAN</small><b>'+number(med)+' <small>'+escapeHtml(unit)+'</small></b></div><div><small>CHANGE VS BASELINE</small><b>'+(pct===null?"—":(pct>0?"+":"")+number(pct)+"%")+'</b></div><div><small>OBSERVATIONS</small><b>'+series.length+'</b></div></div><div class="station-chart"><svg viewBox="0 0 600 140" role="img" aria-label="Recent station observations"><line x1="25" y1="116" x2="575" y2="116" stroke="#e6eeec"/><line x1="25" y1="'+(116-(med-min)/range*90)+'" x2="575" y2="'+(116-(med-min)/range*90)+'" stroke="#d59a4b" stroke-dasharray="5 4"/><polyline points="'+pts+'" fill="none" stroke="#279d89" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="evidence-card"><b>Why this result?</b><p>The latest reading is '+number(Math.abs(delta))+' '+escapeHtml(unit)+' '+direction+' than the historical median. The anomaly threshold is the greater of 3 × robust spread (MAD-based) or 25% of the historical median. Baseline uses '+history.length+' earlier observations.</p><p><b>Next investigation:</b> verify the latest sample and units, inspect collection conditions, then arrange a repeat measurement and confirmatory laboratory test. Do not infer a pollution source from this statistical flag alone.</p></div><div class="station-footnote">Source file: '+escapeHtml($("cpcbFile").files[0]?.name||"uploaded CSV")+' · Dates and values parsed locally in this browser. No upload to a server.</div>';
}
$("cpcbFile").addEventListener("change",e=>{if(e.target.files?.[0])loadCpcbCsv(e.target.files[0]);});
$("fetchCpcbBtn").addEventListener("click",fetchOfficialCpcb);
$("runAnomalyBtn").addEventListener("click",runStationAnalysis);
$("stationParameter").addEventListener("change",()=>{if(cpcbRows.length)runStationAnalysis();});
$("stationSelect").addEventListener("change",()=>{if(cpcbRows.length)runStationAnalysis();});
