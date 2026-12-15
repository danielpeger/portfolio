const DEFAULT_MIN = 0
const DEFAULT_MAX = 99
const DEFAULT_STEP = 1
const DEFAULT_MAJOR = 10
const DEFAULT_TICK_ANGLE = 2.4
const DEFAULT_TICK_WIDTH = 1
const DEFAULT_DRUM_RADIUS = 350
const DEFAULT_DRUM_HEIGHT = 72
const DEFAULT_PERSPECTIVE = 900
const WIDTH_REFERENCE_RADIUS = 180
const WIDTH_REFERENCE_PERSPECTIVE = 900
// tick-width 1 is 1px on a flat (perspective: none) radius-180 wheel.
const TICK_WIDTH_UNIT = 1
const TICK_SCREEN_QUAD_PX = 8
const TICK_AA_SCREEN_PX = 1
// Front-face textures are sized to the magnified tick. Past this, a closer
// lens reuses the cap instead of allocating a layer the GPU cannot hold.
const MAX_TICK_TEXTURE_PX = 2048
const TICK_RGB = [99, 97, 119]
const TICK_MAJOR_RGB = [252, 0, 0]
const MAJOR_TICK_EXTRA = 10
const SELECTED_SCALE = 1.1
const TAP_SLOP_PX = 10
const PAN_SCROLL_PX = 4
const STEP_SETTLE_MS = 400
const TICK_GLIDE_MS = 90
// Mounted arc where backface-visibility hides the far side. Chrome cannot use
// that property, so it stops at the front-face horizon instead.
const CSS_BACK_HALF_DEG = 100
// Safari reaches this far ahead of that arc, in the direction of the latest
// scroll speed. The trailing edge stays on scrollLeft.
const SAFARI_LEAD_DEG = 120

const style = `
  :host {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: fit-content;
    max-width: 100%;
    position: relative;
    timeline-scope: --wheel;
    -webkit-user-select: none;
    user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }

  .readout {
    margin: 0 0 0.45rem;
    color: var(--color-text, #343433);
    font-size: 1.15rem;
    font-weight: 600;
    letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    -webkit-user-select: none;
    user-select: none;
  }

  .frame {
    position: relative;
  }

  .stick {
    position: -webkit-sticky;
    position: sticky;
    left: 0;
    height: 100%;
    pointer-events: none;
  }

  .scene {
    height: 100%;
    -webkit-perspective: var(--perspective, ${DEFAULT_PERSPECTIVE}px);
    perspective: var(--perspective, ${DEFAULT_PERSPECTIVE}px);
    -webkit-perspective-origin: 50% var(--anchor, 50%);
    perspective-origin: 50% var(--anchor, 50%);
    -webkit-transform-style: preserve-3d;
    transform-style: preserve-3d;
    isolation: isolate;
    pointer-events: none;
  }

  .fade {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 7%;
    z-index: 4;
    pointer-events: none;
  }

  .fade-left {
    left: 0;
    background: linear-gradient(90deg, var(--color-bg, var(--beige, #fbfaf9)), transparent);
  }

  .fade-right {
    right: 0;
    background: linear-gradient(270deg, var(--color-bg, var(--beige, #fbfaf9)), transparent);
  }

  .drum {
    position: relative;
    height: 100%;
    -webkit-transform-style: preserve-3d;
    transform-style: preserve-3d;
    transform-origin: 50% var(--anchor, 50%);
    transform: translateZ(0.01px);
    animation: wheel-spin linear both;
    animation-timeline: --wheel;
  }

  @keyframes wheel-spin {
    from {
      transform: translateZ(0.01px) rotateY(0turn);
    }
    to {
      transform: translateZ(0.01px) rotateY(calc(var(--wheel-turns, 1) * -1turn));
    }
  }

  .tick {
    --tick-grow: 1;
    position: absolute;
    left: 50%;
    top: var(--anchor, 50%);
    width: var(--paint-width, ${TICK_SCREEN_QUAD_PX}px);
    height: ${DEFAULT_DRUM_HEIGHT}px;
    margin-left: calc(var(--paint-width, ${TICK_SCREEN_QUAD_PX}px) / -2);
    margin-top: -${DEFAULT_DRUM_HEIGHT / 2}px;
    -webkit-transform: rotateY(var(--a)) translateZ(var(--r, 180px));
    transform: rotateY(var(--a)) translateZ(var(--r, 180px));
    transform-origin: 50% var(--origin, 50%);
    -webkit-user-select: none;
    user-select: none;
    -webkit-transition: --tick-grow 180ms cubic-bezier(0.22, 1, 0.36, 1);
    transition: --tick-grow 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  :host([raster-fit]) .tick {
    -webkit-transform: rotateY(var(--a)) translateZ(var(--r, 180px))
      scale(var(--inv-raster, 1));
    transform: rotateY(var(--a)) translateZ(var(--r, 180px))
      scale(var(--inv-raster, 1));
  }

  .tick-selected {
    --tick-grow: ${SELECTED_SCALE};
  }

  .tick::before {
    content: "";
    display: block;
    width: 100%;
    height: 100%;
    background-color: transparent;
    background-image: var(--tick-fill);
    background-position: center;
    background-size: 100% 100%;
    background-repeat: no-repeat;
    transform-origin: 50% 100%;
    -webkit-transform: scaleY(var(--tick-grow));
    transform: scaleY(var(--tick-grow));
  }

  :host([hide-backs]) .tick,
  :host([hide-backs]) .tick::before {
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
  }

  .tick-major::before {
    background-image: var(--tick-fill-major);
  }

  @media (prefers-reduced-motion: reduce) {
    .tick {
      -webkit-transition: none;
      transition: none;
    }
  }

  .scroll {
    position: absolute;
    inset: 0;
    z-index: 3;
    overflow-x: scroll;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-x: contain;
    overscroll-behavior-y: auto;
    touch-action: pan-x;
    scrollbar-width: none;
    background: transparent;
    scroll-timeline-name: --wheel;
    scroll-timeline-axis: inline;
    cursor: ew-resize;
    -webkit-user-select: none;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .scroll::-webkit-scrollbar {
    display: none;
  }

  .inner {
    height: 100%;
    pointer-events: none;
  }
`

