import jwt from 'jsonwebtoken'
import Admin from '../models/Admin.js'

export const authenticateToken = async (req, res, next) => {
  try {
    console.log('Auth middleware called for:', req.method, req.path)
    const authHeader = req.headers['authorization']
    console.log('Auth header:', authHeader ? 'Present' : 'Missing')
    const token = authHeader && authHeader.split(' ')[1]
    console.log('Token extracted:', token ? 'Token present' : 'No token')

    if (!token) {
      console.log('No token provided, returning 401')
      return res.status(401).json({ message: 'Access token required' })
    }

    // Handle mock token for development
    if (token.startsWith('mock-admin-token-')) {
      req.admin = {
        _id: 'mock-admin-id',
        email: 'admin@amzproperties.com',
        name: 'Admin User',
        role: 'admin',
        isActive: true
      }
      return next()
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    console.log('Token decoded successfully:', decoded)
    
    // Handle mock admin for development
    if (decoded === 'mock-admin-id' || decoded.id === 'mock-admin-id') {
      console.log('Using mock admin for development')
      req.admin = {
        _id: 'mock-admin-id',
        email: 'admin@amzproperties.com',
        name: 'Admin User',
        role: 'admin',
        isActive: true
      }
      return next()
    }
    
    console.log('Looking up admin with ID:', decoded.id)
    const admin = await Admin.findById(decoded.id).select('-password')
    console.log('Admin found:', admin ? 'Yes' : 'No')
    console.log('Admin active:', admin ? admin.isActive : 'N/A')

    if (!admin || !admin.isActive) {
      console.log('Admin not found or inactive, returning 401')
      return res.status(401).json({ message: 'Invalid or inactive admin' })
    }

    req.admin = admin
    next()
  } catch (error) {
    console.error('Auth error:', error)
    return res.status(403).json({ message: 'Invalid token' })
  }
}

export const requireAdmin = (req, res, next) => {
  if (req.admin && req.admin.role === 'admin') {
    next()
  } else {
    res.status(403).json({ message: 'Admin access required' })
  }
}

export const generateToken = (adminId) => {
  return jwt.sign(
    { id: adminId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  )
}