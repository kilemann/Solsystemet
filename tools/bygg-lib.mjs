/* Pakker tredjepartsbibliotekene til lib/. Kjøres bare når de skal oppdateres:
   npm i --no-save three@0.188.0 astronomy-engine@2.1.19 esbuild && node tools/bygg-lib.mjs */
import { build } from "esbuild";
const felles = { bundle: true, minify: true, format: "esm", target: "es2022", legalComments: "eof" };
const navn = ["WebGLRenderer","Scene","PerspectiveCamera","ShaderMaterial","Mesh","LineLoop","Line","Points","SphereGeometry",
  "RingGeometry","CylinderGeometry","BoxGeometry","LatheGeometry","PlaneGeometry","BufferGeometry","BufferAttribute","Vector2","Vector3","Matrix4","TextureLoader","DataTexture",
  "SRGBColorSpace","RepeatWrapping","BackSide","DoubleSide","AdditiveBlending","Color"];
await build({ ...felles, stdin: { contents: `export {${navn}} from "three";`, resolveDir: process.cwd() }, outfile: "lib/three.js" });
await build({ ...felles, stdin: { contents: `export * from "astronomy-engine";`, resolveDir: process.cwd() }, outfile: "lib/astronomy.js" });
