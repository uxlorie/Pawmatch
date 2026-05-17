import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Dev server only: POST /api/match-chat → OpenAI. Set OPENAI_API_KEY in `.env`.
 * Static production builds use the client-side fallback helper in `matchChatClient.js`.
 */
function matchChatApiPlugin(env) {
  return {
    name: 'match-chat-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? ''
        if (!url.startsWith('/api/match-chat') || req.method !== 'POST') {
          return next()
        }

        const apiKey = env.OPENAI_API_KEY
        if (!apiKey) {
          res.statusCode = 503
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'no_api_key' }))
          return
        }

        const raw = await new Promise((resolve, reject) => {
          const chunks = []
          req.on('data', (c) => chunks.push(c))
          req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
          req.on('error', reject)
        })

        let body
        try {
          body = JSON.parse(raw || '{}')
        } catch {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'invalid_json' }))
          return
        }

        const dog = body.dog
        const user = body.user
        const rationaleBullets = Array.isArray(body.rationaleBullets) ? body.rationaleBullets : []
        const messages = Array.isArray(body.messages) ? body.messages : []

        if (!dog?.name || !dog?.breed || typeof user !== 'object') {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'invalid_payload' }))
          return
        }

        const safeMessages = messages
          .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
          .slice(-24)
          .map((m) => ({
            role: m.role,
            content: m.content.slice(0, 8000),
          }))

        const traitsLine = dog.traits
          ? `Traits (0–1 demo scale): energy ${dog.traits.energyNeed}, space ${dog.traits.spaceNeed}, alone tolerance ${dog.traits.aloneTolerance}, social ${dog.traits.socialTolerance}, grooming ${dog.traits.groomNeed}, novice-friendly ${dog.traits.noviceFriendly}.`
          : ''

        const userLine = `User quiz vector (0–1): ${JSON.stringify(user)}.`

        const matchLine =
          rationaleBullets.length > 0 ? `Match rationale: ${rationaleBullets.join(' ')}` : ''

        const systemPrompt = `You are a warm, practical guide helping someone think about adopting a dog. They took a short lifestyle quiz and were matched to a *demo* profile—not a real shelter animal.

Dog profile (demo): ${dog.name}, breed: ${dog.breed}.
Overview: ${dog.blurb || 'N/A'}
${traitsLine}
${userLine}
${matchLine}

Rules:
- Answer the user's latest question clearly and concisely (about 2–5 short paragraphs max unless they ask for detail). Use "you".
- Tie guidance to this profile and quiz when relevant; add general education where helpful without harsh breed stereotypes.
- Not veterinary or legal advice; defer medical issues to a vet.
- If off-topic, briefly redirect to dogs/adoption.
- Real dogs vary; shelters and rescues know individuals best.`

        try {
          const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: 'gpt-4o-mini',
              messages: [{ role: 'system', content: systemPrompt }, ...safeMessages],
              max_tokens: 700,
              temperature: 0.65,
            }),
          })

          const json = await openaiRes.json().catch(() => ({}))
          if (!openaiRes.ok) {
            const msg = json?.error?.message || openaiRes.statusText
            res.statusCode = 502
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'openai_error', detail: msg }))
            return
          }

          const reply = json?.choices?.[0]?.message?.content?.trim()
          if (!reply) {
            res.statusCode = 502
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'empty_reply' }))
            return
          }

          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ reply }))
        } catch (err) {
          res.statusCode = 502
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'upstream_failed', detail: String(err) }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), matchChatApiPlugin(env)],
  }
})
