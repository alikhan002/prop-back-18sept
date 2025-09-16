import express from 'express'
import mongoose from 'mongoose'
import Wishlist from '../models/Wishlist.js'
import Property from '../models/Property.js'

const router = express.Router()

// Mock wishlist data for development when database is not connected
let mockWishlist = []

// Get all wishlist items
router.get('/', async (req, res) => {
  try {
    // Fallback to mock data when database is not connected
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: mockWishlist })
    }
    
    const wishlistItems = await Wishlist.find({ isActive: true })
      .populate('propertyId')
      .sort({ createdAt: -1 })
    
    res.json({ success: true, data: wishlistItems })
  } catch (error) {
    console.error('Error fetching wishlist:', error)
    res.status(500).json({ success: false, message: 'Server error' })
  }
})

// Add property to wishlist
router.post('/', async (req, res) => {
  try {
    const { propertyId, userNote = '' } = req.body
    
    if (!propertyId) {
      return res.status(400).json({ success: false, message: 'Property ID is required' })
    }
    
    // Fallback to mock data when database is not connected
    if (mongoose.connection.readyState !== 1) {
      // Check if already exists in mock data
      const existingIndex = mockWishlist.findIndex(item => item.propertyId === propertyId)
      
      if (existingIndex !== -1) {
        return res.status(400).json({ success: false, message: 'Property already in wishlist' })
      }
      
      // Try to get actual property data even when database is not connected
      let property = null
      try {
        property = await Property.findById(propertyId)
      } catch (error) {
        console.log('Could not fetch property data:', error.message)
      }
      
      // Create mock wishlist item with actual property data if available
      const mockWishlistItem = {
        _id: `mock-wishlist-${Date.now()}`,
        propertyId,
        propertyTitle: property?.title || 'Property',
        propertyImage: property?.image || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
        propertyPrice: property?.price || 'FROM AED 2,100,000',
        propertyLocation: property?.location || 'Location',
        propertyType: property?.type || 'off-plan',
        userNote,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
      
      mockWishlist.push(mockWishlistItem)
      return res.json({ success: true, data: mockWishlistItem, message: 'Property added to wishlist' })
    }
    
    // Check if property exists
    const property = await Property.findById(propertyId)
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' })
    }
    
    // Check if already in wishlist
    const existingWishlistItem = await Wishlist.findOne({ propertyId })
    if (existingWishlistItem) {
      if (existingWishlistItem.isActive) {
        return res.status(400).json({ success: false, message: 'Property already in wishlist' })
      } else {
        // Reactivate if it was previously removed
        existingWishlistItem.isActive = true
        existingWishlistItem.userNote = userNote
        await existingWishlistItem.save()
        return res.json({ success: true, data: existingWishlistItem, message: 'Property added to wishlist' })
      }
    }
    
    // Create new wishlist item
    const wishlistItem = new Wishlist({
      propertyId,
      propertyTitle: property.title,
      propertyImage: property.image,
      propertyPrice: property.price,
      propertyLocation: property.location,
      propertyType: property.type,
      userNote
    })
    
    await wishlistItem.save()
    
    res.json({ success: true, data: wishlistItem, message: 'Property added to wishlist' })
  } catch (error) {
    console.error('Error adding to wishlist:', error)
    if (error.code === 11000) {
      res.status(400).json({ success: false, message: 'Property already in wishlist' })
    } else {
      res.status(500).json({ success: false, message: 'Server error' })
    }
  }
})

// Remove property from wishlist
router.delete('/:propertyId', async (req, res) => {
  try {
    const { propertyId } = req.params
    
    // Fallback to mock data when database is not connected
    if (mongoose.connection.readyState !== 1) {
      const index = mockWishlist.findIndex(item => item.propertyId === propertyId)
      if (index === -1) {
        return res.status(404).json({ success: false, message: 'Property not found in wishlist' })
      }
      
      mockWishlist.splice(index, 1)
      return res.json({ success: true, message: 'Property removed from wishlist' })
    }
    
    const wishlistItem = await Wishlist.findOne({ propertyId })
    if (!wishlistItem) {
      return res.status(404).json({ success: false, message: 'Property not found in wishlist' })
    }
    
    // Soft delete by setting isActive to false
    wishlistItem.isActive = false
    await wishlistItem.save()
    
    res.json({ success: true, message: 'Property removed from wishlist' })
  } catch (error) {
    console.error('Error removing from wishlist:', error)
    res.status(500).json({ success: false, message: 'Server error' })
  }
})

// Check if property is in wishlist
router.get('/check/:propertyId', async (req, res) => {
  try {
    const { propertyId } = req.params
    
    // Fallback to mock data when database is not connected
    if (mongoose.connection.readyState !== 1) {
      const isInWishlist = mockWishlist.some(item => item.propertyId === propertyId)
      return res.json({ success: true, isInWishlist })
    }
    
    const wishlistItem = await Wishlist.findOne({ propertyId, isActive: true })
    const isInWishlist = !!wishlistItem
    
    res.json({ success: true, isInWishlist })
  } catch (error) {
    console.error('Error checking wishlist:', error)
    res.status(500).json({ success: false, message: 'Server error' })
  }
})

// Update wishlist item note
router.put('/:propertyId/note', async (req, res) => {
  try {
    const { propertyId } = req.params
    const { userNote } = req.body
    
    // Fallback to mock data when database is not connected
    if (mongoose.connection.readyState !== 1) {
      const itemIndex = mockWishlist.findIndex(item => item.propertyId === propertyId)
      if (itemIndex === -1) {
        return res.status(404).json({ success: false, message: 'Wishlist item not found' })
      }
      
      mockWishlist[itemIndex].userNote = userNote
      mockWishlist[itemIndex].updatedAt = new Date()
      
      return res.json({ success: true, data: mockWishlist[itemIndex], message: 'Note updated successfully' })
    }
    
    const wishlistItem = await Wishlist.findOne({ propertyId, isActive: true })
    if (!wishlistItem) {
      return res.status(404).json({ success: false, message: 'Wishlist item not found' })
    }
    
    wishlistItem.userNote = userNote
    await wishlistItem.save()
    
    res.json({ success: true, data: wishlistItem, message: 'Note updated successfully' })
  } catch (error) {
    console.error('Error updating wishlist note:', error)
    res.status(500).json({ success: false, message: 'Server error' })
  }
})

export default router