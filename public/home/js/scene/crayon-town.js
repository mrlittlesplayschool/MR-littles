import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { haptic } from '../core/haptics.js';

const host = document.getElementById('scene');
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, powerPreference:'low-power'}); } catch { throw new Error('no webgl'); }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
host.appendChild(renderer.domElement);
document.documentElement.classList.add('has3d');

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
scene.add(new THREE.HemisphereLight(0xeef3ff, 0xffe2cf, 1.7));
const sunL = new THREE.DirectionalLight(0xfff4e0, 2.1); sunL.position.set(4, 8, 6); scene.add(sunL);
const rim = new THREE.DirectionalLight(0xd8ccff, 1.1); rim.position.set(-6, 3, -4); scene.add(rim);

const clay = (c, r=.62) => new THREE.MeshStandardMaterial({color:c, roughness:r, metalness:0});
const tex = (w,h,draw) => { const c = document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

const world = new THREE.Group(); scene.add(world);

// island
const island = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.3, .7, 64), clay(0xc9ebbd, .9)); island.position.y = -.35; world.add(island);
const lip = new THREE.Mesh(new THREE.TorusGeometry(4.6, .14, 16, 80), clay(0xb3e0a4, .9)); lip.rotation.x = Math.PI/2; world.add(lip);
const path = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.4, 64, 1, Math.PI*1.15, Math.PI*.7), new THREE.MeshStandardMaterial({color:0xfff2cf, roughness:1})); path.rotation.x = -Math.PI/2; path.position.y = .01; world.add(path);

const blobTex = tex(128,128,(g)=>{ const r = g.createRadialGradient(64,64,4,64,64,62); r.addColorStop(0,'rgba(20,26,58,.32)'); r.addColorStop(1,'rgba(20,26,58,0)'); g.fillStyle=r; g.fillRect(0,0,128,128); });
const shadow = (s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s,s), new THREE.MeshBasicMaterial({map:blobTex, transparent:true, depthWrite:false})); m.rotation.x = -Math.PI/2; m.position.y = .02; return m; };

// crayon character
function crayon(hex, darkHex){
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const wrap = tex(256, 512, (c,w,h) => {
    c.fillStyle = hex; c.fillRect(0,0,w,h);
    c.strokeStyle = darkHex; c.lineWidth = 14; c.lineJoin = 'round';
    for (const y0 of [70, 440]) { c.beginPath(); for (let x=0;x<=w;x+=32) c.lineTo(x, y0 + ((x/32)%2 ? 18 : -18)); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(30,0,26,h);
  });
  const mBody = new THREE.MeshStandardMaterial({map:wrap, roughness:.55});
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,2,48), mBody); trunk.position.y = 1.3; body.add(trunk);
  const base = new THREE.Mesh(new THREE.SphereGeometry(.5,48,16,0,Math.PI*2,Math.PI/2,Math.PI/2), clay(hex,.55)); base.position.y = .3; body.add(base);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.47,.5,.16,48), clay(darkHex,.5)); collar.position.y = 2.38; body.add(collar);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.47,.82,48), clay(hex,.5)); tip.position.y = 2.87; body.add(tip);
  const nib = new THREE.Mesh(new THREE.SphereGeometry(.09,16,12), clay(darkHex,.5)); nib.position.y = 3.26; body.add(nib);
  const white = clay(0xffffff,.35), black = clay(0x141a3a,.3);
  const pupils = [];
  for (const s of [-1,1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.17,24,16), white); eye.scale.z = .6; eye.position.set(s*.19,1.98,.44); body.add(eye);
    const p = new THREE.Mesh(new THREE.SphereGeometry(.085,16,12), black); p.position.set(s*.19,1.98,.55); p.userData.base = p.position.clone(); body.add(p); pupils.push(p);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(.025,8,8), white); glint.position.set(.03,.03,.07); p.add(glint);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(.08,16,12), clay(0xff9fb5,.8)); cheek.scale.set(1.2,.7,.5); cheek.position.set(s*.33,1.72,.4); body.add(cheek);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.055,.45,6,12), white); arm.position.set(s*.66,1.25,.05); arm.rotation.z = s*.75; body.add(arm);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(.13,16,12), white); glove.position.set(s*.86,1.5,.08); body.add(glove);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.32,10), white); leg.position.set(s*.18,.12,0); g.add(leg);
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(.12,.16,6,12), clay(hex,.6)); shoe.rotation.x = Math.PI/2; shoe.position.set(s*.2,.1,.1); g.add(shoe);
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(.125,.17,6,12), white); sole.rotation.x = Math.PI/2; sole.scale.y = 1; sole.position.set(s*.2,.04,.1); sole.scale.set(1,1,.45); g.add(sole);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(.12,.03,8,24,Math.PI), black); smile.rotation.z = Math.PI; smile.position.set(0,1.72,.49); body.add(smile);
  g.add(shadow(1.7));
  return {g, body, pupils, hop:0, squash:0};
}

