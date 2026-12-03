const mongoose = require('mongoose');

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
  },
  { timestamps: true }
);

// Speeds up "this user's contacts, sorted / searched by name"
contactSchema.index({ owner: 1, name: 1 });

module.exports = mongoose.model('Contact', contactSchema);
