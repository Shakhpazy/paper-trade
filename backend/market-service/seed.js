import { createFallbackAssets, replaceAssets } from "./data/store.js"

const now = new Date().toISOString()
const records = createFallbackAssets(now)

await replaceAssets(records)
console.log(`Seeded ${records.length} market assets.`)
