(() => {
  "use strict";
  const { series, channel } = window.AFTERFRAME;
  const main = document.querySelector("#main"), dialog = document.querySelector("#searchDialog"), search = document.querySelector("#searchInput");
  const lookup = id => series.find(s => s.id === id);
  const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let saved = new Set(Array.isArray(read("af.saved.v1", [])) ? read("af.saved.v1", []) : []);
  let recent = read("af.recent.v1", []);
  if (!Array.isArray(recent)) recent = [];
  let filter = "All", toastTimeout, installEvent, lastRoute = "", playing = false;
  const escape = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const valid = e => /^[A-Za-z0-9_-]{11}$/.test(e?.youtubeId || "");
  const available = s => s.episodes.filter(valid);
  const extras = s => (s.extras || []).filter(valid);
  const allVideos = s => s ? [...available(s), ...extras(s)] : [];
  const findVideo = (s,num) => allVideos(s).find(ep=>String(ep.number)===String(num));
  const studio = s => s.studio || "AFTERFRAME";
  const channelFor = s => s.channel || channel;
  const episodeLabel = e => e.isBonus ? "Bonus video" : "Episode "+e.number;
  const videoSection = (s,list,heading,current=null) => list.length?'<section class="shelf"><div class="section-head"><h2>'+escape(heading)+'</h2></div><div class="episode-list">'+list.map(e=>row(s,e,e===current)).join("")+'</div></section>':"";
  const count = s => { const n = available(s).length; return n ? n + (n === 1 ? " episode" : " episodes") : "Not available yet"; };
  const seriesLink = s => "#series/" + s.id;
  const watchLink = (s,e) => "#watch/" + s.id + "/" + e.number;
  const button = (s, mini=false) => mini
    ? '<button class="save-mini '+(saved.has(s.id)?"saved":"")+'" data-action="save" data-id="'+s.id+'" aria-label="'+(saved.has(s.id)?"Remove ":"Save ")+escape(s.title)+'" aria-pressed="'+saved.has(s.id)+'">'+(saved.has(s.id)?"✓":"+")+'</button>'
    : '<button class="secondary save-button" data-action="save" data-id="'+s.id+'" aria-pressed="'+saved.has(s.id)+'"><span class="plus">'+(saved.has(s.id)?"✓":"+")+'</span>'+ (saved.has(s.id)?"In My List":"My List") +'</button>';
  const playButton = (s, text="Watch now") => available(s).length ? '<a class="primary" href="'+watchLink(s,available(s)[0])+'"><span class="play"></span>'+escape(text)+'</a>' : '<button class="secondary" disabled>Episodes not available yet</button>';
  const meta = s => '<div class="meta"><span>'+escape(s.genre)+'</span><span class="dot"></span><span>Short-form series</span><span class="dot"></span><span class="episode-count">'+count(s)+'</span></div>';
  const seriesCard = s => '<article class="series-card"><a class="card-link" href="'+seriesLink(s)+'"><div class="card-art theme-'+escape(s.theme)+' '+(s.id==="eighteenth-record"?"portrait-art":"")+'"><img src="'+escape(s.card)+'" alt="'+escape(s.title)+' artwork" loading="lazy"><span class="card-status '+(available(s).length?"live":"")+'">'+(available(s).length?"WATCH NOW":"NOT AVAILABLE YET")+'</span></div></a><div class="card-details"><a href="'+seriesLink(s)+'"><h3>'+escape(s.title)+'</h3><div class="studio-label">'+escape(studio(s))+' Original</div><p>'+escape(s.genre)+' · '+count(s)+'</p></a>'+button(s,true)+'</div></article>';
  const episodeTile = (s,e) => '<a class="episode-tile" href="'+watchLink(s,e)+'"><div class="episode-thumb"><img src="'+escape(e.number===2&&s.id==="popularity-game"?"assets/cast.webp":s.card)+'" alt="" loading="lazy"><span class="play-circle"><span class="play"></span></span></div><div class="episode-info"><div class="episode-label">'+escape(s.title)+' · '+(e.isBonus?'BONUS':'EP '+e.number)+'</div><h3>'+escape(e.title)+'</h3><p>'+escape(e.duration)+' · Watch '+(e.isBonus?'video':'episode')+'</p></div></a>';
  const row = (s,e,current=false) => valid(e) ? '<a class="episode-row '+(current?"current":"")+'" href="'+watchLink(s,e)+'" '+(current?'aria-current="page"':'')+'><img src="'+escape(s.card)+'" alt=""><div><small>'+escape(episodeLabel(e).toUpperCase())+'</small><h3>'+escape(e.title)+'</h3><p>'+escape(e.synopsis)+'</p></div><div class="episode-end">'+escape(e.duration)+'<span class="play"></span></div></a>' : "";
  const showToast = msg => { const el=document.querySelector("#toast"); el.textContent=msg; el.classList.add("show"); clearTimeout(toastTimeout); toastTimeout=setTimeout(()=>el.classList.remove("show"),2300); };
  const latest = series.flatMap(s => available(s).map(e=>({s,e}))).sort((a,b)=>String(b.e.publishedAt||"").localeCompare(String(a.e.publishedAt||"")));
  const recentItems = () => recent.map(item => {const s=lookup(item.id), e=findVideo(s,item.number); return s&&valid(e)?{s,e}:null}).filter(Boolean);
  function home() {
    const s = series[0];
    return '<section class="hero" aria-label="Featured series"><div class="hero-art" style="background-image:url(\''+escape(s.hero)+'\')"></div><div class="hero-content"><div class="eyebrow">Featured original</div><h1><span>The Popularity</span><br><strong>Game</strong></h1>'+meta(s)+'<p>'+escape(s.description)+'</p><div class="buttons">'+playButton(s)+button(s)+'<a class="secondary" href="'+seriesLink(s)+'">Series details</a></div></div><div class="hero-note">Every story has another side.</div><div class="hero-edge" aria-hidden="true"></div></section><div class="content">'+
      (recentItems().length?'<section class="shelf"><div class="section-head"><div><h2>Recently opened</h2><p>Pick up where you left off.</p></div></div><div class="episodes-grid">'+recentItems().slice(0,2).map(({s,e})=>episodeTile(s,e)).join("")+'</div></section>':'')+
      '<section class="shelf"><div class="section-head"><div><h2>Series catalogue</h2></div><a href="#series">Browse all ↗</a></div><div class="series-grid">'+series.map(seriesCard).join("")+'</div></section>'+
      '<section class="shelf"><div class="section-head"><div><h2>Latest episodes</h2></div></div><div class="episodes-grid">'+latest.slice(0,4).map(({s,e})=>episodeTile(s,e)).join("")+'</div></section></div>';
  }
  function explore() {
    const filters = ["All","Available now","Teen drama","Family drama","Mystery","AFTERFRAME","Plot Twist Studios"];
    const filtered = series.filter(s => filter==="All" || (filter==="Available now"?available(s).length: (s.genre.includes(filter)||studio(s)===filter)));
    return '<div class="content"><div class="page-intro"><h1>Explore series</h1><p>Find your next story.</p></div><div class="filters" aria-label="Filter series">'+filters.map(f=>'<button class="filter '+(f===filter?"active":"")+'" aria-pressed="'+(f===filter)+'" data-action="filter" data-filter="'+escape(f)+'">'+escape(f)+'</button>').join("")+'</div><div class="series-grid">'+filtered.map(seriesCard).join("")+'</div></div>';
  }
  function myList() {
    const list=series.filter(s=>saved.has(s.id));
    return '<div class="content"><div class="page-intro"><h1>My List</h1><p>Saved shows on this device.</p></div>'+(list.length?'<div class="series-grid">'+list.map(seriesCard).join("")+'</div>':'<div class="empty"><h3>Your watchlist is empty</h3><p>Add shows to your list to find them here later.</p><a class="primary" href="#series">Explore series</a></div>')+'</div>';
  }
  function details(s) {
    return '<section class="series-head"><div class="hero-art '+(s.id==="eighteenth-record"?"portrait-art-bg":"")+'" style="background-image:url(\''+escape(s.hero)+'\')"></div><div class="hero-content"><a class="back" href="#series">← All series</a><div class="eyebrow">'+escape(studio(s))+' Original</div><h1>'+escape(s.title)+'</h1>'+meta(s)+'<p>'+escape(s.description)+'</p><div class="buttons">'+playButton(s,"Watch episode 1")+button(s)+'<a class="secondary" href="'+escape(channelFor(s))+'" target="_blank" rel="noopener noreferrer">'+escape(studio(s))+' ↗</a></div></div></section><div class="content"><section class="shelf"><div class="section-head"><div><h2>Episodes</h2><p>'+count(s)+'</p></div></div>'+(available(s).length?'<div class="episode-list">'+available(s).map(e=>row(s,e)).join("")+'</div>':'<div class="empty"><h3>No public episodes available here</h3><p>Check the official studio channel for releases.</p><a class="secondary" href="'+escape(channelFor(s))+'" target="_blank" rel="noopener noreferrer">Visit YouTube ↗</a></div>')+'</section>'+videoSection(s,extras(s),'Bonus videos')+'</div>';
  }
  function watch(s,e) {
    const eps=e.isBonus?extras(s):available(s), idx=eps.indexOf(e), previous=eps[idx-1], next=eps[idx+1];
    const src="https://www.youtube-nocookie.com/embed/"+e.youtubeId+"?autoplay=1&playsinline=1&rel=0";
    const player = playing ? '<iframe src="'+src+'" title="'+escape(s.title+" — "+episodeLabel(e))+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>' : '<div class="video-placeholder" style="--poster:url(\''+escape(s.poster)+'\')"><button class="primary" data-action="play-video"><span class="play"></span>Play '+escape(episodeLabel(e).toLowerCase())+'</button></div>';
    return '<div class="content watch-page"><a class="back" href="'+seriesLink(s)+'">← '+escape(s.title)+'</a><div class="watch-layout"><div><div class="video-area" id="videoArea"><div class="video-frame">'+player+'</div></div><div class="watch-controls"><button class="secondary" data-action="episode" '+(previous?'data-destination="'+watchLink(s,previous)+'"':'disabled')+'>↑ Previous</button><button class="secondary" data-action="episode" '+(next?'data-destination="'+watchLink(s,next)+'"':'disabled')+'>Next '+(e.isBonus?'video':'episode')+' ↓</button></div><p class="privacy-note">Videos are hosted by YouTube. Press Play to load the embedded player. If playback is unavailable, open the episode on YouTube.</p></div><div class="watch-info"><div class="eyebrow">'+escape(studio(s))+' · '+escape(s.title)+' · '+(e.isBonus?'Bonus video':episodeLabel(e)+' of '+eps.length)+'</div><h1>'+escape(e.title)+'</h1><div class="meta">'+escape(e.duration)+'<span class="dot"></span>'+escape(s.genre)+'</div><p>'+escape(e.synopsis)+'</p>'+button(s)+'<br><a class="youtube-link" href="https://www.youtube.com/watch?v='+e.youtubeId+'" target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a><h2>All episodes</h2><div class="episode-list">'+available(s).map(ep=>row(s,ep,ep===e)).join("")+'</div>'+(extras(s).length?'<h2>Bonus videos</h2><div class="episode-list">'+extras(s).map(ep=>row(s,ep,ep===e)).join("")+'</div>':'')+'</div></div></div>';
  }
  function route(preserve=false) {
    const hash=location.hash.slice(1) || "home", [page,id,num]=hash.split("/");
    const s=lookup(id), e=findVideo(s,num);
    if (hash!==lastRoute) playing=false;
    if(page==="series"&&s) main.innerHTML=details(s);
    else if(page==="series") main.innerHTML=explore();
    else if(page==="my-list") main.innerHTML=myList();
    else if(page==="watch"&&s&&valid(e)) main.innerHTML=watch(s,e);
    else main.innerHTML=home();
    const active=page==="watch"?"series":page==="my-list"||page==="series"?page:"home";
    document.querySelectorAll("[data-nav]").forEach(a=>{const on=a.dataset.nav===active; a.classList.toggle("active",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
    document.title=(s?s.title+" | ":"")+"AFTERFRAME";
    if (!preserve && hash!==lastRoute) window.scrollTo({top:0,behavior:"instant"});
    lastRoute=hash;
    if (dialog.open) dialog.close();
  }
  function showSearch() {
    if (!dialog.open) dialog.showModal();
    search.value=""; renderSearch();search.focus();
  }
  function renderSearch(){
    const q=search.value.trim().toLowerCase();
    const matched=series.filter(s=>[s.title,s.genre,s.description,studio(s)].join(" ").toLowerCase().includes(q));
    document.querySelector("#searchResults").innerHTML=matched.map(s=>'<a class="search-result" data-search-link href="'+seriesLink(s)+'"><img src="'+escape(s.card)+'" alt=""><div><h3>'+escape(s.title)+'</h3><p>'+escape(s.genre)+' · '+count(s)+'</p></div></a>').join("")||'<p class="search-empty">No matching series.</p>';
  }
  document.addEventListener("click",ev=>{
    const el=ev.target.closest("[data-action]");
    if(ev.target.closest("[data-search-link]")) dialog.close();
    if(!el) return;
    const action=el.dataset.action;
    if(action==="search") showSearch();
    if(action==="close-search") dialog.close();
    if(action==="filter"){filter=el.dataset.filter;route(true)}
    if(action==="save"){
      const id=el.dataset.id, s=lookup(id);if(!s)return;
      const add=!saved.has(id); if(add)saved.add(id);else saved.delete(id);
      write("af.saved.v1",[...saved]);
      // Avoid remounting the player while it is playing.
      if(location.hash==="#my-list") route(true);
      else document.querySelectorAll('[data-action="save"]').forEach(b=>{
        if(b.dataset.id!==id)return;
        const mini=b.classList.contains("save-mini"); b.setAttribute("aria-pressed",String(add));
        if(mini){b.classList.toggle("saved",add);b.textContent=add?"✓":"+";b.setAttribute("aria-label",(add?"Remove ":"Save ")+s.title)}
        else b.innerHTML='<span class="plus">'+(add?"✓":"+")+'</span>'+(add?"In My List":"My List");
      });
      showToast(add?"Added to My List":"Removed from My List");
    }
    if(action==="play-video"){
      const [,id,num]=location.hash.slice(1).split("/"), s=lookup(id), e=findVideo(s,num);
      if(!s||!valid(e))return;
      recent=[{id,number:e.number},...recent.filter(item=>item.id!==id||item.number!==e.number)].slice(0,8);
      write("af.recent.v1",recent);
      playing=true;route(true);
    }
    if(action==="episode"&&el.dataset.destination) location.hash=el.dataset.destination;
    if(action==="install"&&installEvent){installEvent.prompt();installEvent.userChoice.finally(()=>{installEvent=null;document.querySelector("#installButton").hidden=true;});}
  });
  search.addEventListener("input",renderSearch);
  dialog.addEventListener("click", e=>{if(e.target===dialog)dialog.close()});
  let touchStart=null;
  main.addEventListener("touchstart", e=>{if(e.target.closest(".watch-controls")&&e.touches.length===1)touchStart=e.touches[0].clientY;else touchStart=null},{passive:true});
  main.addEventListener("touchend", e=>{if(touchStart===null)return;const delta=e.changedTouches[0].clientY-touchStart;touchStart=null;if(Math.abs(delta)>65){const btn=main.querySelector(delta<0?".watch-controls button:last-child":".watch-controls button:first-child");if(btn?.dataset.destination)location.hash=btn.dataset.destination}},{passive:true});
  window.addEventListener("hashchange",()=>route());
  window.addEventListener("beforeinstallprompt", e=>{e.preventDefault();installEvent=e;document.querySelector("#installButton").hidden=false});
  window.addEventListener("appinstalled",()=>{installEvent=null;document.querySelector("#installButton").hidden=true});
  if("serviceWorker" in navigator && location.protocol!=="file:") window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
  route();
  const splash=document.querySelector("#splash");
  if(splash) {
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) splash.remove();
    else {
      const video=document.querySelector("#splashVideo"), sound=document.querySelector("#splashSound"), skip=document.querySelector("#splashSkip");
      if(!video || !sound || !skip){setTimeout(()=>splash.remove(),2600)}
      else {
        let timeout, closed=false;
        const close=()=>{if(closed)return;closed=true;clearTimeout(timeout);video.pause();splash.remove();};
        const arm=(ms=9500)=>{clearTimeout(timeout);timeout=setTimeout(close,ms)};
        video.muted=true;
        video.src=window.matchMedia("(orientation: portrait)").matches?"assets/intro-vertical.mp4":"assets/intro-landscape.mp4";
        video.addEventListener("playing",()=>{splash.classList.add("video-ready")});
        video.addEventListener("ended",close);
        video.addEventListener("error",()=>{sound.hidden=true;arm(2400)});
        skip.addEventListener("click",close);
        sound.addEventListener("click",()=>{
          if(video.muted){
            video.muted=false;
            video.currentTime=0;
            sound.textContent="Mute";
            sound.setAttribute("aria-pressed","true");
            arm(8500);
            video.play().catch(()=>{video.muted=true;sound.textContent="Sound on";sound.setAttribute("aria-pressed","false")});
          }else{
            video.muted=true;
            sound.textContent="Sound on";
            sound.setAttribute("aria-pressed","false");
          }
        });
        arm();
        // Muted autoplay is permitted on most browsers; sound starts only on a visitor's tap.
        video.play().catch(()=>{});
      }
    }
  }
})();
