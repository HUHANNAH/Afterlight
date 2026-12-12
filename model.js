/* Annualized scenario coefficients. See index.html / Methodology. */
const MODEL = {
  defaults:{short:35,long:45,live:10,quality:'1080',device:'phone',network:'wifi',background:20,scene:'company',text:6,image:2,motion:0,audio:45,calls:2,cloud:50,years:4,grid:.55,baseline:'',capacity:1.6,uptake:25,sink:2.5},
  device:{phone:{w:5,kg:65},tablet:{w:10,kg:100},laptop:{w:30,kg:220},tv:{w:75,kg:300}},
  quality:{'480':.55,'720':1.25,'1080':2.5,'4K':7},
  colors:['#846eab','#688e9c','#bc8d75','#8a9c79','#9f8797','#6984ae'],
  names:['在线视频','生成式 AI','音频','视频通话','云端存储','设备制造']
}

function estimate(a, multiplier=1){
  const device=MODEL.device[a.device];
  const power=device.w/1000;
  const network=a.network==='mobile'?.035:a.network==='mixed'?.0225:.01;
  const hours=[a.short,a.long,a.live].map(x=>x*365/60);
  const traffic=hours.reduce((total,h,i)=>total+h*MODEL.quality[a.quality]*[.85,1,1.18][i],0);
  const videoH=hours.reduce((x,y)=>x+y,0);
  const audioH=a.audio*365/60, callH=a.calls*52;
  const services=[
    {end:videoH*power*(1-.5*a.background/100),net:traffic*network,dc:traffic*.004+videoH*.003},
    {end:(a.text*365+a.image*52+a.motion*52)*power/60,net:network*(a.text*365*.0005+a.image*52*.004+a.motion*52*.04),dc:(a.text*365*.5+a.image*52*5+a.motion*52*80)/1000},
    {end:audioH*.002,net:audioH*.09*network,dc:audioH*.001},
    {end:callH*power,net:callH*.8*network,dc:callH*.006},
    {end:0,net:0,dc:a.cloud*.02}
  ];
  const activeHours=videoH+audioH+callH+(a.text*365+a.image*52+a.motion*52)/60;
  const hardware=device.kg/a.years*Math.min(.6,activeHours/(365*5));
  const rows=services.map(({end,net,dc})=>{
    const kwh=end+(net+dc)*multiplier;
    return {kwh,kg:kwh*a.grid,water:dc*multiplier*.35,end,net:net*multiplier,dc:dc*multiplier};
  });
  rows.push({kwh:0,kg:hardware,water:0,end:0,net:0,dc:0});
  const total=key=>rows.reduce((sum,row)=>sum+row[key],0);
  const kg=total('kg');
  const land=kg/(1000*a.sink), added=land*a.uptake/100;
  const baseDay=calendarDay(a.baseline);
  // Calibrate an equivalent-area scenario to the user's date; no official gha conversion.
  const baseEquivalent=baseDay===null?null:365*a.capacity/baseDay;
  const rawDay=baseDay===null?null:baseDay/(1+added/baseEquivalent);
  return {rows,kg,land,added,kwh:total('kwh'),water:total('water'),traffic,
    end:total('end'),net:total('net'),dc:total('dc'),hardware,
    baseEquivalent,shift:rawDay===null?null:baseDay-rawDay,
    date:dateFor(rawDay),baseDate:dateFor(baseDay)};
}

function calendarDay(value){
  if(!/^2026-\d{2}-\d{2}$/.test(value)) return null;
  const date=new Date(value+'T00:00:00Z');
  if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==value) return null;
  return 1+(date-Date.UTC(2026,0,1))/86400000;
}

function dateFor(raw){
  const day=raw===null?null:Math.max(1,Math.ceil(raw));
  return {raw,day,label:day===null?'待填基准':new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(2026,0,day)))};
}

function scenarios(a){
  const quality=['1080','4K'].includes(a.quality)?'720':a.quality;
  return [
    ['当前使用',a,'依照问卷输入'],
    ['按需画质',{...a,quality},'最高按 720p 情景'],
    ['按需生成',{...a,image:a.image*.5,motion:a.motion*.5},'图像和动态生成次数减半'],
    ['继续使用设备',{...a,years:a.years+2},'设备多使用两年'],
    ['组合情景',{...a,quality,image:a.image*.5,motion:a.motion*.5,years:a.years+2},'同时调整画质、生成和换机']
  ].map(([name,input,note])=>({name,note,...estimate(input)}));
}

if(typeof module!=='undefined') module.exports={MODEL,estimate,calendarDay,scenarios};
