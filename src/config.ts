import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './server/security.js';
export const projectRoot = fileURLToPath(new URL('../', import.meta.url));
export interface Config { lanAuto?:boolean; joinBaseUrl?:string; lanHost?:string; dataDir: string; dbPort: number; apiPort: number; webPort: number; dbPassword: string; appPassword: string; encryptionKey: string; teacherOwnerId: string; teacherHash: string }
function port(value: string | undefined, fallback: number): number {
  const result = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(result) || result < 1024 || result > 65535) throw new Error('Invalid local port');
  return result;
}
export function loadConfig(): Config {
  if(process.env.QF_LAN_AUTO!==undefined&&!['0','1'].includes(process.env.QF_LAN_AUTO))throw new Error('QF_LAN_AUTO must be 0 or 1');
  const lanAuto=process.env.QF_LAN_AUTO==='1';
  const lanHost=process.env.QF_LAN_HOST,joinBaseUrl=process.env.QF_JOIN_BASE_URL;
  if(lanHost||joinBaseUrl){
    if(!lanHost||!joinBaseUrl||!(/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(lanHost))||!/^\d+\.\d+\.\d+\.\d+$/.test(lanHost)||lanHost.split('.').some(x=>Number(x)>255))throw new Error('LAN requires an explicit private IPv4 and join URL');
    const u=new URL(joinBaseUrl);if(u.protocol!=='http:'||u.hostname!==lanHost||u.port!==String(port(process.env.QF_WEB_PORT,5173))||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw new Error('Join URL must exactly match the private LAN web origin');
  }
  const id = createHash('sha256').update(projectRoot).digest('hex').slice(0, 12);
  const dataDir = process.env.QF_DATA_DIR ?? join(homedir(), '.quizflow-local', id);
  if (!isAbsolute(dataDir)) throw new Error('QF_DATA_DIR must be absolute');
  mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  chmodSync(dataDir, 0o700);
  const file = join(dataDir, 'config.json');
  if (!existsSync(file)) {
    try { writeFileSync(file, JSON.stringify({ dbPassword: randomBytes(32).toString('hex') }) + '\n', { mode: 0o600, flag: 'wx' }); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
  }
  chmodSync(file, 0o600);
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  if (!saved.appPassword || !saved.teacherOwnerId || !saved.encryptionKey || !saved.teacherHash) {
    const teacherPassword = randomBytes(18).toString('base64url');
    Object.assign(saved, { appPassword: randomBytes(32).toString('hex'), encryptionKey: randomBytes(32).toString('hex'), teacherOwnerId: randomUUID(), teacherHash: hashPassword(teacherPassword) });
    writeFileSync(join(dataDir,'teacher-password.txt'),teacherPassword+'\n',{mode:0o600,flag:'wx'});
    writeFileSync(file,JSON.stringify(saved)+'\n',{mode:0o600});
  }
  if (!saved || typeof saved !== 'object' || !('dbPassword' in saved) || typeof saved.dbPassword !== 'string' || !/^[a-f0-9]{64}$/.test(saved.dbPassword)) {
    throw new Error('Local configuration invalid; preserve existing files and restore configuration');
  }
  return { lanAuto,joinBaseUrl,lanHost, dataDir, dbPassword: saved.dbPassword, appPassword:saved.appPassword, encryptionKey:saved.encryptionKey, teacherOwnerId:saved.teacherOwnerId, teacherHash:saved.teacherHash, dbPort: port(process.env.QF_DB_PORT, 55432), apiPort: port(process.env.QF_API_PORT, 3000), webPort: port(process.env.QF_WEB_PORT, 5173) };
}
