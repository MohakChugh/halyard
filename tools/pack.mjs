// Tiny binary container: [u32 jsonLen][json][pad][typed arrays...], deflated
import zlib from 'node:zlib';
export const unpack = file => { const b = zlib.inflateSync(file), n = b.readUInt32LE(0); return { meta: JSON.parse(b.subarray(4, 4 + n)), b, n }; };
export function pack(meta, arrays){ const parts=[]; let off=0; const desc={};
  for(const [k,a] of Object.entries(arrays)){ off=(off+3)&~3; desc[k]={t:a.constructor.name,o:off,n:a.length}; parts.push([off,Buffer.from(a.buffer,a.byteOffset,a.byteLength)]); off+=a.byteLength; }
  let j=Buffer.from(JSON.stringify({...meta,arrays:desc})); while((j.length+4)%4) j=Buffer.concat([j,Buffer.from(' ')]);
  const out=Buffer.alloc(4+j.length+off); out.writeUInt32LE(j.length,0); j.copy(out,4); for(const [o,b] of parts) b.copy(out,4+j.length+o); return zlib.deflateSync(out,{level:9}); }
