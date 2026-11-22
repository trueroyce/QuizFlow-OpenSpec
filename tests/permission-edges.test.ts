import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {randomBytes, randomUUID} from 'node:crypto';
import {loadConfig} from '../src/config.js';
import {startDatabase} from '../tools/database.js';
import {migrate} from '../tools/migrate.js';
import {createPool} from '../src/server/database.js';
import {createApp} from '../src/server/app.js';
import {digest, hashPassword} from '../src/server/security.js';

test('bonus API permission and revoked-session matrix preserves business data', async t => {
  const socket = createServer();
  await new Promise<void>(resolve => socket.listen(0, '127.0.0.1', resolve));
  const port = (socket.address() as {port:number}).port;
  await new Promise<void>(resolve => socket.close(() => resolve()));
  const password = randomBytes(24).toString('hex');
  const dataDir = await mkdtemp(join(tmpdir(),'qf-permissions-'));
  let db:Awaited<ReturnType<typeof startDatabase>> | undefined;
  let adminPool:ReturnType<typeof createPool> | undefined;
  let appPool:ReturnType<typeof createPool> | undefined;
  let app:Awaited<ReturnType<typeof createApp>> | undefined;
  try {
    // loadConfig creates files, so point it at the fixture before calling it.
    const previousDataDir = process.env.QF_DATA_DIR;
    process.env.QF_DATA_DIR = dataDir;
    const config = (() => {
      try {
        return {...loadConfig(), dbPort:port, teacherHash:hashPassword(password), teacherOwnerId:randomUUID()};
      } finally {
        if (previousDataDir === undefined) delete process.env.QF_DATA_DIR;
        else process.env.QF_DATA_DIR = previousDataDir;
      }
    })();
    db = await startDatabase(config);
    const admin = createPool(config, 'quizflow', true);
    adminPool = admin;
    await migrate(config);
    appPool = createPool(config);
    app = await createApp(appPool, config);
    const call = (method:any, url:string, payload?:any, cookie?:string) => app!.inject({
      method,url,payload,headers:{origin:`http://127.0.0.1:${config.webPort}`,...(cookie?{cookie}:{})}});
    const login = async () => {
      const r = await call('POST','/api/teacher/session',{password});
      assert.equal(r.statusCode,200);
      return String(r.headers['set-cookie']).split(';')[0];
    };
    const owner = await login();
    const foreign = await login();
    await admin.query('UPDATE sessions SET owner_id=$1 WHERE token_hash=$2',
      [randomUUID(),digest(foreign.split('=')[1])]);
    const revoked = await login();
    assert.equal((await call('POST','/api/logout',{role:'teacher'},revoked)).statusCode,200);
    const expired = await login();
    await admin.query("UPDATE sessions SET last_seen=now()-interval '9 hours' WHERE token_hash=$1",
      [digest(expired.split('=')[1])]);
    const created = await call('POST','/api/activities',{name:'合成權限測試',groupCount:2},owner);
    assert.equal(created.statusCode,200);
    const base = `/api/activities/${created.json().id}`;
    assert.equal((await call('POST',base+'/example',{kind:'single'},owner)).statusCode,200);
    assert.equal((await call('POST',base+'/mapping-confirm',{},owner)).statusCode,200);
    const info = (await call('GET',base+'/join-info',undefined,owner)).json();
    const joined = await call('POST','/api/member/session',{
      code:info.code,groupName:info.groups[0].name,password:info.groups[0].password});
    assert.equal(joined.statusCode,200);
    const member = String(joined.headers['set-cookie']).split(';')[0];
    const state = async () => {
      const result:Record<string,unknown> = {};
      for (const name of ['activities','activity_groups','questions','submissions','judgements','activity_events']) {
        result[name] = (await admin.query(`SELECT row_to_json(t)::text AS row FROM ${name} t ORDER BY row_to_json(t)::text`)).rows;
      }
      return result;
    };
    const routes:[string,string,unknown][] = [
      ['GET','rounds',undefined],['GET','join-link',undefined],
      ['PUT','settings',{mode:'correctness',showText:true}],
      ['PUT','judgement',{submissionId:randomUUID(),partId:randomUUID(),correct:true}],
      ['POST','publish',{}],['POST','next-round',{}],
    ];
    for (const phase of ['WAITING','ACTIVE','ENDED']) {
      if (phase==='ACTIVE') assert.equal((await call('POST',base+'/start',{},owner)).statusCode,200);
      if (phase==='ENDED') assert.equal((await call('POST',base+'/end',{},owner)).statusCode,200);
      assert.equal((await call('GET',base+'/rounds',undefined,owner)).statusCode,200);
      for (const [actor,cookie,expected] of [
        ['anonymous',undefined,401],['member',member,401],['foreign owner',foreign,403],
        ['logged out',revoked,401],['idle expired',expired,401],
      ] as const) {
        await t.test(`${phase}: ${actor}`,async () => {
          const before = await state();
          for (const [method,path,payload] of routes) {
            const response = await call(method,base+'/'+path,payload,cookie);
            assert.equal(response.statusCode,expected,`${method} ${path}: ${response.body}`);
            for (const group of info.groups) assert.ok(!response.body.includes(group.password));
            assert.deepEqual(await state(),before,`${method} ${path} mutated business data`);
          }
        });
      }
    }
  } finally {
    try {
      if (app) await app.close();
      else await appPool?.end();
    } finally {
      try { await adminPool?.end(); }
      finally {
        await db?.stop();
        await rm(dataDir, {recursive:true, force:true, maxRetries:3});
      }
    }
  }
});
