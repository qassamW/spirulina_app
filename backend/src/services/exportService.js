const prisma = require('../config/database')

const getExportData = async (cellId, from, to) => {
  const where = { cellId }

  if (from || to) {
    where.timestamp = {}
    if (from) where.timestamp.gte = new Date(from)
    if (to)   where.timestamp.lte = new Date(to)
  }

  const readings = await prisma.sensorReading.findMany({
    where,
    orderBy: { timestamp: 'asc' }
  })

  const manualLogs = await prisma.manualLog.findMany({
    where: { cellId },
    orderBy: { timestamp: 'asc' }
  })

  return { readings, manualLogs }
}

const buildCSV = (readings, manualLogs) => {
  const header = [
    'timestamp', 'cellId', 'ph', 'temperature', 'light',
    'dissolvedO2', 'turbidity', 'imagePath', 'healthLabel',
    'biomassPred', 'od680nm', 'dryWeight', 'notes'
  ].join(',')

  const logMap = {}
  manualLogs.forEach(log => {
    const key = log.timestamp.toISOString().slice(0, 16)
    logMap[key] = log
  })

  const rows = readings.map(r => {
    const key = r.timestamp.toISOString().slice(0, 16)
    const log = logMap[key] || {}
    return [
      r.timestamp.toISOString(),
      r.cellId,
      r.ph ?? '',
      r.temperature ?? '',
      r.light ?? '',
      r.dissolvedO2 ?? '',
      r.turbidity ?? '',
      r.imagePath ?? '',
      r.healthLabel ?? '',
      r.biomassPred ?? '',
      log.od680nm ?? '',
      log.dryWeight ?? '',
      log.notes ?? ''
    ].join(',')
  })

  return [header, ...rows].join('\n')
}

module.exports = { getExportData, buildCSV }