const bycrpt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const prisma = require('../config/database')

const register = async(email, password) => {
    const existing = await prisma.user.findUnique({where: {email}})
    if(existing) throw {status: 409, message: 'Email already in use'}

    const hashed = await bycrpt.hash(password, 10)
    const user = await prisma.user.create({
        data: {email, password: hashed}
    })

    return {id: user.id, email: user.email, role: user.role}
}

const login = async(email, password) => {
    const user = await prisma.user.findUnique({where:{email}})
    if(!user) throw {status: 401, message: 'Invalid Credintals'}

    const valid = await bycrpt.compare(password, user.password)
    if(!valid) throw {status: 401, message: 'Invalid Credintals'}

    const token = jwt.sign(
        {userId: user.id, role: user.role},
        process.env.JWT_SECRET,
        {expiresIn: '7d'}
    )

    return {token, user: {id: user.id, email: user.email, role: user.role}}
}

module.exports = {register, login}