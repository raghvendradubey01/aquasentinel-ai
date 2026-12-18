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
  currentSample=key;
  if(key==="custom"){Object.keys(LIMITS).forEach(k=>$(k).value="");$("resultTitle").textContent="Enter sample readings";$("resultSummary").textContent="Add measured values and run the screening engine.";return;}
  const sample=SAMPLES[key];Object.entries(sample.values).forEach(([k,v])=>$(k).value=v);
  renderTrend(sample.history);analyze();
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
$("siteSelect").addEventListener("change",e=>{if(e.target.value==="custom"){loadSample("custom");return;}loadSample(e.target.value);});
$("loadBtn").addEventListener("click",()=>loadSample($("siteSelect").value));
$("analyzeBtn").addEventListener("click",analyze);
$("clearBtn").addEventListener("click",()=>Object.keys(LIMITS).forEach(k=>$(k).value=""));
$("reportBtn").addEventListener("click",exportReport);
$("resetBtn").addEventListener("click",()=>{$("siteSelect").value="river";reviewCount=24;$("sampleCount").textContent=reviewCount;loadSample("river");});
$("todayLabel").textContent=new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",year:"numeric"}).format(new Date()).toUpperCase();
loadSample("river");