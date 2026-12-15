import { init } from "./initialization.js";
import { draw } from "./code.js";

// The disk in code.js is 400 units across (SCALE 200). A larger span zooms
// out, so the circle takes a smaller share of the frame.
const SPAN = 600;

const CSS = `
  :host {
    display: block;
    width: 100%;
    aspect-ratio: 5 / 4;
    position: relative;
    overflow: hidden;
    background: #1f2020;
  }

  #container {
    position: absolute;
    inset: 0;
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

class VoronoiCircle extends HTMLElement {
  #view;
  #update;
  #frame = 0;
  #elapsed = 0;
  #last = 0;
  #running = false;
  #visible = false;
  #observer;

  connectedCallback() {
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = CSS;
      const container = document.createElement("div");
      container.id = "container";
      root.append(style, container);
    }

    if (!this.#observer) {
      this.#observer = new IntersectionObserver((entries) => {
        this.#visible = entries.some((entry) => entry.isIntersecting);
        this.#sync();
      });
      document.addEventListener("visibilitychange", this.#onVisibility);
    }
    this.#observer.observe(this);
  }

  disconnectedCallback() {
    this.#stop();
    this.#observer?.disconnect();
  }

  #onVisibility = () => {
    this.#sync();
  };

  #sync() {
    if (this.#visible && !document.hidden) this.#start();
    else this.#stop();
  }

  #mount() {
    const container = this.shadowRoot.querySelector("#container");
    this.#view = init(container, { interactive: false, span: SPAN });
    this.#update = draw(this.#view.scene);
  }

  #start() {
    if (this.#running) return;
    if (!this.isConnected) return;
    if (!this.#view) this.#mount();
    this.#running = true;
    this.#last = 0;
    const loop = (now) => {
      if (!this.#running) return;
      if (this.#last) this.#elapsed += (now - this.#last) / 1000;
      this.#last = now;
      this.#update(this.#elapsed);
      this.#view.renderer.render(this.#view.scene, this.#view.camera);
      this.#frame = requestAnimationFrame(loop);
    };
    this.#frame = requestAnimationFrame(loop);
  }

  #stop() {
    this.#running = false;
    this.#last = 0;
    cancelAnimationFrame(this.#frame);
  }
}

customElements.define("voronoi-circle", VoronoiCircle);
