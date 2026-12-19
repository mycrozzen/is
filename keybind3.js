(()=>{
'use strict';
if(document.getElementById('vpad-root'))return;

const ID='vpad_cfg_'+location.hostname;
const DEF={
 keys:[],edit:false,scale:100,
 theme:'#493c3c',panelOpacity:94,
 keyColor:'#19b76b',keyText:'#ffffff',
 keyRadius:12,keyOpacity:95,keySize:52,
 pad:{active:false,x:0,y:0,width:210,height:145,color:'#ffffff',opacity:20,speed:1.5,border:'#aab4c4',radius:18},
 pointer:{shape:'circle',color:'#168fff',size:18,opacity:100},
 mouse:{
  left:{active:true,mode:'click',color:'#20b875',text:'#ffffff'},
  middle:{active:true,mode:'click',color:'#20b875',text:'#ffffff'},
  right:{active:true,mode:'click',color:'#20b875',text:'#ffffff'}
 }
};
let cfg;
try{cfg=JSON.parse(localStorage.getItem(ID))}catch{}
cfg=cfg||{};
for(const k in DEF)if(cfg[k]===undefined)cfg[k]=DEF[k];
cfg.pad={...DEF.pad,...cfg.pad};
cfg.pointer={...DEF.pointer,...cfg.pointer};
cfg.mouse=cfg.mouse||{};
for(const k of ['left','middle','right'])cfg.mouse[k]={...DEF.mouse[k],...(cfg.mouse[k]||{})};
cfg.keys=Array.isArray(cfg.keys)?cfg.keys:[];
if(!cfg.pad.x)cfg.pad.x=Math.max(10,innerWidth-230);
if(!cfg.pad.y)cfg.pad.y=Math.max(100,innerHeight-260);

const save=()=>localStorage.setItem(ID,JSON.stringify(cfg));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const color=v=>/^#[0-9a-f]{6}$/i.test(v)?v:'#ffffff';

const root=document.createElement('div');
root.id='vpad-root';document.body.append(root);
const css=document.createElement('style');
css.textContent=`
#vpad-root *{box-sizing:border-box;font-family:Arial,sans-serif;user-select:none;-webkit-user-select:none}
#vp-menu{position:fixed;right:22px;bottom:22px;z-index:2147483647;width:48px;height:48px;border:0;border-radius:50%;background:#080808;color:white;font-size:25px}
#vp-panel{position:fixed;z-index:2147483646;left:50%;top:50%;transform:translate(-50%,-50%);width:min(340px,90vw);max-height:84vh;overflow:auto;padding:20px;border-radius:27px;background:var(--theme);color:white;backdrop-filter:blur(15px);box-shadow:0 12px 45px #0005}
#vp-panel[hidden]{display:none}
#vp-panel button{border:0;border-radius:8px;padding:9px 10px;background:#38aef0;color:#10202c;font-size:13px}
#vp-panel .green{background:#19b76b}
#vp-panel .orange{background:#ffbd55}
#vp-panel .red{background:#e05252;color:white}
#vp-panel .dark{background:#334155;color:white}
#vp-panel .row{display:flex;gap:7px;margin:8px 0}
#vp-panel .row>*{flex:1;min-width:0}
#vp-panel h3{text-align:center;font-size:16px;margin:3px 0 12px}
#vp-panel h4{font-size:13px;margin:15px 0 6px}
#vp-panel label{display:block;font-size:12px;color:#eee;margin-top:9px}
#vp-panel input:not([type=checkbox]),#vp-panel select{width:100%;padding:9px;margin-top:4px;border:1px solid #64748b;border-radius:7px;background:#202b38;color:white}
#vp-panel input[type=checkbox]{width:17px;height:17px;vertical-align:middle}
#vp-panel .note{font-size:11px;line-height:1.5;color:#ddd}
.vp-key{position:fixed;z-index:2147483640;display:flex;align-items:center;justify-content:center;touch-action:none;font-weight:bold;box-shadow:0 3px 10px #0005}
#vp-touch{position:fixed;z-index:2147483638;display:none;touch-action:none}
#vp-surface{width:100%;height:100%;touch-action:none;border:2px solid var(--border);border-radius:var(--radius);background:var(--pad-color)}
#vp-touch.editing{outline:2px dashed #ffca28}
#vp-clicks{position:absolute;top:calc(100% + 7px);left:0;right:0;display:flex;gap:5px}
#vp-clicks button{flex:1;min-width:0;padding:10px 2px;border:1px solid #ffffff70;border-radius:8px;font-size:11px;font-weight:bold;touch-action:none}
#vp-cursor{position:fixed;z-index:2147483641;pointer-events:none;display:none;transform:translate(-50%,-50%)}
#vp-cursor.circle{border:2px solid var(--pointer-color);border-radius:50%}
#vp-cursor.dot{background:var(--pointer-color);border-radius:50%}
#vp-cursor.ring{border:3px double var(--pointer-color);border-radius:50%}
#vp-cursor.crosshair:before,#vp-cursor.crosshair:after{content:'';position:absolute;background:var(--pointer-color)}
#vp-cursor.crosshair:before{width:2px;height:100%;left:50%}
#vp-cursor.crosshair:after{height:2px;width:100%;top:50%}
`;
document.head.append(css);

const menu=document.createElement('button');
menu.id='vp-menu';menu.textContent='☰';root.append(menu);
const panel=document.createElement('div');
panel.id='vp-panel';panel.hidden=true;root.append(panel);
const touch=document.createElement('div');
touch.id='vp-touch';
touch.innerHTML='<div id="vp-surface"></div><div id="vp-clicks"></div>';
root.append(touch);
const surface=touch.querySelector('#vp-surface');
const clickBox=touch.querySelector('#vp-clicks');
const cursor=document.createElement('div');
cursor.id='vp-cursor';root.append(cursor);

let virtual={x:innerWidth/2,y:innerHeight/2};
let keyHeld=new Set(),mouseHeld=new Set(),mousePress=null,padGesture=null;

function keyInfo(code){
 const map={
  Space:[' ','Space'],Enter:['Enter','Enter'],Escape:['Escape','Escape'],Tab:['Tab','Tab'],
  Backspace:['Backspace','Backspace'],Delete:['Delete','Delete'],Insert:['Insert','Insert'],
  Home:['Home','Home'],End:['End','End'],PageUp:['PageUp','PageUp'],PageDown:['PageDown','PageDown'],
  ArrowUp:['ArrowUp','ArrowUp'],ArrowDown:['ArrowDown','ArrowDown'],ArrowLeft:['ArrowLeft','ArrowLeft'],ArrowRight:['ArrowRight','ArrowRight'],
  ShiftLeft:['Shift','ShiftLeft'],ShiftRight:['Shift','ShiftRight'],ControlLeft:['Control','ControlLeft'],ControlRight:['Control','ControlRight'],
  AltLeft:['Alt','AltLeft'],AltRight:['Alt','AltRight'],MetaLeft:['Meta','MetaLeft'],MetaRight:['Meta','MetaRight'],
  CapsLock:['CapsLock','CapsLock'],NumLock:['NumLock','NumLock']
 };
 if(map[code])return map[code];
 if(/^Key[A-Z]$/.test(code))return[code[3].toLowerCase(),code];
 if(/^Digit[0-9]$/.test(code))return[code[5],code];
 if(/^F([1-9]|1[0-2])$/.test(code))return[code,code];
 if(/^Numpad[0-9]$/.test(code))return[code[6],code];
 return[code,code];
}
function mods(){
 return{
  shiftKey:[...keyHeld].some(x=>x.startsWith('Shift')),
  ctrlKey:[...keyHeld].some(x=>x.startsWith('Control')),
  altKey:[...keyHeld].some(x=>x.startsWith('Alt')),
  metaKey:[...keyHeld].some(x=>x.startsWith('Meta'))
 };
}
function sendKey(code,down){
 const [key,c]=keyInfo(code);
 if(down)keyHeld.add(c);else keyHeld.delete(c);
 const codes={Enter:13,Escape:27,Backspace:8,Tab:9,Delete:46,Space:32};
 const kc=codes[c]||(c.startsWith('Key')?c.charCodeAt(3):c.startsWith('Digit')?c.charCodeAt(5):0);
 const opt={key,code:c,keyCode:kc,which:kc,bubbles:true,cancelable:true,...mods()};
 const target=document.activeElement||document.body;
 target.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',opt));
 document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',opt));
}
function releaseKeys(){for(const c of [...keyHeld])sendKey(c,false)}
function targetAt(){
 let el=document.elementFromPoint(virtual.x,virtual.y);
 return !el||root.contains(el)?document.body:el;
}
function buttonMask(){return [...mouseHeld].reduce((v,b)=>v|(1<<b),0)}
function dispatchMouse(target,type,button=-1){
 if(!target)return;
 target.dispatchEvent(new MouseEvent(type,{
  bubbles:true,cancelable:true,view:window,
  clientX:virtual.x,clientY:virtual.y,screenX:virtual.x,screenY:virtual.y,
  button,buttons:buttonMask(),...mods()
 }));
}
function dispatchPointer(target,type,button=-1){
 if(!target)return;
 target.dispatchEvent(new PointerEvent(type,{
  bubbles:true,cancelable:true,clientX:virtual.x,clientY:virtual.y,
  screenX:virtual.x,screenY:virtual.y,button,buttons:buttonMask(),
  pointerId:1,pointerType:'mouse',isPrimary:true,...mods()
 }));
}
function dispatchDrag(target,type,data){
 if(!target)return;
 try{target.dispatchEvent(new DragEvent(type,{
  bubbles:true,cancelable:true,clientX:virtual.x,clientY:virtual.y,dataTransfer:data
 }))}catch{}
}
function setCursor(){
 const p=cfg.pointer;
 cursor.className=p.shape;cursor.style.width=p.size+'px';cursor.style.height=p.size+'px';
 cursor.style.opacity=p.opacity/100;cursor.style.left=virtual.x+'px';cursor.style.top=virtual.y+'px';
 cursor.style.setProperty('--pointer-color',color(p.color));
 cursor.style.display=cfg.pad.active?'block':'none';
}
function movePointer(dx,dy){
 virtual.x=clamp(virtual.x+dx*cfg.pad.speed,0,innerWidth);
 virtual.y=clamp(virtual.y+dy*cfg.pad.speed,0,innerHeight);
 setCursor();
 const target=targetAt();
 if(mousePress){
  const captured=mousePress.target;
  dispatchPointer(captured,'pointermove');dispatchMouse(captured,'mousemove');
  if(!mousePress.dragging&&Math.hypot(virtual.x-mousePress.startX,virtual.y-mousePress.startY)>5){
   mousePress.dragging=true;dispatchDrag(captured,'dragstart',mousePress.data);
  }
  if(mousePress.dragging){
   if(target!==mousePress.lastTarget){
    dispatchDrag(mousePress.lastTarget,'dragleave',mousePress.data);
    dispatchDrag(target,'dragenter',mousePress.data);mousePress.lastTarget=target;
   }
   dispatchDrag(target,'dragover',mousePress.data);
   dispatchDrag(captured,'drag',mousePress.data);
  }
 }else{
  dispatchPointer(target,'pointermove');dispatchMouse(target,'mousemove');
 }
}
function createDataTransfer(){try{return new DataTransfer()}catch{return null}}
function mouseDown(button){
 if(mouseHeld.has(button))return;
 const target=targetAt();mouseHeld.add(button);
 if(button===0){
  mousePress={target,startX:virtual.x,startY:virtual.y,dragging:false,lastTarget:target,data:createDataTransfer()};
  dispatchPointer(target,'pointerdown',button);
 }
 dispatchMouse(target,'mousedown',button);
}
function mouseUp(button){
 if(!mouseHeld.has(button))return;
 const target=targetAt(),captured=mousePress?.target,wasDrag=!!mousePress?.dragging;
 mouseHeld.delete(button);
 if(button===0&&captured){
  dispatchPointer(captured,'pointerup',button);dispatchMouse(captured,'mouseup',button);
  if(wasDrag){dispatchDrag(target,'drop',mousePress.data);dispatchDrag(captured,'dragend',mousePress.data)}
  else dispatchMouse(target,'click',button);
  mousePress=null;
 }else{
  dispatchMouse(target,'mouseup',button);
  if(button===1)dispatchMouse(target,'auxclick',button);
  if(button===2)dispatchMouse(target,'contextmenu',button);
 }
}
function clickAction(name,down){
 const button={left:0,middle:1,right:2}[name],s=cfg.mouse[name];
 if(!s.active)return;
 if(s.mode==='click'){if(down){mouseDown(button);mouseUp(button)}}
 else{if(down)mouseDown(button);else mouseUp(button)}
}
function updateTouch(){
 const p=cfg.pad;
 touch.style.display=p.active?'block':'none';
 touch.style.left=p.x+'px';touch.style.top=p.y+'px';
 touch.style.width=p.width+'px';touch.style.height=p.height+'px';
 touch.style.setProperty('--pad-color',color(p.color));
 touch.style.setProperty('--border',color(p.border));
 touch.style.setProperty('--radius',p.radius+'px');
 surface.style.opacity=p.opacity/100;
 touch.classList.toggle('editing',cfg.edit);clickBox.innerHTML='';
 for(const name of ['left','middle','right']){
  const s=cfg.mouse[name];if(!s.active)continue;
  const b=document.createElement('button');b.textContent=name.toUpperCase();
  b.style.background=color(s.color);b.style.color=color(s.text);
  b.addEventListener('pointerdown',e=>{
   e.preventDefault();e.stopPropagation();if(cfg.edit)return;
   b.setPointerCapture(e.pointerId);clickAction(name,true);
  });
  b.addEventListener('pointerup',e=>{
   e.preventDefault();e.stopPropagation();if(s.mode==='hold')clickAction(name,false);
  });
  b.addEventListener('pointercancel',()=>{if(s.mode==='hold')clickAction(name,false)});
  clickBox.append(b);
 }
 setCursor();
}
touch.addEventListener('pointerdown',e=>{
 if(e.target.closest('#vp-clicks'))return;
 e.preventDefault();
 if(cfg.edit){
  padGesture={edit:true,x:e.clientX,y:e.clientY,left:cfg.pad.x,top:cfg.pad.y};
  touch.setPointerCapture(e.pointerId);
 }else{
  padGesture={edit:false,x:e.clientX,y:e.clientY};
  surface.setPointerCapture(e.pointerId);
 }
});
touch.addEventListener('pointermove',e=>{
 if(!padGesture)return;
 const dx=e.clientX-padGesture.x,dy=e.clientY-padGesture.y;
 if(padGesture.edit){
  cfg.pad.x=clamp(padGesture.left+dx,0,innerWidth-cfg.pad.width);
  cfg.pad.y=clamp(padGesture.top+dy,0,innerHeight-cfg.pad.height-45);
  touch.style.left=cfg.pad.x+'px';touch.style.top=cfg.pad.y+'px';
 }else{
  padGesture.x=e.clientX;padGesture.y=e.clientY;movePointer(dx,dy);
 }
});
function endPad(){if(padGesture?.edit)save();padGesture=null}
touch.addEventListener('pointerup',endPad);
touch.addEventListener('pointercancel',endPad);

function dragElement(el,onMove,onClick){
 let start=null;
 el.addEventListener('pointerdown',e=>{
  if(!cfg.edit)return;
  start={x:e.clientX,y:e.clientY,l:parseFloat(el.style.left)||0,t:parseFloat(el.style.top)||0,moved:false};
  el.setPointerCapture(e.pointerId);
 });
 el.addEventListener('pointermove',e=>{
  if(!start)return;
  if(Math.abs(e.clientX-start.x)+Math.abs(e.clientY-start.y)>6)start.moved=true;
  if(start.moved){
   el.style.left=clamp(start.l+e.clientX-start.x,0,innerWidth-35)+'px';
   el.style.top=clamp(start.t+e.clientY-start.y,0,innerHeight-35)+'px';
  }
 });
 el.addEventListener('pointerup',()=>{
  if(!start)return;
  if(start.moved)onMove?.(parseFloat(el.style.left),parseFloat(el.style.top));else onClick?.();
  start=null;
 });
 el.addEventListener('pointercancel',()=>start=null);
}
function drawKeys(){
 root.querySelectorAll('.vp-key').forEach(e=>e.remove());
 cfg.keys.forEach((k,i)=>{
  const b=document.createElement('div');b.className='vp-key';b.textContent=k.title||k.code;
  const size=(k.size||cfg.keySize)*cfg.scale/100;
  b.style.cssText=`left:${k.x}px;top:${k.y}px;width:${size}px;height:${size}px;font-size:${Math.max(10,size*.24)}px;border-radius:${k.radius}px;background:${color(k.color)};color:${color(k.text)};opacity:${k.opacity/100};border:${cfg.edit?'2px dashed #ffca28':'1px solid #ffffff70'}`;
  if(cfg.edit)dragElement(b,(x,y)=>{k.x=x;k.y=y;save()},()=>editKey(i));
  else{
   let toggled=false,pressed=false;
   b.addEventListener('pointerdown',e=>{
    e.preventDefault();b.setPointerCapture(e.pointerId);
    if(k.mode==='toggle'){toggled=!toggled;sendKey(k.code,toggled);b.style.filter=toggled?'brightness(1.4)':''}
    else{pressed=true;sendKey(k.code,true)}
   });
   const up=()=>{if(pressed){pressed=false;sendKey(k.code,false)}};
   b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);
  }
  root.append(b);
 });
}
function btn(text,fn,cl=''){
 const b=document.createElement('button');b.textContent=text;if(cl)b.className=cl;b.onclick=fn;return b;
}
function row(parent,...items){
 const r=document.createElement('div');r.className='row';items.forEach(x=>r.append(x));parent.append(r);return r;
}
function field(parent,label,value,type='text',change){
 const l=document.createElement('label');l.textContent=label;
 const i=document.createElement('input');i.type=type;i.value=value;
 i.addEventListener('change',()=>change(i.value));l.append(i);parent.append(l);return i;
}
function selectField(parent,label,value,options,change){
 const l=document.createElement('label');l.textContent=label;const s=document.createElement('select');
 options.forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;s.append(o)});
 s.value=value;s.onchange=()=>change(s.value);l.append(s);parent.append(l);return s;
}
function checkField(parent,label,value,change){
 const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=value;
 i.onchange=()=>change(i.checked);l.append(i,document.createTextNode(label));parent.append(l);return i;
}
function colorField(parent,label,value,change){return field(parent,label,value,'color',change)}

