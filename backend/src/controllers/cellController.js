const cellService = require('../services/cellService')

const getAllCells = async (req, res, next)=> {
    try {
        const cells = await cellService.getAllCells()
        res.json({cells})
    } catch (err) {
        next(err)
    }
}

const getCellById = async (req, res, next)=> {
    try {
        const cell = await cellService.getCellById(req.params.id)
        res.json({cell})
    } catch (err) {
        next(err)
    }
}

module.exports = {getAllCells, getCellById}