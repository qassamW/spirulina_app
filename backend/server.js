require('dotenv').config()
const express = require('express')
const cors = require('cors')

const authRoutes    = require('./src/routes/authRoutes')
const cellRoutes    = require('./src/routes/cellRoutes')
const readingRoutes = require('./src/routes/readingRoutes')
const logRoutes     = require('./src/routes/logRoutes')
const alertRoutes   = require('./src/routes/alertRoutes')
const exportRoutes  = require('./src/routes/exportRoutes')

const app = express()

app.use(cors())
app.use(express.json())

app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/auth',     authRoutes)
app.use('/api/cells',    cellRoutes)
app.use('/api/readings', readingRoutes)
app.use('/api/logs',     logRoutes)
app.use('/api/alerts',   alertRoutes)
app.use('/api/export',   exportRoutes)

app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' })
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`Server running on port ${PORT}`))