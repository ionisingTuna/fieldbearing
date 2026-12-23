'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { distance, award, point, coordinates, randomFrom, survey, linkPoints, WIDTH } = require('./game');

test('distance is zero at the same point, symmetric and wraps the dateline', () => {
  const a={lat:0,lon:179}, b={lat:0,lon:-179};
  assert.equal(distance(a,a), 0);
  assert.ok(Math.abs(distance(a,b)-222.39)<.01);
  assert.equal(distance(a,b), distance(b,a));
  assert.ok(Math.abs(distance({lat:0,lon:0},{lat:0,lon:180})-20015.11)<.05);
});
test('closer pins score more and signal costs never go below zero', () => {
  assert.equal(award(0), 1000); assert.equal(award(0,450),550);
  assert.equal(award(20000,450),0); assert.ok(award(170)<award(100));
});
test('map projection round trips and reasonable bounds hold', () => {
  const g={lat:-22.5,lon:76.25}; assert.deepEqual(coordinates(...point(g)),g);
  assert.deepEqual(coordinates(-50,900),{lat:-70,lon:-180});
});
test('survey is deterministic for the daily seed, unique and region-diverse', () => {
  const items=Array.from({length:12},(_,id)=>({id,region:id%6}));
  const a=survey(items,randomFrom('2026-12-23'));
  assert.deepEqual(a,survey(items,randomFrom('2026-12-23')));
  assert.notDeepEqual(a,survey(items,randomFrom('2026-12-24')));
  assert.equal(a.length,5); assert.equal(new Set(a.map(v=>v.region)).size,5);
  assert.equal(new Set(survey(items,randomFrom('x'),12)).size,12);
  assert.equal(survey([],randomFrom('x')).length,0);
});
test('map connector crosses the short way at the date line', () => {
  const a=linkPoints([700,100],[20,180]);
  assert.deepEqual(a,[[700,100,WIDTH,140],[0,140,20,180]]);
  assert.deepEqual(linkPoints([20,180],[700,100]),[[20,180,0,140],[WIDTH,140,700,100]]);
  assert.deepEqual(linkPoints([20,30],[40,70]),[[20,30,40,70]]);
  assert.deepEqual(linkPoints([WIDTH,30],[0,70]),[[WIDTH,30,WIDTH,70],[0,30,0,70]]);
});
