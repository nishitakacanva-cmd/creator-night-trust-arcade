/* Join the existing reel crew and save a portrait clip with the actual live DJ audio. */
(() => {
  let c, active=false, busy=false, generation=0, recorder=null, stream=null, timer=null, url=null, blob=null, saved=null;
  let canvas=null, videoContext=null, startedAt=0, recording=false, previewPausedDJ=false;
  const $=id=>document.getElementById(id);
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function status(text){$('reelStatus').textContent=text;}
  function stopTracks(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}}
  function clearResult(){$('reelPlayback').pause();if(url){URL.revokeObjectURL(url);url=null;}blob=null;$('reelPlayback').removeAttribute('src');$('reelPlayback').load();$('reelPlayback').hidden=true;$('reelDownload').hidden=true;}
  async function join(){
    if(active||busy||!c.S.started||c.S.ui.modal)return;
    if(c.XRS.active){c.toast('Leave immersive mode to record your portrait reel in browser view.');return;}
    if(c.Booth.recording){c.toast('Finish your current recording first.');return;}
    if(!c.Self.p?.ok)return;
    c.stopMotion();c.Held.drop('reel');saved={fov:c.camera.fov,position:c.Self.p.pos.clone(),yaw:c.Self.p.yaw,base:c.Self.p.base,selfLayer:c.camera.layers.isEnabled(c.LAYER_SELF),labels:[]};
    for(const person of Object.values(c.people))person.group.traverse(o=>{if(o.name==='creator_handle'){saved.labels.push({object:o,mask:o.layers.mask});o.layers.mask=0;}});
    const banner=c.WORLD.getObjectByName('social_Reel together');if(banner){saved.labels.push({object:banner,mask:banner.layers.mask});banner.layers.mask=0;}
    active=true;generation++;c.S.ui.modal='dance-reel';c.Self.p.posing=true;c.Self.p.teleport(3.7,-10.35,0);c.Self.p.play('dance',{timeScale:1.02});
    c.camera.layers.enable(c.LAYER_SELF);c.camera.fov=55;c.camera.updateProjectionMatrix();c.Shot.enter([3.7,1.55,-5.8],[3.7,1.05,-10.4]);
    for(const key of ['reel_dancer_1','reel_dancer_2'])c.people[key]?.setBase('dance');
    const filmer=c.people.reel_camera;if(filmer){saved.filmer={position:filmer.pos.clone(),yaw:filmer.yaw};filmer.teleport(3.7,-5.2,Math.PI);}
    document.body.classList.add('reel-mode');$('reelControls').classList.remove('hidden');$('reelJoin').classList.add('hidden');$('reelRecord').disabled=false;
    window.TrustDJ.setReelActive(true);status(blob?'Your last reel is ready. Download it or record another take.':'You’re in! Dance with Anika and Aarav. The clip uses the DJ track playing now.');
    try{if(!window.TrustDJ.playing)await window.TrustDJ.setPlaying(true);}catch{}
    c.logEvent('dance_reel_join',{});
  }
  function leave(){
    if(!active)return;active=false;generation++;clearTimeout(timer);timer=null;
    if(recorder&&recorder.state!=='inactive')recorder.stop();stopTracks();recording=false;
    $('reelPlayback').pause();
    const me=c.Self.p;me.posing=false;me.busy=0;me.teleport(saved.position.x,saved.position.z,saved.yaw);me.setBase(saved.base||'idle');
    c.Shot.exit();c.camera.fov=saved.fov;c.camera.updateProjectionMatrix();if(!saved.selfLayer)c.camera.layers.disable(c.LAYER_SELF);
    if(saved.filmer)c.people.reel_camera.teleport(saved.filmer.position.x,saved.filmer.position.z,saved.filmer.yaw);
    for(const label of saved.labels)label.object.layers.mask=label.mask;
    if(c.S.ui.modal==='dance-reel')c.S.ui.modal=null;
    document.body.classList.remove('reel-mode');$('reelControls').classList.add('hidden');window.TrustDJ.setReelActive(false);
  }
  async function record(){
    if(!active||busy)return;
    if(typeof MediaRecorder==='undefined'||!HTMLCanvasElement.prototype.captureStream){status('Video recording is unavailable in this browser. Try Chrome or Edge.');return;}
    busy=true;const token=generation;let audioTrack=null;clearResult();$('reelRecord').disabled=true;
    try{
      // Activate audio within the record-button gesture, then clone its capture track.
      audioTrack=await window.TrustDJ.recordingTrack();
      canvas=document.createElement('canvas');canvas.width=480;canvas.height=854;videoContext=canvas.getContext('2d');draw();
      stream=canvas.captureStream(24);stream.addTrack(audioTrack);
      const mime=['video/webm;codecs=vp8,opus','video/mp4','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
      if(!mime)throw new Error('This browser cannot save a video with audio.');
      for(const n of [3,2,1]){if(!active||generation!==token)return;status('Get ready… '+n);c.Sound.play('tick');await delay(650);}
      if(!active||generation!==token)return;
      const chunks=[];recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1800000,audioBitsPerSecond:128000});
      const stopped=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=e=>reject(e.error||new Error('Recording failed.'));});
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recording=true;startedAt=performance.now();recorder.start(250);
      status('Recording · dance with the crew!');timer=setTimeout(()=>{if(recorder?.state==='recording')recorder.stop();},8000);
      await stopped;recording=false;if(!active||generation!==token)return;
      if(!chunks.length)throw new Error('No video was captured. Please try again.');
      blob=new Blob(chunks,{type:recorder.mimeType||mime});url=URL.createObjectURL(blob);
      const video=$('reelPlayback');video.src=url;video.hidden=false;
      const download=$('reelDownload');download.href=url;download.download='creator-night-dance-reel.'+(blob.type.includes('mp4')?'mp4':'webm');download.hidden=false;
      status('Your reel is ready—with the DJ audio. Preview it or download it. Nothing is posted automatically.');
      c.logEvent('dance_reel_created',{bytes:blob.size,format:blob.type});
    }catch(e){if(active)status(e.message||'Recording failed. Please try again.');}
    finally{clearTimeout(timer);timer=null;if(recorder&&recorder.state!=='inactive')recorder.stop();recorder=null;recording=false;stopTracks();audioTrack?.stop();busy=false;if(active)$('reelRecord').disabled=false;}
  }
  function draw(){
    if(!active||!canvas)return;
    const x=videoContext,w=canvas.width,h=canvas.height,source=c.renderer.domElement;
    const scale=Math.max(w/source.width,h/source.height),sw=w/scale,sh=h/scale;
    x.drawImage(source,(source.width-sw)/2,(source.height-sh)/2,sw,sh,0,0,w,h);
    x.fillStyle='rgba(22,14,29,.75)';x.fillRect(0,0,w,94);c.drawMark(x,35,43,20);x.fillStyle='#fff';x.font='800 25px Poppins,Arial';x.fillText('CREATOR NIGHT',68,43);
    x.font='500 15px Poppins,Arial';x.fillStyle='#ffd1e8';x.fillText('Instagram-inspired · '+c.handleOf(c.S.alias),68,71,w-88);
    x.fillStyle='rgba(22,14,29,.75)';x.fillRect(0,h-76,w,76);x.fillStyle='#fff';x.font='700 19px Poppins,Arial';x.fillText('#CreatorNight  ·  with the reel crew',22,h-42);
    x.font='500 13px Poppins,Arial';x.fillStyle='#ffd1e8';x.fillText('@anika.moves  ×  @aarav.in.frame',22,h-18);
    if(recording)status('Recording · '+Math.min(8,Math.floor((performance.now()-startedAt)/1000))+' / 8 sec');
  }
  function update(){
    if(!c)return;if(active&&(c.S.ui.modal!=='dance-reel'||c.XRS.active)){leave();return;}
    const near=c.S.started&&!active&&!busy&&!c.S.ui.modal&&(Math.hypot(c.player.x-3.7,c.player.z+10.4)<11||c.S.zone==='stage'||c.S.zone==='lawn');
    $('reelJoin').classList.toggle('hidden',!near);
  }
  function install(deps){
    c=deps;
    const joinButton=document.createElement('button');joinButton.id='reelJoin';joinButton.className='btn pri hidden';joinButton.textContent='Join the dancers · make a reel';joinButton.onclick=join;document.body.append(joinButton);
    const controls=document.createElement('section');controls.id='reelControls';controls.className='hidden';controls.setAttribute('aria-label','Dance reel recording');
    controls.innerHTML='<b>YOUR CREATOR NIGHT REEL</b><p id="reelStatus" role="status"></p><video id="reelPlayback" controls playsinline preload="metadata" hidden></video><div class="btnrow"><button class="btn pri" id="reelRecord">Record 8 seconds</button><a class="btn pri" id="reelDownload" hidden>Download reel</a><button class="btn" id="reelLeave">Back to festival</button></div>';document.body.append(controls);
    $('reelRecord').onclick=record;$('reelLeave').onclick=leave;
    $('reelPlayback').onplay=()=>{if(window.TrustDJ.playing){previewPausedDJ=true;window.TrustDJ.setPlaying(false);}};
    const resumeDJ=()=>{if(previewPausedDJ){previewPausedDJ=false;window.TrustDJ.setPlaying(true);}};$('reelPlayback').onpause=resumeDJ;$('reelPlayback').onended=resumeDJ;
    const spot=c.mesh(new c.THREE.TorusGeometry(.48,.025,6,32),c.MAT.bulb,c.WORLD,3.7,.035,-10.35);spot.rotation.x=-Math.PI/2;
    c.setInteractable(spot,{cue:()=> 'Join Anika and Aarav for a dance reel',onClick:join,reach:4});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();leave();}});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)leave();});
    window.addEventListener('pagehide',()=>{leave();clearResult();});
  }
  window.TrustDanceReel={install,update,draw,join,leave,get active(){return active},get busy(){return busy},get recording(){return recording},get clip(){return blob},get tracks(){return stream?.getTracks().map(t=>({kind:t.kind,state:t.readyState}))||[]}};
})();
