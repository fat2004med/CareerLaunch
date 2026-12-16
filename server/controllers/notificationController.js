const { Notification } = require('../models');
const ApiError = require('../utils/ApiError');
const { refreshNotifications } = require('../services/notificationService');
exports.list = async (req, res) => {
  const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
  res.json({ items, unread: items.filter((n) => !n.read).length });
};
exports.refresh = async (req, res) => res.json(await refreshNotifications(req.user._id));
exports.markRead = async (req, res) => { const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true }); if (!n) throw ApiError.notFound(); res.json({ notification: n }); };
exports.markAll = async (req, res) => { await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } }); res.json({ message: 'All read' }); };
exports.remove = async (req, res) => { const r = await Notification.deleteOne({ _id: req.params.id, user: req.user._id }); if (!r.deletedCount) throw ApiError.notFound(); res.json({ message: 'Deleted' }); };