class TickWheel extends HTMLElement {
  static get observedAttributes() {
    return [
      "min",
      "max",
      "step",
      "major",
      "value",
      "tick-angle",
      "tick-width",
      "drum-radius",
      "drum-height",
      "perspective",
      "tick-color",
      "major-color",
    ]
  }

  constructor() {
    super()
    this._abort = null
    this._spin = null
    this._resize = null
    this._fallbackRaf = 0
    this._cullRaf = 0
    this._scroll = null
    this._drum = null
    this._useScrollTimeline = false
    this._syncingValue = false
    this._selected = 0
    this._stepEndTimer = 0
    this._glideRaf = 0
    this._stopGlide = null

    const root = this.attachShadow({ mode: "open" })
    root.innerHTML = `<style>${style}</style>
      <div class="readout" part="value">0</div>
      <div class="frame">
        <div class="scroll" part="scroll">
          <div class="inner">
            <div class="stick">
              <div class="scene">
                <div class="drum" part="drum"></div>
              </div>
            </div>
          </div>
        </div>
        <div class="fade fade-left"></div>
        <div class="fade fade-right"></div>
      </div>`
  }

  get min() {
    const n = Number(this.getAttribute("min"))
    return Number.isFinite(n) ? n : DEFAULT_MIN
  }

  set min(value) {
    this.setAttribute("min", String(value))
  }

  get max() {
    const n = Number(this.getAttribute("max"))
    return Number.isFinite(n) ? n : DEFAULT_MAX
  }

  set max(value) {
    this.setAttribute("max", String(value))
  }

  get step() {
    const n = Number(this.getAttribute("step"))
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_STEP
  }

  set step(value) {
    this.setAttribute("step", String(value))
  }

  get major() {
    return majorInterval(this)
  }

  set major(value) {
    if (value == null || value === "" || value === 0) {
      this.removeAttribute("major")
      return
    }
    if (String(value).trim().toLowerCase() === "none") {
      this.setAttribute("major", "none")
      return
    }
    this.setAttribute("major", String(value))
  }

  get ticks() {
    return tickCount(this.min, this.max, this.step)
  }

  get value() {
    return valueAt(this.min, this.step, this.indexFromValue(this.rawValue))
  }

  get rawValue() {
    const n = Number(this.getAttribute("value"))
    return Number.isFinite(n) ? n : this.min
  }

  set value(value) {
    const next = valueAt(this.min, this.step, this.indexFromValue(value))
    if (this.getAttribute("value") === String(next)) return
    this._syncingValue = true
    this.setAttribute("value", String(next))
    this._syncingValue = false
    this.syncScrollToValue()
  }

  get tickAngle() {
    const n = Number(this.getAttribute("tick-angle"))
    return Number.isFinite(n) && n > 0 && n < 360 ? n : DEFAULT_TICK_ANGLE
  }

  set tickAngle(value) {
    this.setAttribute("tick-angle", String(value))
  }

  get tickWidth() {
    const n = Number(this.getAttribute("tick-width"))
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_TICK_WIDTH
  }

  set tickWidth(value) {
    this.setAttribute("tick-width", String(value))
  }

  get drumRadius() {
    const n = Number(this.getAttribute("drum-radius"))
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_DRUM_RADIUS
  }

  set drumRadius(value) {
    this.setAttribute("drum-radius", String(value))
  }

  get drumHeight() {
    const n = Number(this.getAttribute("drum-height"))
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_DRUM_HEIGHT
  }

  set drumHeight(value) {
    this.setAttribute("drum-height", String(value))
  }

  get perspective() {
    if (isPerspectiveNone(this)) return DEFAULT_PERSPECTIVE
    const n = Number(this.getAttribute("perspective"))
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_PERSPECTIVE
  }

  set perspective(value) {
    this.setAttribute("perspective", String(value))
  }

  get tickColor() {
    const raw = this.getAttribute("tick-color")
    return raw !== null && parseRgbColor(raw, null) ? raw.trim() : "#636177"
  }

  set tickColor(value) {
    this.setAttribute("tick-color", String(value))
  }

  get majorColor() {
    const raw = this.getAttribute("major-color")
    return raw !== null && parseRgbColor(raw, null) ? raw.trim() : "#fc0000"
  }

  set majorColor(value) {
    this.setAttribute("major-color", String(value))
  }

  connectedCallback() {
    this.mount()
  }

  disconnectedCallback() {
    this.unmount()
  }

  attributeChangedCallback(name) {
    if (!this.isConnected) return
    if (name === "value") {
      this.paintReadout()
      if (!this._syncingValue) this.syncScrollToValue()
      return
    }
    this.mount()
  }

  indexFromValue(value) {
    return indexFromValue(value, this.min, this.max, this.step)
  }

  paintReadout() {
    const readout = this.shadowRoot.querySelector(".readout")
    if (readout) readout.textContent = formatValue(this.value, this.step)
  }

  syncScrollToValue() {
    this._stopGlide?.()
    const scroll = this._scroll
    if (!scroll) return
    const ticks = this.ticks
    const k = this.indexFromValue(this.rawValue)
    this._selected = k
    this.paintReadout()
    const max = Math.max(0, scroll.scrollWidth - scroll.clientWidth)
    const next = ticks <= 1 ? 0 : (k / (ticks - 1)) * max
    if (Math.abs(scroll.scrollLeft - next) > 0.5) scroll.scrollLeft = next
  }

  getState() {
    return {
      pos: this._scroll ? this._scroll.scrollLeft : 0,
      selected: this._selected,
      running: this._fallbackRaf !== 0 || this._cullRaf !== 0,
      timeline: this._useScrollTimeline,
    }
  }

