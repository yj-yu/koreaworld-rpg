import {towerLobby} from './tower-lobby.mjs';
import {facade} from './mullae-glass.mjs';
import {gardenCourt} from './mullae-court.mjs';
import {apartment} from './mullae-leaders.mjs';
import {steppedWing} from './mullae-central.mjs';

export async function leaders(site){
  const k=towerLobby(site,8.67,facade(true),{
    stone:0x875246,trim:0x43312e,metal:0xc49876,span:3.73,blade:true,
  });
  for(const {door,label} of site.towers)k.entrance(door,label);
  k.entrance(0,'정원',22.1);
  const park=gardenCourt(k);
  const landings=site.towers.map((t,i)=>apartment(k,t,i));
  return k.finish([...landings,park]);
}

export async function central(site){
  const k=towerLobby(site,7.1,facade(false),{
    stone:0x90827e,trim:0x756863,metal:0xc9cfca,span:4.47,
  });
  k.entrance(2,site.sign);
  return k.finish([steppedWing(k)]);
}
