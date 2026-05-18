const prisma = require('../config/database')

const createODLog = async (data) => {
    return prisma.manualLog.create({data})
}

const createHarvestLog = async (data) => {
    return prisma.harvestLog.create({data})
}

const getLogsByCellId = async (cellId) => {
    const [manualLog, harvestLog] = await Promise.all([
        prisma.manualLog.findMany({
            where: {cellId},
            orderBy: {timestamp: 'desc'}
        }),
        prisma.harvestLog.findMany({
            where: {cellId},
            orderBy: {harvestedAt: 'desc'}
        })
    ])
    return {manualLog, harvestLog}
}

module.exports = {createODLog, createHarvestLog, getLogsByCellId}