const scroller = document.querySelector("[data-scroll-back]");
const header = scroller.querySelector("header");
const stickyContainer = scroller.querySelector("#sticky-container");

let lastScrollY = scroller.scrollTop;
let lastDirection = 0;

scroller.addEventListener("scroll", function () {
  const currentScrollY = scroller.scrollTop;
  const delta = currentScrollY - lastScrollY;

  if (delta === 0) return;

  const direction = delta > 0 ? 1 : -1;

  // Only act on direction CHANGES. While scrolling continuously in one
  // direction, the sticky element + container height already produce the
  // right behavior on their own.
  if (direction !== lastDirection) {
    const rect = header.getBoundingClientRect();
    const scrollerTop = scroller.getBoundingClientRect().top;
    // Preserve partial visibility on a reversal, but if the header is fully
    // hidden, place it just above the viewport so scrollback starts right away.
    const visibleTop = Math.max(
      -rect.height,
      Math.min(rect.top - scrollerTop, 0),
    );
    stickyContainer.style.height =
      currentScrollY + rect.height + visibleTop + "px";
    lastDirection = direction;
  }

  lastScrollY = currentScrollY;
});
