import express from 'express'
import mongoose from 'mongoose'
import Review from '../models/Review.js'

const router = express.Router()

// In-memory storage for reviews (fallback when database is not connected)
let reviewSubmissions = []
let submissionIdCounter = 1

// POST /api/reviews - Submit review
router.post('/', async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      rating,
      title,
      message,
      propertyId
    } = req.body

    // Validation
    if (!name || !email || !rating || !title || !message) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Name, email, rating, title, and message are required fields'
      })
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format',
        message: 'Please provide a valid email address'
      })
    }

    // Rating validation
    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        error: 'Invalid rating',
        message: 'Rating must be between 1 and 5'
      })
    }

    console.log('Processing review submission:', { name, email, title, rating })

    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      console.log('Database not connected, using in-memory storage')
      // Create submission object for in-memory storage
      const submission = {
        id: submissionIdCounter++,
        name,
        email,
        phone,
        rating,
        title,
        message,
        propertyId,
        status: 'pending',
        isPublished: false,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      reviewSubmissions.push(submission)
      console.log('Review stored in memory:', submission.id)

      return res.status(201).json({
        success: true,
        message: 'Review submitted successfully',
        data: submission
      })
    }

    // Save to database
    const review = new Review({
      name,
      email,
      phone,
      rating,
      title,
      message,
      propertyId
    })

    const savedReview = await review.save()
    console.log('Review saved to database:', savedReview._id)

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: savedReview
    })

  } catch (error) {
    console.error('Error submitting review:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to submit review. Please try again later.'
    })
  }
})

// GET /api/reviews - Get all reviews (with filters)
router.get('/', async (req, res) => {
  try {
    const { 
      status, 
      isPublished, 
      rating, 
      page = 1, 
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query

    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      console.log('Database not connected, using in-memory storage')
      let filteredReviews = [...reviewSubmissions]

      // Apply filters
      if (status) {
        filteredReviews = filteredReviews.filter(review => review.status === status)
      }
      if (isPublished !== undefined) {
        filteredReviews = filteredReviews.filter(review => review.isPublished === (isPublished === 'true'))
      }
      if (rating) {
        filteredReviews = filteredReviews.filter(review => review.rating === parseInt(rating))
      }

      // Sort
      filteredReviews.sort((a, b) => {
        if (sortOrder === 'desc') {
          return new Date(b[sortBy]) - new Date(a[sortBy])
        }
        return new Date(a[sortBy]) - new Date(b[sortBy])
      })

      // Pagination
      const startIndex = (page - 1) * limit
      const endIndex = startIndex + parseInt(limit)
      const paginatedReviews = filteredReviews.slice(startIndex, endIndex)

      return res.json({
        success: true,
        data: paginatedReviews,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(filteredReviews.length / limit),
          totalItems: filteredReviews.length,
          itemsPerPage: parseInt(limit)
        }
      })
    }

    // Build query for database
    const query = {}
    if (status) query.status = status
    if (isPublished !== undefined) query.isPublished = isPublished === 'true'
    if (rating) query.rating = parseInt(rating)

    // Build sort object
    const sort = {}
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1

    // Execute query with pagination
    const skip = (page - 1) * limit
    const reviews = await Review.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('propertyId', 'title location price')

    const totalReviews = await Review.countDocuments(query)

    res.json({
      success: true,
      data: reviews,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalReviews / limit),
        totalItems: totalReviews,
        itemsPerPage: parseInt(limit)
      }
    })

  } catch (error) {
    console.error('Error fetching reviews:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch reviews'
    })
  }
})

// GET /api/reviews/published - Get published reviews for public display
router.get('/published', async (req, res) => {
  try {
    const { limit = 10, rating } = req.query

    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      console.log('Database not connected, using in-memory storage')
      let publishedReviews = reviewSubmissions.filter(review => review.isPublished)
      
      if (rating) {
        publishedReviews = publishedReviews.filter(review => review.rating === parseInt(rating))
      }

      publishedReviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      publishedReviews = publishedReviews.slice(0, parseInt(limit))

      return res.json({
        success: true,
        data: publishedReviews
      })
    }

    // Build query for database
    const query = { isPublished: true, status: 'approved' }
    if (rating) query.rating = parseInt(rating)

    const reviews = await Review.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate('propertyId', 'title location')

    res.json({
      success: true,
      data: reviews
    })

  } catch (error) {
    console.error('Error fetching published reviews:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch published reviews'
    })
  }
})

// GET /api/reviews/:id - Get single review
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params

    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      console.log('Database not connected, using in-memory storage')
      const review = reviewSubmissions.find(r => r.id === parseInt(id))
      
      if (!review) {
        return res.status(404).json({
          success: false,
          error: 'Review not found',
          message: 'The requested review does not exist'
        })
      }

      return res.json({
        success: true,
        data: review
      })
    }

    const review = await Review.findById(id).populate('propertyId', 'title location price')
    
    if (!review) {
      return res.status(404).json({
        success: false,
        error: 'Review not found',
        message: 'The requested review does not exist'
      })
    }

    res.json({
      success: true,
      data: review
    })

  } catch (error) {
    console.error('Error fetching review:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch review'
    })
  }
})

