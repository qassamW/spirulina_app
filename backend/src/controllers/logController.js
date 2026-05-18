const logService = require('../services/logService')

const createODLog = async (req, res, next) => {
    try {
        const {cellId, od680nm, dryWeight, notes} = req.body
        if(!cellId) return res.status(400).json({error: 'cellId is required'})
        if(!od680nm) return res.status(400).json({error: 'od680nm is required'})
        
        const log = await logService.createODLog({cellId, od680nm, dryWeight, notes})
        res.status(201).json({log})
    } catch (err) {
        next(err)
    }
}

const createHarvestLog = async (req, res, next) => {
    try {
        const {cellId, volume, biomassConc, notes} = req.body
        if(!cellId) return res.status(400).json({error: 'cellId is required'})
        if(!volume) return res.status(400).json({error: 'volume is required'})
        
        const log = await logService.createHarvestLog({cellId, volume, biomassConc, ntoes})
        res.status(201).json({log})
    } catch (err) {
        next(err)
    }
}

const getLogs = async (req, res, next) => {
    try {
        const {cellId} = req.query
        if(!cellId) return res.status(400).json({error: 'cellId is required'})

        const logs = await logService.getLogsByCellId(cellId)
        res.status(200).json({logs})
    } catch (err) {
        next(err)
    }
}

module.exports = {createODLog, createHarvestLog, getLogs}