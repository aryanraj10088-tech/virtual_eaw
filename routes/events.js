const router  = require('express').Router();
const Event   = require('../models/Event');
const protect = require('../middleware/auth');
 
// GET /api/events — all events (public)
router.get('/', async (req, res) => {
  try {
    const events = await Event.find().sort({ date: 1 }).populate('host', 'name');
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
 
// GET /api/events/:id — single event (public)
router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate('host', 'name email');
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
 
// POST /api/events — create event (auth required)
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, category, date } = req.body;
    if (!title || !date)
      return res.status(400).json({ message: 'Title and date are required' });
 
    const event = await Event.create({
      title, description, category, date,
      host: req.user._id,
      hostName: req.user.name
    });
    res.status(201).json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
 
// PUT /api/events/:id — update event (host only)
router.put('/:id', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.host.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });
 
    const updated = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
 
// DELETE /api/events/:id — delete event (host only)
router.delete('/:id', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.host.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });
 
    await event.deleteOne();
    res.json({ message: 'Event deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
 
module.exports = router;