const prisma = require('../config/database')

const createReading = async (data)=> {
    return prisma.sensorReading.create({data})
}

const getReadingsByCellId = async (cellId, range) => {
    const ranges = {
        '1h': new Date(Date.now() - 1 * 60 * 60 * 1000),
        '6h': new Date(Date.now() - 6 * 60 * 60 * 1000),
        '24h': new Date(Date.now() - 24 * 60 * 60 * 1000),
        '7d':  new Date(Date.now() - 7  * 24 * 60 * 60 * 1000),
        '30d': new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    }

    const from = ranges[range] || ranges['24h']

    return prisma.seonsrReading.findMany({
        where:{
            cellId,
            timestamp: {gte: from}
        },
        orderBy: { timestamp: 'asc'} 
    })
}

const getLatestReading = async(cellId) => {
    return  prisma.seonsrReading.findFirst({
        where: {cellId},
        orderBy: {timestamp: 'desc'}
    })
}
module.exports = {createReading, getReadingsByCellId, getLatestReading}