  mount() {
    this.unmount()

    const min = this.min
    const rangeStep = this.step
    const majorEvery = this.major
    const ticks = tickCount(min, this.max, rangeStep)
    const step = this.tickAngle
    const flat = isPerspectiveNone(this)
    const perspectivePx = flat ? null : Math.max(this.perspective, 2)
    const radius = flat
      ? Math.max(0, this.drumRadius)
      : Math.min(this.drumRadius, perspectivePx - 1)
    // Chrome promotes a layer per backface-visibility element, so it hides the
    // back by not mounting past the front-face horizon. Safari hides it in CSS.
    const chromeBacks = chromePromotesBackfaces()
    if (chromeBacks) this.removeAttribute("hide-backs")
    else this.setAttribute("hide-backs", "")
    const faceHalf = chromeBacks
      ? frontFaceHalfDeg(radius, perspectivePx)
      : CSS_BACK_HALF_DEG
    const gap = flat
      ? flatScreenGap(radius, step)
      : screenGap(radius, step, perspectivePx)
    const travel = Math.max(0, ticks - 1) * gap
    const span = Math.max(0, ticks - 1) * step
    const localWidth = this.tickWidth * TICK_WIDTH_UNIT
    const magnification = flat ? 1 : perspectivePx / (perspectivePx - radius)
    const referenceMagnification =
      WIDTH_REFERENCE_PERSPECTIVE /
      (WIDTH_REFERENCE_PERSPECTIVE - WIDTH_REFERENCE_RADIUS)
    // Major tips are a fixed screen length at the reference camera. Closer
    // lenses magnify local pixels, so shrink the local extra to match.
    const majorExtra = flat
      ? MAJOR_TICK_EXTRA
      : (MAJOR_TICK_EXTRA * referenceMagnification) / magnification
    const paint = tickPaintMetrics(localWidth, magnification)
    const drumHeight = this.drumHeight
    const minorRgb = parseRgbColor(this.getAttribute("tick-color"), TICK_RGB)
    const majorRgb = parseRgbColor(this.getAttribute("major-color"), TICK_MAJOR_RGB)
    const logicalMajor = drumHeight + majorExtra
    // Perspective enlarges a tick on the GPU and does not repaint it. Draw the
    // stroke at its front-face size and cancel that with scale(), so the texture
    // matches the center at any radius and perspective. The same factor is right
    // at every angle: the lens applies screenScale(θ), and this divides by
    // screenScale(0).
    const raster = flat ? 1 : tickRasterScale(magnification, logicalMajor)
    const minorFill = tickFillSvg(minorRgb, paint, drumHeight, raster)
    const majorFill = tickFillSvg(majorRgb, paint, logicalMajor, raster)
    const box = wheelBox(
      radius,
      perspectivePx,
      drumHeight,
      localWidth,
      rangeHasMajor(min, this.max, rangeStep, majorEvery) ? majorExtra : 0,
      SELECTED_SCALE
    )
    const scene = this.shadowRoot.querySelector(".scene")
    scene.style.setProperty(
      "--perspective",
      flat ? "none" : `${perspectivePx}px`
    )
    const frame = this.shadowRoot.querySelector(".frame")
    frame.style.width = `${box.width}px`
    frame.style.height = `${box.height}px`
    this.style.setProperty("--anchor", `${box.anchor}px`)
    this.style.setProperty("--paint-width", `${paint.paintedLocal * raster}px`)
    this.style.setProperty("--inv-raster", String(1 / raster))
    if (raster > 1.001) this.setAttribute("raster-fit", "")
    else this.removeAttribute("raster-fit")
    this.style.setProperty("--tick-fill", `url("${minorFill}")`)
    this.style.setProperty("--tick-fill-major", `url("${majorFill}")`)
    const scroll = this.shadowRoot.querySelector(".scroll")
    const inner = this.shadowRoot.querySelector(".inner")
    const stick = this.shadowRoot.querySelector(".stick")
    const drum = this.shadowRoot.querySelector(".drum")
    const useScrollTimeline =
      typeof ScrollTimeline === "function" ||
      CSS.supports("animation-timeline: --wheel") ||
      CSS.supports("animation-timeline: scroll(inline)")

    this._scroll = scroll
    this._drum = drum
    this._useScrollTimeline = useScrollTimeline

    const pool = []
    drum.replaceChildren()
    for (
      let i = 0;
      i < facingCapacity(ticks, step, faceHalf, chromeBacks ? 0 : SAFARI_LEAD_DEG);
      i++
    ) {
      const tick = document.createElement("span")
      tick.className = "tick"
      tick.style.visibility = "hidden"
      drum.appendChild(tick)
      pool.push(tick)
    }

    const slotTick = new Int32Array(pool.length).fill(-1)
    let shownMin = -1
    let shownMax = -1
    let selected = -1
    let publishValue = false
    // scrollWidth / clientWidth force layout. The travel distance is fixed
    // until resize, so the scroll path reads scrollLeft only.
    let scrollMax = 0
    let samplePos = null
    let sampleAt = 0
    let leadPx = 0

    const progress = () => {
      const max = scrollMax
      const pos = Math.min(max, Math.max(0, scroll.scrollLeft))
      return {
        max,
        pos,
        index:
          max === 0
            ? 0
            : Math.min(ticks - 1, Math.max(0, (pos / max) * (ticks - 1))),
      }
    }

    const commitValue = (k) => {
      if (k === this._selected && this.hasAttribute("value")) return
      this._selected = k
      const next = valueAt(min, rangeStep, k)
      this._syncingValue = true
      this.setAttribute("value", String(next))
      this._syncingValue = false
      this.paintReadout()
      this.dispatchEvent(
        new CustomEvent("input", {
          bubbles: true,
          composed: true,
          detail: { value: next },
        })
      )
    }

    const noteScroll = (now, pos) => {
      const dt = sampleAt > 0 ? now - sampleAt : 0
      if (sampleAt === 0 || dt >= 8) {
        const measure = chromeBacks ? scrollLeadPx : safariLeadPx
        leadPx = sampleAt === 0 ? 0 : measure(pos, samplePos, dt)
        samplePos = pos
        sampleAt = now
      }
    }

    const syncTicks = () => {
      const { index, pos, max } = progress()
      const gliding = glideTarget != null || this._glideRaf !== 0
      const nextSelected = Math.min(ticks - 1, Math.max(0, Math.round(index)))
      let minK
      let maxK
      if (chromeBacks) {
        const view = gliding ? index : indexWithLead(index, ticks, pos, max, leadPx)
        ;({ minK, maxK } = facingRange(view, ticks, step, faceHalf))
      } else {
        const range = facingRange(index, ticks, step, faceHalf)
        ;({ minK, maxK } = gliding
          ? range
          : extendFacingRange(
              range,
              index,
              ticks,
              step,
              pos,
              max,
              leadPx,
              SAFARI_LEAD_DEG
            ))
      }

      if (minK !== shownMin || maxK !== shownMax) {
        shownMin = minK
        shownMax = maxK
        for (let i = 0; i < pool.length; i++) {
          const k = slotTick[i]
          if (k !== -1 && (k < minK || k > maxK)) {
            pool[i].style.visibility = "hidden"
            pool[i].classList.remove("tick-selected")
            slotTick[i] = -1
          }
        }
        for (let k = minK; k <= maxK; k++) {
          const slot = k % pool.length
          if (slotTick[slot] !== k) {
            pool[slot].classList.remove("tick-selected")
            slotTick[slot] = k
            paintTick(
              pool[slot],
              k,
              step,
              drumHeight,
              isMajorValue(valueAt(min, rangeStep, k), majorEvery),
              majorExtra,
              raster
            )
          }
        }
      }

      if (nextSelected !== selected) {
        if (selected >= 0) {
          const prevSlot = selected % pool.length
          if (slotTick[prevSlot] === selected) {
            pool[prevSlot].classList.remove("tick-selected")
          }
        }
        selected = nextSelected
        // A tap commits its tick immediately. While that step is pending,
        // the center mark follows the scroll, but the value stays on the tap.
        if (stepTarget == null) {
          this._selected = selected
          if (publishValue) commitValue(selected)
        }
        const nextSlot = selected % pool.length
        if (slotTick[nextSlot] === selected) {
          pool[nextSlot].classList.add("tick-selected")
        }
      }
    }

    const abort = new AbortController()
    this._abort = abort
    const { signal } = abort

    const fallbackSpin = () => {
      this._fallbackRaf = 0
      if (useScrollTimeline || travel === 0) return
      const { index } = progress()
      const value = `translateZ(0.01px) rotateY(${-index * step}deg)`
      drum.style.webkitTransform = value
      drum.style.transform = value
    }

    const needsFallback = () => travel > 0 && !useScrollTimeline

    const layout = () => {
      drum.style.setProperty("--r", `${radius}px`)
      inner.style.width = `${scroll.clientWidth + travel}px`
      stick.style.width = `${scroll.clientWidth}px`
      scrollMax = Math.max(0, scroll.scrollWidth - scroll.clientWidth)
      const max = scrollMax
      const turns = travel === 0 ? 0 : (max / travel) * (span / 360)
      drum.style.setProperty("--wheel-turns", String(turns))
      if (typeof ScrollTimeline === "function") {
        this._spin?.cancel()
        drum.style.animation = "none"
        this._spin = drum.animate(
          [
            {
              transform: "translateZ(0.01px) rotateY(0turn)",
              webkitTransform: "translateZ(0.01px) rotateY(0turn)",
            },
            {
              transform: `translateZ(0.01px) rotateY(${-turns}turn)`,
              webkitTransform: `translateZ(0.01px) rotateY(${-turns}turn)`,
            },
          ],
          {
            fill: "both",
            easing: "linear",
            timeline: new ScrollTimeline({ source: scroll, axis: "x" }),
          }
        )
      }
      syncTicks()
      if (needsFallback()) fallbackSpin()
    }

    let tap = null
    let stepTarget = null
    let glideTarget = null
    let glidePos = null
    let glideLast = 0
    let glideSpeed = 0
    let glideVelocity = 0

    scroll.addEventListener(
      "wheel",
      (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
        const dy = wheelDeltaY(event)
        if (!dy) return
        event.preventDefault()
        applyVerticalScrollChain(this, dy)
      },
      { passive: false, signal }
    )

    let followPos = -1
    let followStill = 0
    const followScroll = () => {
      this._cullRaf = 0
      const pos = scroll.scrollLeft
      if (!(glideTarget != null || this._glideRaf)) noteScroll(performance.now(), pos)
      syncTicks()
      if (pos === followPos) followStill += 1
      else followStill = 0
      followPos = pos
      // scrollLeft is the pixel offset. Keep reading it once a frame until it
      // settles, so a flick isn't stuck on a coalesced scroll event.
      if (followStill < 2) this._cullRaf = requestAnimationFrame(followScroll)
    }

    scroll.addEventListener(
      "scroll",
      () => {
        if (scroll.scrollTop) scroll.scrollTop = 0
        claimPanIfScrolled()
        const { max, pos, index } = progress()
        // The landing pixel of a dense tick can sit closer to the neighbor.
        // Keep the tapped value until a scroll actually leaves that pixel.
        if (
          stepTarget != null &&
          glideTarget == null &&
          !this._glideRaf &&
          Math.abs(pos - scrollLeftForIndex(stepTarget, ticks, max)) > 0.5
        ) {
          stepTarget = null
        }
        commitValue(
          stepTarget != null
            ? stepTarget
            : Math.min(ticks - 1, Math.max(0, Math.round(index)))
        )
        if (glideTarget != null || this._glideRaf) {
          leadPx = 0
          samplePos = pos
          sampleAt = performance.now()
        } else {
          noteScroll(performance.now(), pos)
        }
        followStill = 0
        syncTicks()
        if (!this._cullRaf) this._cullRaf = requestAnimationFrame(followScroll)
        if (needsFallback() && !this._fallbackRaf) {
          this._fallbackRaf = requestAnimationFrame(fallbackSpin)
        }
      },
      { passive: true, signal }
    )

    scroll.addEventListener(
      "scrollend",
      () => {
        followStill = 2
        leadPx = 0
        syncTicks()
      },
      { passive: true, signal }
    )

    const armStepSettle = () => {
      if (this._stepEndTimer) clearTimeout(this._stepEndTimer)
      this._stepEndTimer = setTimeout(() => {
        this._stepEndTimer = 0
        if (this._glideRaf || glideTarget != null) {
          armStepSettle()
          return
        }
        if (
          stepTarget != null &&
          Math.abs(scroll.scrollLeft - scrollLeftForIndex(stepTarget, ticks, progress().max)) <=
            0.5
        ) {
          const live = Math.min(ticks - 1, Math.max(0, Math.round(progress().index)))
          if (live !== stepTarget) return
        }
        stepTarget = null
      }, STEP_SETTLE_MS)
    }

    const stopGlide = () => {
      if (this._glideRaf) cancelAnimationFrame(this._glideRaf)
      this._glideRaf = 0
      glideTarget = null
      glidePos = null
      glideVelocity = 0
    }
    this._stopGlide = stopGlide

    const finishGlide = () => {
      stopGlide()
      if (stepTarget == null) return
      const live = Math.min(ticks - 1, Math.max(0, Math.round(progress().index)))
      if (live !== stepTarget) return
      stepTarget = null
      if (this._stepEndTimer) {
        clearTimeout(this._stepEndTimer)
        this._stepEndTimer = 0
      }
    }

    const stepGlide = (dt) => {
      if (glideTarget == null) return true
      // scrollLeft is whole pixels. Reading it back each frame throws away a
      // step shorter than half a pixel, so a dense tick never leaves its pixel.
      const moved = glideFrom(
        glidePos,
        scroll.scrollLeft,
        glideTarget,
        dt,
        glideSpeed,
        glideVelocity
      )
      glidePos = moved.position
      glideVelocity = moved.velocity
      if (moved.position !== scroll.scrollLeft) scroll.scrollLeft = moved.position
      if (moved.position === glideTarget && moved.velocity === 0) {
        finishGlide()
        return true
      }
      return false
    }

    const glideFrame = (now) => {
      this._glideRaf = 0
      const dt = Math.min(32, Math.max(0, now - glideLast))
      glideLast = now
      if (stepGlide(dt)) return
      this._glideRaf = requestAnimationFrame(glideFrame)
    }

    const glideTo = (left) => {
      const { max } = progress()
      const gap = ticks > 1 ? max / (ticks - 1) : 0
      glideSpeed = gap > 0 ? gap / TICK_GLIDE_MS : 0
      if (!(glideSpeed > 0)) {
        stopGlide()
        scroll.scrollLeft = left
        return
      }
      const starting = glideTarget == null && !this._glideRaf
      glideTarget = left
      if (!starting) return
      glideLast = performance.now()
      if (stepGlide(16)) return
      this._glideRaf = requestAnimationFrame(glideFrame)
    }

    const stepBy = (delta) => {
      const { max } = progress()
      const from = stepTarget == null ? this._selected : stepTarget
      const next = stepIndex(from, delta, ticks)
      stepTarget = next
      commitValue(next)
      const left = scrollLeftForIndex(next, ticks, max)
      const reduced =
        typeof matchMedia === "function" &&
        matchMedia("(prefers-reduced-motion: reduce)").matches
      if (reduced) {
        stopGlide()
        scroll.scrollLeft = left
      } else {
        glideTo(left)
      }
      armStepSettle()
    }

    let suppressClickUntil = 0

    const stepAt = (clientX) => {
      stepBy(tapDirection(clientX, frame.getBoundingClientRect()))
    }

    function suppressClick() {
      suppressClickUntil = performance.now() + 500
    }

    const releaseToFinger = () => {
      stopGlide()
      if (this._stepEndTimer) {
        clearTimeout(this._stepEndTimer)
        this._stepEndTimer = 0
      }
      const left = scroll.scrollLeft
      stepTarget = null
      const index = Math.min(ticks - 1, Math.max(0, Math.round(progress().index)))
      commitValue(index)
      syncTicks()
      if (typeof scroll.scrollTo === "function") {
        scroll.scrollTo({ left, behavior: "auto" })
      }
    }

    function claimPanIfScrolled() {
      if (!tap) return
      if (stepTarget != null && glideTarget != null) return
      if (Math.abs(scroll.scrollLeft - tap.originLeft) <= PAN_SCROLL_PX) return
      tap = null
      suppressClick()
    }

    const finishPointerTap = (e, { fromCancel = false } = {}) => {
      if (e._tickWheelFinish) return
      e._tickWheelFinish = true
      if (!tap || e.pointerId !== tap.id) return
      const started = tap
      tap = null
      if (!fromCancel) {
        const endX = Number.isFinite(e.clientX) ? e.clientX : started.x
        const endY = Number.isFinite(e.clientY) ? e.clientY : started.y
        if (Math.hypot(endX - started.x, endY - started.y) > TAP_SLOP_PX) {
          releaseToFinger()
          suppressClick()
          return
        }
      }
      suppressClick()
      stepAt(started.x)
    }

    const inWheel = (e) => {
      const r = frame.getBoundingClientRect()
      return (
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom
      )
    }

    const onPointerDown = (e) => {
      if (e._tickWheelTap) return
      e._tickWheelTap = true
      if (!inWheel(e)) return
      if (e.pointerType === "mouse" && e.button !== 0) return
      tap = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        originLeft: scroll.scrollLeft,
      }
    }

