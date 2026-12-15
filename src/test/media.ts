/** Makes window.matchMedia answer `matches` for queries that contain `part`, e.g. wide("80rem"). */
export function matchMediaFor(part: string) {
  window.matchMedia = ((query: string) => ({
    matches: query.includes(part),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}
