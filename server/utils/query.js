// Pagination, search and filter helpers shared by list endpoints.
const { escapeRe } = require('./text');
function paginate(req, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(req.query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}
function searchFilter(q, fields) {
  if (!q || typeof q !== 'string') return {};
  const re = new RegExp(escapeRe(q.trim().slice(0, 100)), 'i');
  return { $or: fields.map((f) => ({ [f]: re })) };
}
function pickFilters(query, allowed) {
  const out = {};
  for (const k of allowed) if (typeof query[k] === 'string' && query[k] !== '' && query[k] !== 'all') out[k] = query[k];
  return out;
}
async function listResponse(Model, filter, req, { sort = { createdAt: -1 }, select, populate, defaultLimit } = {}) {
  const { page, limit, skip } = paginate(req, { defaultLimit });
  let q = Model.find(filter).sort(sort).skip(skip).limit(limit);
  if (select) q = q.select(select);
  if (populate) q = q.populate(populate);
  const [items, total] = await Promise.all([q, Model.countDocuments(filter)]);
  return { items, page, limit, total, pages: Math.ceil(total / limit) || 1 };
}
module.exports = { paginate, searchFilter, pickFilters, listResponse };
