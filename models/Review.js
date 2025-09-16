import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    trim: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property'
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  isPublished: {
    type: Boolean,
    default: false
  },
  isEdited: {
    type: Boolean,
    default: false
  },
  adminNotes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
})

// Index for better query performance
reviewSchema.index({ status: 1, isPublished: 1 })
reviewSchema.index({ rating: -1 })
reviewSchema.index({ createdAt: -1 })

export default mongoose.model('Review', reviewSchema)