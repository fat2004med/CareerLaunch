const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const ALLOWED = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};
// Files are kept in memory only (never written to disk) and type-checked by MIME, extension and magic bytes.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = (file.originalname.split('.').pop() || '').toLowerCase();
    if (ALLOWED[file.mimetype] === ext || (['pdf', 'docx'].includes(ext) && file.mimetype === 'application/octet-stream')) return cb(null, true);
    return cb(ApiError.badRequest('Only PDF or DOCX files are allowed.'));
  },
});
function detectType(buf) {
  if (buf.subarray(0, 5).toString() === '%PDF-') return 'pdf';
  if (buf[0] === 0x50 && buf[1] === 0x4b) return 'docx';
  return null;
}
module.exports = { upload, detectType };