const C = [[ '#1f6fe0','#0d3f8f'],['#e0262b','#8f1216'],['#2a9d2a','#15601a'],['#f2b200','#9c7200']];
const LINES = [["Hi! I'm Mr. Benny","Little Explorers are mine!"],["Hello! I'm Mr. Ruddy","Let's paint together!"],["Hey! I'm Mr. Greenz","Ready for big school?"],["Hi! I'm Sunny","Stay and play till 5!"]];
const crew = C.map(([h,d],i) => { const c = crayon(h,d); c.g.position.set((i-1.5)*1.25, 0, i%2 ? -.35 : .2); c.g.rotation.y = (1.5-i)*.12; c.i = i; world.add(c.g); return c; });

// letter blocks
const redraws = [];
const block = (ch, bg, fg) => {
  const paint = (c,w,h)=>{ c.fillStyle = bg; c.fillRect(0,0,w,h); c.fillStyle = fg; c.font = '700 170px Fredoka, Nunito, sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(ch, w/2, h/2+10); };
  const t = tex(256,256,paint); redraws.push(() => { const cv = t.image; paint(cv.getContext('2d'), cv.width, cv.height); t.needsUpdate = true; });
  const face = new THREE.MeshStandardMaterial({map:t, roughness:.6});
  const m = new THREE.Mesh(new RoundedBoxGeometry(.9,.9,.9,5,.16), face);
  return m;
};
const floats = [];
const addFloat = (m, x,y,z, spin=1) => { m.position.set(x,y,z); m.userData = {y, ph:Math.random()*6, spin}; world.add(m); floats.push(m); return m; };
addFloat(block('A','#ffd9d6','#e0262b'), -2.9, 3.3, -1.2, .6);
addFloat(block('B','#dbe8ff','#1f6fe0'), 3.5, 3.3, -1.2, -.5);
addFloat(block('C','#d6f1cd','#2a9d2a'), -2.7, .45, 1.2, 0).rotation.y = .5;
addFloat(block('1','#ffeeb8','#9c7200'), 3.1, .45, 1.4, 0).rotation.y = -.4;

// clay star
const star = new THREE.Shape(); for (let i=0;i<10;i++){ const r = i%2 ? .2 : .46, a = i*Math.PI/5 + Math.PI/2; i ? star.lineTo(Math.cos(a)*r, Math.sin(a)*r) : star.moveTo(Math.cos(a)*r, Math.sin(a)*r); }
const starGeo = new THREE.ExtrudeGeometry(star, {depth:.14, bevelEnabled:true, bevelThickness:.08, bevelSize:.08, bevelSegments:5}); starGeo.center();
addFloat(new THREE.Mesh(starGeo, clay(0xffd23f,.45)), -1.6, 4.1, -1.4, 1.2);
addFloat(new THREE.Mesh(starGeo, clay(0xff9fc9,.45)), 2.2, 4.4, -2, -1);

// balloons
const balloon = (hex, x, y, z) => {
  const b = new THREE.Group();
  const s = new THREE.Mesh(new THREE.SphereGeometry(.42,32,24), new THREE.MeshPhysicalMaterial({color:hex, roughness:.25, clearcoat:.8, clearcoatRoughness:.2})); s.scale.y = 1.18; b.add(s);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(.07,.1,12), clay(hex)); knot.position.y = -.52; knot.rotation.x = Math.PI; b.add(knot);
  const str = new THREE.Line(new THREE.BufferGeometry().setFromPoints([...Array(12)].map((_,i)=>new THREE.Vector3(Math.sin(i*.8)*.05,-.56-i*.12,0))), new THREE.LineBasicMaterial({color:0x8a8fa8}));
  b.add(str); return addFloat(b, x,y,z, 0);
};
balloon(0xff8fa3, -3.1, 2.2, -.6); balloon(0x8fb8ff, -2.6, 1.7, -1.6); balloon(0xffd666, 4.1, 2.2, .2);

// clouds
const cloud = (x,y,z,s) => { const c = new THREE.Group(), m = clay(0xffffff,.95); [[0,0,.55],[.5,.1,.45],[-.5,.05,.42],[.2,.3,.4],[-.2,.28,.36]].forEach(([a,b,r])=>{ const p = new THREE.Mesh(new THREE.SphereGeometry(r,20,16), m); p.position.set(a,b,0); c.add(p); }); c.scale.setScalar(s); c.position.set(x,y,z); c.userData.vx = .08+Math.random()*.06; scene.add(c); return c; };
const clouds = [cloud(-5,4.6,-5,1.2), cloud(4,5.4,-6,1.5), cloud(0,6.2,-8,1)];

// little trees
for (const [x,z,h] of [[-3.6,-1.8,1],[3.9,-1.4,.8],[-1.2,-3.4,.9],[1.9,-3.3,1.1]]) {
  const tr = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,.5,10), clay(0xc9925e)); trunk.position.y = .25; tr.add(trunk);
  const top = new THREE.Mesh(new THREE.SphereGeometry(.45,24,16), clay(0x9fd98d,.8)); top.position.y = .8; tr.add(top);
  tr.scale.setScalar(h); tr.position.set(x,0,z); tr.add(shadow(1.1)); world.add(tr);
}