    const onPointerMove = (e) => {
      if (!tap || e.pointerId !== tap.id) return
      if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= TAP_SLOP_PX) {
        return
      }
      releaseToFinger()
      tap = null
      suppressClick()
    }

    const onClick = (e) => {
      if (e._tickWheelClick) return
      e._tickWheelClick = true
      if (!inWheel(e)) return
      if (performance.now() < suppressClickUntil) return
      stepAt(e.clientX)
    }

    const tapSurface = [this, frame, scroll]
    for (const surface of tapSurface) {
      surface.addEventListener("pointerdown", onPointerDown, {
        signal,
        capture: true,
      })
      surface.addEventListener("pointermove", onPointerMove, {
        passive: true,
        signal,
      })
      surface.addEventListener("pointerup", finishPointerTap, {
        signal,
        capture: true,
      })
      surface.addEventListener(
        "pointercancel",
        (e) => finishPointerTap(e, { fromCancel: true }),
        { signal, capture: true }
      )
      surface.addEventListener("click", onClick, { signal, capture: true })
    }

    this._resize = new ResizeObserver(layout)
    this._resize.observe(scroll)
    layout()
    this.syncScrollToValue()
    publishValue = true
    this.paintReadout()

    const label = this.getAttribute("aria-label")
    if (label) scroll.setAttribute("aria-label", label)

    const blockSelect = (event) => event.preventDefault()
    this.addEventListener("selectstart", blockSelect, { signal })
    scroll.addEventListener("selectstart", blockSelect, { signal })
  }

  unmount() {
    this._abort?.abort()
    this._abort = null
    this._resize?.disconnect()
    this._resize = null
    this._spin?.cancel()
    this._spin = null
    if (this._fallbackRaf) cancelAnimationFrame(this._fallbackRaf)
    this._fallbackRaf = 0
    if (this._cullRaf) cancelAnimationFrame(this._cullRaf)
    this._cullRaf = 0
    if (this._stepEndTimer) clearTimeout(this._stepEndTimer)
    this._stepEndTimer = 0
    this._stopGlide?.()
    this._stopGlide = null
  }
}

