// Reads the last two hours of heart rate from the Google Health API.
// Nothing is stored: the latest response is held in memory for a minute so that
// page views don't each trigger a request to Google.

const WINDOW_MS = 120 * 60 * 1000
const CACHE_MS = 60 * 1000
const TIMEOUT_MS = 10 * 1000

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const DATA_URL =
  'https://health.googleapis.com/v4/users/me/dataTypes/heart-rate/dataPoints'

let accessToken = null // { value, expiresAt }
let cached = null // { promise, expiresAt }

async function requestJson(url, options) {
  const res = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) {
    throw new Error(`${new URL(url).host} ${res.status}: ${await res.text()}`)
  }
  return res.json()
}

async function getAccessToken() {
  if (accessToken && Date.now() < accessToken.expiresAt) return accessToken.value

  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } =
    process.env
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
    throw new Error('Google credentials are not set')
  }

  const token = await requestJson(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  })
  accessToken = {
    value: token.access_token,
    // Renew a minute early so a token never expires mid-request.
    expiresAt: Date.now() + (token.expires_in - 60) * 1000,
  }
  return accessToken.value
}

async function fetchReadings() {
  const since = new Date(Date.now() - WINDOW_MS).toISOString()
  const params = new URLSearchParams({
    filter: `heart_rate.sample_time.physical_time >= "${since}"`,
    // Samples are at most one per second, so 7200 fit in a single page.
    pageSize: '10000',
    dataSourceFamily: 'users/me/dataSourceFamilies/google-wearables',
  })
  const { dataPoints = [] } = await requestJson(`${DATA_URL}?${params}`, {
    headers: { Authorization: `Bearer ${await getAccessToken()}` },
  })

  return dataPoints
    .map(({ heartRate }) => ({
      time: heartRate.sampleTime.physicalTime,
      bpm: Number(heartRate.beatsPerMinute),
    }))
    .sort((a, b) => new Date(a.time) - new Date(b.time))
}

// Resolves to [{ time: ISO string, bpm: number }], oldest first. Failures are
// cached too, so a revoked token doesn't mean a request to Google per visitor.
function getHeartRate() {
  if (!cached || Date.now() >= cached.expiresAt) {
    cached = { promise: fetchReadings(), expiresAt: Date.now() + CACHE_MS }
  }
  return cached.promise
}

module.exports = { getHeartRate }
