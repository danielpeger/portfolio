import * as THREE from "three";
import { createControls } from "./dragging.js";

// `span` is the world-space length that should fill the shorter side.
// Leave it at 0 to keep one world unit equal to one CSS pixel.
export function init(
  container = document.getElementById("container"),
  { interactive = true, span = 0 } = {}
) {
  let camera, scene, renderer;

  createScene();
  createRenderer();
  createCamera();
  if (interactive) createControls(camera, renderer, scene);

  scene.add(new THREE.AmbientLight(0xf0f0f0, 3));

  const observer = new ResizeObserver(() => resize());
  observer.observe(container);

  return {
    container,
    camera,
    scene,
    renderer,
    dispose() {
      observer.disconnect();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };

  function resize() {
    const { w, h } = sizeFromContainer(container);
    if (w < 1 || h < 1) return;
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.zoom = span > 0 ? Math.min(w, h) / span : 1;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function createCamera() {
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 5000);
    camera.position.set(0, 0, 1000);
    camera.lookAt(0, 0, 0);
    resize();
    scene.add(camera);
  }

  function sizeFromContainer(el) {
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  }

  function createScene() {
    scene = new THREE.Scene();
  }

  function createRenderer() {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);
  }
}
