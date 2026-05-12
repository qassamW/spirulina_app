const prisma = require('../src/config/database.js')

async function main() {
  const cell1 = await prisma.cell.create({ data: { name: 'Cell 1' } })
  const cell2 = await prisma.cell.create({ data: { name: 'Cell 2' } })
  const cell3 = await prisma.cell.create({ data: { name: 'Cell 3' } })
  const cell4 = await prisma.cell.create({ data: { name: 'Cell 4' } })

  await prisma.alertThreshold.createMany({
    data: [
      { parameter: 'ph',          minValue: 9.0,  maxValue: 10.5, trendDelta: 0.3,  trendWindowMinutes: 120 },
      { parameter: 'temperature', minValue: 30.0, maxValue: 35.0, trendDelta: 1.5,  trendWindowMinutes: 60  },
      { parameter: 'dissolvedO2', minValue: 6.0,  maxValue: null, trendDelta: 1.5,  trendWindowMinutes: 180 },
      { parameter: 'turbidity',   minValue: 50.0, maxValue: 250.0,trendDelta: 30.0, trendWindowMinutes: 60  },
    ]
  })

  console.log('Seeded 4 cells and default alert thresholds')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())