const mongoose = require('mongoose');

// A photo is stored as a small image "data URL" (the website shrinks it before upload)
const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PHOTO_LENGTH = 150000; // about 110 KB of image

const contactSchema = new mongoose.Schema(
  {
    // The user this contact belongs to. Every query filters by it,
    // so users only ever see their own contacts.
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^\+?[0-9\s\-()]{7,20}$/, 'Please enter a valid phone number'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    favorite: {
      type: Boolean,
      default: false,
    },
    photo: {
      type: String,
      maxlength: [MAX_PHOTO_LENGTH, 'Photo is too large'],
      match: [PHOTO_RE, 'Photo must be a JPEG, PNG or WebP image'],
    },
    groups: {
      type: [{ type: String, trim: true, maxlength: [20, 'A group name cannot exceed 20 characters'] }],
      default: [],
      validate: [(list) => list.length <= 5, 'A contact can be in at most 5 groups'],
    },
    address: {
      type: String,
      trim: true,
      maxlength: [200, 'Address cannot exceed 200 characters'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
    birthday: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Speeds up "this user's contacts, sorted / searched by name"
contactSchema.index({ owner: 1, name: 1 });

module.exports = mongoose.model('Contact', contactSchema);
module.exports.PHOTO_RE = PHOTO_RE;
module.exports.MAX_PHOTO_LENGTH = MAX_PHOTO_LENGTH;
