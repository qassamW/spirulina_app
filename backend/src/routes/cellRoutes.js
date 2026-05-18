const express = require('express')
const router = express.Router()
const cellController = require('../controllers/cellController')
const auth = require('../middleware/auth')

router.use(auth)

router.get('/', cellController.getAllCells)
router.get('/:id', cellController.getCellById)

module.exports = router