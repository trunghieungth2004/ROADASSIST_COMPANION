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

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"

export function decodeBase64(input) {
  if (typeof input !== "string" || input.length === 0) return new Uint8Array(0)
  let length = input.length
  while (length > 0 && input.charAt(length - 1) === "=") length--
  const out = new Uint8Array(Math.floor((length * 3) / 4))
  let offset = 0
  for (let i = 0; i < length; i += 4) {
    const a = BASE64_ALPHABET.indexOf(input.charAt(i))
    const b = BASE64_ALPHABET.indexOf(input.charAt(i + 1))
    const c = BASE64_ALPHABET.indexOf(input.charAt(i + 2))
    const d = BASE64_ALPHABET.indexOf(input.charAt(i + 3))
    if (a < 0 || b < 0) break
    if (offset < out.length) out[offset++] = (a << 2) | (b >> 4)
    if (c >= 0 && offset < out.length) out[offset++] = ((b & 15) << 4) | (c >> 2)
    if (d >= 0 && offset < out.length) out[offset++] = ((c & 3) << 6) | d
  }
  return out
}

export function snapshotFile(key) {
  const safe = String(key || "current").replace(/[^a-zA-Z0-9_-]/g, "_")
  return "internal://files/junction-" + safe + ".jpg"
}

export function storageValue(data) {
  if (data && typeof data === "object" && Object.prototype.hasOwnProperty.call(data, "value")) {
    return data.value
  }
  return data
}
