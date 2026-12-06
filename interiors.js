(() => {
  'use strict';

  function create(building) {
    const room = { building, width: 900, height: 680, furniture: [], floor: '#a58b68', description: '' };
    const put = (kind, x, y, w, h, label = '') => room.furniture.push({kind, x, y, w, h, label});
    const shelves = label => {
      put('shelf', 85, 165, 150, 85, label);
      put('shelf', 85, 310, 150, 85, label);
      put('shelf', 665, 165, 150, 85, label);
      put('shelf', 665, 310, 150, 85, label);
      put('counter', 345, 180, 210, 75, 'CHECKOUT');
    };
    const tables = () => {
      for (const x of [175, 650]) for (const y of [340, 470]) put('table', x, y, 78, 65);
    };
    switch (building.name) {
      case 'PUZZLEVISION':
        room.description = 'Your studio. Lights, cameras... Puzzlevision!'; room.floor = '#777d82';
        put('stage', 260, 145, 380, 135, 'PUZZLEVISION');
        put('camera', 290, 365, 30, 40); put('camera', 580, 365, 30, 40);
        put('desk', 85, 220, 135, 100, 'CONTROL'); put('desk', 690, 220, 125, 100, 'EDITING');
        put('sofa', 90, 450, 155, 65); put('sofa', 660, 450, 155, 65);
        break;
      case 'CINEMA':
        room.description = 'Take a stroll through the screening room.'; room.floor = '#6b525e';
        put('screen', 215, 145, 470, 45, 'NOW SHOWING');
        for (const y of [285, 385, 485]) for (const x of [130, 230, 560, 660]) put('seat', x, y, 60, 45);
        break;
      case 'ARCADE':
        room.description = 'A room full of arcade cabinets and neon lights.'; room.floor = '#555568';
        for (const x of [120, 275, 520, 675]) put('arcade', x, 170, 85, 85);
        put('arcade', 100, 355, 85, 85); put('arcade', 715, 355, 85, 85);
        put('table', 355, 365, 190, 100, 'PLAYER TWO?');
        break;
      case 'BAKERY':
        room.description = 'Fresh bread, warm pastries, and the smell of cinnamon.';
        put('counter', 270, 260, 360, 90, 'FRESHLY BAKED');
        put('oven', 100, 155, 145, 95); put('oven', 655, 155, 145, 95);
        put('shelf', 350, 145, 200, 65, 'BREAD'); tables();
        break;
      case 'COFFEE & CO': case 'PIZZA PALACE':
        room.description = building.name === 'COFFEE & CO' ? 'A cozy place to stop for a coffee.' : 'Welcome to the neighborhood pizza place.';
        put('counter', 255, 180, 390, 85, building.name === 'COFFEE & CO' ? 'COFFEE BAR' : 'PIZZA COUNTER');
        put('shelf', 95, 160, 100, 90, 'MENU'); tables();
        break;
      case 'HOTEL AURORA':
        room.description = 'The hotel lobby. Make yourself at home.';
        put('counter', 285, 180, 330, 80, 'RECEPTION');
        put('sofa', 110, 350, 170, 70); put('sofa', 620, 350, 170, 70);
        put('table', 355, 370, 190, 80); put('shelf', 685, 160, 110, 100, 'KEYS');
        break;
      case 'APARTMENTS':
        room.description = 'A quiet apartment, tucked away from the busy streets.';
        put('bed', 100, 165, 180, 180); put('sofa', 590, 195, 195, 75);
        put('table', 600, 345, 150, 90); put('desk', 110, 440, 180, 70);
        break;
      case 'WORKSHOP':
        room.description = 'Tools, workbenches, and a car waiting for repairs.'; room.floor = '#888780';
        put('car', 330, 190, 170, 260); put('desk', 90, 160, 160, 90, 'TOOLS');
        put('shelf', 660, 170, 150, 120, 'PARTS'); put('counter', 640, 440, 170, 70, 'WORKBENCH');
        break;
      case 'FLOWERS':
        room.description = 'A little greenhouse in the middle of the city.'; room.floor = '#95a485';
        for (const x of [110, 245, 575, 710]) for (const y of [185, 345]) put('flowers', x, y, 75, 75);
        put('counter', 325, 465, 250, 65, 'FLOWER SHOP');
        break;
      case 'MUSIC HOUSE': case 'RECORD SHOP':
        room.description = building.name === 'RECORD SHOP' ? 'Browse the colorful record collection.' : 'Instruments, speakers, and a small rehearsal stage.';
        shelves(building.name === 'RECORD SHOP' ? 'VINYL' : 'MUSIC');
        put('stage', 325, 360, 250, 100, 'LIVE MUSIC');
        break;
      case 'BOOK CORNER': shelves('BOOKS'); room.description = 'Shelves of stories, waiting to be discovered.'; break;
      case 'POST OFFICE': shelves('MAIL'); room.description = 'Letters and parcels from all over the city.'; break;
      default: shelves('GROCERIES'); room.description = 'A friendly little market with something on every shelf.';
    }
    put('plant', 67, 525, 42, 42); put('plant', 790, 525, 42, 42);
    return room;
  }

  function draw(ctx, room, player, drawPlayer, time, target=null) {
    const rect = (x,y,w,h,r,color) => {ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()};
    const ellipse = (x,y,rx,ry,color) => {ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
    const text = (value,x,y,size=11,color='#f3e6bd') => {ctx.font=`600 ${size}px system-ui`;ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(value,x,y)};
    ctx.fillStyle='#14252c';ctx.fillRect(0,0,room.width,room.height);
    rect(24,70,852,585,12,'#263b41');
    rect(40,112,820,528,3,room.floor);
    ctx.strokeStyle='#2b303322';ctx.lineWidth=1;
    for(let x=40;x<=860;x+=41){ctx.beginPath();ctx.moveTo(x,112);ctx.lineTo(x,640);ctx.stroke()}
    for(let y=112;y<=640;y+=41){ctx.beginPath();ctx.moveTo(40,y);ctx.lineTo(860,y);ctx.stroke()}
    rect(35,72,830,40,3,'#3f5255');rect(38,108,824,5,0,'#151f2a55');
    text(room.building.name,450,99,18);
    if(room.onAir){rect(380,120,140,24,6,'#b85155');text('● ON AIR',450,137,13,'#fff0d6');}
    // Windows and a broad, clear central aisle make every room easy to explore.
    for(const x of [88,690]){rect(x,76,120,29,3,'#1d303c');rect(x+4,80,112,21,2,'#b2c7b6');rect(x+58,80,3,21,0,'#4e6564')}
    if(room.building.name!=='CINEMA' && room.building.name!=='WORKSHOP'){
      rect(365,305,170,245,8,'#6d554e35');
      ctx.strokeStyle='#f6d49444';ctx.lineWidth=2;ctx.strokeRect(374,314,152,227);
    }
    rect(390,603,120,37,3,'#234c48');
    text('EXIT  ↓',450,627,14,'#d0edd4');
    rect(400,646,100,8,2,'#d7c398');

    function furniture(f) {
      const {x,y,w,h,kind}=f;
      rect(x+5,y+5,w,h,5,'#17282d33');
      if(kind==='plant' || kind==='flowers'){
        rect(x+7,y+h-20,w-14,20,5,'#9b6d4e');
        ellipse(x+w/2,y+15,w*.49,h*.36,'#3c6e53');
        ellipse(x+w*.37,y+7,w*.28,h*.25,'#668f63');
        if(kind==='flowers')for(let i=0;i<6;i++)ellipse(x+13+(i%3)*20,y+3+Math.floor(i/3)*21,6,6,['#e6ad83','#e4c877','#c8869c'][i%3]);
        if(f.watered)for(let i=0;i<3;i++)ellipse(x+8+i*12,y+30,2,3,'#9cdbdc');
      }else if(kind==='shelf'){
        rect(x,y-14,w,h+14,4,'#6b5143');
        for(let row=0;row<3;row++){
          rect(x+7,y-7+row*h/3,w-14,h/3-5,0,'#342f32');
          for(let i=0;i<Math.floor(w/15)-1-(f.used?1:0);i++)rect(x+11+i*15,y-3+row*h/3,10,h/3-11,1,['#b48d6e','#83a299','#d2bd83','#a0819e'][i%4]);
        }
      }else if(kind==='table'){
        rect(x+7,y+5,w-14,h,4,'#685446');rect(x,y-10,w,h,8,'#c1a078');
        for(const tx of [x-12,x+w-5])rect(tx,y+h/2-10,17,26,4,'#566c65');
        ellipse(x+w/2,y+h/2-10,9,6,'#e5ddbd');ellipse(x+w/2,y+h/2-11,5,3,'#795442');
      }else if(kind==='sofa' || kind==='seat'){
        rect(x,y-15,w,h+15,8,kind==='seat'?'#955c61':'#5d7c79');
        rect(x+8,y-7,w-16,h-1,5,kind==='seat'?'#bc7c7c':'#7f9c8d');
        rect(x,y-17,w,12,5,kind==='seat'?'#724b58':'#486768');
      }else if(kind==='bed'){
        rect(x,y-10,w,h+10,6,'#644f44');rect(x+7,y,w-14,h-9,6,'#c7c8b2');
        rect(x+15,y+8,w-30,40,8,'#e8ddbe');rect(x+7,y+60,w-14,h-70,3,'#758b91');
      }else if(kind==='arcade'){
        rect(x,y-43,w,h+43,6,'#303a4c');rect(x+7,y-34,w-14,20,2,'#ca91b1');
        text('ARCADE',x+w/2,y-20,10,'#201d32');rect(x+9,y-5,w-18,46,3,'#101d2a');
        for(let i=0;i<4;i++)rect(x+17+i*13,y+5+Math.sin(time+i)*3,7,17,1,['#e6bc65','#9bcab4','#b396d2'][i%3]);
        rect(x+4,y+47,w-8,18,2,'#657288');ellipse(x+23,y+52,4,4,'#e0b364');ellipse(x+60,y+53,4,3,'#cf7f85');
        if(f.best!==undefined)text('BEST '+f.best+'/5',x+w/2,y+78,9,'#ffe2a0');
      }else if(kind==='screen'){
        rect(x-6,y-23,w+12,h+23,3,'#172730');rect(x,y-18,w,h+10,2,'#c2d4cc');
        if(f.on){
          ctx.save();ctx.beginPath();ctx.rect(x,y-18,w,h+10);ctx.clip();
          rect(x,y-18,w,h+10,2,'#183b55');
          for(let i=0;i<12;i++){
            const bx=x+((i*55-time*22)% (w+55)+w+55)%(w+55)-25;
            rect(bx,y+6-(i%3)*8,35,55,1,['#41666e','#2a5060','#577f7a'][i%3]);
          }
          ellipse(x+w*.75+Math.sin(time*.5)*35,y-2,12,12,'#f0d28b');
          ctx.restore();text('NOW PLAYING: A NIGHT IN PUZZLEVISION',x+w/2,y-28,10,'#efd598');
        }else{
          text('PUZZLEVISION PICTURES',x+w/2,y+5,24,'#496a70');
          text('PRESS E TO START THE MOVIE',x+w/2,y+24,10,'#55797b');
        }
      }else if(kind==='stage'){
        rect(x,y-12,w,h+12,3,'#2c3e4c');rect(x+8,y-8,w-16,h-2,2,'#66647b');
        rect(x+12,y-8,20,h-2,0,'#905b6b');rect(x+w-32,y-8,20,h-2,0,'#905b6b');
        text(f.label,x+w/2,y+h*.5,Math.min(24,w/13),'#f0ce80');
        for(const tx of [x+46,x+w-46])ellipse(tx,y+8,7,4,room.onAir?'#fff0a0':'#b6a779');
        if(f.playingUntil>time)for(let i=0;i<3;i++)text('♪',x+w*.3+i*45,y+25+Math.sin(time*3+i)*10,25,'#f4d595');
      }else if(kind==='camera'){
        ctx.strokeStyle='#253441';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x+w/2,y+5);ctx.lineTo(x-7,y+h);ctx.moveTo(x+w/2,y+5);ctx.lineTo(x+w+7,y+h);ctx.stroke();
        rect(x-7,y-20,w+14,25,4,'#354c5c');ellipse(x+7,y-23,10,10,'#293b49');ellipse(x+26,y-23,10,10,'#293b49');
        if(room.onAir)ellipse(x+w,y-10,3,3,'#ff6269');
      }else if(kind==='car'){
        for(const tx of [x-6,x+w-7])for(const ty of [y+38,y+h-60])rect(tx,ty,13,42,4,'#263039');
        rect(x,y-10,w,h+10,22,f.repaired?'#74a792':'#698d91');rect(x+15,y+38,w-30,h-100,13,'#a0b6ad');
        rect(x+20,y+44,w-40,45,9,'#334d5d');rect(x+20,y+h-103,w-40,35,6,'#334d5d');
        for(const tx of [x+16,x+w-34])rect(tx,y+5,18,9,3,'#e3dca6');
        if(f.repaired)text('READY!',x+w/2,y+h-22,14,'#f8edb1');
      }else{
        rect(x,y-12,w,h+12,4,'#685748');rect(x-3,y-18,w+6,h-5,4,kind==='oven'?'#91968a':'#baa37f');
        if(kind==='oven'){
          rect(x+10,y+5,w-20,h-25,4,'#35444b');rect(x+18,y+13,w-36,h-43,3,f.used?'#dfa85c':'#b48d65');
        }else if(kind==='desk'){
          rect(x+w/2-25,y-12,50,31,3,'#243b46');rect(x+w/2-21,y-8,42,23,1,f.on||room.onAir?'#a5dbb5':'#394f56');
          rect(x+w/2-27,y+31,54,12,2,'#66777a');
        }else{
          for(let i=0;i<(f.used?2:3);i++)ellipse(x+35+i*(w-70)/2,y+15,12,7,'#e2c796');
        }
      }
      if(f.label && !['stage','screen'].includes(kind))text(f.label,x+w/2,y+h-5,9,'#eee2bf');
      if(f.used){ellipse(x+w-8,y-10,8,8,'#e4c984');text('✓',x+w-8,y-7,10,'#314b47');}
      if(target===f){ctx.strokeStyle='#ffe3a0';ctx.lineWidth=2;ctx.strokeRect(x-4,y-22,w+8,h+26);}
    }
    const objects=room.furniture.map(f=>({depth:f.y+f.h,draw:()=>furniture(f)}));
    objects.push({depth:player.poseDepth||player.y,draw:()=>drawPlayer(player,true)});
    objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.draw());
  }
  window.CityInteriors={create,draw};
})();
