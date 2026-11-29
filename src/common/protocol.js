export const KIND_ASSETS = {
  start: "straight",
  continue: "straight",
  straight: "straight",
  "slight-left": "slight-left",
  "slight-right": "slight-right",
  "turn-left": "turn-left",
  "turn-right": "turn-right",
  "sharp-left": "sharp-left",
  "sharp-right": "sharp-right",
  uturn: "uturn",
  roundabout: "roundabout",
  merge: "turn-right",
  ramp: "turn-right",
  exit: "turn-right",
  destination: "arrive",
  arrive: "arrive"
}

export const KIND_LABEL_KEYS = {
  start: "nav.start",
  continue: "nav.straight",
  straight: "nav.straight",
  "slight-left": "nav.slightLeft",
  "slight-right": "nav.slightRight",
  "turn-left": "nav.turnLeft",
  "turn-right": "nav.turnRight",
  "sharp-left": "nav.sharpLeft",
  "sharp-right": "nav.sharpRight",
  uturn: "nav.uturn",
  roundabout: "nav.roundabout",
  merge: "nav.merge",
  ramp: "nav.ramp",
  exit: "nav.exit",
  destination: "nav.destination",
  arrive: "nav.destination"
}

export function arrowFor(kind) {
  return "/common/arrows/" + (KIND_ASSETS[kind] || "straight") + ".png"
}

export function labelKeyFor(kind) {
  return KIND_LABEL_KEYS[kind] || "nav.straight"
}

export function parsePayload(raw) {
  let data = raw
  if (raw && Object.prototype.hasOwnProperty.call(raw, "data")) data = raw.data
  if (typeof data === "string") {
    try {
      data = JSON.parse(data)
    } catch (e) {
      return null
    }
  }
  if (!data || typeof data !== "object") return null
  return data
}

export function distanceText(meters, mLabel, kmLabel) {
  if (meters === null || meters === undefined || isNaN(meters)) return "--"
  const m = Math.max(0, Number(meters))
  if (m >= 1000) {
    const value = m < 10000 ? (m / 1000).toFixed(1) : Math.round(m / 1000)
    return value + " " + kmLabel
  }
  return Math.round(m) + " " + mLabel
}

export function durationText(seconds, minLabel) {
  if (seconds === null || seconds === undefined || isNaN(seconds)) return "--"
  const s = Math.max(0, Number(seconds))
  if (s < 60) return Math.round(s) + "s"
  return Math.round(s / 60) + " " + minLabel
}
