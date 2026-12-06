(() => {
  'use strict';
  let audio;
  function playTune() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      audio ||= new Audio();
      audio.resume().catch(() => {});
      [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 261.63].forEach((hz,i) => {
        const oscillator=audio.createOscillator(), gain=audio.createGain(), start=audio.currentTime+i*.18;
        oscillator.type='triangle'; oscillator.frequency.value=hz;
        gain.gain.setValueAtTime(0,start); gain.gain.linearRampToValueAtTime(.035,start+.02); gain.gain.exponentialRampToValueAtTime(.001,start+.17);
        oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(start); oscillator.stop(start+.18);
        oscillator.onended=()=>{oscillator.disconnect();gain.disconnect()};
      });
    } catch (_) { /* The animated notes still work when audio is unavailable. */ }
  }
  function label(room,f) {
    if(['seat','sofa','bench','table'].includes(f.kind))return 'Sit down';
    if(f.kind==='bed')return 'Rest on the bed';
    if(f.kind==='arcade')return 'Play Catch the Signal';
    if(f.kind==='plant')return f.watered?'Check the plant':'Water the plant';
    if(f.kind==='flowers')return 'Pick a bouquet';
    if(f.kind==='car')return f.repaired?'Check the repaired car':'Repair the car';
    if(f.kind==='fountain')return f.on?'Turn down the fountain':'Turn up the fountain';
    if(f.kind==='screen')return f.on?'Stop the movie':'Start the movie';
    if(room.building.name==='PUZZLEVISION' && ['stage','camera','desk'].includes(f.kind))return room.onAir?'End your broadcast':'Start your broadcast';
    if(['MUSIC HOUSE','RECORD SHOP'].includes(room.building.name)&&f.kind==='stage')return 'Play a tune';
    if(f.kind==='oven')return 'Bake a pastry';
    if(f.kind==='desk')return 'Use the computer';
    if(room.building.name==='COFFEE & CO')return f.kind==='shelf'?'Read the menu':'Get a coffee';
    if(room.building.name==='PIZZA PALACE')return f.kind==='shelf'?'Read the menu':'Get a pizza slice';
    return ({BAKERY:'Take a pastry',FLOWERS:'Pick a bouquet','BOOK CORNER':'Read and take a book','RECORD SHOP':'Choose a record','MUSIC HOUSE':'Browse the music','POST OFFICE':'Collect your parcel','HOTEL AURORA':'Check in',WORKSHOP:'Use the tools',MARKET:'Take an apple'})[room.building.name] || 'Look around';
  }
  function use(room,f,api) {
    if(['seat','sofa','bench','table','bed'].includes(f.kind)){
      if(room && room.building.name==='CINEMA'){const screen=room.furniture.find(f=>f.kind==='screen');if(screen)screen.on=true;}
      api.pose(f,f.kind==='bed'?'resting':'sitting');
      api.say(f.kind==='bed'?'A little rest. Press E or move to get up.':'Take a seat! Press E or move to stand up.');return;
    }
    if(f.kind==='arcade'){api.arcade(f);return}
    if(f.kind==='plant'){f.watered=true;api.say('You watered the plant. A little care goes a long way!');return}
    if(f.kind==='fountain'){f.on=!f.on;api.say(f.on?'The fountain splashes higher!':'The fountain is calm again.');return}
    if(f.kind==='car'){f.repaired=true;api.say('You fixed the engine. The car is ready to go!');return}
    if(f.kind==='screen'){f.on=!f.on;api.say(f.on?'The movie is rolling! Find a seat and enjoy the show.':'You stopped the projector.');return}
    if(room.building.name==='PUZZLEVISION' && ['stage','camera','desk'].includes(f.kind)){
      room.onAir=!room.onAir;api.say(room.onAir?'ON AIR! Your Puzzlevision show is broadcasting across the city.':'Broadcast ended. Great show, Mr. Puzzles!');return;
    }
    if(['MUSIC HOUSE','RECORD SHOP'].includes(room.building.name)&&f.kind==='stage'){
      f.playingUntil=api.time()+3;playTune();api.say('A little Puzzlevision melody fills the room.');return;
    }
    if(f.kind==='desk'){f.on=!f.on;api.say(f.on?'Computer on. Welcome back, Mr. Puzzles.':'You switched off the computer.');return}
    if(['COFFEE & CO','PIZZA PALACE'].includes(room.building.name)&&f.kind==='shelf'){
      api.say(room.building.name==='COFFEE & CO'?'MENU: Fresh coffee and cinnamon pastries. Try the counter!':'MENU: A fresh slice of margherita pizza. Try the counter!');return;
    }
    if(room.building.name==='WORKSHOP'){
      f.on=true;api.say('You checked the tools. Try repairing the car beside the workbench.');return;
    }
    const item=f.kind==='flowers'?'Bouquet':f.kind==='oven'?'Pastry':({BAKERY:'Pastry','COFFEE & CO':'Coffee','PIZZA PALACE':'Pizza slice',FLOWERS:'Bouquet','BOOK CORNER':'Storybook','RECORD SHOP':'Vinyl record','MUSIC HOUSE':'Sheet music','POST OFFICE':'Parcel','HOTEL AURORA':'Room key',MARKET:'Apple'})[room.building.name];
    if(item){f.used=true;api.collect(item);if(item==='Vinyl record')playTune();}
    else {f.on=!f.on;api.say(f.on?'You switched it on.':'You switched it off.');}
  }
  window.CityInteractions={label,use};
})();
