import mongoose from 'mongoose'

const wishlistSchema = new mongoose.Schema({
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },
  propertyTitle: {
    type: String,
    required: true
  },
  propertyImage: {
    type: String,
    required: true
  },
  propertyPrice: {
    type: String,
    required: true
  },
  propertyLocation: {
    type: String,
    required: true
  },
  propertyType: {
    type: String,
    enum: ['exclusive', 'off-plan'],
    required: true
  },
  userNote: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
})

// Create compound index to prevent duplicate entries for same property
wishlistSchema.index({ propertyId: 1 }, { unique: true })

export default mongoose.model('Wishlist', wishlistSchema)