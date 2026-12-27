import test from 'node:test'
import assert from 'node:assert/strict'
import {previousWeek, weeklyPoints} from '../site/progress.js'

const player = {id:42, rank:1, overall:4.125}
const data = {
  updated:'2026-03-10T03:30:00Z', // March 9 in New York, across the DST change
  history:{
    '2026-02-21':[[42,3]],
    '2026-03-02':[[1,5],[42,4]],
    '2026-03-07':[[42,4.1]]
  }
}

test('the baseline must be exactly seven Eastern dates earlier',()=>{
  assert.equal(previousWeek(data).ranks.get(42),2)
  assert.equal(previousWeek({...data, updated:'2026-03-10T04:30:00Z'}),null)
})

test('weekly samples keep gaps and include the partial week',()=>{
  const points = weeklyPoints(data,player)
  assert.deepEqual(points.map(p=>p.label),['2026-02-21','2026-02-28','2026-03-07','2026-03-09'])
  assert.deepEqual(points.map(p=>p.overall),[3,undefined,4.1,4.125])
  assert.equal(points[1].rank,null)
  assert.equal(points[1].status,'No snapshot')
  assert.equal(weeklyPoints({...data,updated:'2026-03-07T20:00:00Z'},player).length,3)
})

test('a late qualifier still has a slot for every week since opening week',()=>{
  const points = weeklyPoints(data,{...player,id:99})
  assert.equal(points[0].label,'2026-02-21')
  assert.equal(points[0].status,'Unranked')
  assert.equal(points[0].rank,null)
  assert.equal(points.length,4)
  assert.equal(points.at(-1).overall,player.overall)
})
