const router  = require('express').Router();
const Event   = require('../models/Event');
const protect = require('../middleware/auth');

// POST /api/attendees/:eventId/register — register for an event
router.post('/:eventId/register', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const already = event.attendees.includes(req.user._id);
    if (already)
      return res.status(400).json({ message: 'Already registered' });

    event.attendees.push(req.user._id);
    await event.save();
    res.json({ message: 'Registered successfully', count: event.attendees.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/attendees/:eventId/unregister — unregister from an event
router.delete('/:eventId/unregister', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    event.attendees = event.attendees.filter(
      id => id.toString() !== req.user._id.toString()
    );
    await event.save();
    res.json({ message: 'Unregistered', count: event.attendees.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/attendees/:eventId — list attendees (host only)
router.get('/:eventId', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId).populate('attendees', 'name email');
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.host.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });

    res.json(event.attendees);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;