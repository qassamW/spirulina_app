const prisma = require('../config/database')

const getAllCells = async () =>{
    return prisma.cell.findMany({
        where: {isActive: true},
        orderBy: {name: 'asc'}
    })
}

const getCellById = async (id) =>{
    const cell = await prisma.cell.findUnique({
        where: {id},
        include: {
            readings: {
                orderBy: {timestamp: 'desc'},
                take: 1
            }
        }
    })
    if(!cell) throw {status: 401, message: 'Cell not found'}
    return cell
}

module.exports = {getAllCells, getCellById}