function isPerspectiveNone(el) {
  const raw = el.getAttribute("perspective")
  return raw !== null && String(raw).trim().toLowerCase() === "none"
}

function majorInterval(el) {
  const raw = el.getAttribute("major")
  if (raw === null) return DEFAULT_MAJOR
  if (String(raw).trim().toLowerCase() === "none") return 0
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_MAJOR
}

function parseRgbColor(value, fallback) {
  if (value == null || value === "") return fallback
  const s = String(value).trim()
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s)
  if (m) {
    let hex = m[1].toLowerCase()
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("")
    }
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    ]
  }
  m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i.exec(s)
  if (m) {
    return [
      clampColorChannel(Number(m[1])),
      clampColorChannel(Number(m[2])),
      clampColorChannel(Number(m[3])),
    ]
  }
  return fallback
}

function clampColorChannel(n) {
  if (!Number.isFinite(n)) return 0
  return Math.min(255, Math.max(0, Math.round(n)))
}

function wheelBox(
  radius,
  perspective,
  drumHeight,
  localWidth,
  majorExtra,
  selectedScale = SELECTED_SCALE
) {
  const halfTick = localWidth / 2
  const maxAngle = Math.PI / 2
  if (perspective == null) {
    const topExtent = (drumHeight + majorExtra) * selectedScale - drumHeight / 2
    const anchor = Math.ceil(topExtent)
    const halfSpan = radius * Math.sin(maxAngle) + halfTick
    return {
      width: Math.ceil(halfSpan) * 2,
      height: anchor + Math.ceil(drumHeight / 2),
      anchor,
    }
  }
  const halfSpan = projectedHalfWidth(radius, perspective, halfTick, maxAngle)
  const { top, bottom } = projectedVertical(
    radius,
    perspective,
    halfTick,
    drumHeight,
    majorExtra,
    selectedScale,
    maxAngle
  )
  const anchor = Math.ceil(top)
  return {
    width: Math.ceil(halfSpan) * 2,
    height: anchor + Math.ceil(bottom),
    anchor,
  }
}

