const mongoose = require('mongoose');

// A photo is stored as a small image "data URL" (the website shrinks it before upload)
const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PHOTO_LENGTH = 150000; // about 110 KB of image

// Things you can log in a contact's relationship history
const INTERACTION_TYPES = ['call', 'message', 'meeting', 'email', 'note'];
const REPEAT_OPTIONS = ['none', 'weekly', 'monthly', 'yearly'];
// "Keep in touch every ..." in days (0 = off)
const FOLLOW_UP_OPTIONS = [0, 7, 14, 30, 60, 90, 180, 365];
const PROFILE_COLORS = ['navy', 'blue', 'green', 'gold', 'rose', 'purple', 'teal'];

const MAX_INTERACTIONS = 300;
const MAX_REMINDERS = 50;
const MAX_CUSTOM_FIELDS = 10;

// One entry in the relationship history, e.g. "Call on 3 Dec: talked about the wedding"
const interactionSchema = new mongoose.Schema({
  type: { type: String, enum: INTERACTION_TYPES, required: true },
  date: { type: Date, required: true },
  note: { type: String, trim: true, maxlength: [300, 'A history note cannot exceed 300 characters'] },
});

// A reminder linked to a contact, e.g. "Send the invoice" due 12 Dec, repeats monthly
const reminderSchema = new mongoose.Schema({
  title: { type: String, trim: true, required: true, maxlength: [100, 'A reminder cannot exceed 100 characters'] },
  dueDate: { type: Date, required: true },
  repeat: { type: String, enum: REPEAT_OPTIONS, default: 'none' },
  done: { type: Boolean, default: false },
  doneAt: { type: Date },
});

// Extra details the user chooses, e.g. { label: 'Company', value: 'Paystack' }
const customFieldSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, required: true, maxlength: [30, 'A field name cannot exceed 30 characters'] },
    value: { type: String, trim: true, required: true, maxlength: [200, 'A field value cannot exceed 200 characters'] },
  },
  { _id: false }
);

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

    // ----- Customisable profile -----
    customFields: {
      type: [customFieldSchema],
      default: [],
      validate: [(list) => list.length <= MAX_CUSTOM_FIELDS, `A contact can have at most ${MAX_CUSTOM_FIELDS} extra fields`],
    },
    profileColor: {
      type: String,
      enum: { values: PROFILE_COLORS, message: 'Choose one of the profile colours' },
    },

    // ----- Relationship history -----
    interactions: {
      type: [interactionSchema],
      default: [],
      validate: [(list) => list.length <= MAX_INTERACTIONS, `A contact can have at most ${MAX_INTERACTIONS} history entries`],
    },
    // Date of the most recent history entry (kept up to date by the server, used for follow-ups)
    lastContactedAt: { type: Date },

    // ----- Reminders and follow-ups -----
    reminders: {
      type: [reminderSchema],
      default: [],
      validate: [(list) => list.length <= MAX_REMINDERS, `A contact can have at most ${MAX_REMINDERS} reminders`],
    },
    followUpEvery: {
      type: Number,
      enum: { values: FOLLOW_UP_OPTIONS, message: 'Choose how often to keep in touch' },
      default: 0,
    },
    // Follow-up suggestions for this contact are hidden until this date
    followUpSnoozedUntil: { type: Date },

    // ----- Duplicate detection -----
    // Contacts the user said are NOT duplicates of this one
    notDuplicateOf: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Contact' }],
      default: [],
    },
  },
  { timestamps: true }
);

// Speeds up "this user's contacts, sorted / searched by name"
contactSchema.index({ owner: 1, name: 1 });

module.exports = mongoose.model('Contact', contactSchema);
module.exports.PHOTO_RE = PHOTO_RE;
module.exports.MAX_PHOTO_LENGTH = MAX_PHOTO_LENGTH;
module.exports.INTERACTION_TYPES = INTERACTION_TYPES;
module.exports.REPEAT_OPTIONS = REPEAT_OPTIONS;
module.exports.FOLLOW_UP_OPTIONS = FOLLOW_UP_OPTIONS;
module.exports.PROFILE_COLORS = PROFILE_COLORS;
module.exports.MAX_INTERACTIONS = MAX_INTERACTIONS;
module.exports.MAX_REMINDERS = MAX_REMINDERS;
module.exports.MAX_CUSTOM_FIELDS = MAX_CUSTOM_FIELDS;