const keyOptions=[
 ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(x=>['Key'+x,x]),
 ...'0123456789'.split('').map(x=>['Digit'+x,'Number '+x]),
 ...Array.from({length:12},(_,i)=>['F'+(i+1),'F'+(i+1)]),
 ...[['Space','Space'],['Enter','Enter'],['Escape','Escape'],['Tab','Tab'],
 ['Backspace','Backspace'],['Delete','Delete'],['Insert','Insert'],
 ['ShiftLeft','Shift'],['ControlLeft','Ctrl'],['AltLeft','Alt'],
 ['MetaLeft','Meta / Win'],['CapsLock','Caps Lock'],
 ['ArrowUp','Arrow Up'],['ArrowDown','Arrow Down'],['ArrowLeft','Arrow Left'],
 ['ArrowRight','Arrow Right'],['Home','Home'],['End','End'],
 ['PageUp','Page Up'],['PageDown','Page Down'],['NumLock','Num Lock']]
];
function editKey(index){
 const old=cfg.keys[index]||{title:'New Key',code:'KeyW',mode:'hold',x:100,y:200,size:52,color:cfg.keyColor,text:cfg.keyText,opacity:cfg.keyOpacity,radius:cfg.keyRadius};
 panel.innerHTML='<h3>KEY SETTINGS</h3>';
 const title=field(panel,'Button title',old.title);
 const code=selectField(panel,'Keyboard key',old.code,keyOptions,()=>{});
 const mode=selectField(panel,'Mode',old.mode,[['hold','Hold'],['toggle','Toggle']],()=>{});
 field(panel,'Size',old.size,'number',v=>old.size=clamp(+v,25,160));
 field(panel,'Opacity',old.opacity,'number',v=>old.opacity=clamp(+v,5,100));
 field(panel,'Corner radius',old.radius,'number',v=>old.radius=clamp(+v,0,80));
 colorField(panel,'Button color',old.color,v=>old.color=v);
 colorField(panel,'Text color',old.text,v=>old.text=v);
 row(panel,btn('Cancel',()=>page('main'),'dark'),btn('Save',()=>{
  old.title=title.value;old.code=code.value;old.mode=mode.value;
  if(index<0)cfg.keys.push(old);else cfg.keys[index]=old;
  save();drawKeys();page('main');
 },'green'));
 if(index>=0)panel.append(btn('Delete',()=>{cfg.keys.splice(index,1);save();drawKeys();page('main')},'red'));
}
function mainPage(){
 panel.innerHTML=`<h3>---- Key Set ----</h3><div class="row" id="ka"></div><div style="height:1px;background:#ffffff30;margin:14px 0"></div><h3>---- Touch Pad ----</h3><div class="row" id="pa"></div><div class="row" id="ma"></div><p class="note">Edit Layout digunakan untuk memindahkan tombol dan touchpad.</p><div class="row" id="bottom"></div>`;
 row(panel.querySelector('#ka'),btn('+ Key',()=>editKey(-1),'green'),btn(cfg.edit?'Finish Edit':'Edit Layout',()=>{
  cfg.edit=!cfg.edit;save();drawKeys();updateTouch();mainPage();
 },'orange'),btn('Settings',()=>page('settings')));
 row(panel.querySelector('#pa'),btn('Pointer Settings',()=>page('pointer'),'green'),btn(cfg.pad.active?'Deactivate Mouse':'Activate Mouse & Pointer',()=>{
  cfg.pad.active=!cfg.pad.active;save();updateTouch();mainPage();
 },'green'));
 row(panel.querySelector('#ma'),btn('Touch Pad Layout',()=>page('pad'),'orange'),btn('L / M / R Settings',()=>page('mouse')));
 row(panel.querySelector('#bottom'),btn('Close',()=>panel.hidden=true,'dark'));
}
function settingsPage(){
 panel.innerHTML='<h3>GENERAL SETTINGS</h3>';
 field(panel,'Global key size (%)',cfg.scale,'number',v=>{cfg.scale=clamp(+v,20,300);save();drawKeys()});
 colorField(panel,'Panel color',cfg.theme,v=>{cfg.theme=v;save();panel.style.setProperty('--theme',v)});
 field(panel,'Panel opacity (%)',cfg.panelOpacity,'number',v=>{cfg.panelOpacity=clamp(+v,10,100);panel.style.opacity=cfg.panelOpacity/100;save()});
 colorField(panel,'Default key color',cfg.keyColor,v=>{cfg.keyColor=v;save()});
 colorField(panel,'Default text color',cfg.keyText,v=>{cfg.keyText=v;save()});
 field(panel,'Default key size',cfg.keySize,'number',v=>{cfg.keySize=clamp(+v,25,160);save()});
 field(panel,'Default key opacity',cfg.keyOpacity,'number',v=>{cfg.keyOpacity=clamp(+v,5,100);save()});
 field(panel,'Default corner radius',cfg.keyRadius,'number',v=>{cfg.keyRadius=clamp(+v,0,80);save()});
 row(panel,btn('Back',()=>page('main'),'dark'),btn('Reset All',()=>{
  if(confirm('Reset semua konfigurasi?')){localStorage.removeItem(ID);location.reload()}
 },'red'));
}
function pointerPage(){
 panel.innerHTML='<h3>POINTER SETTINGS</h3>';
 selectField(panel,'Pointer shape',cfg.pointer.shape,[['dot','Dot'],['circle','Circle'],['ring','Ring'],['crosshair','Crosshair']],v=>{cfg.pointer.shape=v;save();setCursor()});
 field(panel,'Pointer size',cfg.pointer.size,'number',v=>{cfg.pointer.size=clamp(+v,5,80);save();setCursor()});
 field(panel,'Opacity',cfg.pointer.opacity,'number',v=>{cfg.pointer.opacity=clamp(+v,5,100);save();setCursor()});
 colorField(panel,'Pointer color',cfg.pointer.color,v=>{cfg.pointer.color=v;save();setCursor()});
 row(panel,btn('Back',()=>page('main'),'dark'));
}
function padPage(){
 panel.innerHTML='<h3>TOUCH PAD SETTINGS</h3>';
 field(panel,'Width',cfg.pad.width,'number',v=>{cfg.pad.width=clamp(+v,100,500);save();updateTouch()});
 field(panel,'Height',cfg.pad.height,'number',v=>{cfg.pad.height=clamp(+v,80,400);save();updateTouch()});
 field(panel,'Sensitivity',cfg.pad.speed,'number',v=>{cfg.pad.speed=clamp(+v,.1,10);save()});
 field(panel,'Opacity',cfg.pad.opacity,'number',v=>{cfg.pad.opacity=clamp(+v,1,100);save();updateTouch()});
 field(panel,'Corner radius',cfg.pad.radius,'number',v=>{cfg.pad.radius=clamp(+v,0,80);save();updateTouch()});
 colorField(panel,'Touchpad color',cfg.pad.color,v=>{cfg.pad.color=v;save();updateTouch()});
 colorField(panel,'Border color',cfg.pad.border,v=>{cfg.pad.border=v;save();updateTouch()});
 panel.append(Object.assign(document.createElement('p'),{className:'note',textContent:'Aktifkan Edit Layout lalu geser touchpad untuk mengubah posisinya.'}));
 row(panel,btn('Back',()=>page('main'),'dark'));
}
function mousePage(){
 panel.innerHTML='<h3>MOUSE BUTTON SETTINGS</h3>';
 for(const name of ['left','middle','right']){
  const s=cfg.mouse[name],h=document.createElement('h4');h.textContent=name.toUpperCase()+' CLICK';panel.append(h);
  checkField(panel,'Activate Click button',s.active,v=>{s.active=v;save();updateTouch()});
  selectField(panel,'Mode',s.mode,[['click','Click 1x'],['hold','Hold']],v=>{s.mode=v;save()});
  colorField(panel,'Button color',s.color,v=>{s.color=v;save();updateTouch()});
  colorField(panel,'Text color',s.text,v=>{s.text=v;save();updateTouch()});
 }
 panel.append(Object.assign(document.createElement('p'),{className:'note',textContent:'LEFT + Hold: tahan tombol LEFT, geser touchpad dengan jari lain, lalu lepaskan LEFT untuk menyelesaikan drag.'}));
 row(panel,btn('Back',()=>page('main'),'dark'));
}
function page(tab){
 panel.hidden=false;panel.style.setProperty('--theme',color(cfg.theme));panel.style.opacity=cfg.panelOpacity/100;
 if(tab==='main')mainPage();
 if(tab==='settings')settingsPage();
 if(tab==='pointer')pointerPage();
 if(tab==='pad')padPage();
 if(tab==='mouse')mousePage();
}
menu.onclick=()=>page('main');
window.addEventListener('blur',()=>{
 releaseKeys();for(const b of [...mouseHeld])mouseUp(b);
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){releaseKeys();for(const b of [...mouseHeld])mouseUp(b)}
});
window.addEventListener('resize',()=>{
 cfg.pad.x=clamp(cfg.pad.x,0,innerWidth-cfg.pad.width);
 cfg.pad.y=clamp(cfg.pad.y,0,innerHeight-cfg.pad.height-45);
 save();updateTouch();
});
drawKeys();updateTouch();setCursor();
})();
