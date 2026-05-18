const exportService = require('../services/exportService')

const exportCSV = async (req, res, next) => {
  try {
    const { cellId, from, to } = req.query
    if (!cellId) return res.status(400).json({ error: 'cellId is required' })

    const { readings, manualLogs } = await exportService.getExportData(cellId, from, to)
    const csv = exportService.buildCSV(readings, manualLogs)

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', `attachment; filename="cell_${cellId}_export.csv"`)
    res.send(csv)
  } catch (err) {
    next(err)
  }
}

module.exports = { exportCSV }