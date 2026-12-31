// Media time, including pauses and seeks, is the only clock used for movement cues.
let sdk;
function youtube() {
  if(window.YT?.Player) return Promise.resolve(window.YT);
  if(sdk) return sdk;
  sdk=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const fail=()=>{clearTimeout(timer);script.remove();sdk=null;reject(Error('YouTube tidak terhubung. Periksa koneksi internet.'));};
    const timer=setTimeout(fail,12000);
    window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve(window.YT);};
    script.src='https://www.youtube.com/iframe_api';
    script.onerror=fail;
    document.head.append(script);
  });
  return sdk;
}
export function openPlayer(root,song,events){
  let destroyed=false, yt, file;
  const timeout=setTimeout(()=>events.error('Video belum bisa dimuat. Periksa koneksi atau pilih lagu lain.'),22000);
  const ready=()=>{
    if(destroyed) return;
    clearTimeout(timeout);controller.ready=true;events.ready();
  };
  const controller={
    ready:false,
    get time(){return file ? file.currentTime : yt?.getCurrentTime?.() || 0;},
    get duration(){return file ? file.duration : yt?.getDuration?.() || 0;},
    seek(t){
      if(!Number.isFinite(t)) return;
      if(file) file.currentTime=t;else yt?.seekTo?.(t,true);
    },
    toggle(play){
      if(!controller.ready || destroyed) return;
      if(file) {
        if(play) file.play().catch(()=>events.playing(false)); else file.pause();
      } else if(play) yt.playVideo(); else yt.pauseVideo();
    },
    destroy(){
      destroyed=true;controller.ready=false;clearTimeout(timeout);
      if(file){file.pause();file.removeAttribute('src');file.load();}
      yt?.destroy?.();yt=null;root.replaceChildren();
    }
  };
  root.replaceChildren();
  events.playing(false);
  if(song.file){
    file=document.createElement('video');
    file.controls=true;file.playsInline=true;
    file.onloadedmetadata=ready;
    file.onplaying=()=>events.playing(true);
    file.onpause=file.onwaiting=()=>events.playing(false);
    file.onended=events.ended;
    file.onerror=()=>{if(!destroyed) events.error('Format video tidak didukung. Coba MP4 atau WebM.');};
    root.append(file);
    file.src=song.file;
  } else {
    youtube().then(YT=>{
      if(destroyed) return;
      const mount=document.createElement('div');
      root.append(mount);
      yt=new YT.Player(mount,{
        width:'100%',height:'100%',videoId:song.videoId,
        playerVars:{origin:location.origin,playsinline:1,rel:0,controls:1,fs:0},
        events:{
          onReady:ready,
          onAutoplayBlocked:()=>events.playing(false),
          onStateChange:e=>{
            if(destroyed) return;
            events.playing(e.data===1);
            if(e.data===0) events.ended();
          },
          onError:e=>events.error([101,150].includes(e.data) ? 'Pemilik video membatasi pemutaran di luar YouTube.' :
            e.data===153 ? 'YouTube perlu alamat situs. Buka melalui HTTPS atau localhost.' :
            'Video tidak bisa diputar. Coba lagu lain atau video lokal.')
        }
      });
    }).catch(()=>{if(!destroyed) events.error('YouTube tidak terhubung. Periksa internet atau coba video lokal.');});
  }
  return controller;
}