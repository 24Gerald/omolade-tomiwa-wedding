import '@testing-library/jest-dom/vitest'

// jsdom has no matchMedia. Reporting reduced-motion keeps the suite on the app's
// reduced-motion path: no Lenis, no GSAP reveals, no loader — and crucially
// `gl` resolves false, so the static (non-WebGL) markup renders and three.js is
// never imported. Same content, no canvas.
window.matchMedia = query => ({
  matches: query.includes('prefers-reduced-motion'),
  media: query,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false
})
