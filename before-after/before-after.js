// Two progressive stills stacked as a comparison. After sits on the left,
// before on the right. Hovering moves the split with the cursor; a drag does
// the same on touch. A click is left for the lightbox.
//
// before and after are folders of AVIF files named {width}.avif,
// {width*2}.avif, and {width*3}.avif.

const CLICK_SLOP = 8;

function folderSrc(value) {
  return (value ?? "").replace(/\/$/, "");
}

function makeImage(folder, alt, width, height, sizes, loading) {
  const img = document.createElement("img");
  img.alt = alt;
  img.width = width;
  img.height = height;
  img.sizes = sizes;
  img.decoding = "async";
  img.loading = loading;
  img.draggable = false;
  img.src = `${folder}/${width}.avif`;
  img.srcset = [1, 2, 3]
    .map((scale) => {
      const pixels = width * scale;
      return `${folder}/${pixels}.avif ${pixels}w`;
    })
    .join(", ");
  const markLoaded = () => img.classList.add("is-loaded");
  img.addEventListener("load", markLoaded, { once: true });
  if (img.complete && img.naturalWidth > 0) markLoaded();
  return img;
}

class BeforeAfter extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;

    const width = Number.parseInt(this.getAttribute("width"), 10);
    const height = Number.parseInt(this.getAttribute("height"), 10);
    const beforeFolder = folderSrc(this.getAttribute("before"));
    const afterFolder = folderSrc(this.getAttribute("after"));
    const sizes =
      this.getAttribute("sizes") ??
      `(max-width: ${width}px) 100vw, ${width}px`;
    const loading = this.getAttribute("loading") ?? "lazy";

    const shadow = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      :host {
        display: block;
        position: relative;
        flex-shrink: 0;
        overflow: hidden;
        background: var(--color-placeholder);
        width: ${width}px;
        max-width: 100%;
        height: auto;
        aspect-ratio: ${width} / ${height};
        touch-action: pan-y;
        user-select: none;
        -webkit-user-select: none;
        cursor: col-resize;
      }

      img {
        position: absolute;
        inset: 0;
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        opacity: 0;
        pointer-events: none;
        transition: opacity 240ms ease;
      }

      img.is-loaded {
        opacity: 1;
      }

      img.after-image {
        clip-path: inset(0 calc(100% - var(--split, 50%)) 0 0);
      }

      .handle {
        position: absolute;
        top: 0;
        bottom: 0;
        left: var(--split, 50%);
        width: 2px;
        background: var(--color-muted);
        transform: translateX(-50%);
        pointer-events: none;
      }

      @media (prefers-reduced-motion: reduce) {
        img {
          transition: none;
        }
      }
    `;

    const after = makeImage(
      afterFolder,
      this.getAttribute("alt-after") ?? "",
      width,
      height,
      sizes,
      loading,
    );
    after.className = "after-image";

    const before = makeImage(
      beforeFolder,
      this.getAttribute("alt-before") ?? "",
      width,
      height,
      sizes,
      loading,
    );
    before.className = "before-image";

    const handle = document.createElement("div");
    handle.className = "handle";
    handle.setAttribute("aria-hidden", "true");

    shadow.append(style, before, after, handle);

    this.split = 50;
    this.dragged = false;
    this.pointerId = null;
    this.startX = 0;
    this.startY = 0;
    this.applySplit();

    this.addEventListener("pointerdown", this.onPointerDown);
    this.addEventListener("pointermove", this.onPointerMove);
    this.addEventListener("pointerup", this.onPointerUp);
    this.addEventListener("pointercancel", this.onPointerUp);
    this.addEventListener("click", this.onClick, true);
  }

  applySplit() {
    this.style.setProperty("--split", `${this.split}%`);
  }

  splitFromEvent(event) {
    const rect = this.getBoundingClientRect();
    if (!(rect.width > 0)) return this.split;
    const next = ((event.clientX - rect.left) / rect.width) * 100;
    return Math.min(100, Math.max(0, next));
  }

  onPointerDown = (event) => {
    if (event.button != null && event.button !== 0) return;
    this.pointerId = event.pointerId;
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.dragged = false;
    this.setPointerCapture(event.pointerId);
    if (event.pointerType !== "mouse") {
      this.split = this.splitFromEvent(event);
      this.applySplit();
    }
  };

  onPointerMove = (event) => {
    const hover =
      event.pointerType === "mouse" &&
      event.buttons === 0 &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const dragging = this.pointerId === event.pointerId;

    if (dragging) {
      const dx = event.clientX - this.startX;
      const dy = event.clientY - this.startY;
      if (Math.hypot(dx, dy) > CLICK_SLOP) this.dragged = true;
    }

    if (hover || (dragging && (this.dragged || event.pointerType !== "mouse"))) {
      this.split = this.splitFromEvent(event);
      this.applySplit();
    }
  };

  onPointerUp = (event) => {
    if (this.pointerId !== event.pointerId) return;
    this.pointerId = null;
    if (this.hasPointerCapture(event.pointerId)) {
      this.releasePointerCapture(event.pointerId);
    }
  };

  onClick = (event) => {
    if (!this.dragged) return;
    event.preventDefault();
    event.stopPropagation();
    this.dragged = false;
  };
}

customElements.define("before-after", BeforeAfter);
