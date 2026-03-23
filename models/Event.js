const mongoose = require('mongoose');
 
const eventSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category:    { type: String, default: 'General' },
  date:        { type: Date, required: true },
  host:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hostName:    { type: String },
  status:      { type: String, enum: ['upcoming', 'live', 'recorded'], default: 'upcoming' },
  attendees:   [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt:   { type: Date, default: Date.now }
});
 
module.exports = mongoose.model('Event', eventSchema);
 