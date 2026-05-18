const alertService = require('../services/alertService')

const getActiveAlerts = async (req, res, next) => {
  try {
    const alerts = await alertService.getActiveAlerts()
    res.json({ alerts })
  } catch (err) {
    next(err)
  }
}

const getAlertHistory = async (req, res, next) => {
  try {
    const alerts = await alertService.getAlertHistory()
    res.json({ alerts })
  } catch (err) {
    next(err)
  }
}

const resolveAlert = async (req, res, next) => {
  try {
    const alert = await alertService.resolveAlert(req.params.id)
    res.json({ alert })
  } catch (err) {
    next(err)
  }
}

module.exports = { getActiveAlerts, getAlertHistory, resolveAlert }