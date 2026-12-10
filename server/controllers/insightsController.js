const Contact = require('../models/Contact');
const { buildInsights, buildAgenda } = require('../utils/insights');

const plain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

// @desc    Numbers and charts for the analytics dashboard
// @route   GET /api/insights?today=YYYY-MM-DD
const getInsights = async (req, res, next) => {
  try {
    const contacts = (await Contact.find({ owner: req.user._id }).select('-photo -reminders -notDuplicateOf')).map(plain);
    // photos are added back only for the "most contacted" list
    const insights = buildInsights(contacts, req.query.today);
    if (insights.mostContacted.length) {
      const withPhotos = await Contact.find({ owner: req.user._id }).select('photo');
      const photoOf = new Map(withPhotos.map((c) => [String(c._id), c.photo]));
      insights.mostContacted.forEach((c) => { c.photo = photoOf.get(String(c.contactId)) || null; });
    }
    res.status(200).json(insights);
  } catch (error) {
    next(error);
  }
};

// @desc    Reminders due, birthdays coming up and who to follow up with
// @route   GET /api/reminders?today=YYYY-MM-DD
const getAgenda = async (req, res, next) => {
  try {
    const contacts = (await Contact.find({ owner: req.user._id }).select('-notDuplicateOf')).map(plain);
    res.status(200).json(buildAgenda(contacts, req.query.today));
  } catch (error) {
    next(error);
  }
};

module.exports = { getInsights, getAgenda };
