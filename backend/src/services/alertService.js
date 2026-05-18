const prisma = require('../config/database')

const getActiveAlerts = async () => {
  return prisma.alert.findMany({
    where: { resolved: false },
    include: { cell: { select: { name: true } } },
    orderBy: { createdAt: 'desc' }
  })
}

const getAlertHistory = async () => {
  return prisma.alert.findMany({
    where: { resolved: true },
    include: { cell: { select: { name: true } } },
    orderBy: { resolvedAt: 'desc' },
    take: 50
  })
}

const resolveAlert = async (id) => {
  const alert = await prisma.alert.findUnique({ where: { id } })
  if (!alert) throw { status: 404, message: 'Alert not found' }

  return prisma.alert.update({
    where: { id },
    data: { resolved: true, resolvedAt: new Date() }
  })
}

const createAlert = async (data) => {
  return prisma.alert.create({ data })
}

module.exports = { getActiveAlerts, getAlertHistory, resolveAlert, createAlert }