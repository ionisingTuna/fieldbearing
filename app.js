'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const { clamp, point, coordinates, distance, award, randomFrom, survey, linkPoints, COST, WIDTH, HEIGHT } = window.FieldGame;
  const photos = window.FIELD_PHOTOS, map = $('map'), viewer = $('viewer'), photo = $('photo'), canvas = $('sphere');
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const fmt = new Intl.NumberFormat('en-GB');
  const value = (v) => fmt.format(v);
  let s, camera, drag;
  const projection = buildProjection(canvas);
  const layer = svg('g', {}), pins = svg('g', {});
  map.append(layer, pins);
  for (let x = 60; x < WIDTH; x += 60) layer.append(svg('line', { x1:x, y1:0, x2:x, y2:HEIGHT, class:'graticule' }));
  for (let y = 50; y < HEIGHT; y += 60) layer.append(svg('line', { x1:0, y1:y, x2:WIDTH, y2:y, class:'graticule' }));
  layer.append(svg('path', { d: window.FIELD_WORLD, class: 'land', 'fill-rule':'evenodd' }));
  for (const p of photos) {
    const li = document.createElement('li'); li.append(creditNode(p)); $('credits-list').append(li);
  }
  function dateKey() { return new Date().toISOString().slice(0, 10); }
  function start(mode, requestFocus = false) {
    if (s?.mode && !s.finished && (s.records.length || s.guess || s.hints.size) && !confirm('Start over and discard this survey?')) return;
    const day = dateKey();
    s = { mode, day, deck: survey(photos, mode === 'daily' ? randomFrom(`fieldbearing-1:${day}`) : Math.random), index:0, total:0, records:[], finished:false };
    $('daily').setAttribute('aria-pressed', String(mode === 'daily'));
    $('random').setAttribute('aria-pressed', String(mode === 'expedition'));
    $('summary').hidden = true; $('game').hidden = false;
    next();
    if (requestFocus) { $('scene-title').tabIndex = -1; $('scene-title').focus({ preventScroll:true }); }
  }
  function next() {
    s.guess = null; s.hints = new Set(); s.result = null; setView(1);
    const p = s.deck[s.index];
    $('num').textContent = String(s.index + 1).padStart(2, '0');
    $('survey-label').textContent = `01 / ${s.mode === 'daily' ? 'DAILY SURVEY' : 'EXPEDITION'}`;
    $('signals').hidden = false; $('reveal').hidden = true; $('round-result').hidden = true;
    $('signal-zone').disabled = false; $('signal-detail').disabled = false;
    $('signal-notes').replaceChildren(); $('signal-notes').hidden = true;
    $('target-tip').textContent = 'Closer pins earn more points. Zoom in for precision.';
    button('Log bearing');
    $('total').textContent = value(s.total);
    const notches = $('notches'); notches.replaceChildren();
    notches.setAttribute('aria-label', `Survey point ${s.index + 1} of ${s.deck.length}`);
    for (let i = 0; i < s.deck.length; i++) { const n = document.createElement('i'); n.className = i === s.index ? 'here' : i < s.index ? 'done' : ''; n.setAttribute('aria-hidden','true'); notches.append(n); }
    showPhoto(p);
    say(`Survey point ${s.index + 1} of ${s.deck.length}.`);
    render();
  }
  function say(text) { $('announce').textContent = text; }
  function button(title) { $('submit').firstElementChild.textContent = title; }
  function setView(zoom, anchor = [WIDTH / 2, HEIGHT / 2]) {
    const w = WIDTH / zoom, h = HEIGHT / zoom;
    s.view = { zoom, x:clamp(anchor[0] - w/2, 0, WIDTH - w), y:clamp(anchor[1] - h/2, 0, HEIGHT - h), w, h };
  }
  function shiftZoom(direction) {
    const { zoom, x, y, w, h } = s.view;
    const next = direction === 0 ? 1 : clamp(zoom * (direction > 0 ? 2 : .5), 1, 8);
    setView(next, direction > 0 && s.guess ? point(s.guess) : [x+w/2,y+h/2]);
    render();
  }
  function pinLabel(p) {
    return `${Math.abs(p.lat).toFixed(2)}° ${p.lat < 0 ? 'S' : 'N'} · ${Math.abs(p.lon).toFixed(2)}° ${p.lon < 0 ? 'W' : 'E'}`;
  }
  function render() {
    const { zoom, x, y, w, h } = s.view;
    map.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
    $('zoom-in').disabled = zoom === 8; $('zoom-out').disabled = zoom === 1; $('zoom-reset').disabled = zoom === 1;
    pins.replaceChildren();
    if (s.guess) {
      const [gx, gy] = point(s.guess);
      if (s.result) {
        const [ax, ay] = point(s.result.scene);
        for (const [x1,y1,x2,y2] of linkPoints([gx,gy], [ax,ay])) pins.append(svg('line', { x1, y1, x2, y2, class:'connector' }));
        pins.append(svg('circle', { cx:ax, cy:ay, r:9/zoom, class:'pin-actual' }));
      }
      pins.append(svg('circle', { cx:gx, cy:gy, r:6/zoom, class:'pin-guess' }));
    }
    $('pin-status').textContent = s.result ? 'Red: your pin · Green: target' : s.guess ? `Pin set: ${pinLabel(s.guess)}` : 'Tap the map to drop a pin.';
    $('submit').disabled = !s.guess;
  }
  function setGuess(g, centre = false) {
    if (s.result) return;
    s.guess = g;
    if (centre && s.view.zoom > 1) setView(s.view.zoom, point(g));
    render();
    say(`Pin set: ${pinLabel(s.guess)}`);
  }
  map.addEventListener('click', (e) => {
    const b = map.getBoundingClientRect(), { x, y, w, h } = s.view;
    setGuess(coordinates(x + (e.clientX - b.left)/b.width*w, y + (e.clientY - b.top)/b.height*h));
  });
  map.addEventListener('keydown', (e) => {
    if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); shiftZoom(e.key === '-' ? -1 : 1); return; }
    const movement = { ArrowUp:[1,0], ArrowDown:[-1,0], ArrowLeft:[0,-1], ArrowRight:[0,1] }[e.key];
    if (!movement || s.result) return;
    e.preventDefault();
    const { x, y, w, h, zoom } = s.view;
    const base = s.guess || coordinates(x+w/2,y+h/2), step = (e.shiftKey ? 12 : 2)/zoom;
    setGuess({ lat:clamp(base.lat + step * movement[0], -70, 85), lon:clamp(base.lon + step * movement[1], -180, 180) }, true);
  });
  function hint(kind) {
    if (s.result || s.hints.has(kind)) return;
    s.hints.add(kind);
    $(kind === 'region' ? 'signal-zone' : 'signal-detail').disabled = true;
    const row = document.createElement('p'), scene = s.deck[s.index], line = kind === 'region' ? `Region: ${scene.region}.` : scene.clue;
    row.textContent = line; $('signal-notes').append(row); $('signal-notes').hidden = false; say(line);
  }
  function creditNode(scene) {
    const c = scene.credit;
    const wrapper = document.createElement('span');
    function link(text, href) { const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = text; return a; }
    wrapper.append(link(c.title,c.url), ` · ${c.artist} · `, c.licenceUrl ? link(c.licence,c.licenceUrl) : c.licence);
    return wrapper;
  }
  function submit() {
    if (!s.guess) return;
    if (s.result) {
      if (s.index === s.deck.length - 1) finish();
      else { s.index++; next(); $('scene-title').tabIndex = -1; $('scene-title').focus(); }
      return;
    }
    const scene = s.deck[s.index], km = distance(s.guess, scene), paid = [...s.hints].reduce((sum, kind) => sum + COST[kind], 0), points = award(km, paid);
    s.result = { scene, km, points, paid }; s.records.push(s.result); s.total += points;
    $('total').textContent = value(s.total); $('distance').textContent = `${value(Math.round(km))} km`;
    $('points').textContent = `+${value(points)}`; $('location').textContent = `${scene.name}, ${scene.country}`;
    $('credit').replaceChildren(creditNode(scene));
    $('reveal').hidden = false; $('round-result').hidden = false; $('signals').hidden = true;
    $('target-tip').textContent = [scene.approx ? 'Target is the approximate site, not the exact camera position.' : '', paid ? `You spent ${paid} points on signals.` : 'No signals used.'].filter(Boolean).join(' ');
    button(s.index === s.deck.length - 1 ? 'Read survey log' : 'Next observation'); setView(1); render();
    say(`${scene.name}, ${scene.country}. ${Math.round(km)} kilometres off target. ${points} points earned.`);
  }
  function finish() {
    s.finished = true;
    $('final-total').textContent = value(s.total);
    let best = s.total, recorded = true;
    try {
      const key = `fieldbearing-best-v1:${s.mode === 'daily' ? s.day : 'expedition'}`;
      best = Math.max(Number(localStorage.getItem(key)) || 0, s.total);
      localStorage.setItem(key, String(best));
    } catch { recorded = false; }
    $('best').textContent = recorded ? `Personal best ${s.mode === 'daily' ? 'for this daily survey' : 'for expeditions'}: ${value(best)}` : 'Best scores could not be stored by this browser.';
    const log = $('log'); log.replaceChildren();
    for (const row of s.records) {
      const li = document.createElement('li'), body = document.createElement('span'), km = document.createElement('small'), score = document.createElement('b');
      body.textContent = `${row.scene.name}, ${row.scene.country}`; km.textContent = `${value(Math.round(row.km))} km off target${row.paid ? ` · ${row.paid} spent on signals` : ''}`;
      score.textContent = `${value(row.points)} pts`; body.append(km); li.append(body,score); log.append(li);
    }
    $('game').hidden = true; $('summary').hidden = false; $('finish').focus(); say(`Survey complete. ${s.total} of 5,000 points.`);
  }
  function showPhoto(scene) {
    drag = null; viewer.classList.remove('dragging');
    camera = { scene, yaw:scene.yaw, pitch:0, flat:0, enabled:false };
    const load = camera;
    photo.hidden = true; canvas.hidden = true; photo.className = ''; photo.style.transform = '';
    $('view-label').textContent = 'LOADING PHOTO'; setLook(false);
    photo.onload = () => {
      if (camera !== load) return;
      if (scene.mode === 'sphere' && projection?.texture(photo)) {
        camera.enabled = true; canvas.hidden = false; draw();
        $('view-label').textContent = '360° OBSERVATION'; $('scene-tip').textContent = 'Drag to look around'; setLook(true);
      } else {
        camera.enabled = scene.mode !== 'photo'; photo.hidden = false;
        photo.className = camera.enabled ? 'wide' : '';
        if (camera.enabled) draw();
        $('view-label').textContent = camera.enabled ? 'PANORAMA' : 'FIELD PHOTO';
        $('scene-tip').textContent = camera.enabled ? 'Drag to scan the photo' : 'Study the photo, then mark a bearing'; setLook(camera.enabled);
      }
    };
    photo.onerror = () => { if (camera === load) { $('view-label').textContent = 'PHOTO UNAVAILABLE'; $('scene-tip').textContent = 'You can use signals or start a new survey.'; } };
    photo.src = scene.image;
  }
  function setLook(enabled) { viewer.dataset.look = String(enabled); $('scene-controls').hidden = !enabled; }
  function look(dx, dy) {
    if (!camera?.enabled) return;
    if (!canvas.hidden) { camera.yaw = (camera.yaw + dx * .008) % (2 * Math.PI); camera.pitch = clamp(camera.pitch + dy * .008, -1.25, 1.25); }
    else camera.flat = clamp(camera.flat + dx / Math.max(viewer.clientWidth, 1), -1, 1);
    draw();
  }
  function draw() {
    if (!camera?.enabled) return;
    if (canvas.hidden) {
      const width = viewer.clientWidth, h = viewer.clientHeight;
      const displayWidth = Math.max(width, h * photo.naturalWidth / photo.naturalHeight);
      photo.style.width = `${displayWidth}px`;
      photo.style.transform = `translateX(${-(camera.flat * (displayWidth - width) / 2)}px)`;
    } else projection.draw(camera.yaw, camera.pitch);
  }
  viewer.addEventListener('pointerdown', (e) => {
    if (!camera?.enabled || e.target.closest('button') || e.button !== 0) return;
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY }; viewer.setPointerCapture(e.pointerId); viewer.classList.add('dragging');
  });
  viewer.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    look(drag.x - e.clientX, e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY;
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) viewer.addEventListener(type, (e) => {
    if (drag?.id === e.pointerId) { drag = null; viewer.classList.remove('dragging'); }
  });
  new ResizeObserver(draw).observe(viewer);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); canvas.hidden = true; photo.hidden = false; photo.className = 'wide'; camera.enabled = true; draw();
    $('view-label').textContent = 'PANORAMA'; $('scene-tip').textContent = 'Drag to scan the photo';
  });
  $('look-left').addEventListener('click', () => look(-80, 0)); $('look-right').addEventListener('click', () => look(80, 0));
  $('zoom-in').addEventListener('click', () => shiftZoom(1)); $('zoom-out').addEventListener('click', () => shiftZoom(-1)); $('zoom-reset').addEventListener('click', () => shiftZoom(0));
  $('signal-zone').addEventListener('click', () => hint('region')); $('signal-detail').addEventListener('click', () => hint('detail'));
  $('daily').addEventListener('click', () => start('daily', true)); $('redo-daily').addEventListener('click', () => start('daily', true));
  $('random').addEventListener('click', () => start('expedition', true)); $('new-run').addEventListener('click', () => start('expedition', true));
  $('submit').addEventListener('click', submit); start('daily');
  function buildProjection(element) {
    const gl = element.getContext('webgl', { alpha:false, antialias:false });
    if (!gl) return null;
    const vertex = 'attribute vec2 p; varying vec2 v; void main(){ v=p; gl_Position=vec4(p,0.,1.);}';
    const fragment = `precision mediump float;
      varying vec2 v; uniform sampler2D scene; uniform vec3 cam;
      void main(){
        vec3 d=normalize(vec3(v.x*min(cam.z,.98), v.y*min(.98/cam.z,.98), 1.));
        float cp=cos(cam.y), sp=sin(cam.y);
        d=vec3(d.x, cp*d.y+sp*d.z, -sp*d.y+cp*d.z);
        vec2 uv=vec2(fract((atan(d.x,d.z)+cam.x)/6.2831853+.5), .5-asin(d.y)/3.14159265);
        gl_FragColor=texture2D(scene,uv);
      }`;
    const compile = (type, source) => {
      const shader=gl.createShader(type); gl.shaderSource(shader,source); gl.compileShader(shader);
      return gl.getShaderParameter(shader,gl.COMPILE_STATUS) ? shader : null;
    };
    const vs=compile(gl.VERTEX_SHADER,vertex), fs=compile(gl.FRAGMENT_SHADER,fragment);
    if (!vs || !fs) return null;
    const program=gl.createProgram(); gl.attachShader(program,vs); gl.attachShader(program,fs); gl.linkProgram(program); if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const pos=gl.getAttribLocation(program,'p'), cam=gl.getUniformLocation(program,'cam'), buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    const tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    return {
      texture(img) { if (gl.isContextLost()) return false; gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img); return gl.getError() === gl.NO_ERROR; },
      draw(yaw,pitch) {
        if (gl.isContextLost()) return;
        const ratio = Math.min(1.6, devicePixelRatio), w=Math.max(1,Math.round(element.clientWidth * ratio)), h=Math.max(1,Math.round(element.clientHeight * ratio));
        if (element.width !== w || element.height !== h) { element.width=w; element.height=h; }
        gl.viewport(0,0,w,h); gl.uniform3f(cam,yaw,pitch,w/h); gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
    };
  }
})();
