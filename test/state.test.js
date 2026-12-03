import test from 'node:test';import assert from 'node:assert/strict';import {freshState,canTravel,defeatWolf,completeQuest,saveState,loadState} from '../dist/state.js';
test('teleport stays locked until witch defeated, then opens for return and free play',()=>{const s=freshState();for(const stage of ['meet','board','ask','forest','witch']){s.stage=stage;assert.equal(canTravel(s),false);}s.stage='return';assert.equal(canTravel(s),true);s.mode='freeplay';s.stage='meet';assert.equal(canTravel(s),true);});
test('eight unique wolves unlock witch, duplicate victories do not count',()=>{const s=freshState();s.stage='forest';for(let i=1;i<=7;i++)defeatWolf(s,'wolf'+i);defeatWolf(s,'wolf1');assert.equal(s.stage,'forest');assert.equal(s.wolves.length,7);defeatWolf(s,'wolf8');assert.equal(s.stage,'witch');});
test('emerald and chapter completion can only be earned once',()=>{const s=freshState();assert.equal(completeQuest(s),false);s.stage='return';assert.equal(completeQuest(s),false);s.stage='paper';assert.equal(completeQuest(s),true);assert.equal(completeQuest(s),false);assert.equal(s.emeralds,1);assert.equal(defeatWolf(s,'wolf1'),false);});
test('freeplay cannot complete or restart the quest',()=>{const s=freshState();s.mode='freeplay';s.stage='paper';assert.equal(completeQuest(s),false);assert.equal(defeatWolf(s,'wolf1'),false);});
test('save roundtrip, corruption recovery, and storage denial',()=>{let value=null;const storage={getItem:()=>value,setItem:(k,v)=>value=v};const s=freshState();s.stage='forest';s.wolves=['wolf1'];s.x=234;s.playSeconds=70;assert.equal(saveState(s,storage),true);assert.deepEqual(loadState(storage),s);value='broken';assert.equal(loadState(storage),null);assert.equal(saveState(s,{setItem(){throw Error('quota')}}),false);});

test('old completions reopen at the smithy lead while new ones stay complete', () => {
  const legacy = { ...freshState(), completed: true, stage: 'done', emeralds: 1, mode: 'freeplay', area: 'forest', coins: 33 };
  delete legacy.paperDefeated;
  const resumed = loadState({ getItem: () => JSON.stringify(legacy) });
  assert.equal(resumed.stage, 'smith');
  assert.equal(resumed.area, 'town');
  assert.equal(resumed.mode, 'chapter');
  assert.equal(resumed.completed, false);
  assert.equal(resumed.emeralds, 1);
  assert.equal(resumed.coins, 33);
  resumed.stage = 'paper';
  assert.equal(completeQuest(resumed), true);
  assert.deepEqual(loadState({ getItem: () => JSON.stringify(resumed) }), resumed);
});
