import express from 'express'
import cors from 'cors'
import { sessionMiddleware } from './middleware/auth.js'
import authRouter from './routes/auth.js'
import { initDatabase } from './db/database.js'
import overviewRoutes from './routes/overview.js'
import checkRoutes from './routes/check.js'
import transactionRoutes from './routes/transactions.js'
import advisorRoutes from './routes/advisor.js'
import assistantRoutes from './routes/assistant.js'
import recoveryRoutes from './routes/recovery.js'
import analystRoutes from './routes/analyst.js'

// Initialize SQLite database and tables
initDatabase()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(sessionMiddleware)

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'ArthRaksha Backend API',
    timestamp: new Date().toISOString(),
    features: {
      sqlite: true,
      rag: true,
      agents: 5
    }
  })
})

// Mount Routes
app.use('/api/auth', authRouter)
app.use('/api/overview', overviewRoutes)
app.use('/api/check', checkRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/advisor', advisorRoutes)
app.use('/api/assistant', assistantRoutes)
app.use('/api/recovery', recoveryRoutes)
app.use('/api/analyst', analystRoutes)

// Fallback 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Endpoint ${req.method} ${req.url} not found` })
})

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err)
  res.status(err.status || err.statusCode || 500).json({ success: false, error: err.message || 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`ArthRaksha Backend API listening on http://localhost:${PORT}`)
})
