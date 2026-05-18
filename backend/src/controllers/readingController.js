const readingService = require('../services/readingService')

const createReading = async (req, res, next) => {
    try {
        const { cellId, ph, temperature, light, dissolvedO2, turbidity, imagePath } = req.body
        if(!cellId) res.status(400).json({error: 'cellId is required'})
        
        const reading = await readingService.createReading({
            cellId, ph, temperature, light, dissolvedO2, turbidity, imagePath
        })
        res.status(201).json({reading})
    } catch (err) {
        next(err)
    }
}

const getReadings = async (req, res, next) => {
    try {
        const {cellId, range} = req.query
        if(!cellId) res.status(400).json({error: 'cellId is required'})
        
        const readings = await readingService.getReadingsByCellId(cellId, range)
        res.json({readings})
    } catch (err) {
        next(err)
    }
}

const getLatestReading = async (req, res, next) => {
    try {
        const reading = await readingService.getLatestReading(req.params.cellId)
        res.json({reading})
    } catch (err) {
        next(err)
    }
}
module.exports = {createReading, getReadings, getLatestReading}