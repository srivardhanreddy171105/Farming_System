/**
 * Haversine distance formula — calculates the distance between two
 * latitude/longitude points on Earth in kilometers.
 */
export function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371 // Earth's radius in km
  const toRad = (deg) => (deg * Math.PI) / 180

  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/**
 * Returns true if two lat/lon points are within `radiusKm` of each other.
 * Falls back to a simple string-match if coordinates are missing.
 */
export function isWithinRadius(loc1, loc2, radiusKm = 30) {
  // Both points must have lat/lon
  if (loc1?.lat && loc1?.lon && loc2?.lat && loc2?.lon) {
    return haversineDistance(loc1.lat, loc1.lon, loc2.lat, loc2.lon) <= radiusKm
  }

  // Fallback: loose string match on name
  if (loc1?.name && loc2?.name) {
    const a = loc1.name.toLowerCase().split(',')[0].trim()
    const b = loc2.name.toLowerCase().split(',')[0].trim()
    return a.includes(b) || b.includes(a)
  }

  return false
}

/**
 * Returns a human-readable distance label.
 */
export function getDistanceLabel(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return ''
  const km = haversineDistance(lat1, lon1, lat2, lon2)
  if (km < 1) return `${Math.round(km * 1000)}m away`
  return `${km.toFixed(1)} km away`
}
