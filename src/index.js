import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const app = express()
const PORT = process.env.PORT || 3001

// Supabase client (service role para backend)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

app.use(cors({ origin: process.env.CORS_ORIGIN || 'https://menu-emocional-front.onrender.com' }))
app.use(express.json())

// ─── Health check ────────────────────────────────────────
app.get('/api/health', (_, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// ─── POST /api/diagnose ───────────────────────────────────
// Recibe respuestas del formulario, calcula mood, sugiere plato
// y guarda el diagnóstico en Supabase
app.post('/api/diagnose', async (req, res) => {
  try {
    const { respuestas, sessionId } = req.body
    if (!respuestas || typeof respuestas !== 'object') {
      return res.status(400).json({ error: 'Respuestas inválidas' })
    }

    // Calcular puntaje total
    const total = Object.values(respuestas).reduce((sum, r) => sum + (r.valor ?? 0), 0)
    const max = Object.keys(respuestas).length * 3
    const pct = total / max

    // Algoritmo de mood por puntaje
    let mood
    const pensamientosVal = respuestas.pensamientos?.valor
    const cuerpoVal = respuestas.cuerpo?.valor

    if (pct >= 0.75) mood = 'feliz'
    else if (pct >= 0.55) mood = 'tranquilo'
    else if (pensamientosVal === 1 && cuerpoVal === 1 && pct < 0.6) mood = 'estresado'
    else if (pct >= 0.40) mood = 'ansioso'
    else if (pct >= 0.25) mood = 'agotado'
    else mood = 'triste'

    const PLATOS_POR_MOOD = {
      feliz: { nombre: 'Sancocho Trifásico', precio: 28000 },
      tranquilo: { nombre: 'Ajiaco Bogotano', precio: 24000 },
      ansioso: { nombre: 'Bandeja Paisa', precio: 32000 },
      agotado: { nombre: 'Caldo de Costilla', precio: 18000 },
      triste: { nombre: 'Changua con Huevo', precio: 14000 },
      estresado: { nombre: 'Tamales Tolimenses', precio: 22000 },
    }

    const plato = PLATOS_POR_MOOD[mood]

    // Guardar en Supabase
    const { error: dbError } = await supabase
      .from('diagnoses')
      .insert({
        session_id: sessionId || null,
        mood,
        puntaje: total,
        puntaje_max: max,
        respuestas,
        plato_sugerido: plato.nombre,
      })

    if (dbError) {
      console.error('Supabase insert error:', dbError.message)
      // No falla el request por esto, solo logueamos
    }

    res.json({ mood, pct: Math.round(pct * 100), plato })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Error interno del servidor' })
  }
})

// ─── GET /api/menu ────────────────────────────────────────
app.get('/api/menu', async (_, res) => {
  const { data, error } = await supabase.from('platos').select('*')
  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

// ─── POST /api/orders ─────────────────────────────────────
app.post('/api/orders', async (req, res) => {
  try {
    const { nombre, direccion, items, total } = req.body

    if (!nombre || !direccion || !items?.length) {
      return res.status(400).json({ error: 'Faltan datos del pedido' })
    }

    const { data, error } = await supabase
      .from('orders')
      .insert({
        nombre_cliente: nombre,
        direccion,
        items,
        total,
        estado: 'confirmado',
      })
      .select()
      .single()

    if (error) throw error

    res.status(201).json({
      message: 'Pedido creado con éxito',
      orderId: data.id,
      estimado: '35-50 minutos'
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Error al crear el pedido' })
  }
})

// ─── GET /api/orders/:id ──────────────────────────────────
app.get('/api/orders/:id', async (req, res) => {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', req.params.id)
    .single()

  if (error) return res.status(404).json({ error: 'Pedido no encontrado' })
  res.json(data)
})

app.listen(PORT, () => {
  console.log(`\n Menú Emocional API corriendo en http://localhost:${PORT}`)
  console.log(`Supabase: ${process.env.SUPABASE_URL ? 'conectado' : ' configura SUPABASE_URL en .env'}\n`)
})
