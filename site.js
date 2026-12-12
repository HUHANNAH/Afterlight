const $=s=>document.querySelector(s);
const a={...MODEL.defaults};
const steps=[
 ['官网基准','把官网测出的日期带回来','打开 Global Footprint Network 的个人足迹计算器，完成评估后，记下结果页的个人超载日。只需填月和日，暂时没有结果也可以继续。','baseline|个人地球超载日（可留空）|date'],
 ['观看','你通常怎样看视频？','分别填写普通一天的观看时间。','short|短视频·分钟/天|1440;long|长视频·分钟/天|1440;live|直播·分钟/天|1440;quality|常用清晰度|480=480p,720=720p,1080=1080p,4K=4K;scene|最常发生的情境|company=独处陪伴,transit=通勤与等待,study=学习或工作,rest=集中休息'],
 ['设备与网络','你的内容从哪里来？','选最常用的屏幕和上网方式。','device|主要屏幕|phone=手机,tablet=平板,laptop=电脑,tv=电视;network|常用网络|wifi=Wi-Fi,mixed=混合,mobile=移动网络;background|后台或不看屏幕的时间占比 %|100;years|这类设备通常用几年|20|1'],
 ['AI 与其他服务','屏幕还在做什么？','AI 按请求计数，存储按额外长期保留的容量填写。','text|AI 文本请求·次/天|500;image|AI 图像生成·次/周|500;motion|AI 动态生成·次/周|500;audio|在线音频·分钟/天|1440;calls|视频通话·小时/周|168;cloud|额外云端存储·GB|10000'],
 ['情景边界','哪些消耗要另外算？','官网可能已通过电力和消费覆盖部分数字活动。25% 是可调的演示假设，0% 表示只看资源账本。','grid|电网排放因子·kg CO₂e/kWh|2|0|.01;uptake|数字面积额外计入比例 %|100;capacity|参考承载面积·ha（情景尺度）|100|.01|.01;sink|碳吸收率·t CO₂e/ha/年|20|.1|.1']
];
let step=0;
const num=(v,n=1)=>v.toLocaleString('zh-CN',{maximumFractionDigits:n});
function renderStep(focus=false){
  const [,title,desc,fields]=steps[step];
  $('#steps').innerHTML=steps.map(([name],i)=>'<button type="button" data-step="'+i+'" '+(i===step?'aria-current="step"':'')+(i>step?' disabled':'')+'><span>0'+(i+1)+'</span>'+name+'</button>').join('');
  const official=step===0?'<div class="baseline-link"><a class="btn" href="https://www.footprintcalculator.org/" target="_blank" rel="noopener noreferrer">去官网测个人超载日 ↗</a><p>输入框使用 2026 年日历；官网显示哪一天，就选同月同日。</p></div>':'';
  $('#step-body').innerHTML='<p class="eyebrow">STEP 0'+(step+1)+' / 0'+steps.length+'</p><h3 id="step-title" tabindex="-1">'+title+'</h3><p>'+desc+'</p>'+official+'<div class="fields">'+ fields.split(';').map(field=>{
    const [key,label,settings,min=0,increment=1]=field.split('|');
    const control=settings==='date'?'<input type="date" name="baseline" min="2026-01-01" max="2026-12-31" value="'+a.baseline+'">':settings.includes('=')?'<select name="'+key+'">'+settings.split(',').map(opt=>{
      const [value,name]=opt.split('='); return '<option value="'+value+'" '+(a[key]===value?'selected':'')+'>'+name+'</option>';
    }).join('')+'</select>':'<input required type="number" name="'+key+'" value="'+a[key]+'" min="'+min+'" max="'+settings+'" step="'+increment+'">';
    return '<label><span>'+label+'</span>'+control+'</label>';
  }).join('')+'</div><p id="error" role="alert"></p>';
  $('#back').disabled=step===0;
  $('#next').textContent=step===steps.length-1?'展开我的年度报告 ↗':'下一步 ↗';
  if(focus)$('#step-title').focus({preventScroll:true});
}
function take(){
  for(const [key,value] of new FormData($('#survey'))){a[key]=typeof MODEL.defaults[key]==='number'?Number(value):value;}
}
$('#survey').addEventListener('submit',e=>{
  e.preventDefault(); take();
  if(step===1&&a.short+a.long+a.live>1440){$('#error').textContent='三类视频的时长合计需在一天以内。';return;}
  if(step<steps.length-1){step++;renderStep(true);}else renderReport(a);
});
function revisit(destination){
  if($('#survey').checkValidity()) take();
  step=destination;
  renderStep(true);
}
$('#back').addEventListener('click',()=>revisit(step-1));
$('#steps').addEventListener('click',e=>{
  const button=e.target.closest('[data-step]');
  if(button && !button.disabled) revisit(Number(button.dataset.step));
});
$('#demo').addEventListener('click',()=>renderReport({...MODEL.defaults,baseline:'2026-09-15'},true));
const metric=(value,unit,label)=>'<div class="metric"><small>'+label+'</small><strong>'+value+'</strong><span>'+unit+'</span></div>';
function bars(labels,values,unit,colors=MODEL.colors){
  const max=Math.max(1,...values);
  return '<div class="bars">'+values.map((value,i)=>'<div><div class="bar-label"><span>'+labels[i]+'</span><strong>'+num(value,2)+' '+unit+'</strong></div><div class="track"><div style="width:'+(value/max*100)+'%;background:'+colors[i%colors.length]+'"></div></div></div>').join('')+'</div>';
}
function reportDate(point){
  return point.label;
}
function renderReport(input,demo=false){
  const result=estimate(input), low=estimate(input,.5), high=estimate(input,2);
  const variants=scenarios(input);
  const delta=result.date.day!==null&&result.baseDate.day!==null?result.baseDate.day-result.date.day:null;
  const signal=delta===0?'整天刻度仍在同一天':'比基准早 '+delta+' 个日历日';
  const calendar=result.baseDate.day===null
    ? '<div class="date-card"><div><small>个人超载情景日</small><strong>待填基准</strong><p>资源账本已生成。填入官网日期后，可查看日期位移。</p></div></div>'
    : '<div class="date-card"><div><small>个人超载情景日</small><strong>'+reportDate(result.date)+'</strong><p>'+signal+'，日期位移约 '+num(result.shift,3)+' 天。'+(demo?'示例基准':'你填的官网基准')+'为 '+reportDate(result.baseDate)+'。</p></div><div class="calendar"><div class="month-labels">'+Array.from({length:12},(_,i)=>'<span>'+(i+1)+'</span>').join('')+'</div><div class="date-track"><i class="date-marker" style="left:'+position(result.date)+'%" title="含数字增量"></i><i class="base-marker" style="left:'+position(result.baseDate)+'%" title="官网基准"></i></div><p>紫点为数字情景，空心点为基准。</p><p>网络与机房参数敏感性：'+reportDate(high.date)+' — '+reportDate(low.date)+'。</p></div></div>';
  const scene={company:'独处陪伴时，可以对照后台音频与完整画面的需求。',transit:'通勤时可以查看移动网络、画质及自动播放共同带来的影响。',study:'教程与 AI 可能在同一个任务里叠加，可比较重复观看与重复生成。',rest:'固定的休息时间适合比较不同屏幕和画质组合。'}[input.scene];
  const radio='<div class="toggles" aria-label="构成指标"><button data-kind="kg" aria-pressed="true" type="button">碳排放</button><button data-kind="kwh" aria-pressed="false" type="button">用电</button><button data-kind="water" aria-pressed="false" type="button">冷却用水</button></div>';
  const report=$('#report');
  report.hidden=false;
  report.innerHTML='<div class="wrap"><p class="eyebrow">02 / '+(demo?'EXAMPLE REPORT':'YOUR ANNUAL REPORT')+'</p><h2 tabindex="-1" id="report-title">一年里，你在屏幕上留下什么？</h2>'+calendar+
  '<div class="metrics">'+metric(num(result.kwh,2),'kWh / 年','运行用电')+metric(num(result.kg,2),'kg CO₂e / 年','运行与制造')+metric(num(result.water,2),'L / 年','机房冷却耗水情景')+metric(num(result.added,4),'ha / 年度情景','实际加入基础足迹的面积')+'</div>'+
  '<div class="report-grid"><section class="panel"><h3>哪些行为在驱动资源需求</h3>'+radio+'<div id="service-chart"></div></section><section class="panel"><h3>同一度电用在哪里</h3>'+bars(['终端屏幕与设备','传输网络','机房计算与冷却'],[result.end,result.net,result.dc],'kWh')+'<p class="note">全年视频流量约 '+num(result.traffic,1)+' GB。分摊的设备制造为 '+num(result.hardware,2)+' kg CO₂e，列入碳账本。总碳对应 '+num(result.land,4)+' ha 的碳吸收面积代理量。</p></section></div>'+
  '<section class="panel comparisons"><h3>换一种使用方式，日期会怎么走？</h3><div class="scenario-list">'+variants.map(v=>'<div><strong>'+v.name+'</strong><span>'+v.note+'</span><b>'+reportDate(v.date)+'</b><span>'+num(v.kg,2)+' kg CO₂e / 年</span></div>').join('')+'</div><p class="note">同一套边界下逐项变更。日期按整天表达，细小的排放差异仍可从碳值看出。</p></section>'+
  '<div class="insight"><div><p class="eyebrow">FIELD NOTES</p><h3>日常容易漏记的三笔</h3></div><div><p><strong>在线视频与 AI。</strong>按当前设置，在线视频运行用电 '+num(result.rows[0].kwh,2)+' kWh，AI 为 '+num(result.rows[1].kwh,2)+' kWh。'+scene+'</p><p><strong>屏幕转暗后。</strong>这套模型只降低后台时段的终端功率。只要持续传输完整画面，网络及机房用电仍会计入。</p><p><strong>硬件使用寿命。</strong>制造排放在购入前已经发生。改变换机频率会改变年度分摊。土地、采矿与设备废弃物还需要单独评估。</p></div></div><div class="actions"><a href="#assessment" class="btn">回到问卷调整 ↗</a><a href="#method">查看计算边界 ↗</a></div></div>';
  const units={kg:'kg CO₂e',kwh:'kWh',water:'L'};
  function draw(kind){$('#service-chart').innerHTML=bars(MODEL.names,result.rows.map(r=>r[kind]),units[kind]);}
  draw('kg');
  report.querySelectorAll('[data-kind]').forEach(button=>button.addEventListener('click',()=>{
    report.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');draw(button.dataset.kind);
  }));
  $('#report-title').focus({preventScroll:true});
  report.scrollIntoView();
}
function position(p){return p.day===null?100:(p.day-1)/364*100;}
renderStep();


