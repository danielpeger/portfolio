const ICONS = {
  "icon-arrow": `
    <path d="M11.0833 5.552L16.0312 10.4999L11.0833 15.4478" stroke="currentColor" stroke-width="1.1875" stroke-linecap="square"/>
    <path d="M15.4375 10.5H2.96875" stroke="currentColor" stroke-width="1.1875" stroke-linecap="square"/>
  `,
  "icon-external": `
    <path d="M14.4479 12.0729V4.55208H6.92708" stroke="currentColor" stroke-width="1.1875" stroke-linecap="square"/>
    <path d="M4.75 14.2499L13.9335 5.0664" stroke="currentColor" stroke-width="1.1875" stroke-linecap="square"/>
  `,
  "icon-play": `
    <path d="M3.76042 15.2396V3.76042L15.2396 9.5L3.76042 15.2396Z" stroke="currentColor" stroke-width="1.1875"/>
  `,
  "icon-pause": `
    <path d="M6.53125 3.76042V15.2396" stroke="currentColor" stroke-width="1.1875" stroke-linecap="square"/>
    <path d="M12.46875 3.76042V15.2396" stroke="currentColor" stroke-width="1.1875" stroke-linecap="square"/>
  `,
  "icon-spinner": `
    <path d="M9.5 3.16667A6.33333 6.33333 0 1 1 4.2 5.55" stroke="currentColor" stroke-width="1.1875" stroke-linecap="square"/>
  `,
  "icon-quote": {
    viewBox: "0 0 24 24",
    paths: `
    <path d="M22 20.0002V10.2145H18.5V3.6543C17.8911 3.8908 17.3105 4.08969 16.7475 4.4177C16.3321 4.65967 15.7803 5.03472 15.2275 5.57147C14.1128 6.65385 13 8.3922 13 10.9645V20.0002H22Z" fill="currentColor"/>
    <path d="M11 20.0002V10.2145H7.5V3.6543C6.89108 3.8908 6.31047 4.08969 5.74746 4.4177C5.33213 4.65967 4.78033 5.03472 4.22754 5.57147C3.11281 6.65385 2 8.3922 2 10.9645V20.0002H11Z" fill="currentColor"/>
    `,
  },
};

for (const [name, icon] of Object.entries(ICONS)) {
  const viewBox = typeof icon === "string" ? "0 0 19 19" : icon.viewBox;
  const paths = typeof icon === "string" ? icon : icon.paths;
  customElements.define(
    name,
    class extends HTMLElement {
      connectedCallback() {
        if (this.querySelector("svg")) return;
        this.innerHTML = `<svg viewBox="${viewBox}" fill="none" aria-hidden="true">${paths}</svg>`;
      }
    },
  );
}
