// One-time setup: sign in with Google and print a refresh token.
//
//   npm run google-auth
//
// Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env, and REDIRECT_URI
// below listed as an authorized redirect URI on the OAuth client.

const http = require('http')
const crypto = require('crypto')

const PORT = 4005
const REDIRECT_URI = `http://localhost:${PORT}/callback`
const SCOPE =
  'https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly'

const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env
if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
  console.error('Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env first.')
  process.exit(1)
}

const state = crypto.randomBytes(16).toString('hex')

async function exchange(code) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      code,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code',
    }),
  })
  const body = await res.json()
  if (!res.ok || !body.refresh_token) {
    throw new Error(`No refresh token: ${body.error_description || body.error || res.status}`)
  }
  return body
}

const app = http.createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT_URI)
  if (url.pathname !== '/callback' || url.searchParams.get('state') !== state) {
    res.writeHead(404).end()
    return
  }

  try {
    const code = url.searchParams.get('code')
    if (!code) throw new Error(url.searchParams.get('error') || 'No code returned')
    const token = await exchange(code)
    console.log(`\nAdd this to .env:\n\nGOOGLE_REFRESH_TOKEN=${token.refresh_token}\n`)
    if (token.refresh_token_expires_in) {
      const days = (token.refresh_token_expires_in / 86400).toFixed(1)
      console.log(`Warning: this token expires in ${days} days.`)
      console.log('Set the app to "In production" in Google Cloud and run this again.\n')
    }
    res.end('Done. You can close this tab and go back to the terminal.')
  } catch (err) {
    console.error(err.message)
    process.exitCode = 1
    res.end('That did not work. See the terminal for details.')
  }
  app.close()
  app.closeAllConnections()
})

app.listen(PORT, 'localhost', () => {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline', // ask for a refresh token
    prompt: 'consent', // and always issue a new one
    state,
  })
  console.log(`Open this in your browser:\n\nhttps://accounts.google.com/o/oauth2/v2/auth?${params}\n`)
})
