import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deliveryEstimate} from '../supabase/functions/_shared/delivery-rates.mjs';

test('delivery slabs use the larger packed weight and charge per parcel',()=>{
 const items=[{id:'laptop',qty:2}];
 const profiles={laptop:{weightKg:2.8,lengthCm:48,widthCm:35,heightCm:12}};
 assert.equal(deliveryEstimate(items,'tamil_nadu',profiles).fee,858);
 assert.equal(deliveryEstimate(items,'rest_of_india',profiles).fee,1298);
 assert.equal(deliveryEstimate(items,'pickup').fee,0);
 assert.equal(deliveryEstimate(items,'tamil_nadu').fee,null);
 for(const [weightKg,tn,india] of [[0.5,99,129],[1,149,179],[2,229,349],[5,429,649],[10,749,1199],[10.01,null,null]]){
  const profile={laptop:{weightKg,lengthCm:10,widthCm:10,heightCm:10}};
  assert.equal(deliveryEstimate([{id:'laptop',qty:1}],'tamil_nadu',profile).fee,tn);
  assert.equal(deliveryEstimate([{id:'laptop',qty:1}],'rest_of_india',profile).fee,india);
 }
});
