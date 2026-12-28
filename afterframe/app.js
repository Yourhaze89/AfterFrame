(async () => {
  "use strict";
  const {series,channel,upcoming=[],appTrailer=null,episodeFeed="",syncExcludedVideoIds=[],publicUrl="https://watchafterframe.netlify.app/"}=window.AFTERFRAME;
  const $=q=>document.querySelector(q), main=$("#main"), searchDialog=$("#searchDialog"), search=$("#searchInput"), installDialog=$("#installDialog");
  const reduced=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
  const lookup=id=>series.find(s=>s.id===id);
  const valid=e=>/^[\w-]{11}$/.test(e?.youtubeId||"");
  const episodes=s=>(s?.episodes||[]).filter(valid);
  const extras=s=>(s?.extras||[]).filter(valid);
  const trailers=s=>(s?.trailers||[]).filter(valid).map(e=>({...e,isTrailer:true}));
  const allVideos=s=>[...episodes(s),...extras(s),...trailers(s)];
  const findVideo=(s,n)=>allVideos(s).find(e=>String(e.number)===String(n));
  const studio=s=>s.studio||"AFTERFRAME";
  const channelFor=s=>s.channel||channel;
  const count=s=>episodes(s).length?episodes(s).length+" episode"+(episodes(s).length===1?"":"s"):"Not available yet";
  const label=e=>e.isTrailer?"Trailer":e.isBonus?"Bonus video":"Episode "+e.number;
  const seriesLink=s=>"#series/"+s.id;
  const watchLink=(s,e)=>"#watch/"+s.id+"/"+e.number;
  const feedLink=(s,e)=>"#feed/"+s.id+"/"+e.number;
  const videoKey=(s,e)=>s.id+"/"+e.number;
  const sorted=items=>items.sort((a,b)=>String(b.e.publishedAt||"").localeCompare(String(a.e.publishedAt||"")));
  // The manual catalogue always wins over automatic imports.
  const manualEpisodes=new Map(series.map(s=>[s.id,[...(s.episodes||[])]]));
  const snapshotKey="af.public-episode-feed.v1";
  let latest=[],feedItems=[],trailerItems=[],releases=[],snapshotSignature="";
  function collections(){
    latest=sorted(series.flatMap(s=>episodes(s).map(e=>({s,e}))));
    feedItems=sorted(series.flatMap(s=>[...episodes(s),...extras(s)].map(e=>({s,e}))));
    trailerItems=series.flatMap(s=>trailers(s).map(e=>({s,e})));
    releases=upcoming.filter(u=>{
      const s=lookup(u.seriesId);return s&&(u.number==null||!episodes(s).some(e=>String(e.number)===String(u.number)));
    }).sort((a,b)=>(a.date||"9999-99-99").localeCompare(b.date||"9999-99-99"));
  }
  function mergeSnapshot(snapshot){
    if(snapshot?.schemaVersion!==1||!Array.isArray(snapshot.episodes)||snapshot.episodes.length>1500)return false;
    const signature=JSON.stringify(snapshot);
    if(signature===snapshotSignature)return false;
    const used=new Set(syncExcludedVideoIds);
    if(valid(appTrailer))used.add(appTrailer.youtubeId);
    for(const s of series){
      s.episodes=[...manualEpisodes.get(s.id)];
      for(const e of [...s.episodes,...extras(s),...trailers(s)])if(valid(e))used.add(e.youtubeId);
    }
    for(const e of snapshot.episodes){
      const s=lookup(e?.seriesId),date=Date.parse(e?.publishedAt||"");
      if(!s||!valid(e)||used.has(e.youtubeId)||!Number.isInteger(e.number)||e.number<1||e.number>999||typeof e.title!=="string"||!e.title.trim()||!Number.isFinite(date)||date>Date.now())continue;
      if(s.episodes.some(v=>String(v.number)===String(e.number)))continue;
      s.episodes.push({number:e.number,title:e.title.slice(0,220),synopsis:"Watch the episode from the official studio channel.",youtubeId:e.youtubeId,duration:"",publishedAt:new Date(date).toISOString()});
      used.add(e.youtubeId);
    }
    for(const s of series)s.episodes.sort((a,b)=>Number(a.number)-Number(b.number));
    snapshotSignature=signature;collections();return true;
  }
  async function loadSnapshot(){
    if(!episodeFeed||location.protocol==="file:")return null;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2500);
    try{
      const res=await fetch(episodeFeed,{cache:"no-cache",signal:controller.signal,credentials:"omit"});
      if(!res.ok)return null;const src=await res.text();if(src.length>512000)return null;
      const data=JSON.parse(src);
      if(data?.schemaVersion!==1||!Array.isArray(data.episodes)||data.episodes.length>1500)return null;
      write(snapshotKey,data);return data;
    }catch{return null}finally{clearTimeout(timer)}
  }
  collections();
  mergeSnapshot(read(snapshotKey,null));
  // Resolve deep links into newly released episodes on startup, using a short timeout.
  mergeSnapshot(await loadSnapshot());
  const groupNames=[...new Set(series.map(studio))];
  const dateFormat=new Intl.DateTimeFormat("en-CA",{month:"short",day:"numeric",year:"numeric",timeZone:"America/Toronto"});
  const dateText=value=>{if(!value)return "Date to be announced";const d=new Date(/^\d{4}-\d{2}-\d{2}$/.test(value)?value+"T17:00:00Z":value);return isNaN(d)?"Date to be announced":dateFormat.format(d)};
  // Calculate the local calendar date in Toronto, independent of the viewer's device zone.
  const easternKey=new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:"America/Toronto"});
  function dayKey(d=new Date()){
    const parts=Object.fromEntries(easternKey.formatToParts(d).map(p=>[p.type,p.value]));
    return parts.year+"-"+parts.month+"-"+parts.day;
  }
  function releaseStatus(u,now=new Date()){
    if(!u.date)return {text:"Date to be announced",kind:"tba"};
    const today=dayKey(now), tomorrow=new Date(today+"T12:00:00Z");
    tomorrow.setUTCDate(tomorrow.getUTCDate()+1);
    const nextDay=tomorrow.toISOString().slice(0,10);
    if(u.date===today)return {text:"Scheduled today",kind:"today"};
    if(u.date===nextDay)return {text:"Tomorrow",kind:"soon"};
    if(u.date<today)return {text:"Check YouTube for availability",kind:"pending"};
    return {text:"Upcoming",kind:"future"};
  }
  const imageFor=(s,e)=>s.id==="popularity-game"&&e.number===2?"assets/cast.webp":s.card;
  let saved=new Set(Array.isArray(read("af.saved.v1",[]))?read("af.saved.v1",[]):[]);
  let recent=read("af.recent.v1",[]);if(!Array.isArray(recent))recent=[];
  let progress=read("af.progress.v1",{});if(!progress||typeof progress!=="object"||Array.isArray(progress))progress={};
  let filter="All",lastRoute="",playing=false,toastTimeout,installEvent=null,installed=false,pendingPlay="";
  let tracking=null,apiPromise=null;
  let carouselIndex=0,carouselPaused=reduced(),carouselHover=false,carouselFocus=false,carouselTimer=null;
  let activeFeed=0,feedPlaying=-1,feedObserver=null,feedScrollHandler=null,feedViewport=null,feedScrollLock=0;

  function toast(message){const el=$("#toast");if(!el)return;el.textContent=message;el.classList.add("show");clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.remove("show"),2400)}
  function recentItems(){return recent.map(item=>{const s=lookup(item.id),e=findVideo(s,item.number);return s&&e?{s,e}:null}).filter(Boolean)}
  function remember(s,e){recent=[{id:s.id,number:e.number},...recent.filter(item=>item.id!==s.id||String(item.number)!==String(e.number))].slice(0,8);write("af.recent.v1",recent)}
  function durationLabel(seconds){const n=Math.max(0,Math.floor(Number(seconds)||0));return Math.floor(n/60)+":"+String(n%60).padStart(2,"0")}
  const recordFor=(s,e)=>progress[videoKey(s,e)];
  const resumeAt=(s,e)=>{const r=recordFor(s,e);return r&&!r.completed&&Number.isFinite(r.seconds)?Math.max(0,Math.floor(r.seconds)):0};
  const recentRelease=e=>{const age=Date.now()-Date.parse(e.publishedAt||"");return Number.isFinite(age)&&age>=0&&age<14*86400000};
  const nextEpisode=(s,e)=>{const group=episodes(s),i=group.findIndex(v=>String(v.number)===String(e.number));return !e.isBonus&&!e.isTrailer&&i>=0?group[i+1]:null};
  function continueItems(){
    const entries=series.flatMap(s=>allVideos(s).map(e=>({s,e,r:recordFor(s,e)}))).filter(x=>x.r).sort((a,b)=>b.r.updated-a.r.updated);
    const seen=new Set(),result=[];
    for(const {s,e,r} of entries){
      if(seen.has(s.id))continue;seen.add(s.id);
      if(!r.completed&&r.seconds>=1&&r.duration>0)result.push({s,e,r,next:false});
      else if(r.completed){const next=nextEpisode(s,e);if(next&&!recordFor(s,next)?.completed)result.push({s,e:next,r:recordFor(s,next),next:true})}
    }
    return result.slice(0,6);
  }
  function continueCard({s,e,r,next}){
    const percent=r&&!r.completed?Math.max(0,Math.min(100,Math.round(r.seconds/r.duration*100)||0)):0;
    const labelText=percent?durationLabel(r.seconds)+" / "+durationLabel(r.duration):"Ready to watch";
    return '<article class="continue-card"><a class="continue-link" href="'+watchLink(s,e)+'"><div class="continue-image"><img src="'+safe(imageFor(s,e))+'" alt="" loading="lazy"><span class="continue-tag">'+(next?"UP NEXT":"RESUME")+'</span><span class="continue-play" aria-hidden="true">▶</span><div class="watch-progress" role="progressbar" aria-label="Episode progress" aria-valuenow="'+percent+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+percent+'%"></span></div></div><div class="continue-copy"><div class="studio-label">'+safe(s.title)+' · '+safe(label(e))+'</div><h3>'+safe(e.title)+'</h3><p>'+safe(labelText)+'</p></div></a><button class="continue-remove" data-action="remove-progress" data-id="'+s.id+'" aria-label="Remove '+safe(s.title)+' from Continue Watching" title="Clear saved progress for this series">×</button></article>';
  }
  function continueShelf(){const items=continueItems();return items.length?section("Continue Watching",'<div class="continue-grid">'+items.map(continueCard).join("")+'</div>'):""}
  function shareButton(s,e){return '<button class="secondary share-button" data-action="share" data-id="'+s.id+'" '+(e?'data-number="'+safe(e.number)+'"':'')+'>↗ Share '+(e?"episode":"series")+'</button>'}
  async function share(s,e){
    const url=new URL(publicUrl);url.hash=e?watchLink(s,e).slice(1):seriesLink(s).slice(1);
    const title=s.title+(e?" — "+label(e):"")+" | AFTERFRAME";
    if(navigator.share){try{await navigator.share({title,url:url.href});return}catch(err){if(err?.name==="AbortError")return}}
    try{await navigator.clipboard.writeText(url.href);toast("Link copied")}catch{window.prompt("Copy this link to share",url.href)}
  }
  function saveButton(s,mini=false){
    const on=saved.has(s.id);
    if(mini)return '<button class="save-mini '+(on?'saved':'')+'" data-action="save" data-id="'+s.id+'" aria-label="'+(on?'Remove ':'Save ')+safe(s.title)+'" aria-pressed="'+on+'">'+(on?'✓':'+')+'</button>';
    return '<button class="secondary save-button" data-action="save" data-id="'+s.id+'" aria-pressed="'+on+'"><span class="plus">'+(on?'✓':'+')+'</span>'+(on?'In My List':'My List')+'</button>';
  }
  function playButton(s,text="Watch now"){const c=continueItems().find(x=>x.s===s),e=c?.e||episodes(s)[0];return e?'<a class="primary" href="'+watchLink(s,e)+'"><span class="play"></span>'+safe(c?(c.next?'Next episode':'Continue watching'):text)+'</a>':'<a class="secondary" href="'+seriesLink(s)+'">Series details →</a>'}
  const meta=s=>'<div class="meta"><span>'+safe(s.genre)+'</span><span class="dot"></span><span>Short-form drama</span><span class="dot"></span><span class="episode-count">'+count(s)+'</span></div>';
  function seriesCard(s){
    return '<article class="series-card"><a class="card-link" href="'+seriesLink(s)+'"><div class="card-art theme-'+safe(s.theme)+(s.id==="eighteenth-record"?" portrait-art":"")+'"><img src="'+safe(s.card)+'" alt="'+safe(s.title)+' artwork" loading="lazy"><span class="card-status '+(episodes(s).length?'live':'')+'">'+(episodes(s).some(recentRelease)?'NEW EPISODE':episodes(s).length?'WATCH NOW':'AWAITING RELEASE')+'</span><span class="card-play" aria-hidden="true">▶</span></div></a><div class="card-details"><a href="'+seriesLink(s)+'"><h3>'+safe(s.title)+'</h3><div class="studio-label">'+safe(studio(s))+' Original</div><p>'+safe(s.genre)+' · '+count(s)+'</p></a>'+saveButton(s,true)+'</div></article>';
  }
  function episodeTile(s,e){
    return '<a class="episode-tile" href="'+watchLink(s,e)+'"><div class="episode-thumb"><img src="'+safe(imageFor(s,e))+'" alt="" loading="lazy"><span class="play-circle"><span class="play"></span></span>'+(recentRelease(e)&&!e.isTrailer?'<span class="new-episode-badge">NEW</span>':'')+'</div><div class="episode-info"><div class="episode-label">'+safe(s.title)+' · '+(e.isTrailer?'TRAILER':e.isBonus?'BONUS':'EP '+e.number)+'</div><h3>'+safe(e.title)+'</h3><p>'+(e.duration?safe(e.duration)+' · ':"")+safe(studio(s))+'</p></div></a>';
  }
  function episodeRow(s,e,current=false){
    return '<a class="episode-row '+(current?'current':'')+'" href="'+watchLink(s,e)+'" '+(current?'aria-current="page"':'')+'><img src="'+safe(imageFor(s,e))+'" alt=""><div><small>'+safe(label(e).toUpperCase())+'</small><h3>'+safe(e.title)+'</h3><p>'+safe(e.synopsis)+'</p></div><div class="episode-end">'+safe(e.duration)+(recordFor(s,e)?.completed?' <span class="watched-check" title="Watched">✓</span>':'<span class="play"></span>')+'</div></a>';
  }
  function section(head,body,link="",linkText=""){return '<section class="shelf"><div class="section-head"><h2>'+safe(head)+'</h2>'+(link?'<a href="'+link+'">'+safe(linkText)+'</a>':'')+'</div>'+body+'</section>'}
  function carouselSlide(){
    const s=series[carouselIndex],e=episodes(s)[0];
    return '<div class="hero carousel-hero theme-'+safe(s.theme)+' '+(s.id==="eighteenth-record"?"portrait-feature":"")+'"><div class="hero-art" style="background-image:url(\''+safe(s.hero)+'\')"></div><div class="hero-content"><div class="eyebrow">'+safe(studio(s))+' Original</div><h1>'+safe(s.title)+'</h1>'+meta(s)+'<p>'+safe(s.description)+'</p><div class="buttons">'+playButton(s)+saveButton(s)+(e?'<a class="secondary" href="'+seriesLink(s)+'">Series details</a>':'')+'</div></div><div class="hero-edge" aria-hidden="true"></div></div>';
  }
  function carousel(){
    return '<section class="featured-carousel" id="featuredCarousel" aria-label="Featured series" aria-roledescription="carousel"><div id="heroSlide" aria-live="off">'+carouselSlide()+'</div><div class="carousel-controls"><div class="carousel-caption"><span class="live-dot"></span> Featured series <span id="slidePosition">'+(carouselIndex+1)+' / '+series.length+'</span></div><div class="carousel-dots" aria-label="Choose featured series">'+series.map((s,i)=>'<button class="carousel-dot '+(i===carouselIndex?'active':'')+'" data-action="carousel-select" data-index="'+i+'" aria-label="Show '+safe(s.title)+'" aria-pressed="'+(i===carouselIndex)+'"></button>').join("")+'</div><div class="carousel-buttons"><button class="round-button" data-action="carousel-prev" aria-label="Previous featured series">‹</button><button id="carouselPause" class="round-button" data-action="carousel-pause" aria-label="'+(carouselPaused?'Play':'Pause')+' carousel">'+(carouselPaused?'▶':'Ⅱ')+'</button><button class="round-button" data-action="carousel-next" aria-label="Next featured series">›</button></div></div></section>';
  }
  function updateCarousel(index){
    carouselIndex=(index+series.length)%series.length;
    const slide=$("#heroSlide");if(!slide)return;
    slide.innerHTML=carouselSlide();
    const pos=$("#slidePosition");if(pos)pos.textContent=(carouselIndex+1)+" / "+series.length;
    document.querySelectorAll(".carousel-dot").forEach((b,i)=>{b.classList.toggle("active",i===carouselIndex);b.setAttribute("aria-pressed",String(i===carouselIndex))});
  }
  function startCarousel(){
    const el=$("#featuredCarousel");if(!el)return;
    carouselHover=false;carouselFocus=false;
    el.addEventListener("mouseenter",()=>carouselHover=true);
    el.addEventListener("mouseleave",()=>carouselHover=false);
    el.addEventListener("focusin",()=>carouselFocus=true);
    el.addEventListener("focusout",e=>{if(!el.contains(e.relatedTarget))carouselFocus=false});
    if(typeof setInterval==="function")carouselTimer=setInterval(()=>{
      const rect=el.getBoundingClientRect?.();const visible=!rect||(rect.bottom>0&&rect.top<window.innerHeight);
      if(visible&&!carouselPaused&&!carouselHover&&!carouselFocus&&!document.hidden&&!$("#splash")&&!searchDialog?.open&&!installDialog?.open)updateCarousel(carouselIndex+1);
    },8000);
  }
  function studioShelf(name){
    const items=series.filter(s=>studio(s)===name);
    const more=name==="AFTERFRAME"?"#studio/afterframe":"#studio/plot-twist-studios";
    if(items.length===1){const s=items[0];return section(name==="AFTERFRAME"?"AFTERFRAME Originals":name,
      '<article class="partner-feature"><a class="partner-art" href="'+seriesLink(s)+'"><img src="'+safe(s.hero)+'" alt="'+safe(s.title)+' artwork" loading="lazy"></a><div class="partner-copy"><div class="eyebrow">'+safe(name)+' Original</div><h3><a href="'+seriesLink(s)+'">'+safe(s.title)+'</a></h3><p>'+safe(s.description)+'</p><div class="meta">'+count(s)+'<span class="dot"></span>'+safe(s.genre)+'</div><div class="buttons">'+playButton(s)+'<a class="secondary" href="'+seriesLink(s)+'">All episodes →</a></div></div></article>',
      more,"View collection →");}
    return section(name==="AFTERFRAME"?"AFTERFRAME Originals":name,'<div class="series-grid studio-grid">'+items.map(seriesCard).join("")+'</div>',more,"View collection →");
  }
  function scheduleCard(u){
    const s=lookup(u.seriesId);
    const status=releaseStatus(u),today=status.kind==="today",pending=status.kind==="pending";
    return '<a class="release-card '+(today?'release-card-today':'')+'" href="'+seriesLink(s)+'"><img src="'+safe(s.card)+'" alt="" loading="lazy"><div><div class="studio-label">'+safe(studio(s))+' Original</div><h3>'+safe(s.title)+'</h3><p>'+safe(u.title)+'</p><div class="release-badges"><span class="release-date">'+safe(dateText(u.date))+'</span>'+(u.date?'<span class="release-status '+status.kind+'" data-release-date="'+safe(u.date)+'">'+safe(status.text)+'</span>':'')+'</div>'+((today||pending)?'<span class="release-availability">Episode link pending · check studio channel</span>':'')+'</div><span class="release-arrow" aria-hidden="true">›</span></a>';
  }
  function home(){
    let rec=recentItems().filter(({s,e})=>!recordFor(s,e));
    return carousel()+'<div class="content home-content">'+continueShelf()+
      (rec.length?section("Recently opened",'<div class="episodes-grid">'+rec.slice(0,2).map(({s,e})=>episodeTile(s,e)).join("")+'</div>'):'')+
      section("Latest episodes",'<div class="episodes-grid">'+latest.slice(0,4).map(({s,e})=>episodeTile(s,e)).join("")+'</div>',"#feed","Open drama feed →")+
      section("Featured now",'<div class="series-grid studio-grid">'+series.filter(s=>episodes(s).length).map(seriesCard).join("")+'</div>')+
      (trailerItems.length?section("Trailers",'<div class="episodes-grid">'+trailerItems.map(({s,e})=>episodeTile(s,e)).join("")+'</div>'):"")+
      (valid(appTrailer)?section("Discover AFTERFRAME",'<div class="feedback-panel"><h2>Official launch trailer</h2><p>Meet the shows and discover the streaming experience.</p><a class="primary" href="https://www.youtube.com/watch?v='+safe(appTrailer.youtubeId)+'" target="_blank" rel="noopener noreferrer">▶ Watch app trailer ↗</a></div>'):"")+
      groupNames.map(studioShelf).join("")+
      section("Coming soon",'<div class="release-grid">'+releases.slice(0,3).map(scheduleCard).join("")+'</div>',"#schedule","Full schedule →")+'</div>';
  }
  function explore(studioFilter=null){
    const filters=["All","Available now","Teen drama","Family drama","Mystery",...groupNames];
    const chosen=studioFilter||filter;
    const list=series.filter(s=>chosen==="All"||(chosen==="Available now"?episodes(s).length:s.genre.includes(chosen)||studio(s)===chosen));
    return '<div class="content"><div class="page-intro"><h1>'+safe(studioFilter?(studioFilter==="AFTERFRAME"?"AFTERFRAME Originals":studioFilter):"Explore series")+'</h1><p>Browse short-form drama from both studios.</p></div><div class="filters" aria-label="Filter series">'+filters.map(f=>'<button class="filter '+(f===chosen?'active':'')+'" aria-pressed="'+(f===chosen)+'" data-action="filter" data-filter="'+safe(f)+'">'+safe(f)+'</button>').join("")+'</div><div class="series-grid">'+list.map(seriesCard).join("")+'</div></div>';
  }
  function myList(){
    const list=series.filter(s=>saved.has(s.id));
    return '<div class="content"><div class="page-intro"><h1>My List</h1><p>Saved shows and playback progress on this device.</p></div>'+continueShelf()+(list.length?'<div class="series-grid">'+list.map(seriesCard).join("")+'</div>':'<div class="empty"><h3>Your watchlist is empty</h3><p>Save a series to come back to it later.</p><a class="primary" href="#series">Explore series</a></div>')+((Object.keys(progress).length||recent.length)?'<div class="history-actions"><button class="secondary" data-action="clear-history">Clear watch history</button><p>Only playback history is removed; your saved series remain.</p></div>':'')+'</div>';
  }
  function details(s){
    const ep=episodes(s),bonus=extras(s),preview=trailers(s),body=ep.length?'<div class="episode-list">'+ep.map(e=>episodeRow(s,e)).join("")+'</div>':'<div class="empty"><h3>No public episodes available here</h3><p>Check the official studio channel for releases.</p><a class="secondary" href="'+safe(channelFor(s))+'" target="_blank" rel="noopener noreferrer">Visit YouTube ↗</a></div>';
    return '<section class="series-head"><div class="hero-art '+(s.id==="eighteenth-record"?"portrait-art-bg":"")+'" style="background-image:url(\''+safe(s.hero)+'\')"></div><div class="hero-content"><a class="back" href="#series">← All series</a><div class="eyebrow">'+safe(studio(s))+' Original</div><h1>'+safe(s.title)+'</h1>'+meta(s)+'<p>'+safe(s.description)+'</p><div class="buttons">'+(ep.length?playButton(s,"Watch episode 1"):'')+saveButton(s)+shareButton(s)+'<a class="secondary" href="'+safe(channelFor(s))+'" target="_blank" rel="noopener noreferrer">'+safe(studio(s))+' ↗</a></div></div></section><div class="content">'+section("Episodes",body)+(preview.length?section("Official trailers",'<div class="episode-list">'+preview.map(e=>episodeRow(s,e)).join("")+'</div>'):'')+(bonus.length?section("Bonus videos",'<div class="episode-list">'+bonus.map(e=>episodeRow(s,e)).join("")+'</div>'):'')+'</div>';
  }
  function iframe(s,e){
    const start=resumeAt(s,e),origin=location.origin&&location.origin!=="null"?"&origin="+encodeURIComponent(location.origin):"";
    return '<iframe id="activeYouTube" src="https://www.youtube-nocookie.com/embed/'+e.youtubeId+'?autoplay=1&playsinline=1&rel=0&enablejsapi=1'+origin+(start?'&start='+start:'')+'" title="'+safe(s.title+" — "+label(e))+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>'
  }
  function apiReady(){
    if(window.YT?.Player)return Promise.resolve(window.YT);
    if(apiPromise)return apiPromise;
    apiPromise=new Promise((resolve,reject)=>{
      const old=window.onYouTubeIframeAPIReady;let timeout,script;
      const fail=()=>{clearTimeout(timeout);if(script)script.remove();window.onYouTubeIframeAPIReady=old;apiPromise=null;reject(new Error("YouTube controls unavailable"))};
      window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);window.onYouTubeIframeAPIReady=old;try{old?.()}catch{}resolve(window.YT)};
      script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.async=true;script.onerror=fail;timeout=setTimeout(fail,12000);document.head.appendChild(script);
    });
    return apiPromise;
  }
  function capture(session,ended=false){
    if(!session?.player||(!session.started&&!ended))return;
    try{
      const player=session.player,videoId=player.getVideoData?.()?.video_id;
      if(videoId&&videoId!==session.e.youtubeId)return;
      const duration=Number(player.getDuration()),seconds=ended?duration:Number(player.getCurrentTime());
      if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(seconds)||seconds<0||(!ended&&seconds<1))return;
      // Ignore transient zero-time readings while the resumed player seeks.
      const result={seconds:Math.min(duration,seconds),duration,completed:ended,updated:Date.now()};
      progress[videoKey(session.s,session.e)]=result;write("af.progress.v1",progress);
      const status=$("#playbackStatus"),bar=$("#currentProgress");
      if(status&&session.kind==="watch")status.textContent=ended?"Episode watched":"Progress saved on this device · "+durationLabel(result.seconds)+" / "+durationLabel(duration);
      if(bar&&session.kind==="watch"){bar.style.width=Math.min(100,result.seconds/duration*100)+"%";}
      if(ended&&session.kind==="watch"){
        const panel=$("#nextPanel"),text=$("#nextState");if(panel)panel.classList.add("finished");if(text)text.textContent=nextEpisode(session.s,session.e)?"Episode complete · Up next":"Episode complete";
      }
    }catch{}
  }
  function stopTracking(){
    const t=tracking;if(!t)return;tracking=null;
    if(t.timer)clearInterval(t.timer);if(!t.ended)capture(t);
    try{t.player?.destroy()}catch{}
  }
  function trackPlayer(s,e,kind){
    stopTracking();const element=$("#activeYouTube");if(!element)return;
    const session={s,e,kind,player:null,started:false,ended:false,timer:null};tracking=session;
    // The HTML embed still plays even when API access is blocked or the preview is offline.
    if(!window.YT?.Player&&!document.createElement)return;
    apiReady().then(YT=>{
      if(tracking!==session)return;
      session.player=new YT.Player(element,{events:{
        onReady(ev){if(tracking!==session)return;session.player=ev.target;try{const state=ev.target.getPlayerState();if(state===1||state===2){session.started=true;capture(session)}else if(state===0){session.ended=true;capture(session,true)}}catch{}session.timer=setInterval(()=>{if(tracking===session&&!session.ended&&session.started){try{if(session.player.getPlayerState()===1)capture(session)}catch{}}},2000)},
        onStateChange(ev){if(tracking!==session)return;session.player=ev.target;
          if(ev.data===1){session.started=true;session.ended=false}
          if(ev.data===2&&!session.ended)capture(session);
          if(ev.data===0){session.ended=true;capture(session,true)}
        },
        onError(){if(tracking!==session)return;const status=$("#playbackStatus");if(status)status.textContent="Player unavailable. Use the YouTube link below."}
      }});
    }).catch(()=>{if(tracking===session){const status=$("#playbackStatus");if(status)status.textContent="Playback position unavailable; you can still watch this video."}});
  }
  function upNext(s,e){
    const next=nextEpisode(s,e);return '<div class="next-panel" id="nextPanel"><div><strong id="nextState">'+(next?"Up next":"Latest available episode")+'</strong><p>'+(next?safe(label(next)+" · "+next.title):"Check the release schedule for more.")+'</p></div>'+(next?'<button class="primary" data-action="next-episode" data-destination="'+watchLink(s,next)+'"><span class="play"></span>Play next</button>':'<a class="secondary" href="#schedule">Release schedule</a>')+'</div>';
  }
  function watch(s,e){
    const group=e.isTrailer?trailers(s):e.isBonus?extras(s):episodes(s),i=group.findIndex(v=>String(v.number)===String(e.number)),prev=group[i-1],next=group[i+1];
    const r=recordFor(s,e),percent=r?Math.min(100,Math.max(0,r.seconds/r.duration*100||0)):0;
    const player=playing?iframe(s,e):'<div class="video-placeholder" style="--poster:url(\''+safe(s.poster)+'\')"><button class="primary" data-action="play-video"><span class="play"></span>Play '+safe(label(e).toLowerCase())+'</button>'+(resumeAt(s,e)?'<span class="resume-hint">Resume at '+durationLabel(resumeAt(s,e))+'</span>':'')+'</div>';
    return '<div class="content watch-page"><a class="back" href="'+seriesLink(s)+'">← '+safe(s.title)+'</a><div class="watch-layout"><div><div class="video-area" id="videoArea"><div class="video-frame">'+player+'</div></div><div class="watch-controls"><button class="secondary" data-action="episode" '+(prev?'data-destination="'+watchLink(s,prev)+'"':'disabled')+'>↑ Previous</button><button class="secondary" data-action="next-episode" '+(next?'data-destination="'+watchLink(s,next)+'"':'disabled')+'>Next '+(e.isBonus?'video':'episode')+' ↓</button></div><div class="current-progress-track"><span id="currentProgress" style="width:'+percent+'%"></span></div><p class="playback-status" id="playbackStatus">'+(r?.completed?'Watched':resumeAt(s,e)?'Saved position · '+durationLabel(resumeAt(s,e)):'Progress is saved on this device during playback.')+'</p>'+(!e.isBonus&&!e.isTrailer?upNext(s,e):'')+'<p class="privacy-note">Videos are hosted by YouTube. Press Play to load the embedded player. If playback is unavailable, open the video on YouTube.</p></div><div class="watch-info"><div class="eyebrow">'+safe(studio(s))+' · '+safe(s.title)+' · '+safe(label(e))+'</div><h1>'+safe(e.title)+'</h1><div class="meta">'+(e.duration?safe(e.duration)+'<span class="dot"></span>':"")+safe(s.genre)+'</div><p>'+safe(e.synopsis)+'</p><div class="buttons">'+saveButton(s)+shareButton(s,e)+'<a class="secondary" href="'+(e.isTrailer?seriesLink(s):feedLink(s,e))+'">'+(e.isTrailer?'Series details':'Open feed →')+'</a></div><a class="youtube-link" href="https://www.youtube.com/watch?v='+e.youtubeId+'" target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a><h2>All episodes</h2><div class="episode-list">'+episodes(s).map(ep=>episodeRow(s,ep,ep===e)).join("")+'</div>'+(extras(s).length?'<h2>Bonus videos</h2><div class="episode-list">'+extras(s).map(ep=>episodeRow(s,ep,ep===e)).join("")+'</div>':'')+'</div></div></div>';
  }
  function feedPlaceholder(s,e,i){return '<div class="feed-poster" style="--poster:url(\''+safe(s.poster)+'\')"><button class="feed-play" data-action="feed-play" data-index="'+i+'" aria-label="Play '+safe(s.title)+' '+safe(label(e))+'"><span class="play"></span></button></div>'}
  function feedCard(item,i){const{s,e}=item;return '<article class="feed-card" data-feed-index="'+i+'" aria-label="'+safe(s.title+" "+label(e))+'"><div class="feed-card-stage"><div class="feed-screen" id="feedScreen'+i+'">'+feedPlaceholder(s,e,i)+'</div></div><div class="feed-card-caption"><div><div class="studio-label">'+safe(studio(s))+' · '+safe(label(e))+'</div><h2>'+safe(s.title)+'</h2><p>'+safe(e.title)+'</p></div>'+saveButton(s,true)+'</div></article>'}
  function feedQueueItem(item,i){const{s,e}=item;return '<button class="feed-queue-item '+(i===activeFeed?'active':'')+'" aria-current="'+(i===activeFeed?'true':'false')+'" data-action="feed-jump" data-index="'+i+'"><img src="'+safe(imageFor(s,e))+'" alt=""><span><small>'+safe(s.title)+' · '+safe(label(e))+'</small><strong>'+safe(e.title)+'</strong></span><span class="queue-time">'+safe(e.duration)+'</span></button>'}
  function feedInfo(i){const item=feedItems[i];if(!item)return "";const{s,e}=item;return '<div class="studio-label">'+safe(studio(s))+' Original</div><h2>'+safe(s.title)+'</h2><h3>'+safe(label(e))+' · '+safe(e.title)+'</h3><p>'+safe(e.synopsis)+'</p><div class="buttons">'+shareButton(s,e)+'<a class="secondary" href="'+seriesLink(s)+'">Series details</a><a class="secondary" href="https://www.youtube.com/watch?v='+e.youtubeId+'" target="_blank" rel="noopener noreferrer">YouTube ↗</a></div>'}
  function feed(){
    if(!feedItems.length)return '<div class="content"><div class="page-intro"><h1>Drama feed</h1></div><div class="empty">No public videos yet.</div></div>';
    return '<div class="content feed-page"><div class="page-intro feed-intro"><div><h1>Drama feed</h1><p>Swipe between videos or use the arrow controls.</p></div><div class="feed-count"><span class="live-dot"></span><span id="feedCount">'+(activeFeed+1)+' / '+feedItems.length+'</span></div></div><div class="feed-layout"><div class="feed-main"><div class="feed-nav-controls"><button class="round-button" data-action="feed-up" aria-label="Previous video" '+(activeFeed===0?'disabled':'')+'>↑</button><span>Videos</span><button class="round-button" data-action="feed-down" aria-label="Next video" '+(activeFeed===feedItems.length-1?'disabled':'')+'>↓</button></div><div id="feedViewport" class="feed-viewport" tabindex="0" aria-label="Scrollable vertical videos">'+feedItems.map(feedCard).join("")+'</div><p class="privacy-note">Tap Play to load each YouTube video. Use the arrow buttons if the player captures swipe gestures.</p></div><aside class="feed-sidebar"><div id="feedInfo" class="feed-info-panel">'+feedInfo(activeFeed)+'</div><h2>All videos</h2><div class="feed-queue">'+feedItems.map(feedQueueItem).join("")+'</div></aside></div></div>';
  }
  function stopFeedPlayer(){
    if(feedPlaying<0)return;
    stopTracking();const item=feedItems[feedPlaying],screen=$("#feedScreen"+feedPlaying);
    if(screen&&item)screen.innerHTML=feedPlaceholder(item.s,item.e,feedPlaying);
    feedPlaying=-1;
  }
  function setFeedActive(i){
    i=Math.min(feedItems.length-1,Math.max(0,i));if(i<0)return;
    if(i!==activeFeed){stopFeedPlayer();activeFeed=i}
    const countEl=$("#feedCount");if(countEl)countEl.textContent=(i+1)+" / "+feedItems.length;
    const info=$("#feedInfo");if(info)info.innerHTML=feedInfo(i);
    document.querySelectorAll(".feed-queue-item").forEach((b,n)=>{b.classList.toggle("active",n===i);b.setAttribute("aria-current",n===i?"true":"false")});
    const up=$('[data-action="feed-up"]'),down=$('[data-action="feed-down"]');if(up)up.disabled=i===0;if(down)down.disabled=i===feedItems.length-1;
  }
  function jumpFeed(i,instant=false){
    if(!feedViewport||!feedItems.length)return;
    i=Math.min(feedItems.length-1,Math.max(0,i));
    feedScrollLock=Date.now()+350;
    setFeedActive(i);feedViewport.scrollTo({top:i*feedViewport.clientHeight,behavior:instant||reduced()?"instant":"smooth"});
  }
  function initFeed(){
    feedViewport=$("#feedViewport");if(!feedViewport)return;
    const viewport=feedViewport;
    jumpFeed(activeFeed,true);
    feedScrollHandler=()=>{if(Date.now()<feedScrollLock)return;const i=Math.round(viewport.scrollTop/Math.max(1,viewport.clientHeight));if(i!==activeFeed)setFeedActive(i)};
    viewport.addEventListener("scroll",feedScrollHandler,{passive:true});
    if(typeof IntersectionObserver==="function"){
      feedObserver=new IntersectionObserver(entries=>{
        if(Date.now()<feedScrollLock)return;
        const visible=entries.find(x=>x.isIntersecting&&x.intersectionRatio>=.65);
        if(visible)setFeedActive(Number(visible.target.dataset.feedIndex));
      },{root:viewport,threshold:.65});
      viewport.querySelectorAll(".feed-card").forEach(el=>feedObserver.observe(el));
    }
  }
  function schedule(){
    return '<div class="content"><div class="page-intro"><h1>Release schedule</h1><p>Dates follow official YouTube releases in Eastern time. Marked public episodes are synced when available.</p></div>'+section("Coming soon",'<div class="release-grid">'+releases.map(scheduleCard).join("")+'</div>')+
      section("Recently released",'<div class="release-history">'+feedItems.map(({s,e})=>'<a class="history-row" href="'+watchLink(s,e)+'"><div class="history-date">'+safe(dateText(e.publishedAt))+'</div><img src="'+safe(imageFor(s,e))+'" alt=""><div><span class="studio-label">'+safe(studio(s))+' · '+safe(label(e))+'</span><h3>'+safe(s.title)+'</h3><p>'+safe(e.title)+'</p></div><span class="history-watch">Watch ▶</span></a>').join("")+'</div>')+'</div>';
  }
  function feedback(){
    return '<div class="content"><div class="page-intro"><h1>Feedback & support</h1><p>Help shape AFTERFRAME. Tell us what you would like to see next.</p></div><div class="feedback-panel"><h2>Share an idea or report a playback issue</h2><p>Visit the official studio’s YouTube channel and leave a comment on an episode. Comments may be public, so please do not include personal information.</p><div class="buttons"><a class="primary" href="'+safe(channel)+'" target="_blank" rel="noopener noreferrer">AFTERFRAME on YouTube ↗</a>'+groupNames.filter(n=>n!=="AFTERFRAME").map(n=>'<a class="secondary" href="'+safe(channelFor(series.find(s=>studio(s)===n)))+'" target="_blank" rel="noopener noreferrer">'+safe(n)+' ↗</a>').join("")+'</div><h2>Your privacy</h2><p>Saved series and playback progress are stored in your browser on this device. They are not synced across browsers or website addresses. Videos are provided by YouTube, and YouTube may process data when its player loads. If playback does not work, open the episode directly on YouTube.</p><a class="secondary" href="#my-list">Manage your watch history →</a></div></div>';
  }
  function cleanupRoute(){
    stopTracking();
    if(carouselTimer!==null){clearInterval(carouselTimer);carouselTimer=null}
    if(feedObserver){feedObserver.disconnect();feedObserver=null}
    if(feedViewport&&feedScrollHandler)feedViewport.removeEventListener("scroll",feedScrollHandler);
    feedScrollHandler=null;feedViewport=null;feedPlaying=-1;feedScrollLock=0;
  }
  function route(preserve=false){
    const hash=location.hash.slice(1)||"home",[page,id,num]=hash.split("/"),s=lookup(id),e=findVideo(s,num),changed=hash!==lastRoute;
    if(changed){playing=pendingPlay==="#"+hash;pendingPlay="";if(playing&&s&&e)remember(s,e)}
    cleanupRoute();let body="",nav=page;
    switch(page){
      case "series":body=s?details(s):explore();break;
      case "studio":body=explore(id==="plot-twist-studios"?"Plot Twist Studios":"AFTERFRAME");nav="series";break;
      case "my-list":body=myList();break;
      case "watch":body=s&&e?watch(s,e):home();nav=s&&e?"series":"home";break;
      case "feed":{const match=feedItems.findIndex(item=>videoKey(item.s,item.e)===id+"/"+num);activeFeed=match>=0?match:0;body=feed();break;}
      case "schedule":body=schedule();break;
      case "feedback":body=feedback();break;
      default:body=home();nav="home";
    }
    main.innerHTML='<div class="route-enter">'+body+'</div>';
    document.querySelectorAll("[data-nav]").forEach(a=>{const on=a.dataset.nav===nav;a.classList.toggle("active",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
    document.title=(s?s.title+" | ":nav==="feed"?"Drama Feed | ":nav==="schedule"?"Release Schedule | ":"")+"AFTERFRAME";
    if(!preserve&&changed)window.scrollTo({top:0,behavior:"instant"});
    lastRoute=hash;
    if(searchDialog?.open)searchDialog.close();
    if(nav==="home")startCarousel();if(nav==="feed")initFeed();if(page==="watch"&&s&&e&&playing)trackPlayer(s,e,"watch");
  }
  function showSearch(){if(!searchDialog.open)searchDialog.showModal();search.value="";renderSearch();search.focus()}
  function renderSearch(){
    const q=search.value.trim().toLowerCase(),matched=series.filter(s=>[s.title,s.genre,s.description,studio(s)].join(" ").toLowerCase().includes(q));
    $("#searchResults").innerHTML=matched.map(s=>'<a class="search-result" data-search-link href="'+seriesLink(s)+'"><img src="'+safe(s.card)+'" alt=""><div><h3>'+safe(s.title)+'</h3><p>'+safe(studio(s))+' · '+safe(count(s))+'</p></div></a>').join("")||'<p class="search-empty">No matching series.</p>';
  }
  function updateInstall(){
    document.querySelectorAll(".install-cta .install-label").forEach(el=>el.textContent=installed?"Installed":"Install app");
    const footer=$("#installButton");if(footer)footer.textContent=installed?"App installed":"Install app";
  }
  function showInstallHelp(){
    if(!installDialog)return;
    const box=$("#installInstructions");if(!box)return;
    if(installed||window.matchMedia("(display-mode: standalone)").matches||navigator.standalone)box.innerHTML='<p>AFTERFRAME is already installed on this device.</p>';
    else if(location.protocol==="file:")box.innerHTML='<p>You are viewing the offline HTML preview. Open the published HTTPS website to install the app.</p>';
    else box.innerHTML='<div class="install-steps"><h3>On iPhone or iPad</h3><p>Open in Safari, tap Share, then choose Add to Home Screen.</p><h3>On Android</h3><p>Open the browser menu and choose Install app or Add to Home screen.</p><h3>On desktop</h3><p>Look for the install icon in the address bar, or use the browser’s Apps or Install menu.</p><p class="privacy-note">Menu wording varies by browser. Video playback requires an internet connection.</p></div>';
    if(!installDialog.open)installDialog.showModal();
  }
  function install(){
    if(!installEvent||installed){showInstallHelp();return}
    const promptEvent=installEvent;installEvent=null;
    try{Promise.resolve(promptEvent.prompt()).then(()=>promptEvent.userChoice).then(result=>{if(result?.outcome==="accepted"){installed=true;updateInstall();toast("AFTERFRAME installed")}else toast("Installation dismissed")}).catch(showInstallHelp)}catch{showInstallHelp()}
  }
  function toggleSave(id){
    const s=lookup(id);if(!s)return;const add=!saved.has(id);add?saved.add(id):saved.delete(id);write("af.saved.v1",[...saved]);
    if(location.hash==="#my-list")route(true);
    else document.querySelectorAll('[data-action="save"]').forEach(b=>{
      if(b.dataset.id!==id)return;
      b.setAttribute("aria-pressed",String(add));
      if(b.classList.contains("save-mini")){b.classList.toggle("saved",add);b.textContent=add?"✓":"+";b.setAttribute("aria-label",(add?"Remove ":"Save ")+s.title)}
      else b.innerHTML='<span class="plus">'+(add?"✓":"+")+'</span>'+(add?"In My List":"My List");
    });
    toast(add?"Added to My List":"Removed from My List");
  }
  document.addEventListener("click",ev=>{
    if(ev.target.closest("[data-search-link]"))searchDialog.close();
    const el=ev.target.closest("[data-action]");if(!el||el.disabled)return;
    const a=el.dataset.action;
    if(a==="search")showSearch();
    else if(a==="close-search")searchDialog.close();
    else if(a==="close-install")installDialog.close();
    else if(a==="install")install();
    else if(a==="filter"){filter=el.dataset.filter;if(location.hash.startsWith("#studio/"))location.hash="#series";else route(true)}
    else if(a==="save")toggleSave(el.dataset.id);
    else if(a==="share"){const s=lookup(el.dataset.id);if(s)share(s,findVideo(s,el.dataset.number))}
    else if(a==="remove-progress"){const id=el.dataset.id;Object.keys(progress).filter(k=>k.startsWith(id+"/")).forEach(k=>delete progress[k]);recent=recent.filter(r=>r.id!==id);write("af.progress.v1",progress);write("af.recent.v1",recent);route(true);toast("Removed from Continue Watching")}
    else if(a==="next-episode"&&el.dataset.destination){pendingPlay=el.dataset.destination;location.hash=el.dataset.destination}
    else if(a==="clear-history"&&window.confirm("Clear all saved playback progress and recently opened episodes on this device?")){progress={};recent=[];write("af.progress.v1",progress);write("af.recent.v1",recent);route(true);toast("Watch history cleared")}
    else if(a==="carousel-select")updateCarousel(Number(el.dataset.index));
    else if(a==="carousel-prev")updateCarousel(carouselIndex-1);
    else if(a==="carousel-next")updateCarousel(carouselIndex+1);
    else if(a==="carousel-pause"){carouselPaused=!carouselPaused;el.textContent=carouselPaused?"▶":"Ⅱ";el.setAttribute("aria-label",(carouselPaused?"Play":"Pause")+" carousel")}
    else if(a==="play-video"){
      const [,id,num]=location.hash.slice(1).split("/"),s=lookup(id),e=findVideo(s,num);if(!s||!e)return;remember(s,e);playing=true;route(true);
    }else if(a==="episode"&&el.dataset.destination)location.hash=el.dataset.destination;
    else if(a==="feed-up")jumpFeed(activeFeed-1);
    else if(a==="feed-down")jumpFeed(activeFeed+1);
    else if(a==="feed-jump")jumpFeed(Number(el.dataset.index));
    else if(a==="feed-play"){
      const i=Number(el.dataset.index),item=feedItems[i],screen=$("#feedScreen"+i);if(!item||!screen)return;
      stopFeedPlayer();setFeedActive(i);remember(item.s,item.e);screen.innerHTML=iframe(item.s,item.e);feedPlaying=i;trackPlayer(item.s,item.e,"feed");
    }
  });
  search.addEventListener("input",renderSearch);
  searchDialog.addEventListener("click",e=>{if(e.target===searchDialog)searchDialog.close()});
  if(installDialog)installDialog.addEventListener("click",e=>{if(e.target===installDialog)installDialog.close()});
  let touchStart=null;
  main.addEventListener("touchstart",e=>{touchStart=e.target.closest(".watch-controls")&&e.touches.length===1?e.touches[0].clientY:null},{passive:true});
  main.addEventListener("touchend",e=>{if(touchStart===null)return;const delta=e.changedTouches[0].clientY-touchStart;touchStart=null;if(Math.abs(delta)>65){const btn=main.querySelector(delta<0?".watch-controls button:last-child":".watch-controls button:first-child");if(btn?.dataset.destination)location.hash=btn.dataset.destination}},{passive:true});
  document.addEventListener("keydown",e=>{if(!feedViewport||searchDialog.open||installDialog?.open||e.target?.matches?.("input,textarea,button,a,iframe"))return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();jumpFeed(activeFeed+(e.key==="ArrowDown"?1:-1))}});
  let renderedDate=dayKey();
  function refreshReleaseDay(){
    const today=dayKey();if(today===renderedDate)return;renderedDate=today;
    if(!location.hash||location.hash==="#home"||location.hash==="#schedule")route(true);
  }
  setInterval(refreshReleaseDay,60000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshReleaseDay()});
  let syncInProgress=false;
  const safeSyncRoute=()=>!location.hash||["#home","#schedule","#series","#my-list"].includes(location.hash)||location.hash.startsWith("#series/")||location.hash.startsWith("#studio/");
  async function refreshPublicEpisodes(){
    if(syncInProgress||document.hidden||searchDialog?.open||installDialog?.open||!safeSyncRoute())return;
    syncInProgress=true;
    try{
      const remote=await loadSnapshot();
      if(safeSyncRoute()&&mergeSnapshot(remote))route(true);
    }finally{syncInProgress=false}
  }
  setInterval(refreshPublicEpisodes,5*60*1000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshPublicEpisodes()});
  window.addEventListener("hashchange",()=>route());
  window.addEventListener("pagehide",()=>{if(tracking&&!tracking.ended)capture(tracking)});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&tracking&&!tracking.ended)capture(tracking)});
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvent=e;updateInstall()});
  window.addEventListener("appinstalled",()=>{installed=true;installEvent=null;updateInstall()});
  installed=window.matchMedia("(display-mode: standalone)").matches||Boolean(navigator.standalone);updateInstall();
  if("serviceWorker" in navigator&&location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
  route();
  const splash=$("#splash");
  if(splash){
    if(reduced())splash.remove();
    else{
      const video=$("#splashVideo"),sound=$("#splashSound"),skip=$("#splashSkip");
      if(!video||!sound||!skip)setTimeout(()=>splash.remove(),2600);
      else{
        let timeout,closed=false;
        const close=()=>{if(closed)return;closed=true;clearTimeout(timeout);video.pause();splash.remove()};
        const arm=(ms=9500)=>{clearTimeout(timeout);timeout=setTimeout(close,ms)};
        video.muted=true;video.src=window.matchMedia("(orientation: portrait)").matches?"assets/intro-vertical.mp4":"assets/intro-landscape.mp4";
        video.addEventListener("playing",()=>splash.classList.add("video-ready"));
        video.addEventListener("ended",close);video.addEventListener("error",()=>{sound.hidden=true;arm(2400)});
        skip.addEventListener("click",close);
        sound.addEventListener("click",()=>{if(video.muted){video.muted=false;video.currentTime=0;sound.textContent="Mute";sound.setAttribute("aria-pressed","true");arm(8500);video.play().catch(()=>{video.muted=true;sound.textContent="Sound on";sound.setAttribute("aria-pressed","false")})}else{video.muted=true;sound.textContent="Sound on";sound.setAttribute("aria-pressed","false")}});
        arm();video.play().catch(()=>{});
      }
    }
  }
})();
