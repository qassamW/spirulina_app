const express = require('express')
const router = express.Router()
const alertController = require('../controllers/alertController')
const auth = require('../middleware/auth')

router.use(auth)

router.get('/', alertController.getActiveAlerts)
router.get('/history', alertController.getAlertHistory)
router.patch('/:id/resolve', alertController.resolveAlert)

module.exports = router