(() => {
  'use strict';

  const canvas = document.getElementById('city-canvas');
  const ctx = canvas.getContext('2d');
  const city = document.getElementById('city');
  const pausePanel = document.getElementById('city-pause');
  const pauseButton = document.getElementById('city-pause-button');
  const message = document.getElementById('city-message');
  const location = document.getElementById('city-location');
  const interaction = document.getElementById('city-interaction');
  const actionButton = document.getElementById('city-talk');
  const bagDisplay = document.getElementById('city-bag');
  const activityPanel = document.getElementById('city-activity');
  const signalMarker = document.getElementById('signal-marker');
  const signalScore = document.getElementById('signal-score');
  const signalStop = document.getElementById('signal-stop');
  const activityClose = document.getElementById('activity-close');
  const bag = new Set();
  let poseOrigin = null, arcade = null;
  const world = { width: 2640, height: 1980 };
  const roadsX = [460, 1320, 2180], roadsY = [620, 1380];
  const player = { x: 1320, y: 1120, radius: 13, steps: 0, moving: false, facing: 1 };
  const camera = { x: 0, y: 0 };
  const held = new Set(), touches = new Map();
  const face = new Image();
  face.src = document.querySelector('.puzzles-face image').getAttribute('href');
  let active = false, paused = false, lastFrame = 0, time = 0, messageUntil = 0;
  let viewWidth = 960, viewHeight = 640;
  let room = null, outdoorPosition = null;
  const rooms = new Map();
  let seed = 4351;
  function random() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  const buildings = [
    [80, 130, 240, 270, 'BAKERY', '#b17c68', 2],
    [650, 140, 240, 250, 'RECORD SHOP', '#568584', 2],
    [975, 170, 200, 220, 'BOOK CORNER', '#a08a61', 2],
    [1510, 130, 240, 270, 'HOTEL AURORA', '#7b80a0', 3],
    [1840, 170, 190, 220, 'COFFEE & CO', '#b78766', 2],
    [2350, 160, 210, 250, 'ARCADE', '#8c7198', 2],
    [90, 850, 240, 290, 'APARTMENTS', '#698a91', 3],
    [700, 840, 400, 270, 'PUZZLEVISION', '#657d91', 2],
    [2350, 840, 210, 300, 'MUSIC HOUSE', '#af7b6c', 3],
    [80, 1580, 240, 250, 'FLOWERS', '#968c69', 2],
    [650, 1580, 230, 240, 'PIZZA PALACE', '#a97466', 2],
    [980, 1580, 210, 240, 'CINEMA', '#736b8c', 2],
    [1510, 1600, 230, 230, 'MARKET', '#668b7e', 2],
    [1830, 1570, 200, 270, 'POST OFFICE', '#9f8c74', 3],
    [2350, 1580, 210, 260, 'WORKSHOP', '#697f8c', 2]
  ].map(([x, y, w, h, name, color, floors]) => ({ x, y, w, h, name, color, floors }));
  const trees = [];
  for (const x of [370, 550, 1230, 1410, 2090, 2270]) {
    for (const y of [140, 340, 820, 1040, 1220, 1570, 1780]) trees.push({ x, y, size: 24 + random() * 8 });
  }
  for (const x of [1520, 1660, 1930, 2020]) {
    for (const y of [830, 1180]) trees.push({ x, y, size: 28 + random() * 7 });
  }
  const fountain = { x: 1770, y: 1010, radius: 48, kind: 'fountain' };
  const talks = [
    'Hello, Mr. Puzzles! Lovely day for a walk, right?',
    'The cinema is south of the TV studio. Go inside and have a look!',
    'The fountain in Starlight Park is so peaceful.',
    'Is that a real TV on your head? Cool!',
    'Puzzlevision Studios? The big building west of the avenue.',
    'I am getting coffee. You can visit the cafe too!',
    'I hear there is a new show coming to TV...',
    'Hold Shift if you need to run.',
    'The bakery in the northwest makes wonderful pastries.',
    'I love discovering little places around town.',
    'Welcome to the neighborhood!',
    'Have you visited the arcade in the northeast?',
    'I saw you on TV! Or... am I looking at a TV right now?',
    'The park is my favorite place.',
    'One day I will have my own TV show too.',
    'You can explore every building. Just press E at its door!',
    'I am on my way to the record shop.',
    'What a stylish hat!',
    'Enjoy your walk, Mr. Puzzles!'
  ];
  const people = [];
  const shirts = ['#e3ad68', '#9bacce', '#bd839a', '#87af9d', '#d6d2b4', '#b794c5'];

  function circleHitsRect(x, y, radius, rect) {
    const nx = clamp(x, rect.x, rect.x + rect.w), ny = clamp(y, rect.y, rect.y + rect.h);
    return (x - nx) ** 2 + (y - ny) ** 2 < radius ** 2;
  }
  function walkable(x, y, radius = 13) {
    if (x < radius + 20 || y < radius + 20 || x > world.width - radius - 20 || y > world.height - radius - 20) return false;
    if (buildings.some(b => circleHitsRect(x, y, radius, b))) return false;
    if (Math.hypot(x - fountain.x, y - fountain.y) < fountain.radius + radius) return false;
    return !trees.some(t => Math.hypot(x - t.x, y - t.y) < radius + 9);
  }
  function move(entity, dx, dy) {
    const oldX = entity.x, oldY = entity.y;
    const canWalk = entity === player && room ? roomWalkable : walkable;
    if (canWalk(entity.x + dx, entity.y, entity.radius)) entity.x += dx;
    if (canWalk(entity.x, entity.y + dy, entity.radius)) entity.y += dy;
    return Math.hypot(entity.x - oldX, entity.y - oldY);
  }
  function roomWalkable(x, y, radius = 13) {
    if (!room || x < 40 + radius || x > room.width - 40 - radius || y < 120 + radius || y > room.height - 40 - radius) return false;
    return !room.furniture.some(f => circleHitsRect(x, y, radius, f));
  }
  function nearbyDoor() {
    return buildings.find(b => player.y >= b.y + b.h + player.radius - 1
      && Math.abs(player.x - (b.x + b.w / 2)) < 48
      && Math.abs(player.y - (b.y + b.h + 20)) < 65);
  }
  function nearExit() { return room && Math.abs(player.x-room.width/2)<60 && player.y>room.height-100; }
  function bounds(f) {
    if(f.kind==='bench')return {x:f.x-27,y:f.y-20,w:58,h:25};
    if(f.kind==='fountain')return {x:f.x-52,y:f.y-35,w:104,h:70};
    return f;
  }
  function nearbyObject() {
    const candidates=room?room.furniture:[...benches,fountain];
    let nearest=null, best=56;
    for(const f of candidates){
      const b=bounds(f), x=clamp(player.x,b.x,b.x+b.w), y=clamp(player.y,b.y,b.y+b.h);
      const distance=Math.hypot(x-player.x,y-player.y);
      if(distance>=best)continue;
      // Do not allow interactions through another piece of furniture.
      const blocked=room && room.furniture.some(other=>{
        if(other===f)return false;
        for(let t=.15;t<1;t+=.15){const px=player.x+(x-player.x)*t,py=player.y+(y-player.y)*t;
          if(px>other.x&&px<other.x+other.w&&py>other.y&&py<other.y+other.h)return true;
        }return false;
      });
      if(!blocked){nearest=f;best=distance;}
    }
    return nearest;
  }
  function sit(f,pose) {
    poseOrigin={x:player.x,y:player.y};
    const b=bounds(f);
    player.x=b.x+b.w/2;player.y=b.y+b.h-(pose==='resting'?b.h*.35:5);
    player.pose=pose;player.poseDepth=b.y+b.h+1;player.moving=false;
    held.clear();touches.clear();updateCamera();
  }
  function stand() {
    if(!poseOrigin)return;
    player.x=poseOrigin.x;player.y=poseOrigin.y;
    player.pose=null;player.poseDepth=null;poseOrigin=null;updateCamera();
  }
  function collect(item) {
    if(bag.has(item)){say(`You already have ${item.toLowerCase()} in your bag.`);return;}
    bag.add(item);bagDisplay.textContent='Bag: '+[...bag].join(' · ');
    say(`${item} added to your bag!`);
  }
  function useObject(f) {
    window.CityInteractions.use(room,f,{say,collect,pose:sit,arcade:openArcade,time:()=>time});
    updateInteraction();
  }
  function openArcade(cabinet) {
    arcade={cabinet,elapsed:1.1,position:0,attempts:0,hits:0,cooldown:0,finished:false};
    held.clear();touches.clear();activityPanel.hidden=false;signalStop.textContent='STOP';
    signalScore.textContent=`Hits: 0 / 5 · Attempt 1 · Best: ${cabinet.best||0}/5`;
    updateArcade(0);signalStop.focus();
  }
  function updateArcade(dt) {
    if(!arcade||arcade.finished)return;
    arcade.elapsed+=dt;arcade.cooldown=Math.max(0,arcade.cooldown-dt);
    arcade.position=(Math.sin(arcade.elapsed*(2.2+arcade.attempts*.35))+1)/2;
    signalMarker.style.left=(arcade.position*100)+'%';
  }
  function stopSignal() {
    if(!arcade||paused)return;
    if(arcade.finished){openArcade(arcade.cabinet);return;}
    if(arcade.cooldown>0)return;
    const hit=arcade.position>=.4&&arcade.position<=.6;
    arcade.attempts++;arcade.hits+=Number(hit);arcade.cooldown=.35;
    if(arcade.attempts===5){
      arcade.finished=true;arcade.cabinet.best=Math.max(arcade.cabinet.best||0,arcade.hits);
      signalScore.textContent=`Finished! ${arcade.hits}/5 hits · Best: ${arcade.cabinet.best}/5`;
      signalStop.textContent='Play again';
    }else signalScore.textContent=`${hit?'Signal caught!':'Missed!'} Hits: ${arcade.hits}/5 · Attempt ${arcade.attempts+1}`;
  }
  function closeArcade() {arcade=null;activityPanel.hidden=true;held.clear();touches.clear();canvas.focus();}
  function enterBuilding(building) {
    outdoorPosition = {x: building.x + building.w / 2, y: building.y + building.h + 30};
    if (!rooms.has(building.name)) rooms.set(building.name, window.CityInteriors.create(building));
    room = rooms.get(building.name);
    player.x = room.width / 2; player.y = room.height - 82;
    player.moving = false; held.clear(); touches.clear();
    say(room.description, 5); updateCamera(); updateInteraction();
    location.textContent = building.name;
  }
  function leaveBuilding() {
    stand();
    const name = room.building.name;
    player.x = outdoorPosition.x; player.y = outdoorPosition.y;
    room = null; outdoorPosition = null;
    player.moving = false; held.clear(); touches.clear();
    say(`You left ${name}. Explore the next building!`, 3);
    updateCamera(); updateInteraction();
  }
  function updateInteraction() {
    let prompt = '', label = 'Talk';
    if(player.pose){prompt=player.pose==='resting'?'E · Get up':'E · Stand up';label='Stand up';}
    else if (room) {
      if (nearExit()) { prompt = 'E · Exit to the city'; label = 'Exit'; }
      else {const f=nearbyObject();label=f?window.CityInteractions.label(room,f):'Interact';if(f)prompt='E · '+label;}
    } else {
      const door = nearbyDoor();
      if (door) { prompt = `E · Enter ${door.name}`; label = 'Enter'; }
      else {const f=nearbyObject();if(f){label=window.CityInteractions.label(null,f);prompt='E · '+label;}
        else if (people.some(p => Math.hypot(p.x-player.x, p.y-player.y) < 110)) prompt = 'E · Talk';}
    }
    interaction.hidden = !prompt; interaction.textContent = prompt;
    actionButton.textContent = label;
  }
  for (let i = 0; i < 19; i++) {
    let x, y;
    do { x = 100 + random() * (world.width - 200); y = 100 + random() * (world.height - 200); } while (!walkable(x, y, 12));
    people.push({ x, y, radius: 12, direction: random() * Math.PI * 2, timer: random() * 4,
      shirt: shirts[i % shirts.length], skin: ['#dba988', '#a77457', '#edc2a1', '#795340'][i % 4],
      hair: ['#312922', '#6a4531', '#b58a4e'][i % 3], steps: random() * 8, moving: false, index: i });
  }

  function round(g, x, y, w, h, radius, color) {
    g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, radius); g.fill();
  }
  function ellipse(g, x, y, rx, ry, color) {
    g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
  }
  function line(g, points, color, width = 1) {
    g.strokeStyle = color; g.lineWidth = width; g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
  }
  const ground = document.createElement('canvas');
  ground.width = world.width; ground.height = world.height;
  const groundCtx = ground.getContext('2d');
  function drawGround() {
    const g = groundCtx;
    g.fillStyle = '#7d927e'; g.fillRect(0, 0, world.width, world.height);
    // Quiet paving around each city block, with broad roads and sidewalks.
    for (const x of roadsX) { g.fillStyle = '#b4b4a0'; g.fillRect(x - 108, 0, 216, world.height); }
    for (const y of roadsY) { g.fillStyle = '#b4b4a0'; g.fillRect(0, y - 108, world.width, 216); }
    g.strokeStyle = '#b6ba9b35'; g.lineWidth = 1;
    for (let x = 0; x < world.width; x += 44) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, world.height); g.stroke(); }
    for (let y = 0; y < world.height; y += 44) { g.beginPath(); g.moveTo(0, y); g.lineTo(world.width, y); g.stroke(); }
    for (const x of roadsX) { g.fillStyle = '#3e5054'; g.fillRect(x - 66, 0, 132, world.height); }
    for (const y of roadsY) { g.fillStyle = '#3e5054'; g.fillRect(0, y - 66, world.width, 132); }
    g.setLineDash([20, 24]);
    for (const x of roadsX) line(g, [[x, 0], [x, world.height]], '#d9c18a80', 2);
    for (const y of roadsY) line(g, [[0, y], [world.width, y]], '#d9c18a80', 2);
    g.setLineDash([]);
    for (const x of roadsX) for (const y of roadsY) {
      g.fillStyle = '#3e5054'; g.fillRect(x - 68, y - 68, 136, 136);
      for (let i = -52; i < 60; i += 18) {
        g.fillStyle = '#d7d7bf';
        g.fillRect(x + i, y - 99, 10, 25); g.fillRect(x + i, y + 74, 10, 25);
        g.fillRect(x - 99, y + i, 25, 10); g.fillRect(x + 74, y + i, 25, 10);
      }
    }
    round(g, 1480, 770, 570, 470, 42, '#607e67');
    round(g, 1500, 790, 530, 430, 34, '#76976e');
    round(g, 1725, 790, 90, 430, 12, '#c7b798');
    round(g, 1500, 971, 530, 78, 12, '#c7b798');
    ellipse(g, fountain.x, fountain.y, 82, 68, '#c7b798');
    // Shop forecourts and small flower beds.
    for (const b of buildings) {
      round(g, b.x - 16, b.y - 12, b.w + 32, b.h + 58, 6, '#b2b29e');
      round(g, b.x + b.w / 2 - 20, b.y + b.h, 40, 49, 0, '#c8bea7');
    }
    for (let i = 0; i < 180; i++) {
      const x = random() * world.width, y = random() * world.height;
      if (!roadsX.some(r => Math.abs(x - r) < 120) && !roadsY.some(r => Math.abs(y - r) < 120)) {
        g.fillStyle = '#c3ca8d55'; g.fillRect(x, y, 3, 2);
      }
    }
    g.font = '600 12px system-ui'; g.textAlign = 'center'; g.fillStyle = '#d6d7c070';
    g.save(); g.translate(1340, 1080); g.rotate(-Math.PI / 2); g.fillText('PUZZLEVISION AVENUE', 0, 0); g.restore();
    g.fillText('STAR STREET', 1720, 1406);
  }
  drawGround();

  function drawBuilding(b) {
    const {x, y, w, h} = b, roofY = y - 42, frontY = y + h - 55;
    round(ctx, x + 16, y + 12, w + 10, h + 14, 5, '#172c3438');
    round(ctx, x, roofY, w, h + 42, 5, b.color);
    ctx.fillStyle = '#172a302c'; ctx.fillRect(x + w - 12, roofY, 12, h + 42);
    round(ctx, x + 9, roofY + 9, w - 18, h - 53, 3, '#354b50');
    round(ctx, x + 15, roofY + 15, w - 30, h - 65, 3, '#4c6062');
    ctx.fillStyle = '#8e9b8e55'; ctx.fillRect(x + 16, roofY + 16, w - 32, 3);
    // Roof vents and skylight.
    round(ctx, x + 27, roofY + 30, 42, 28, 3, '#31454b');
    for (let i = 0; i < 4; i++) line(ctx, [[x + 33, roofY + 36 + i * 5], [x + 63, roofY + 36 + i * 5]], '#71817b', 2);
    round(ctx, x + w - 80, roofY + 36, 44, 34, 3, '#778c8a');
    round(ctx, x + w - 76, roofY + 40, 36, 26, 2, '#a6c2b5');
    line(ctx, [[x + w - 58, roofY + 41], [x + w - 58, roofY + 65]], '#51666b', 2);
    // Front windows sit below the roof; feet can pass in front of the doorway.
    for (let wx = x + 18; wx < x + w - 24; wx += 39) {
      round(ctx, wx, frontY + 3, 24, 23, 2, '#293d46');
      round(ctx, wx + 3, frontY + 6, 18, 17, 1, '#e8dba56b');
    }
    round(ctx, x + w / 2 - 18, y + h - 43, 36, 43, 2, '#273e48');
    ctx.fillStyle = '#b1c5b47a'; ctx.fillRect(x + w / 2 - 12, y + h - 37, 24, 24);
    ctx.fillStyle = '#e4c583'; ctx.fillRect(x + w / 2 + 10, y + h - 16, 2, 3);
    round(ctx, x + w / 2 - 19, y + h + 3, 38, 5, 2, '#d4c386');
    ctx.font = '700 8px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#35514d';
    ctx.fillText('OPEN', x + w / 2, y + h + 19);
    const signW = Math.min(w - 18, Math.max(90, b.name.length * 9));
    round(ctx, x + (w - signW) / 2, frontY - 23, signW, 24, 3, b.name === 'PUZZLEVISION' ? '#e3bd69' : '#233d46');
    ctx.font = '700 11px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = b.name === 'PUZZLEVISION' ? '#2f3436' : '#e5dabd';
    ctx.fillText(b.name, x + w / 2, frontY - 7);
    if (b.name === 'CINEMA') { ctx.fillStyle = '#f8d582'; for (let i = 0; i < 7; i++) ctx.fillRect(x + w / 2 - 42 + i * 14, frontY + 4, 3, 3); }
  }
  function drawTree(t) {
    ellipse(ctx, t.x + 14, t.y + 5, t.size, 12, '#1c393339');
    round(ctx, t.x - 5, t.y - 35, 10, 35, 2, '#625440');
    ellipse(ctx, t.x, t.y - 43, t.size, t.size * .85, '#345d50');
    ellipse(ctx, t.x - 7, t.y - 50, t.size * .72, t.size * .65, '#4b7b5b');
    ellipse(ctx, t.x - 11, t.y - 57, t.size * .39, t.size * .36, '#709363');
  }
  function drawFountain() {
    const {x, y} = fountain;
    ellipse(ctx, x + 7, y + 5, 56, 26, '#243d4133');
    ellipse(ctx, x, y, 53, 38, '#596e70');
    ellipse(ctx, x, y - 6, 51, 35, '#c4c2a5');
    ellipse(ctx, x, y - 8, 43, 27, '#65a9b0');
    for (let i = 0; i < 3; i++) {
      const r = ((time * 13 + i * 13) % 40) + 3;
      ctx.strokeStyle = '#c5e9dc70'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y - 9, r, r * .52, 0, 0, Math.PI * 2); ctx.stroke();
    }
    round(ctx, x - 6, y - 43, 12, 33, 3, '#b9c1b0');
    ellipse(ctx, x, y - 43, 18, 7, '#d6d3b9');
    line(ctx, [[x, y - 43], [x - 2, y - 64]], '#d7f4e6', 3);
    for (let i = 0; i < 6; i++) {
      const t = (time * .5 + i / 6) % 1, height=fountain.on?42:0;
      ellipse(ctx, x + Math.sin(i * 5) * t * (fountain.on?38:25), y - 65 - height + t * t * (50+height), 1.4, 2.5, '#c9f6e7');
    }
  }
  function drawBench(x, y) {
    round(ctx, x - 23, y + 2, 56, 7, 3, '#1b303329');
    ctx.fillStyle = '#3b4945'; ctx.fillRect(x - 20, y - 12, 4, 17); ctx.fillRect(x + 20, y - 12, 4, 17);
    for (let i = 0; i < 3; i++) round(ctx, x - 27, y - 20 + i * 6, 58, 4, 1, '#9e7f58');
  }
  function drawPerson(p, isPlayer) {
    const bob = p.moving ? Math.sin(p.steps * 2) * 1.8 : 0;
    const stride = p.moving ? Math.sin(p.steps) * 5 : 0;
    ctx.save(); ctx.translate(p.x, p.y);
    if(isPlayer && p.pose==='resting')ctx.rotate(Math.PI/2);
    ellipse(ctx, 3, 1, isPlayer ? 18 : 13, 5, '#132d3540');
    ctx.lineCap = 'round';
    line(ctx, [[-6, -20], ...(p.pose==='sitting'?[[-12,-13],[-12,0]]:[[-7 - stride * .4, -3 - Math.max(0, stride)]])], '#202c35', 7);
    line(ctx, [[6, -20], ...(p.pose==='sitting'?[[12,-13],[12,0]]:[[7 + stride * .4, -3 + Math.min(0, stride)]])], '#202c35', 7);
    round(ctx, -12 - stride * .4, -6 - Math.max(0, stride), 11, 6, 2, '#141f29');
    round(ctx, 3 + stride * .4, -6 + Math.min(0, stride), 11, 6, 2, '#141f29');
    ctx.translate(0, bob);
    round(ctx, -12, -43, 24, 25, 5, isPlayer ? '#b6bab0' : p.shirt);
    const arm = p.moving ? Math.sin(p.steps) * 4 : 0;
    line(ctx, [[-11, -38], [-16, -22 + arm]], isPlayer ? '#9ca69e' : p.shirt, 6);
    line(ctx, [[11, -38], [16, -22 - arm]], isPlayer ? '#9ca69e' : p.shirt, 6);
    ellipse(ctx, -16, -20 + arm, 3.8, 4.5, isPlayer ? '#f3ead3' : p.skin);
    ellipse(ctx, 16, -20 - arm, 3.8, 4.5, isPlayer ? '#f3ead3' : p.skin);
    if (isPlayer) {
      ctx.fillStyle = '#27313a'; ctx.fillRect(-8, -43, 3, 25); ctx.fillRect(5, -43, 3, 25);
      ctx.fillStyle = '#1b2530'; ctx.beginPath(); ctx.moveTo(-7, -42); ctx.lineTo(0, -39); ctx.lineTo(7, -42); ctx.lineTo(7, -35); ctx.lineTo(0, -38); ctx.lineTo(-7, -35); ctx.fill();
      round(ctx, -22, -75, 44, 32, 4, '#2c3438');
      round(ctx, -21, -74, 41, 29, 3, '#a09d89');
      round(ctx, -18, -72, 31, 24, 3, '#12232b');
      if (face.complete && face.naturalWidth) ctx.drawImage(face, -17, -71, 29, 22);
      else { ctx.fillStyle = '#d4e3b1'; ctx.fillRect(-16, -70, 27, 20); }
      ellipse(ctx, 16, -66, 2, 2, '#2e3940'); ellipse(ctx, 16, -57, 2, 2, '#2e3940');
      round(ctx, -13, -86, 27, 13, 9, '#222a31');
      ellipse(ctx, 0, -75, 20, 3.5, '#161f29');
      line(ctx, [[-7, -85], [-14, -98]], '#777e74', 2); line(ctx, [[8, -85], [14, -100]], '#777e74', 2);
    } else {
      round(ctx, -4, -48, 8, 6, 1, p.skin);
      ellipse(ctx, 0, -54, 10, 12, p.skin);
      ellipse(ctx, 0, -61, 10, 6, p.hair);
      ctx.fillStyle = '#354249'; ctx.fillRect(-4, -55, 1.5, 2); ctx.fillRect(3, -55, 1.5, 2);
    }
    ctx.restore();
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    viewWidth = rect.width || window.innerWidth; viewHeight = rect.height || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewWidth * dpr); canvas.height = Math.round(viewHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateCamera();
  }
  function updateCamera() {
    const area = room || world;
    camera.x = area.width < viewWidth ? (area.width-viewWidth)/2 : clamp(player.x - viewWidth / 2, 0, area.width - viewWidth);
    camera.y = area.height < viewHeight ? (area.height-viewHeight)/2 : clamp(player.y - viewHeight * .58, 0, area.height - viewHeight);
  }
  function say(text, seconds = 4) { message.textContent = text; message.hidden = false; messageUntil = time + seconds; }
  function talk() {
    if (!active || paused || arcade) return;
    if(player.pose){stand();updateInteraction();return;}
    if (room) {
      if (nearExit()) leaveBuilding();
      else {const f=nearbyObject();if(f)useObject(f);else say('Move closer to furniture, a counter or a machine, then press E.');}
      return;
    }
    const door = nearbyDoor();
    if (door) { enterBuilding(door); return; }
    const f=nearbyObject();if(f){useObject(f);return;}
    const nearest = people.reduce((best, p) => Math.hypot(p.x - player.x, p.y - player.y) < Math.hypot(best.x - player.x, best.y - player.y) ? p : best, people[0]);
    if (Math.hypot(nearest.x - player.x, nearest.y - player.y) < 110) {
      nearest.timer = 4; nearest.moving = false; nearest.waiting = 4; say(talks[nearest.index], 4);
    } else say('Move closer to a townsperson to talk.');
  }
  function setPause(value) {
    if (!active) return;
    paused = value; held.clear(); touches.clear(); pausePanel.hidden = !paused;
    pauseButton.textContent = paused ? 'Resume ▶' : 'Pause Ⅱ';
    pauseButton.setAttribute('aria-label', paused ? 'Resume the game' : 'Pause the game');
    if (paused) document.getElementById('city-resume').focus(); else if(arcade)signalStop.focus();else canvas.focus();
  }
  function start() {
    if (active) return;
    active = true; city.hidden = false; resize(); canvas.focus();
    say('Welcome, Mr. Puzzles! Explore the city. Press E at a door to go inside.', 6);
    updateInteraction();
    requestAnimationFrame(frame);
  }
  window.startCityGame = start;
  function update(dt) {
    time += dt;
    const down = key => held.has(key) || [...touches.values()].includes(key);
    let dx = Number(down('arrowright') || down('d')) - Number(down('arrowleft') || down('a'));
    let dy = Number(down('arrowdown') || down('s')) - Number(down('arrowup') || down('w'));
    const distance = Math.hypot(dx, dy), speed = held.has('shift') ? 270 : 170;
    if(distance && player.pose)stand();
    const traveled = distance ? move(player, dx / distance * speed * dt, dy / distance * speed * dt) : 0;
    player.moving = traveled > .01; player.steps += traveled / 10;
    if (dx) player.facing = Math.sign(dx);
    for (const p of room ? [] : people) {
      if (p.waiting > 0) { p.waiting -= dt; continue; }
      p.timer -= dt;
      if (p.timer <= 0) { p.direction = random() * Math.PI * 2; p.timer = 1.5 + random() * 4; p.moving = random() > .2; }
      if (p.moving) {
        const moved = move(p, Math.cos(p.direction) * 29 * dt, Math.sin(p.direction) * 29 * dt);
        p.steps += moved / 8;
        if (moved < dt * 8) { p.direction += Math.PI * (.5 + random()); p.timer = 1; }
      }
    }
    if (time > messageUntil) message.hidden = true;
    updateCamera();
    const name = room ? room.building.name : player.x > 1450 && player.x < 2070 && player.y > 740 && player.y < 1250 ? 'Starlight Park'
      : player.x > 600 && player.x < 1180 && player.y > 700 && player.y < 1220 ? 'Puzzlevision Studios'
      : player.y > 1490 ? 'Cinema District' : 'Puzzlevision City';
    if (location.textContent !== name) location.textContent = name;
    updateInteraction();
  }
  const benches = [{x:1580,y:920}, {x:1940,y:920}, {x:1580,y:1120}, {x:1940,y:1120}].map(b=>({...b,kind:'bench'}));
  function draw() {
    ctx.clearRect(0, 0, viewWidth, viewHeight);
    ctx.fillStyle = '#7d927e'; ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.save(); ctx.translate(-camera.x, -camera.y);
    if (room) {
      ctx.fillStyle = '#14252c'; ctx.fillRect(camera.x,camera.y,viewWidth,viewHeight);
      window.CityInteriors.draw(ctx, room, player, drawPerson, time, player.pose?null:nearbyObject());
      ctx.restore(); return;
    }
    ctx.drawImage(ground, 0, 0);
    const visible = (x,y,pad=350) => x > camera.x-pad && x < camera.x+viewWidth+pad && y > camera.y-pad && y < camera.y+viewHeight+pad;
    const objects = [];
    buildings.forEach(b => { if (visible(b.x+b.w/2,b.y+b.h/2,500)) objects.push({depth:b.y+b.h, draw:()=>drawBuilding(b)}); });
    trees.forEach(t => { if (visible(t.x,t.y,90)) objects.push({depth:t.y, draw:()=>drawTree(t)}); });
    benches.forEach(b => { if (visible(b.x,b.y,80)) objects.push({depth:b.y, draw:()=>drawBench(b.x,b.y)}); });
    objects.push({depth:fountain.y+12,draw:drawFountain});
    people.forEach(p => { if (visible(p.x,p.y,100)) objects.push({depth:p.y,draw:()=>drawPerson(p,false)}); });
    objects.push({depth:player.poseDepth||player.y,draw:()=>drawPerson(player,true)});
    objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.draw());
    // Speech cue appears when a local is close enough to hear you.
    const near = people.find(p=>Math.hypot(p.x-player.x,p.y-player.y)<110);
    if (near) {
      round(ctx, near.x-13, near.y-89, 26, 19, 6, '#172a30e8');
      ctx.fillStyle='#f6dd99'; ctx.font='700 11px system-ui'; ctx.textAlign='center'; ctx.fillText('E',near.x,near.y-75);
    }
    const focus=player.pose?null:nearbyObject();
    if(focus){const b=bounds(focus);ctx.strokeStyle='#ffe3a0';ctx.lineWidth=2;ctx.strokeRect(b.x-4,b.y-5,b.w+8,b.h+10);}
    ctx.restore();
    // A small map makes the whole city discoverable.
    if (viewWidth > 520) {
      const mx=viewWidth-155, my=86, mw=130, mh=98, sx=mw/world.width, sy=mh/world.height;
      round(ctx,mx-8,my-8,mw+16,mh+16,12,'#13232be8');
      round(ctx,mx,my,mw,mh,4,'#567461');
      ctx.fillStyle='#bbc0aa'; roadsX.forEach(x=>ctx.fillRect(mx+x*sx-3,my,6,mh)); roadsY.forEach(y=>ctx.fillRect(mx,my+y*sy-3,mw,6));
      buildings.forEach(b=>{ctx.fillStyle=b.name==='PUZZLEVISION'?'#f4d489':'#263e47';ctx.fillRect(mx+b.x*sx,my+b.y*sy,b.w*sx,b.h*sy)});
      ellipse(ctx,mx+player.x*sx,my+player.y*sy,3.3,3.3,'#fff2bb');
    }
  }
  function frame(stamp) {
    const dt = Math.min((stamp-lastFrame)/1000 || 0, .035); lastFrame=stamp;
    if (!paused) {if(arcade)updateArcade(dt);else update(dt);}
    draw(); requestAnimationFrame(frame);
  }
  window.addEventListener('resize',()=>{if(active)resize()});
  window.addEventListener('keydown',event=>{
    if(!active) return;
    const key=event.key.toLowerCase();
    if(arcade && key==='escape' && !paused){event.preventDefault();closeArcade();return;}
    if(['p','escape'].includes(key)) {event.preventDefault();if(!event.repeat)setPause(!paused);return;}
    if(paused) return;
    if(arcade){
      if([' ','enter','e'].includes(key)){event.preventDefault();if(!event.repeat){if(document.activeElement===activityClose&&key!=='e')closeArcade();else stopSignal();}}
      if(key==='tab'){event.preventDefault();(document.activeElement===signalStop?activityClose:signalStop).focus();}
      return;
    }
    if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','shift'].includes(key)) {event.preventDefault();held.add(key)}
    if(key==='e' && !event.repeat) {event.preventDefault();talk()}
  });
  window.addEventListener('keyup',event=>held.delete(event.key.toLowerCase()));
  window.addEventListener('blur',()=>{if(active)setPause(true)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && active)setPause(true)});
  pauseButton.addEventListener('click',()=>setPause(!paused));
  document.getElementById('city-resume').addEventListener('click',()=>setPause(false));
  document.getElementById('city-talk').addEventListener('click',talk);
  signalStop.addEventListener('click',stopSignal);
  activityClose.addEventListener('click',closeArcade);
  document.querySelectorAll('[data-direction]').forEach(button=>{
    button.addEventListener('pointerdown',event=>{
      if(paused||arcade)return;
      event.preventDefault();button.setPointerCapture(event.pointerId);touches.set(event.pointerId,button.dataset.direction);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,e=>touches.delete(e.pointerId));
  });
})();
