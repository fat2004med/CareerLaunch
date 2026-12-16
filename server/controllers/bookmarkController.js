const { Bookmark } = require('../models');
const ApiError = require('../utils/ApiError');
exports.toggle = async (req, res) => {
  const { kind, ref } = req.body || {};
  if (!['question', 'resource'].includes(kind) || !/^[a-f0-9]{24}$/.test(String(ref))) throw ApiError.badRequest('Invalid bookmark');
  const existing = await Bookmark.findOne({ user: req.user._id, kind, ref });
  if (existing) { await existing.deleteOne(); return res.json({ bookmarked: false }); }
  await Bookmark.create({ user: req.user._id, kind, ref }); return res.json({ bookmarked: true });
};
