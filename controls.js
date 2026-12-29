const meter=document.querySelector('#meter');
const hooks={frame({state:s,sim}){
 if(!sim.c.testScene)return;
 meter.parentElement.hidden=s.status==='dead'||s.status==='completed';
 const status={Hit:'撞击',Border:'跌落出界',Drowned:'落水',Completed:'进入金字塔'}[s.reason]||(s.status==='waiting'?'选择测试项目':s.auto?'自动':'点击或空格转向');
 meter.textContent=status+' · '+(s.status==='playing'?s.speed:0)+' m/s · '+s.t.toFixed(1)+' s · 钻石 '+s.blocks+'/3 · 皇冠 '+s.crowns+'/1';
}};


