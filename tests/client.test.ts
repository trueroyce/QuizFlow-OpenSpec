import test from 'node:test';
import assert from 'node:assert/strict';
import {api,ApiError} from '../src/web/api.js';

test('client transport classifies incomplete responses as unknown, never as accepted',async t=>{
 const original=globalThis.fetch;
 try{
  await t.test('socket closed before headers',async()=>{globalThis.fetch=async()=>{throw new TypeError('synthetic disconnect');};await assert.rejects(api('/test','POST',{}),e=>e instanceof ApiError&&e.code==='UNKNOWN');});
  await t.test('body stream fails after HTTP200 headers',async()=>{globalThis.fetch=async()=>new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{'));c.error(new TypeError('truncated'));}}));await assert.rejects(api('/test','POST',{}),e=>e instanceof ApiError&&e.code==='UNKNOWN'&&e.message.includes('未完整收到'));});
  await t.test('malformed proxy body cannot become a success',async()=>{globalThis.fetch=async()=>new Response('<html>gateway error</html>',{status:502});await assert.rejects(api('/test','POST',{}),e=>e instanceof ApiError&&e.code==='UNKNOWN');});
  await t.test('known rejection and fully received acceptance retain server meaning',async()=>{globalThis.fetch=async()=>Response.json({code:'ACTIVITY_ENDED',message:'活動已結束'},{status:409});await assert.rejects(api('/test','POST',{}),e=>e instanceof ApiError&&e.code==='ACTIVITY_ENDED');globalThis.fetch=async()=>Response.json({status:'accepted',answers:{q:'raw'}});assert.deepEqual(await api('/test','POST',{}),{status:'accepted',answers:{q:'raw'}});});
 }finally{globalThis.fetch=original;}
});