// layout
let stageX = 0, look = new THREE.Vector3(0,1.6,0);
function resize(){
  const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w,h,false); cam.aspect = w/h;
  const wide = w/h > 1.15;
  stageX = wide ? Math.min(3.4, (w/h-1)*3.6) : 0;
  cam.fov = wide ? 30 : 38; cam.updateProjectionMatrix();
  // phones (portrait stage) get bigger crayons, because the stage there is only about half the screen
  world.position.x = stageX; world.scale.setScalar(wide ? 1.1 : w < 600 ? 1.06 : .82);
  look.set(0, wide ? 1.7 : 1.5, 0);
}
new ResizeObserver(resize).observe(host); resize();

// input
const mouse = new THREE.Vector2(), smooth = new THREE.Vector2(), ray = new THREE.Raycaster();
addEventListener('pointermove', e => { mouse.set(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1); }, {passive:true});
let drag = null, spin = 0, spinV = 0;
host.addEventListener('pointerdown', e => { drag = {x:e.clientX, s:spin, moved:false}; });
addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true; spin = drag.s + dx*.006; }, {passive:true});
addEventListener('pointerup', e => {
  if (drag && !drag.moved) {
    const r = host.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1, -((e.clientY-r.top)/r.height)*2+1), cam);
    const hit = ray.intersectObjects(crew.map(c=>c.g), true)[0];
    if (hit) { let o = hit.object; const c = crew.find(c => { let p=o; while(p){ if(p===c.g) return true; p=p.parent; } }); if (c) say(c); }
  }
  drag = null;
});

const bub = document.getElementById('bubble'); let bubT = 0, bubC = null, lineIx = [0,0,0,0];
function say(c){
  c.hop = 1; haptic(14);
  bub.textContent = LINES[c.i][lineIx[c.i]++ % 2]; bubC = c; bub.classList.add('on'); clearTimeout(bubT); bubT = setTimeout(()=>{ bub.classList.remove('on'); bubC = null; }, 2200);
}
const head = new THREE.Vector3();
function placeBubble(){
  if (!bubC) return; bubC.body.getWorldPosition(head); head.y += 3.4*world.scale.y; head.project(cam);
  bub.style.left = (host.offsetLeft + (head.x+1)/2*host.clientWidth) + 'px'; bub.style.top = (host.offsetTop + (1-head.y)/2*host.clientHeight) + 'px';
}

// loop, paused off-screen
let vis = true, t0 = performance.now();
new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) requestAnimationFrame(loop); }).observe(host);
document.addEventListener('visibilitychange', () => { if (!document.hidden && vis) requestAnimationFrame(loop); });
let intro = 0;
function loop(now){
  if (!vis || document.hidden) return;
  const t = (now - t0)/1000; intro = Math.min(1, t/1.6);
  smooth.lerp(mouse, .06);
  if (!drag) { spinV *= .9; spin += (0 - spin)*.02; }
  world.rotation.y = spin + smooth.x*.18;
  const ei = 1 - Math.pow(1-intro, 3);
  cam.position.set(smooth.x*.5, 2.9 + smooth.y*.35 + (1-ei)*2, 17.5 - ei*1.5);
  cam.lookAt(look);
  crew.forEach((c,i) => {
    const bob = RM ? 0 : Math.sin(t*2 + i*1.3)*.04;
    if (c.hop > 0) { c.hop = Math.max(0, c.hop - .022); }
    const h = Math.sin(c.hop*Math.PI); // 0→1→0
    c.body.position.y = bob + h*1.1;
    const sq = c.hop > .9 ? (c.hop-.9)*10 : 0;
    c.body.scale.set(1+sq*.12, 1-sq*.15 + h*.06, 1+sq*.12);
    c.body.rotation.z = RM ? 0 : Math.sin(t*1.4+i)*.04 + h*(i%2?.25:-.25);
    c.body.rotation.y = h*Math.PI*2;
    c.pupils.forEach(p => { p.position.x = p.userData.base.x + smooth.x*.06; p.position.y = p.userData.base.y + smooth.y*.05; });
    c.g.position.y = intro < 1 ? (1-ei)*-3 * (1 + i*.3) : 0;
  });
  floats.forEach(m => { const u = m.userData; m.position.y = u.y + (RM?0:Math.sin(t*1.1+u.ph)*.15); if (u.spin) m.rotation.y += .004*u.spin; m.rotation.z = Math.sin(t*.8+u.ph)*.08; });
  clouds.forEach(c => { c.position.x += c.userData.vx*.016; if (c.position.x > 9) c.position.x = -9; });
  renderer.render(scene, cam); placeBubble();
  if (!RM || intro < 1) requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// Fredoka may load after the first frame; redraw block letters once it does
document.fonts?.load('700 170px Fredoka').then(() => { redraws.forEach(f => f()); renderer.render(scene, cam); });