// PUT /api/reviews/:id - Update review (admin only)
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const updateData = req.body

    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      console.log('Database not connected, using in-memory storage')
      const reviewIndex = reviewSubmissions.findIndex(r => r.id === parseInt(id))
      
      if (reviewIndex === -1) {
        return res.status(404).json({
          success: false,
          error: 'Review not found',
          message: 'The requested review does not exist'
        })
      }

      reviewSubmissions[reviewIndex] = {
        ...reviewSubmissions[reviewIndex],
        ...updateData,
        updatedAt: new Date(),
        isEdited: true
      }

      return res.json({
        success: true,
        message: 'Review updated successfully',
        data: reviewSubmissions[reviewIndex]
      })
    }

    const review = await Review.findByIdAndUpdate(
      id,
      { ...updateData, isEdited: true },
      { new: true, runValidators: true }
    ).populate('propertyId', 'title location price')

    if (!review) {
      return res.status(404).json({
        success: false,
        error: 'Review not found',
        message: 'The requested review does not exist'
      })
    }

    res.json({
      success: true,
      message: 'Review updated successfully',
      data: review
    })

  } catch (error) {
    console.error('Error updating review:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to update review'
    })
  }
})

// PUT /api/reviews/:id/status - Update review status (admin only)
router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params
    const { status, isPublished, adminNotes } = req.body

    if (!status || !['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status',
        message: 'Status must be pending, approved, or rejected'
      })
    }

    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      console.log('Database not connected, using in-memory storage')
      const reviewIndex = reviewSubmissions.findIndex(r => r.id === parseInt(id))
      
      if (reviewIndex === -1) {
        return res.status(404).json({
          success: false,
          error: 'Review not found',
          message: 'The requested review does not exist'
        })
      }

      reviewSubmissions[reviewIndex] = {
        ...reviewSubmissions[reviewIndex],
        status,
        isPublished: isPublished !== undefined ? isPublished : reviewSubmissions[reviewIndex].isPublished,
        adminNotes: adminNotes || reviewSubmissions[reviewIndex].adminNotes,
        updatedAt: new Date()
      }

      return res.json({
        success: true,
        message: 'Review status updated successfully',
        data: reviewSubmissions[reviewIndex]
      })
    }

    const updateData = { status }
    if (isPublished !== undefined) updateData.isPublished = isPublished
    if (adminNotes) updateData.adminNotes = adminNotes

    const review = await Review.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('propertyId', 'title location price')

    if (!review) {
      return res.status(404).json({
        success: false,
        error: 'Review not found',
        message: 'The requested review does not exist'
      })
    }

    res.json({
      success: true,
      message: 'Review status updated successfully',
      data: review
    })

  } catch (error) {
    console.error('Error updating review status:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to update review status'
    })
  }
})

// DELETE /api/reviews/:id - Delete review (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      console.log('Database not connected, using in-memory storage')
      const reviewIndex = reviewSubmissions.findIndex(r => r.id === parseInt(id))
      
      if (reviewIndex === -1) {
        return res.status(404).json({
          success: false,
          error: 'Review not found',
          message: 'The requested review does not exist'
        })
      }

      const deletedReview = reviewSubmissions.splice(reviewIndex, 1)[0]

      return res.json({
        success: true,
        message: 'Review deleted successfully',
        data: deletedReview
      })
    }

    const review = await Review.findByIdAndDelete(id)

    if (!review) {
      return res.status(404).json({
        success: false,
        error: 'Review not found',
        message: 'The requested review does not exist'
      })
    }

    res.json({
      success: true,
      message: 'Review deleted successfully',
      data: review
    })

  } catch (error) {
    console.error('Error deleting review:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to delete review'
    })
  }
})

// GET /api/reviews/stats/summary - Get review statistics
router.get('/stats/summary', async (req, res) => {
  try {
    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      console.log('Database not connected, using in-memory storage')
      const stats = {
        total: reviewSubmissions.length,
        pending: reviewSubmissions.filter(r => r.status === 'pending').length,
        approved: reviewSubmissions.filter(r => r.status === 'approved').length,
        rejected: reviewSubmissions.filter(r => r.status === 'rejected').length,
        published: reviewSubmissions.filter(r => r.isPublished).length,
        averageRating: reviewSubmissions.length > 0 
          ? (reviewSubmissions.reduce((sum, r) => sum + r.rating, 0) / reviewSubmissions.length).toFixed(1)
          : 0,
        ratingDistribution: {
          5: reviewSubmissions.filter(r => r.rating === 5).length,
          4: reviewSubmissions.filter(r => r.rating === 4).length,
          3: reviewSubmissions.filter(r => r.rating === 3).length,
          2: reviewSubmissions.filter(r => r.rating === 2).length,
          1: reviewSubmissions.filter(r => r.rating === 1).length
        }
      }

      return res.json({
        success: true,
        data: stats
      })
    }

    // Database statistics
    const [
      total,
      pending,
      approved,
      rejected,
      published,
      ratingStats
    ] = await Promise.all([
      Review.countDocuments(),
      Review.countDocuments({ status: 'pending' }),
      Review.countDocuments({ status: 'approved' }),
      Review.countDocuments({ status: 'rejected' }),
      Review.countDocuments({ isPublished: true }),
      Review.aggregate([
        {
          $group: {
            _id: null,
            averageRating: { $avg: '$rating' },
            ratingDistribution: {
              $push: '$rating'
            }
          }
        }
      ])
    ])

    // Calculate rating distribution
    const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    if (ratingStats.length > 0) {
      ratingStats[0].ratingDistribution.forEach(rating => {
        ratingDistribution[rating]++
      })
    }

    const stats = {
      total,
      pending,
      approved,
      rejected,
      published,
      averageRating: ratingStats.length > 0 ? ratingStats[0].averageRating.toFixed(1) : 0,
      ratingDistribution
    }

    res.json({
      success: true,
      data: stats
    })

  } catch (error) {
    console.error('Error fetching review statistics:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch review statistics'
    })
  }
})

export default router