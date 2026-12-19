(()=>{
'use strict';
if(document.getElementById('vpad-root'))return;

const STORE='vpad_cfg_'+location.hostname;
let cfg;
try{cfg=JSON.parse(localStorage.getItem(STORE))}catch{}
cfg=cfg||{};
cfg.keys=cfg.keys||[];
cfg.scale=cfg.scale||100;
cfg.edit=!!cfg.edit;
cfg.mouse=Object.assign({
active:false,left:true,right:true,middle:false,
size:190,height:145,opacity:18,speed:1.5,
x:innerWidth-215,y:innerHeight-220
},cfg.mouse||{});

const save=()=>localStorage.setItem(STORE,JSON.stringify(cfg));
const root=document.createElement('div');
root.id='vpad-root';
document.body.append(root);

const css=document.createElement('style');
css.textContent=`
#vpad-root *{box-sizing:border-box;font-family:Arial,sans-serif;user-select:none;-webkit-user-select:none}
.vp{position:fixed;z-index:2147483647;display:flex;align-items:center;justify-content:center;touch-action:none;font-weight:bold;box-shadow:0 3px 12px #0006}
#vp-menu{left:20px;top:20px;width:48px;height:48px;border-radius:50%;background:#1e293b;color:white;border:2px solid #94a3b8;font-size:22px}
#vp-panel{position:fixed;z-index:2147483647;top:50%;left:50%;transform:translate(-50%,-50%);width:310px;max-height:85vh;overflow:auto;padding:15px;background:#0f172a;color:white;border:1px solid #334155;border-radius:13px;display:none;font-size:13px}
#vp-panel input,#vp-panel select{width:100%;padding:8px;margin:4px 0;background:#1e293b;color:white;border:1px solid #475569;border-radius:6px}
#vp-panel label{display:block;color:#94a3b8;margin-top:8px;font-size:11px}
.vpr{display:flex;gap:7px;margin:9px 0}
.vpr button{flex:1}
.vpb{border:0;border-radius:6px;padding:9px;background:#334155;color:white;font-weight:bold}
.vpk{cursor:pointer}
#vp-mouse{position:fixed;z-index:2147483645;display:none;touch-action:none}
#vp-pad{width:100%;height:100%;border:2px solid #94a3b8;border-radius:18px;background:#94a3b8;opacity:var(--vp-opacity);touch-action:none}
#vp-cursor{position:fixed;z-index:2147483646;width:13px;height:13px;border:2px solid white;background:#2563eb;border-radius:50%;pointer-events:none;box-shadow:0 0 5px #000}
#vp-clicks{display:flex;gap:5px;margin-top:7px}
#vp-clicks button{flex:1;padding:10px 3px;border:1px solid #64748b;border-radius:8px;background:#1e293b;color:white;font-weight:bold}
`;
document.head.append(css);

const menu=document.createElement('div');
menu.id='vp-menu';menu.className='vp';menu.textContent='☰';
root.append(menu);

const panel=document.createElement('div');
panel.id='vp-panel';root.append(panel);

const mouseBox=document.createElement('div');
mouseBox.id='vp-mouse';
mouseBox.innerHTML=`
<div id="vp-pad"></div>
<div id="vp-clicks">
<button data-btn="0">LEFT</button>
<button data-btn="2">RIGHT</button>
<button data-btn="1">MIDDLE</button>
</div>`;
root.append(mouseBox);

const cursor=document.createElement('div');
cursor.id='vp-cursor';
cursor.style.display='none';
root.append(cursor);

const pad=mouseBox.querySelector('#vp-pad');
const clickBox=mouseBox.querySelector('#vp-clicks');

let pointer={x:innerWidth/2,y:innerHeight/2};
let held=new Set();
let mouseDown=new Set();

function keyData(value){
let k=value.trim();
const special={
Space:[' ','Space'],Escape:['Escape','Escape'],
Enter:['Enter','Enter'],Tab:['Tab','Tab'],
Backspace:['Backspace','Backspace'],Delete:['Delete','Delete'],
ShiftLeft:['Shift','ShiftLeft'],ShiftRight:['Shift','ShiftRight'],
ControlLeft:['Control','ControlLeft'],ControlRight:['Control','ControlRight'],
AltLeft:['Alt','AltLeft'],AltRight:['Alt','AltRight'],
MetaLeft:['Meta','MetaLeft'],CapsLock:['CapsLock','CapsLock'],
ArrowUp:['ArrowUp','ArrowUp'],ArrowDown:['ArrowDown','ArrowDown'],
ArrowLeft:['ArrowLeft','ArrowLeft'],ArrowRight:['ArrowRight','ArrowRight'],
Home:['Home','Home'],End:['End','End'],
PageUp:['PageUp','PageUp'],PageDown:['PageDown','PageDown'],
Insert:['Insert','Insert'],Pause:['Pause','Pause']
};
if(special[k])return special[k];
if(/^Key[A-Z]$/.test(k))return[k.slice(3).toLowerCase(),k];
if(/^Digit[0-9]$/.test(k))return[k.slice(5),k];
if(/^F([1-9]|1[0-2])$/.test(k))return[k,k];
if(k.length===1)return[k,k.match(/[a-z]/i)?'Key'+k.toUpperCase():'Digit'+k];
return[k,k];
}

function modifiers(){
return{
shiftKey:[...held].some(x=>x.startsWith('Shift')),
ctrlKey:[...held].some(x=>x.startsWith('Control')),
altKey:[...held].some(x=>x.startsWith('Alt')),
metaKey:[...held].some(x=>x.startsWith('Meta'))
};
}

function keyboard(code,down){
let [key,c]=keyData(code);
if(down)held.add(c);else held.delete(c);
let mod=modifiers();
let kc=key.length===1?key.toUpperCase().charCodeAt(0):({
Space:32,Enter:13,Escape:27,Tab:9,
Backspace:8,Delete:46,ArrowUp:38,
ArrowDown:40,ArrowLeft:37,ArrowRight:39
}[c]||0);
let ev=new KeyboardEvent(down?'keydown':'keyup',{
key,code:c,keyCode:kc,which:kc,
bubbles:true,cancelable:true,...mod
});
document.dispatchEvent(ev);
window.dispatchEvent(ev);
if(document.activeElement)document.activeElement.dispatchEvent(ev);
}

function targetAt(){
let el=document.elementFromPoint(pointer.x,pointer.y);
if(!el||root.contains(el))return document.body;
return el;
}

function mouseEvent(type,button,buttons){
let target=targetAt();
let opts={
bubbles:true,cancelable:true,
clientX:pointer.x,clientY:pointer.y,
button,buttons,...modifiers()
};
let name=type;
target.dispatchEvent(new MouseEvent(name,opts));
if(type==='mousedown'){
target.dispatchEvent(new PointerEvent('pointerdown',{
...opts,pointerId:1,pointerType:'mouse',isPrimary:true
}));
}
if(type==='mouseup'){
target.dispatchEvent(new PointerEvent('pointerup',{
...opts,pointerId:1,pointerType:'mouse',isPrimary:true
}));
}
}

function mouseClick(button){
if(mouseDown.has(button))return;
mouseDown.add(button);
mouseEvent('mousedown',button,1<<button);
mouseDown.delete(button);
mouseEvent('mouseup',button,0);
if(button===0){
mouseEvent('click',0,0);
}else if(button===2){
mouseEvent('contextmenu',2,0);
}else{
mouseEvent('auxclick',1,0);
}
}

function moveCursor(){
cursor.style.left=pointer.x-6+'px';
cursor.style.top=pointer.y-6+'px';
}

function updateMouse(){
let m=cfg.mouse;
mouseBox.style.display=m.active?'block':'none';
mouseBox.style.left=m.x+'px';
mouseBox.style.top=m.y+'px';
mouseBox.style.width=m.size+'px';
pad.style.height=m.height+'px';
pad.style.setProperty('--vp-opacity',m.opacity/100);
clickBox.style.display='flex';
clickBox.querySelectorAll('button').forEach(b=>{
let n=+b.dataset.btn;
b.style.display=(
n===0&&m.left||n===2&&m.right||n===1&&m.middle
)?'block':'none';
});
cursor.style.display=m.active?'block':'none';
moveCursor();
}

pad.addEventListener('pointerdown',e=>{
if(cfg.edit)return;
e.preventDefault();
pad.setPointerCapture(e.pointerId);
pad._last={x:e.clientX,y:e.clientY};
});

pad.addEventListener('pointermove',e=>{
if(cfg.edit||!pad._last)return;
let dx=e.clientX-pad._last.x;
let dy=e.clientY-pad._last.y;
pad._last={x:e.clientX,y:e.clientY};
pointer.x=Math.max(0,Math.min(innerWidth,pointer.x+dx*cfg.mouse.speed));
pointer.y=Math.max(0,Math.min(innerHeight,pointer.y+dy*cfg.mouse.speed));
moveCursor();
mouseEvent('mousemove',-1,0);
});

pad.addEventListener('pointerup',()=>pad._last=null);
pad.addEventListener('pointercancel',()=>pad._last=null);

clickBox.querySelectorAll('button').forEach(b=>{
b.addEventListener('pointerdown',e=>{
e.preventDefault();
if(cfg.edit)return;
mouseClick(+b.dataset.btn);
});
});

function drag(el,click,move){
let sx,sy,l,t,moved=false;
el.addEventListener('pointerdown',e=>{
sx=e.clientX;sy=e.clientY;
l=el.offsetLeft;t=el.offsetTop;moved=false;
el.setPointerCapture(e.pointerId);
});
el.addEventListener('pointermove',e=>{
if(!e.buttons)return;
if(Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>7)moved=true;
if(moved){
el.style.left=l+e.clientX-sx+'px';
el.style.top=t+e.clientY-sy+'px';
}
});
el.addEventListener('pointerup',()=>{
if(moved)move?.(el.offsetLeft,el.offsetTop);
else click?.();
});
}

function draw(){
root.querySelectorAll('.vpk').forEach(e=>e.remove());
cfg.keys.forEach((k,i)=>{
let b=document.createElement('div');
b.className='vp vpk';
b.textContent=k.title||k.key;
let size=(k.size||60)*cfg.scale/100;
b.style.cssText=`
left:${k.x}px;top:${k.y}px;
width:${size}px;height:${size}px;
font-size:${Math.max(10,size*.23)}px;
border-radius:${k.round??20}%;
background:#${(k.color||'a1c1b1').replace('#','')};
opacity:${(k.opacity??65)/100};
color:#000;
border:${cfg.edit?'2px dashed #facc15':'1px solid #fff8'};
`;
if(cfg.edit){
drag(b,()=>form(i),(x,y)=>{
k.x=x;k.y=y;save();
});
}else{
let on=false;
b.addEventListener('pointerdown',e=>{
e.preventDefault();
if(k.mode==='toggle'){
on=!on;b.style.boxShadow=on?'0 0 15px white':'0 3px 12px #0006';
keyboard(k.key,on);
}else keyboard(k.key,true);
});
b.addEventListener('pointerup',()=>{
if(k.mode!=='toggle')keyboard(k.key,false);
});
b.addEventListener('pointercancel',()=>{
if(k.mode!=='toggle')keyboard(k.key,false);
});
}
root.append(b);
});
}

function btn(text,fn,color='#334155'){
let b=document.createElement('button');
b.className='vpb';b.textContent=text;
b.style.background=color;b.onclick=fn;
return b;
}

function page(tab='layout'){
panel.style.display='block';
panel.innerHTML=`
<b>VIRTUAL PAD</b>
<button class="vpb" id="close" style="float:right;background:#dc2626">X</button>
<div class="vpr">
<button class="vpb" id="layout">Key Layout</button>
<button class="vpb" id="settings">Settings</button>
<button class="vpb" id="mouse">Mouse</button>
</div>
<div id="body"></div>`;
panel.querySelector('#close').onclick=()=>panel.style.display='none';
panel.querySelector('#layout').onclick=()=>page('layout');
panel.querySelector('#settings').onclick=()=>page('settings');
panel.querySelector('#mouse').onclick=()=>mousePage();

let body=panel.querySelector('#body');
if(tab==='layout'){
body.append(
btn('+ Add Key',()=>form(-1),'#059669'),
btn(cfg.edit?'Lock Layout':'Edit / Move',()=>{
cfg.edit=!cfg.edit;save();draw();updateMouse();page();
},'#d97706')
);
}else{
body.innerHTML=`
<label>Global Size (%)</label>
<input id="scale" type="number" value="${cfg.scale}">
<div class="vpr"></div>`;
body.querySelector('.vpr').append(
btn('Apply',()=>{
cfg.scale=Math.max(20,Math.min(300,+body.querySelector('#scale').value||100));
save();draw();
},'#2563eb'),
btn('Reset All',()=>{
if(confirm('Hapus seluruh tombol?')){
cfg.keys=[];save();draw();
}
},'#dc2626')
);
}
}

function mousePage(){
let m=cfg.mouse;
panel.innerHTML=`
<b>MOUSE SETTINGS</b>
<label><input id="active" type="checkbox"> Activate Mouse</label>
<label><input id="left" type="checkbox"> Enable Left Click</label>
<label><input id="right" type="checkbox"> Enable Right Click</label>
<label><input id="middle" type="checkbox"> Enable Middle Click</label>
<label>Touchpad Width</label><input id="size" type="number">
<label>Touchpad Height</label><input id="height" type="number">
<label>Transparency (%)</label><input id="opacity" type="number">
<label>Movement Sensitivity</label><input id="speed" type="number" step=".1">
<div class="vpr" id="actions"></div>
<p style="color:#94a3b8;font-size:11px">Aktifkan Edit Layout untuk memindahkan touchpad.</p>`;
let q=id=>panel.querySelector('#'+id);
['active','left','right','middle'].forEach(k=>q(k).checked=!!m[k]);
['size','height','opacity','speed'].forEach(k=>q(k).value=m[k]);
panel.querySelector('#actions').append(
btn('Back',()=>page()),
btn('Save',()=>{
['active','left','right','middle'].forEach(k=>m[k]=q(k).checked);
['size','height','opacity','speed'].forEach(k=>m[k]=+q(k).value);
m.size=Math.max(100,Math.min(500,m.size||190));
m.height=Math.max(80,Math.min(400,m.height||145));
m.opacity=Math.max(1,Math.min(100,m.opacity||18));
m.speed=Math.max(.1,Math.min(10,m.speed||1.5));
save();updateMouse();
},'#2563eb')
);
}

function form(i){
let old=cfg.keys[i]||{
title:'New Key',key:'KeyW',mode:'hold',
opacity:65,round:20,color:'a1c1b1',
size:60,x:150,y:250
};
panel.innerHTML=`
<b>KEY SETTINGS</b>
<label>Title</label><input id="title">
<label>Key Code</label>
<input id="key" placeholder="KeyW, Digit1, F5, ShiftLeft">
<label>Mode</label>
<select id="mode"><option value="hold">Hold</option><option value="toggle">Toggle</option></select>
<label>Opacity (%)</label><input id="opacity" type="number">
<label>Round (%)</label><input id="round" type="number">
<label>Size (px)</label><input id="size" type="number">
<label>Color (HEX)</label><input id="color">
<div class="vpr" id="actions"></div>`;
let q=id=>panel.querySelector('#'+id);
q('title').value=old.title;
q('key').value=old.key;
q('mode').value=old.mode;
q('opacity').value=old.opacity;
q('round').value=old.round;
q('size').value=old.size||60;
q('color').value=old.color;
panel.querySelector('#actions').append(
btn('Cancel',()=>page()),
btn('Save',()=>{
let v={
title:q('title').value,key:q('key').value.trim(),
mode:q('mode').value,opacity:+q('opacity').value,
round:+q('round').value,size:+q('size').value||60,
color:q('color').value.replace('#',''),
x:old.x,y:old.y
};
if(!v.key)return;
if(i<0)cfg.keys.push(v);else cfg.keys[i]=v;
save();draw();page();
},'#2563eb')
);
if(i>=0)panel.append(btn('Delete',()=>{
cfg.keys.splice(i,1);save();draw();page();
},'#dc2626'));
}

drag(menu,()=>page(),()=>{});
draw();
updateMouse();
})();