function projectedHalfWidth(radius, perspective, halfTick, maxAngle) {
  const angles = [0, maxAngle]
  const reach = Math.hypot(radius, halfTick)
  if (reach < perspective) {
    const edges = halfTick === 0 ? [0] : [halfTick, -halfTick]
    for (const edge of edges) {
      const theta = Math.acos(reach / perspective) - Math.atan2(edge, radius)
      if (theta > 0 && theta < maxAngle) angles.push(theta)
    }
  }

  let max = 0
  for (const theta of angles) {
    const cos = Math.cos(theta)
    const sin = Math.sin(theta)
    for (const edge of [halfTick, -halfTick]) {
      const denom = perspective - radius * cos + edge * sin
      if (denom <= 0) continue
      const x = (perspective * (edge * cos + radius * sin)) / denom
      if (x > max) max = x
    }
  }
  return max
}

function projectedVertical(
  radius,
  perspective,
  halfTick,
  drumHeight,
  majorExtra,
  selectedScale,
  maxAngle
) {
  const theta = Math.min(Math.atan2(halfTick, radius), maxAngle)
  const raw = perspective - radius * Math.cos(theta) - halfTick * Math.sin(theta)
  const denom = raw > 1e-3 ? raw : 1e-3
  const topExtent = (drumHeight + majorExtra) * selectedScale - drumHeight / 2
  return {
    top: (perspective * topExtent) / denom,
    bottom: (perspective * (drumHeight / 2)) / denom,
  }
}

function tickCount(min, max, step) {
  if (!(step > 0) || !Number.isFinite(min) || !Number.isFinite(max) || max < min) {
    return 1
  }
  return Math.round((max - min) / step) + 1
}

function indexFromValue(value, min, max, step) {
  const ticks = tickCount(min, max, step)
  const n = Number(value)
  const raw = Number.isFinite(n) ? n : min
  const k = Math.round((raw - min) / step)
  return Math.min(ticks - 1, Math.max(0, k))
}

function valueAt(min, step, index) {
  return min + index * step
}

function formatValue(value, step) {
  const text = String(step)
  const dot = text.indexOf(".")
  const decimals = dot === -1 ? 0 : text.length - dot - 1
  return decimals === 0 ? String(Math.round(value)) : value.toFixed(decimals)
}

function chromePromotesBackfaces(env) {
  const source = env || {
    chrome: typeof chrome !== "undefined" ? chrome : undefined,
    navigator: typeof navigator !== "undefined" ? navigator : undefined,
  }
  if (source.chrome) return true
  const brands = source.navigator?.userAgentData?.brands
  return (
    Array.isArray(brands) &&
    brands.some((brand) => /chrom/i.test(String(brand && brand.brand)))
  )
}

