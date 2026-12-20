// Copy/run in /tmp/tree-tools after npm install --prefix /tmp/tree-tools meshoptimizer.
import {MeshoptSimplifier} from 'meshoptimizer';
import fs from 'node:fs';
await MeshoptSimplifier.ready;
const p=fs.readFileSync('/tmp/tree-tools/pos.bin'),i=fs.readFileSync('/tmp/tree-tools/ix.bin');
const positions=new Float32Array(p.buffer,p.byteOffset,p.byteLength/4),indices=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4);
const [out]=MeshoptSimplifier.simplify(indices,positions,3,Number(process.argv[2]),.02);
fs.writeFileSync('/tmp/tree-tools/out.bin',new Uint8Array(out.buffer,out.byteOffset,out.byteLength));