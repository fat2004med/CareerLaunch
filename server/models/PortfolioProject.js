const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  portfolio: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio', index: true },
  name: { type: String, required: true }, description: String, technologies: [String], image: String, github: String, link: String, order: { type: Number, default: 0 },
}, { timestamps: true });
module.exports = mongoose.model('PortfolioProject', s);
