import test from 'node:test';
import assert from 'node:assert/strict';
import { intakeWarning } from '../lib/weChatIntake.ts';
const ok = { id: 2, is_active: true, status: 'connected', group_ids: ['a'], message_listener_ready: true };
for (const [name, values, expected] of [
  ['offline', {status:'disconnected'}, 'offline'],
  ['Original app missing', {status:'error', last_error:'Weixin.exe missing'}, 'offline'],
  ['generic error', {status:'error'}, 'interrupted'],
  ['listener down', {message_listener_ready:false}, 'listener'],
  ['groups missing', {group_ids:[]}, 'groups'],
  ['unreachable', {status:'unavailable'}, 'unknown'],
  ['inactive', {is_active:false}, 'unknown'],
  ['wrong account', {id:3}, 'unknown'],
]) test(name, () => {
  assert.equal(intakeWarning([{...ok, ...values}]), expected);
  assert.equal(intakeWarning([ok]), null);
});
test('missing response', () => assert.equal(intakeWarning(), 'unknown'));
