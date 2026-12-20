/** Keep fixed-step gameplay moving at real time down to 10 FPS, while bounding
 * catch-up work after a long stall/background pause to at most 100 ms. */
export function gameplayFrameDelta(rawSeconds:number){return Number.isFinite(rawSeconds)?Math.max(0,Math.min(rawSeconds,.1)):0}
