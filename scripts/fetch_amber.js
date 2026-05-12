#!/usr/bin/env node
// Snapshot Amber DMCC's Gold AM / Gold PM / Silver Fix into amber-fix.json.
//
// The feed is delivered over a WebSocket at wss://hindplat.in:3003. Messages
// arrive every few seconds containing a JSON array of quotes; we pick the
// three symbols we care about and exit as soon as we have all of them (or
// hit the timeout).

import WebSocket from 'ws'
import { writeFileSync } from 'node:fs'

const WS_URL = 'wss://hindplat.in:3003'
const WANTED = ['GOLDAM', 'GOLDPM', 'SILVERFIX']
const TIMEOUT_MS = 20_000

const result = {}
let timeout

const ws = new WebSocket(WS_URL, {
  // Keep handshake reasonable in CI
  handshakeTimeout: 10_000,
})

ws.on('open', () => {
  console.log(`connected to ${WS_URL}`)
  // The amberdmcc.com client sends "w" every 10s; we don't need that here
  // since we close shortly after receiving data.
  timeout = setTimeout(() => {
    console.error(`timeout after ${TIMEOUT_MS}ms, closing connection`)
    ws.close()
  }, TIMEOUT_MS)
})

ws.on('message', (data) => {
  try {
    const outer = JSON.parse(data.toString())
    const inner = JSON.parse(outer.datajson)
    for (const row of inner) {
      if (WANTED.includes(row.Symbol)) {
        result[row.Symbol] = {
          bid: row.Bid,
          ask: row.Ask,
          high: row.High,
          low: row.Low,
        }
      }
    }
    // Done as soon as we have all three.
    if (WANTED.every((s) => result[s])) {
      clearTimeout(timeout)
      ws.close()
    }
  } catch {
    // Ignore malformed frames.
  }
})

ws.on('error', (err) => {
  console.error('websocket error:', err.message)
})

ws.on('close', () => {
  clearTimeout(timeout)
  if (Object.keys(result).length === 0) {
    console.error('no usable quotes received')
    process.exit(1)
  }
  const payload = {
    fetched_at: new Date().toISOString(),
    source: 'Amber DMCC (via wss://hindplat.in:3003)',
    symbols: result,
  }
  writeFileSync('amber-fix.json', JSON.stringify(payload, null, 2) + '\n')
  console.log(
    `wrote amber-fix.json with ${Object.keys(result).length} symbol(s)`,
  )
})
