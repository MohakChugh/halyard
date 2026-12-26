// Shared 44-bone humanoid rig. Every bone's rest orientation is identity (model axes), so a bone's
// global rotation is simply "how far it has turned away from the rest pose".
const F = s => [['thA','hand'],['thB','thA'],['ixA','hand'],['ixB','ixA'],['mdA','hand'],['mdB','mdA'],['rgA','hand'],['rgB','rgA'],['pkA','hand'],['pkB','pkA']].map(([a,b]) => [a + s, b + s]);
const ARM = s => [['clav' + s, 'chest'], ['uarm' + s, 'clav' + s], ['farm' + s, 'uarm' + s], ['ftw' + s, 'farm' + s], ['hand' + s, 'ftw' + s]];
const LEG = s => [['thigh' + s, 'hips'], ['shin' + s, 'thigh' + s], ['foot' + s, 'shin' + s], ['toe' + s, 'foot' + s]];
const LIST = [['hips', null], ['spine1', 'hips'], ['spine2', 'spine1'], ['chest', 'spine2'], ['neck', 'chest'], ['head', 'neck'],
  ...ARM('L'), ...ARM('R'), ...LEG('L'), ...LEG('R'), ...F('L'), ...F('R')];
export const BONES = LIST.map(b => b[0]);
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
export const PARENT = LIST.map(b => b[1] ? B[b[1]] : -1);
export const NB = BONES.length, NBODY = 24; // first 24 = body, rest = fingers