function frontFaceHalfDeg(radius, perspective) {
  // Orthographic rays flip a plane at 90°. A camera at distance P sees the
  // back of a radius-r plane once cosθ = r/P, which is earlier than 90°.
  if (!(perspective > 0) || !(radius > 0)) return 90
  const ratio = radius / perspective
  if (ratio >= 1) return 0
  return (Math.acos(ratio) * 180) / Math.PI
}

function facingCapacity(ticks, step, halfDeg, leadDeg = 0) {
  return Math.min(ticks, Math.ceil((halfDeg * 2 + leadDeg) / step) + 2)
}

function facingRange(index, ticks, step, halfDeg) {
  const half = halfDeg / step
  const minK = Math.max(0, Math.ceil(index - half - 1e-4))
  const maxK = Math.min(ticks - 1, Math.floor(index + half + 1e-4))
  return { minK, maxK: Math.max(minK, maxK) }
}

function scrollLeadPx(pos, prevPos, dt) {
  if (prevPos == null || !(dt >= 8 && dt <= 64)) return 0
  const delta = pos - prevPos
  if (!delta) return 0
  // One frame of this sample's speed. A late event can bundle several frames
  // into one delta; the compositor is still about one frame ahead of it.
  const frame = Math.min(dt, 20)
  return (delta * frame) / dt
}

function safariLeadPx(pos, prevPos, dt) {
  if (prevPos == null || !(dt >= 8)) return 0
  const delta = pos - prevPos
  if (!delta) return 0
  // Two frames of this sample's speed. Safari keeps the trailing edge on
  // scrollLeft and only reaches ahead, so the extra frame does not uncover
  // ticks that are still in front. A late sample adds two frames of its
  // speed, not the whole gap.
  const leadMs = dt <= 20 ? dt * 2 : 32
  return (delta * leadMs) / dt
}

function extendFacingRange(range, index, ticks, step, pos, max, leadPx, leadDeg) {
  if (!(ticks > 1) || !(max > 0) || !leadPx || !(step > 0)) return range
  let next = pos + leadPx
  if (next < 0) next = 0
  else if (next > max) next = max
  let extra = (next / max) * (ticks - 1) - index
  const cap = leadDeg / step
  if (extra > cap) extra = cap
  else if (extra < -cap) extra = -cap
  if (extra > 0) {
    return {
      minK: range.minK,
      maxK: Math.min(ticks - 1, Math.ceil(range.maxK + extra - 1e-4)),
    }
  }
  if (extra < 0) {
    return {
      minK: Math.max(0, Math.floor(range.minK + extra + 1e-4)),
      maxK: range.maxK,
    }
  }
  return range
}

function indexWithLead(index, ticks, pos, max, leadPx) {
  if (!(ticks > 1) || !(max > 0) || !leadPx) return index
  let next = pos + leadPx
  if (next < 0) next = 0
  else if (next > max) next = max
  return (next / max) * (ticks - 1)
}

function isMajorValue(value, major) {
  if (!(major > 0) || !Number.isFinite(value)) return false
  const q = value / major
  return Math.abs(q - Math.round(q)) < 1e-8
}

function rangeHasMajor(min, max, step, major) {
  if (!(major > 0) || max < min) return false
  const ticks = tickCount(min, max, step)
  for (let k = 0; k < ticks; k++) {
    if (isMajorValue(valueAt(min, step, k), major)) return true
  }
  return false
}

function paintTick(tick, k, step, drumHeight, major, majorExtra, raster = 1) {
  const height = (major ? drumHeight + majorExtra : drumHeight) * raster
  const centerFromTop = height - (drumHeight * raster) / 2
  tick.className = major ? "tick tick-major" : "tick"
  tick.style.visibility = "visible"
  tick.style.setProperty("--a", `${k * step}deg`)
  tick.style.setProperty("--origin", `${(centerFromTop / height) * 100}%`)
  tick.style.height = `${height}px`
  tick.style.marginTop = `${-centerFromTop}px`
}

function wheelDeltaY(event) {
  if (event.deltaMode === 1) return event.deltaY * 16
  if (event.deltaMode === 2) return event.deltaY * window.innerHeight
  return event.deltaY
}

function ancestorNode(node) {
  if (!node) return null
  if (node.assignedSlot) return node.assignedSlot
  const parent = node.parentNode
  if (!parent) return null
  if (parent.nodeType === Node.DOCUMENT_FRAGMENT_NODE && parent.host) {
    return parent.host
  }
  return parent
}

function canScrollY(el) {
  if (!el || el.nodeType !== 1) return false
  const overflowY = getComputedStyle(el).overflowY
  if (overflowY === "visible" || overflowY === "hidden" || overflowY === "clip") {
    return false
  }
  return el.scrollHeight > el.clientHeight
}

function applyVerticalScrollChain(from, dy) {
  let leftover = dy
  let node = ancestorNode(from)
  const root = document.scrollingElement || document.documentElement
  const seen = new Set()
  while (node && leftover) {
    const el =
      node === document.body || node === document.documentElement ? root : node
    if (el.nodeType === 1 && !seen.has(el) && (el === root || canScrollY(el))) {
      seen.add(el)
      const max = Math.max(0, el.scrollHeight - el.clientHeight)
      const next = Math.min(max, Math.max(0, el.scrollTop + leftover))
      leftover -= next - el.scrollTop
      el.scrollTop = next
    }
    if (node === document.documentElement) break
    node = ancestorNode(node)
  }
}

function stepIndex(index, delta, ticks) {
  if (ticks <= 1) return 0
  const from =
    delta > 0 ? Math.floor(index + 1e-4) : Math.ceil(index - 1e-4)
  return Math.min(ticks - 1, Math.max(0, from + delta))
}

function scrollLeftForIndex(index, ticks, max) {
  if (ticks <= 1 || max <= 0) return 0
  return (index / (ticks - 1)) * max
}

function tapDirection(clientX, rect) {
  return clientX < rect.left + rect.width / 2 ? -1 : 1
}

