// /index.js

const server = require('server')
// const d3 = require('d3')
var xss = require('xss')
const { getHeartRate } = require('./heart-rate')

const { get, socket } = server.router
const { render, redirect, json, status } = server.reply

console.log('I am running!')

function dailyViz() {
  return render('8-51-22.html')
}

function showMyWork() {
  return render('work.html')
}

async function heartRate() {
  try {
    return json(await getHeartRate())
  } catch (err) {
    console.error('Heart rate:', err.message)
    return status(503).json({ error: 'Heart rate is unavailable' })
  }
}

server(
  // for the inital render
  get('/cis521', (ctx) =>
    redirect('https://sharry29.github.io/21su/index.html')
  ),
  get('/threenumbers', dailyViz),
  get('/chat', (ctx) => render('chatroom.html')),
  get('/snake', (ctx) => render('snake.html')),
  get('/', (ctx) => render('index.html')),
  get('/harrys-cherries', (ctx) => render('harrys-cherries-25.html')),
  get('/cfa', (ctx) => render('apartments.html')),
  get('/work', showMyWork),
  get('/api/heart-rate', heartRate),
  get('/privacy', (ctx) => render('privacy.html')),
  get('/terms', (ctx) => render('terms.html')),
  get('/v2', (ctx) => render('v2.html'))
)
