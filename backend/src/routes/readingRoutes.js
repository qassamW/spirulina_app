const express = require('express')
const router = express.Router()
const readingController = require('../controllers/readingController')
const auth = require('../middleware/auth')

router.use(auth)

router.post('/', readingController.createReading)
router.get('/', readingController.getReadings)
router.get('/latest/:cellId', readingController.getLatestReading)

module.exports = router