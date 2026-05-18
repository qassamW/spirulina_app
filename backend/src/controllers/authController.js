const authService = require('../services/authService')

const register = async(req, res, next) => {
    try{
        const {email, password} = req.body
        if(!email || !password){
            return res.status(400).json({error: 'Email and password are required'})
        }
        const user = await authService.register(email, password)
        res.status(201).json({user})
    } catch(err){
        next(err)
    }
}

const login = async(req, res, next) => {
    try{
        const {email, password} = req.body
        if(!email || !password){
            return res.status(400).json({error: 'Email and password are required'})
        }
        const result = await authService.login(email, password)
        res.json(result)
    } catch(err){
        next(err)
    }
}

module.exports = {register, login}