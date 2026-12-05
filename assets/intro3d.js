import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Absolute URL - this module is loaded from a different relative
// depth on each page (./ vs ../), so there's no single relative path
// that would work everywhere.
const MODEL_URL = '/assets/models/intermission_logo.glb';

// Loaded once and cached - both the header logo and the transition
// logo need the same model, and this avoids fetching the 252KB file
// twice on every single page load.
let modelPromise = null;
function loadModel() {
  if (!modelPromise) {
    const loader = new GLTFLoader();
    modelPromise = new Promise((resolve, reject) => {
      loader.load(MODEL_URL, (gltf) => resolve(gltf.scene), undefined, reject);
    });
  }
  return modelPromise;
}

// Exposed globally so script.js's entrance-transition timing can wait
// for this before hiding the overlay - otherwise, on a slow
// connection, the overlay could disappear before the model has
// actually appeared in it.


// The exported mesh isn't centered at its own local origin, so
// rotating it directly would make it visibly wobble/orbit rather than
// spin cleanly in place. Wrapping a fresh clone in a pivot group
// offset by its own bounding-box center fixes this - the pivot is
// what gets rotated, never the model itself.
function createCenteredInstance(sourceScene) {
  const instance = sourceScene.clone(true);

  // Backface culling (Three.js's default) only renders triangles whose
  // normal points toward the camera - if the camera ends up on the
  // side the mesh's winding order treats as "behind," the whole thing
  // would render invisible even with correct positioning. Forcing
  // double-sided materials removes this failure mode entirely.
  instance.traverse((child) => {
    if (child.isMesh && child.material) {
      child.material.side = THREE.DoubleSide;
    }
  });

  const box = new THREE.Box3().setFromObject(instance);
  const center = box.getCenter(new THREE.Vector3());
  instance.position.sub(center);

  const pivot = new THREE.Group();
  pivot.add(instance);

  // Auto-detects the model's own depth (extrusion) and up (rotation)
  // axes from its actual geometry, rather than assuming a fixed
  // convention - the exported model's thinnest bounding-box dimension
  // is almost certainly the extrusion/depth axis for a flat logo (the
  // camera needs to look down this to see the flat face rather than
  // an edge-on sliver), and the middle dimension is the model's own
  // vertical direction (the axis to spin around so the camera sees
  // front, then edge, then back, then edge again as it turns).
  const size = box.getSize(new THREE.Vector3());
  const dims = [
    { axis: 'x', value: size.x },
    { axis: 'y', value: size.y },
    { axis: 'z', value: size.z },
  ].sort((a, b) => a.value - b.value);

  return { pivot, depthAxis: dims[0].axis, upAxis: dims[1].axis };
}

function createScene(canvas) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  return { scene, camera, renderer };
}

// Called once the model's depth axis is known (detected from its
// geometry, since it isn't assumed) - the key light needs to come
// from roughly the same direction as the camera to actually work as
// front-lighting; positioning it before that axis is known would put
// it in the wrong place entirely.
function addLighting(scene, depthAxis) {
  // Front-facing key light - as the logo turns, faces angling away
  // from this fall into shadow, which is what actually sells the
  // depth as it rotates.
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  const lightPos = new THREE.Vector3(0.3, 0.3, 0.3);
  lightPos[depthAxis] = 3;
  keyLight.position.copy(lightPos);
  scene.add(keyLight);

  // Dim ambient fill so the shadowed sides read as dark grey rather
  // than dropping to pure black.
  const fillLight = new THREE.AmbientLight(0xffffff, 0.35);
  scene.add(fillLight);
}


function fitCameraToObject(camera, pivot, depthAxis, upAxis) {
  const box = new THREE.Box3().setFromObject(pivot);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  // 1.067 instead of 1.6 - moving the camera closer makes the model
  // appear ~50% larger on screen (apparent size scales inversely with
  // distance for a perspective camera: 1.6 / 1.5 = 1.067).
  const fitDist = ((maxDim / 2) / Math.tan((camera.fov * Math.PI) / 360)) * 1.067;

  const position = new THREE.Vector3();
  position[depthAxis] = fitDist;
  camera.position.copy(position);

  // Negative, not positive - confirmed by direct visual feedback that
  // positive rendered upside down for this model's orientation.
  const up = new THREE.Vector3();
  up[upAxis] = -1;
  camera.up.copy(up);

  camera.lookAt(0, 0, 0);
}

function resizeRendererToCanvas(renderer, camera, canvasEl) {
  const rect = canvasEl.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function easeOutQuad(t) {
  return 1 - Math.pow(1 - t, 2);
}

async function runIntro(){
  const app=window.IMTransition,canvas=document.querySelector('.intro-mark canvas');
  if(!app||!canvas||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const source=await loadModel();
  const {scene,camera,renderer}=createScene(canvas);
  const {pivot,depthAxis,upAxis}=createCenteredInstance(source);
  scene.add(pivot);addLighting(scene,depthAxis);fitCameraToObject(camera,pivot,depthAxis,upAxis);
  const root=document.documentElement;
  let raf=0,angle=0,last=0,pending=null;
  const turn=Math.PI*2,period=2000/1.05;
  function draw(){pivot.rotation[upAxis]=-angle;renderer.render(scene,camera)}
  function tick(t){
    if(!raf)return;
    const delta=last?Math.min(t-last,100):0;last=t;
    const before=angle;
    angle+=delta*turn/period;
    if(pending&&t>=pending.earliest&&Math.floor(angle/turn)>Math.floor(before/turn)){
      angle=0;draw();const finish=pending.resolve;pending=null;raf=0;last=0;finish();return;
    }
    if(angle>turn*100)angle%=turn;
    draw();raf=requestAnimationFrame(tick);
  }
  app.spin={
    prepare(){
      if(raf)return;
      angle=0;resizeRendererToCanvas(renderer,camera,canvas);draw();
      root.classList.add('intro-model-ready');
    },
    start(){
      if(raf)return;
      resizeRendererToCanvas(renderer,camera,canvas);draw();
      root.classList.add('intro-model-ready');
      last=0;raf=requestAnimationFrame(tick);
    },
    front(minimum=0){
      return new Promise(resolve=>{
        if(pending)pending.resolve();
        pending={resolve,earliest:performance.now()+minimum};
      });
    },
    stop(){
      if(raf)cancelAnimationFrame(raf);
      raf=0;last=0;angle=0;
      if(pending){pending.resolve();pending=null}
      draw();
    }
  };
  // Late model downloads stay invisible until the next intentional transition.
}
runIntro().catch(err=>console.warn('3D logo fallback:',err));
