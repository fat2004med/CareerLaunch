const { answer, SUGGESTIONS } = require('../services/assistant');
exports.ask = async (req, res) => res.json(await answer(req.user._id, String(req.body?.message || '').slice(0, 500)));
exports.suggestions = async (_req, res) => res.json({ suggestions: SUGGESTIONS });