function glideFrom(held, scrollLeft, target, dt, speed, velocity) {
  return glideToward(held == null ? scrollLeft : held, target, dt, speed, velocity)
}

function glideToward(current, target, dt, speed, velocity = 0) {
  const delta = target - current
  const dist = Math.abs(delta)
  if (!(dt > 0) || !(speed > 0)) return { position: current, velocity }
  // scrollLeft is stored on a pixel grid. A step that has not crossed the
  // target can still round past it, and leftover speed then walks another
  // pixel before braking back. Settle inside that half-pixel bin.
  if (dist <= 0.5) return { position: target, velocity: 0 }
  const accel = speed / 85
  const dir = Math.sign(delta) || (velocity < 0 ? -1 : 1)
  const stopV = Math.sqrt(2 * accel * dist)
  const desired = dir * Math.min(speed, stopV)
  const maxDv = accel * dt
  const dv = desired - velocity
  const nextV = velocity + Math.sign(dv) * Math.min(Math.abs(dv), maxDv)
  const next = current + nextV * dt
  if (Math.abs(target - next) <= 0.5) return { position: target, velocity: 0 }
  if ((delta > 0 && next >= target) || (delta < 0 && next <= target)) {
    return { position: target, velocity: 0 }
  }
  return { position: next, velocity: nextV }
}

function devicePixelScale() {
  const dpr = globalThis.devicePixelRatio
  return typeof dpr === "number" && dpr > 0 && dpr < 16 ? dpr : 1
}

function tickRasterScale(magnification, logicalHeight) {
  const mag = Math.max(magnification, 1)
  const room = MAX_TICK_TEXTURE_PX / (devicePixelScale() * Math.max(logicalHeight, 1))
  if (!(room > 1)) return 1
  return Math.min(mag, room)
}

function tickPaintMetrics(localWidth, magnification) {
  const mag = Math.max(magnification, 1e-6)
  const aaLocal = TICK_AA_SCREEN_PX / mag
  const paintedLocal = Math.max(
    localWidth + 2 * aaLocal,
    TICK_SCREEN_QUAD_PX / mag
  )
  return { paintedLocal, localWidth, aaLocal }
}

function erf(x) {
  const sign = x < 0 ? -1 : 1
  const a = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * a)
  return (
    sign *
    (1 -
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) *
        t +
        0.254829592) *
        t *
        Math.exp(-a * a))
  )
}

function tickFillSvg(rgb, paint, bodyHeight, raster = 1) {
  const { paintedLocal, localWidth, aaLocal } = paint
  const [r, g, b] = rgb
  const sigma = Math.min(aaLocal * 0.14, localWidth * 0.1)
  const cx = paintedLocal / 2
  const n = (v) => {
    const t = v.toFixed(4)
    return t.replace(/\.?0+$/, "")
  }
  // Nested round-cap strokes, outside-in, tracing a Gaussian coverage curve.
  // The viewBox stays in cylinder pixels. width/height are the front-face size
  // the tick element is laid out at, so the stroke is sampled at screen
  // resolution. σ is ~0.15 screen px: enough to stop 1px hairlines snapping.
  const ks = [1.6, 0.8, 0.15, -0.5, -1.3, -2.4, -3.6]
  const lines = []
  let prevCov = 0
  for (const k of ks) {
    const sdf = k * sigma
    const width = localWidth + 2 * sdf
    const cov = 0.5 * (1 - erf(sdf / (sigma * Math.SQRT2)))
    if (width <= 0.04 || width > paintedLocal || cov <= prevCov) continue
    const a = (cov - prevCov) / Math.max(1e-6, 1 - prevCov)
    prevCov = cov
    if (a <= 0.004) continue
    const hw = width / 2
    lines.push(
      `<line x1="${n(cx)}" y1="${n(hw)}" x2="${n(cx)}" y2="${n(bodyHeight - hw)}"` +
        ` stroke="rgb(${r},${g},${b})" stroke-opacity="${Math.min(1, a).toFixed(4)}"` +
        ` stroke-width="${n(width)}" stroke-linecap="round"/>`
    )
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${n(paintedLocal * raster)}" height="${n(bodyHeight * raster)}" viewBox="0 0 ${n(paintedLocal)} ${n(bodyHeight)}" preserveAspectRatio="none" shape-rendering="geometricPrecision">` +
    lines.join("") +
    `</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function screenGap(radius, stepDeg, perspective) {
  const theta = (stepDeg * Math.PI) / 180
  const denom = perspective - radius * Math.cos(theta)
  if (denom <= 0) return radius * Math.sin(theta)
  return (radius * perspective * Math.sin(theta)) / denom
}

function flatScreenGap(radius, stepDeg) {
  const theta = (stepDeg * Math.PI) / 180
  return radius * Math.sin(theta)
}

function registerTickGrowProperty() {
  if (typeof CSS === "undefined" || !CSS.registerProperty) return
  try {
    CSS.registerProperty({
      name: "--tick-grow",
      syntax: "<number>",
      inherits: true,
      initialValue: "1",
    })
  } catch {
    // already registered on this document
  }
}

TickWheel.chromePromotesBackfaces = chromePromotesBackfaces
TickWheel.cssBackHalfDeg = CSS_BACK_HALF_DEG
TickWheel.safariLeadDeg = SAFARI_LEAD_DEG
TickWheel.facingCapacity = facingCapacity
TickWheel.safariLeadPx = safariLeadPx
TickWheel.extendFacingRange = extendFacingRange
TickWheel.frontFaceHalfDeg = frontFaceHalfDeg
TickWheel.facingRange = facingRange
TickWheel.scrollLeadPx = scrollLeadPx
TickWheel.indexWithLead = indexWithLead
TickWheel.tickRasterScale = tickRasterScale
TickWheel.stepIndex = stepIndex
TickWheel.scrollLeftForIndex = scrollLeftForIndex
TickWheel.tapDirection = tapDirection
TickWheel.glideFrom = glideFrom
TickWheel.glideToward = glideToward

registerTickGrowProperty()
customElements.define("tick-wheel", TickWheel)
