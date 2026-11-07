import { createCipheriv, createDecipheriv, createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
export const digest = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
export function hashPassword(password: string) { const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(password,salt,32).toString('hex'); }
export function verifyPassword(password: string, stored: string) { const [salt,hex]=stored.split(':');if(!salt||!hex)return false;const actual=scryptSync(password,salt,32);const expected=Buffer.from(hex,'hex');return actual.length===expected.length && timingSafeEqual(actual,expected); }
export function groupPassword() { const chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';return Array.from({length:12},()=>chars[randomInt(chars.length)]).join(''); }
export function encrypt(text:string,key:string) { const iv=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv);const value=Buffer.concat([cipher.update(text,'utf8'),cipher.final()]);return [iv.toString('hex'),cipher.getAuthTag().toString('hex'),value.toString('hex')].join(':'); }
export function decrypt(text:string,key:string) { const [iv,tag,value]=text.split(':');const cipher=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),Buffer.from(iv,'hex'));cipher.setAuthTag(Buffer.from(tag,'hex'));return Buffer.concat([cipher.update(Buffer.from(value,'hex')),cipher.final()]).toString('utf8'); }
export class AppError extends Error { constructor(public code:string, public status=422, message='輸入資料不完整或不符合規則'){super(message);} }
export function requireValue(condition:unknown, code='VALIDATION_ERROR', status=422, message?:string):asserts condition {if(!condition)throw new AppError(code,status,message);}
export const developmentLimits={groupsMin:2,groupsMax:20,answerLength:2000,maxBytes:10*1024*1024,maxExpanded:50*1024*1024,questions:50,parts:100,status:'PROPOSED'} as const;

export function canonical(value:any):string {return JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);}
