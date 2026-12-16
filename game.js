(() => {
  const pages = [...document.querySelectorAll(".page")];
  let currentPage = 0;
  function showPage(n) {
    pages.forEach(p => p.classList.toggle("active", Number(p.dataset.page) === n));
    currentPage = n;
    window.scrollTo({top:0, behavior:"instant"});
    if (n === 9) makeConfetti();
    if (n === 8) startGame();
    if (n !== 8) stopGame();
  }
  document.querySelectorAll("[data-go]").forEach(btn => btn.addEventListener("click", () => showPage(Number(btn.dataset.go))));
  document.getElementById("backTop").addEventListener("click", () => showPage(0));

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("gameOverlay");
  const gameOver = document.getElementById("gameOver");
  const scoreEl = document.getElementById("score");
  const timeEl = document.getElementById("time");
  const finalScore = document.getElementById("finalScore");
  const startBtn = document.getElementById("startGame");
  const continueBtn = document.getElementById("continueGame");
  let W=600,H=450, running=false, raf=0, startAt=0, score=0, lastSpawn=0;
  let player={x:300,y:390,w:54,h:44,speed:5};
  let bullets=[], enemies=[], keys={left:false,right:false,fire:false};
  const rand=(a,b)=>Math.random()*(b-a)+a;
  function resize(){
    const r=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
    W=Math.max(280,r.width); H=Math.max(300,r.height);
    canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    player.y=H-62; player.x=Math.min(Math.max(player.x,player.w/2),W-player.w/2);
    draw();
  }
  function cucumber(x,y){
    ctx.save(); ctx.translate(x,y);
    ctx.fillStyle="#70d34d";ctx.strokeStyle="#d0ff86";ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,0,22,30,-.18,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle="#388b35";
    for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(rand(-15,15),rand(-22,22),1.4,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle="#111";ctx.fillRect(-18,-12,16,10);ctx.fillRect(2,-12,16,10);
    ctx.strokeStyle="#111";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-2,-8);ctx.lineTo(2,-8);ctx.stroke();
    ctx.strokeStyle="#d4ffad";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,10,8,.15,Math.PI-.15);ctx.stroke();
    // little vape
    ctx.fillStyle="#ff8b24";ctx.fillRect(19,5,8,4);
    ctx.strokeStyle="#b9e8ff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(26,3);ctx.quadraticCurveTo(35,-7,29,-15);ctx.stroke();
    ctx.restore();
  }
  function germ(e){
    ctx.save();ctx.translate(e.x,e.y);
    ctx.fillStyle=e.type===0?"#ff4ca6":"#a477ff";ctx.strokeStyle="#ffe1ff";ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(0,0,e.r,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=4;
    for(let i=0;i<8;i++){let a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*e.r,Math.sin(a)*e.r);ctx.lineTo(Math.cos(a)*(e.r+8),Math.sin(a)*(e.r+8));ctx.stroke();}
    ctx.fillStyle="#1a1030";ctx.beginPath();ctx.arc(-5,-2,2.5,0,7);ctx.arc(5,-2,2.5,0,7);ctx.fill();
    ctx.strokeStyle="#1a1030";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,4,5,.1,Math.PI-.1);ctx.stroke();
    ctx.restore();
  }
  function draw(){
    if(!ctx)return;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle="#090617";ctx.fillRect(0,0,W,H);
    ctx.strokeStyle="#25164a";ctx.lineWidth=1;
    for(let x=0;x<W;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=0;y<H;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    for(let i=0;i<28;i++){ctx.fillStyle="#d9c9ff";ctx.globalAlpha=.25;ctx.fillRect((i*73)%W,(i*47)%H,2,2);}ctx.globalAlpha=1;
    bullets.forEach(b=>{ctx.fillStyle="#ff9b27";ctx.shadowColor="#ff8b24";ctx.shadowBlur=12;ctx.fillRect(b.x-2,b.y-10,4,14);});ctx.shadowBlur=0;
    enemies.forEach(germ);cucumber(player.x,player.y);
  }
  function spawn(){
    const type=Math.random()<.5?0:1;
    enemies.push({x:rand(22,W-22),y:-25,r:rand(11,17),vy:rand(1.2,2.4),vx:rand(-.7,.7),type});
  }
  function endGame(){
    running=false;cancelAnimationFrame(raf);gameOver.classList.remove("hidden");
    finalScore.textContent=score; 
  }
  function loop(now){
    if(!running)return;
    const elapsed=(now-startAt)/1000, remaining=Math.max(0,60-Math.floor(elapsed));
    timeEl.textContent=remaining;
    if(remaining<=0){draw();endGame();return;}
    if(keys.left)player.x-=player.speed;if(keys.right)player.x+=player.speed;
    player.x=Math.max(28,Math.min(W-28,player.x));
    if(keys.fire && now-lastSpawn>220){bullets.push({x:player.x,y:player.y-28,vy:7});lastSpawn=now;}
    bullets=bullets.filter(b=>b.y>-20);bullets.forEach(b=>b.y-=b.vy);
    if(Math.random()<.035)spawn();
    enemies.forEach(e=>{e.y+=e.vy;e.x+=e.vx;if(e.x<e.r||e.x>W-e.r)e.vx*=-1;});
    for(let i=enemies.length-1;i>=0;i--){
      const e=enemies[i];let hit=false;
      for(let j=bullets.length-1;j>=0;j--){const b=bullets[j];if(Math.hypot(e.x-b.x,e.y-b.y)<e.r+5){bullets.splice(j,1);hit=true;score+=e.type===0?10:15;break;}}
      if(hit){enemies.splice(i,1);continue;}
      if(e.y>H+30)enemies.splice(i,1);
    }
    scoreEl.textContent=String(score).padStart(4,"0");
    draw();raf=requestAnimationFrame(loop);
  }
  function startGame(){
    resize();score=0;bullets=[];enemies=[];player.x=W/2;startAt=performance.now();lastSpawn=0;
    scoreEl.textContent="0000";timeEl.textContent="60";overlay.classList.add("hidden");gameOver.classList.add("hidden");
    running=true;raf=requestAnimationFrame(loop);
  }
  function stopGame(){running=false;cancelAnimationFrame(raf);}
  startBtn.addEventListener("click",startGame);
  continueBtn.addEventListener("click",()=>showPage(9));
  window.addEventListener("resize",resize);
  document.addEventListener("keydown",e=>{
    if(currentPage!==8)return;
    if(["ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();
    if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")keys.left=true;
    if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")keys.right=true;
    if(e.key===" ")keys.fire=true;
  });
  document.addEventListener("keyup",e=>{
    if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")keys.left=false;
    if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")keys.right=false;
    if(e.key===" ")keys.fire=false;
  });
  // Left virtual joystick: horizontal displacement controls cucumber speed/direction.
  const joystickZone=document.getElementById("joystickZone");
  const joystickKnob=document.getElementById("joystickKnob");
  let joystickPointer=null;
  const joystickRadius=28;
  function updateJoystick(ev){
    const rect=joystickZone.getBoundingClientRect();
    const centerX=rect.left+rect.width/2;
    const dx=Math.max(-joystickRadius,Math.min(joystickRadius,ev.clientX-centerX));
    const normalized=dx/joystickRadius;
    keys.left=normalized < -0.12;
    keys.right=normalized > 0.12;
    joystickKnob.style.transform=`translate(${dx}px, 0px)`;
  }
  function resetJoystick(){
    joystickPointer=null;keys.left=false;keys.right=false;
    joystickKnob.style.transform="translate(0px, 0px)";
  }
  joystickZone.addEventListener("pointerdown",ev=>{
    ev.preventDefault();joystickPointer=ev.pointerId;
    joystickZone.setPointerCapture(ev.pointerId);updateJoystick(ev);
  });
  joystickZone.addEventListener("pointermove",ev=>{
    if(joystickPointer===ev.pointerId){ev.preventDefault();updateJoystick(ev);}
  });
  joystickZone.addEventListener("pointerup",ev=>{
    if(joystickPointer===ev.pointerId)resetJoystick();
  });
  joystickZone.addEventListener("pointercancel",resetJoystick);
  joystickZone.addEventListener("lostpointercapture",resetJoystick);

  // Right touch zone: hold for continuous orange laser fire.
  const firePad=document.getElementById("fireBtn");
  const stopFire=()=>{keys.fire=false;};
  firePad.addEventListener("pointerdown",ev=>{
    ev.preventDefault();keys.fire=true;firePad.setPointerCapture(ev.pointerId);
  });
  firePad.addEventListener("pointerup",ev=>{ev.preventDefault();stopFire();});
  firePad.addEventListener("pointercancel",stopFire);
  firePad.addEventListener("lostpointercapture",stopFire);
  resize();

  function makeConfetti(){
    const layer=document.getElementById("confetti");
    if(layer.childElementCount)return;
    const colors=["#ff4ca6","#ffb347","#a477ff","#5eead4","#fff17a"];
    for(let i=0;i<42;i++){
      const piece=document.createElement("i");piece.className="confetti-piece";
      piece.style.left=rand(0,100)+"%";piece.style.background=colors[i%colors.length];
      piece.style.animationDuration=rand(5,11)+"s";piece.style.animationDelay=rand(-10,0)+"s";
      piece.style.setProperty("--drift",rand(-70,70)+"px");layer.appendChild(piece);
    }
  }
  showPage(0);
})();