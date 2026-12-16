/**
 * memoryMongo.js — a tiny, in-process MongoDB wire-protocol server for TESTS and offline demos only.
 *
 * Why it exists: automated tests normally use `mongodb-memory-server`, which downloads a real
 * `mongod` binary on first run. In networks where that download is blocked, the test setup falls
 * back to this server so the suite can still run. It implements the subset of commands Mongoose uses
 * (insert/find/update/delete/findAndModify/aggregate/count/distinct/indexes) on top of the `mingo`
 * query engine, and enforces simple unique indexes.
 *
 * It is NOT a database. Production and normal development must use MongoDB Community Edition.
 */
const net = require('net');
const { BSON, ObjectId, Long } = require('bson');
const mingo = require('mingo');

const OID = '\u0000oid:';
const enc = (v) => {
  if (v instanceof ObjectId || (v && v._bsontype === 'ObjectId')) return OID + v.toHexString();
  if (Array.isArray(v)) return v.map(enc);
  if (v instanceof Date || v instanceof RegExp || v === null || typeof v !== 'object') return v;
  if (v._bsontype === 'BSONRegExp') return new RegExp(v.pattern, v.options.replace(/[^gimsuy]/g, ''));
  if (v._bsontype) return v.valueOf ? v.valueOf() : v;
  const o = {};
  for (const k of Object.keys(v)) o[k] = enc(v[k]);
  return o;
};
const dec = (v) => {
  if (typeof v === 'string' && v.startsWith(OID)) return new ObjectId(v.slice(OID.length));
  if (Array.isArray(v)) return v.map(dec);
  if (v instanceof Date || v instanceof RegExp || v === null || typeof v !== 'object') return v;
  const o = {};
  for (const k of Object.keys(v)) o[k] = dec(v[k]);
  return o;
};
const clone = (d) => structuredClone(d);
const getPath = (doc, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), doc);

class Store {
  constructor() { this.dbs = new Map(); }
  coll(db, name) {
    if (!this.dbs.has(db)) this.dbs.set(db, new Map());
    const m = this.dbs.get(db);
    if (!m.has(name)) m.set(name, { docs: [], indexes: [{ v: 2, key: { _id: 1 }, name: '_id_' }] });
    return m.get(name);
  }
}

function checkUnique(coll, doc, selfId) {
  for (const idx of coll.indexes) {
    if (!idx.unique) continue;
    const keys = Object.keys(idx.key);
    const vals = keys.map((k) => getPath(doc, k));
    if (idx.sparse && vals.every((v) => v === undefined)) continue;
    if (idx.partialFilterExpression && !new mingo.Query(enc(idx.partialFilterExpression)).test(doc)) continue;
    const clash = coll.docs.find((d) => d._id !== selfId && keys.every((k, i) => JSON.stringify(getPath(d, k)) === JSON.stringify(vals[i])));
    if (clash) {
      const e = new Error(`E11000 duplicate key error collection index: ${idx.name} dup key`);
      e.code = 11000; e.keyPattern = idx.key; e.keyValue = Object.fromEntries(keys.map((k, i) => [k, dec(vals[i])]));
      throw e;
    }
  }
}

function applyUpdate(doc, u, isUpsertInsert) {
  const isOperator = u && Object.keys(u).some((k) => k.startsWith('$'));
  if (Array.isArray(u)) throw new Error('pipeline updates not supported');
  if (!isOperator) {
    const id = doc._id;
    for (const k of Object.keys(doc)) delete doc[k];
    Object.assign(doc, clone(u), { _id: id });
    return;
  }
  const mod = { ...u };
  if (mod.$setOnInsert) {
    if (isUpsertInsert) mod.$set = { ...(mod.$set || {}), ...mod.$setOnInsert };
    delete mod.$setOnInsert;
  }
  if (Object.keys(mod).length) mingo.update(doc, mod);
}

function makeHandler(store) {
  const cursors = new Map();
  return function handle(cmd) {
    const name = Object.keys(cmd)[0];
    const db = cmd.$db || 'test';
    const lc = name.toLowerCase();
    if (['hello', 'ismaster'].includes(lc)) {
      return { helloOk: true, ismaster: true, isWritablePrimary: true, maxBsonObjectSize: 16777216, maxMessageSizeBytes: 48000000, maxWriteBatchSize: 100000, localTime: new Date(), logicalSessionTimeoutMinutes: 30, connectionId: 1, minWireVersion: 0, maxWireVersion: 17, readOnly: false, ok: 1 };
    }
    if (['ping', 'endsessions', 'killcursors', 'committransaction', 'aborttransaction'].includes(lc)) return { ok: 1, cursorsKilled: [] };
    if (lc === 'buildinfo') return { version: '6.0.0-memory', versionArray: [6, 0, 0, 0], ok: 1 };
    if (lc === 'getparameter' || lc === 'getcmdlineopts' || lc === 'serverstatus') return { ok: 1 };
    if (lc === 'dropdatabase') { store.dbs.delete(db); return { ok: 1 }; }
    if (lc === 'listcollections') {
      const m = store.dbs.get(db) || new Map();
      return { cursor: { id: Long.ZERO, ns: `${db}.$cmd.listCollections`, firstBatch: [...m.keys()].map((n) => ({ name: n, type: 'collection', options: {}, info: { readOnly: false } })) }, ok: 1 };
    }
    if (lc === 'listdatabases') return { databases: [...store.dbs.keys()].map((n) => ({ name: n, sizeOnDisk: 0, empty: false })), totalSize: 0, ok: 1 };
    const collName = cmd[name];
    if (lc === 'create') { store.coll(db, collName); return { ok: 1 }; }
    if (lc === 'drop') { store.dbs.get(db)?.delete(collName); return { ok: 1 }; }
    const coll = store.coll(db, collName);

    switch (lc) {
      case 'createindexes': {
        for (const ix of cmd.indexes) {
          if (!coll.indexes.find((i) => i.name === ix.name)) coll.indexes.push({ v: 2, ...ix });
        }
        return { ok: 1, createdCollectionAutomatically: false, numIndexesBefore: 1, numIndexesAfter: coll.indexes.length };
      }
      case 'listindexes':
        return { cursor: { id: Long.ZERO, ns: `${db}.${collName}`, firstBatch: coll.indexes }, ok: 1 };
      case 'dropindexes':
        coll.indexes = coll.indexes.filter((i) => i.name === '_id_' || (cmd.index !== '*' && i.name !== cmd.index));
        return { ok: 1 };
      case 'insert': {
        const writeErrors = []; let n = 0;
        cmd.documents.forEach((d, i) => {
          const doc = enc(d);
          if (doc._id === undefined) doc._id = OID + new ObjectId().toHexString();
          try {
            if (coll.docs.some((x) => x._id === doc._id)) { const e = new Error('E11000 duplicate key error _id'); e.code = 11000; throw e; }
            checkUnique(coll, doc, null); coll.docs.push(doc); n++;
          } catch (e) { writeErrors.push({ index: i, code: e.code || 1, errmsg: e.message, keyPattern: e.keyPattern, keyValue: e.keyValue }); }
        });
        return writeErrors.length ? { n, writeErrors, ok: 1 } : { n, ok: 1 };
      }
      case 'find': {
        const hasProj = cmd.projection && Object.keys(cmd.projection).length;
        let c = mingo.find(hasProj ? coll.docs.map(clone) : coll.docs, enc(cmd.filter || {}), cmd.projection && Object.keys(cmd.projection).length ? cmd.projection : undefined);
        if (cmd.sort && Object.keys(cmd.sort).length) c = c.sort(cmd.sort);
        if (cmd.skip) c = c.skip(cmd.skip);
        const lim = cmd.limit ? Math.abs(Number(cmd.limit)) : 0;
        if (lim) c = c.limit(lim);
        const res = c.all().map((d) => dec(clone(d)));
        return { cursor: { id: Long.ZERO, ns: `${db}.${collName}`, firstBatch: cmd.singleBatch && lim ? res.slice(0, lim) : res }, ok: 1 };
      }
      case 'getmore':
        return { cursor: { id: Long.ZERO, ns: `${db}.${cmd.collection}`, nextBatch: cursors.get(String(cmd.getMore)) || [] }, ok: 1 };
      case 'count': {
        const n = mingo.find(coll.docs, enc(cmd.query || {})).all().length;
        return { n, ok: 1 };
      }
      case 'distinct': {
        const vals = new Map();
        mingo.find(coll.docs, enc(cmd.query || {})).all().forEach((d) => {
          const v = getPath(d, cmd.key); [].concat(v ?? []).forEach((x) => vals.set(JSON.stringify(x), x));
        });
        return { values: [...vals.values()].map(dec), ok: 1 };
      }
      case 'aggregate': {
        const res = mingo.aggregate(coll.docs.map(clone), enc(cmd.pipeline || []));
        return { cursor: { id: Long.ZERO, ns: `${db}.${collName}`, firstBatch: res.map(dec) }, ok: 1 };
      }
      case 'update': {
        let n = 0, nModified = 0; const upserted = []; const writeErrors = [];
        cmd.updates.forEach((u, i) => {
          try {
            const targets = mingo.find(coll.docs, enc(u.q || {})).all();
            const list = u.multi ? targets : targets.slice(0, 1);
            if (!list.length && u.upsert) {
              const base = {};
              for (const [k, v] of Object.entries(enc(u.q || {}))) if (!k.startsWith('$') && (typeof v !== 'object' || v === null || Array.isArray(v))) base[k] = v;
              base._id = base._id || OID + new ObjectId().toHexString();
              applyUpdate(base, enc(u.u), true); checkUnique(coll, base, null); coll.docs.push(base);
              upserted.push({ index: i, _id: dec(base._id) }); n++;
              return;
            }
            for (const t of list) {
              const before = JSON.stringify(t); const copy = clone(t);
              applyUpdate(copy, enc(u.u), false); checkUnique(coll, copy, t._id);
              Object.keys(t).forEach((k) => delete t[k]); Object.assign(t, copy);
              n++; if (JSON.stringify(t) !== before) nModified++;
            }
          } catch (e) { writeErrors.push({ index: i, code: e.code || 2, errmsg: e.message, keyPattern: e.keyPattern, keyValue: e.keyValue }); }
        });
        const out = { n, nModified, ok: 1 }; if (upserted.length) out.upserted = upserted; if (writeErrors.length) out.writeErrors = writeErrors;
        return out;
      }
      case 'delete': {
        let n = 0;
        for (const d of cmd.deletes) {
          const targets = mingo.find(coll.docs, enc(d.q || {})).all();
          const list = d.limit === 1 ? targets.slice(0, 1) : targets;
          const ids = new Set(list.map((x) => x._id)); n += ids.size;
          coll.docs = coll.docs.filter((x) => !ids.has(x._id));
        }
        return { n, ok: 1 };
      }
      case 'findandmodify': {
        let c = mingo.find(coll.docs, enc(cmd.query || {}));
        if (cmd.sort && Object.keys(cmd.sort).length) c = c.sort(cmd.sort);
        const t = c.all()[0];
        if (cmd.remove) {
          if (t) coll.docs = coll.docs.filter((x) => x._id !== t._id);
          return { value: t ? dec(clone(t)) : null, lastErrorObject: { n: t ? 1 : 0 }, ok: 1 };
        }
        if (!t) {
          if (!cmd.upsert) return { value: null, lastErrorObject: { n: 0, updatedExisting: false }, ok: 1 };
          const base = {};
          for (const [k, v] of Object.entries(enc(cmd.query || {}))) if (!k.startsWith('$') && (typeof v !== 'object' || v === null)) base[k] = v;
          base._id = base._id || OID + new ObjectId().toHexString();
          applyUpdate(base, enc(cmd.update), true); checkUnique(coll, base, null); coll.docs.push(base);
          return { value: cmd.new ? dec(clone(base)) : null, lastErrorObject: { n: 1, updatedExisting: false, upserted: dec(base._id) }, ok: 1 };
        }
        const before = dec(clone(t)); const copy = clone(t);
        applyUpdate(copy, enc(cmd.update), false); checkUnique(coll, copy, t._id);
        Object.keys(t).forEach((k) => delete t[k]); Object.assign(t, copy);
        let value = cmd.new ? dec(clone(t)) : before;
        if (cmd.fields && Object.keys(cmd.fields).length) value = dec(mingo.find([enc(value)], {}, cmd.fields).all()[0]);
        return { value, lastErrorObject: { n: 1, updatedExisting: true }, ok: 1 };
      }
      default:
        return { ok: 0, errmsg: `memoryMongo: unsupported command ${name}`, code: 59, codeName: 'CommandNotFound' };
    }
  };
}

function safe(handle, cmd) {
  try { return handle(cmd); } catch (e) { return { ok: 0, errmsg: e.message, code: e.code || 1 }; }
}

function startMemoryMongo(port = 0) {
  const store = new Store();
  const handle = makeHandler(store);
  const server = net.createServer((sock) => {
    let buf = Buffer.alloc(0);
    sock.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (buf.length >= 16) {
        const len = buf.readInt32LE(0);
        if (buf.length < len) break;
        const msg = buf.subarray(0, len); buf = buf.subarray(len);
        const reqId = msg.readInt32LE(4); const op = msg.readInt32LE(12);
        if (op === 2013) { // OP_MSG
          let off = 20; let cmd = null;
          while (off < len) {
            const kind = msg.readUInt8(off); off += 1;
            if (kind === 0) { const sz = msg.readInt32LE(off); cmd = BSON.deserialize(msg.subarray(off, off + sz), { promoteLongs: true }); off += sz; }
            else { const sz = msg.readInt32LE(off); const end = off + sz; off += 4; const z = msg.indexOf(0, off); const id = msg.toString('utf8', off, z); off = z + 1; const docs = []; while (off < end) { const dsz = msg.readInt32LE(off); docs.push(BSON.deserialize(msg.subarray(off, off + dsz))); off += dsz; } cmd[id] = docs; }
            if ((msg.readUInt32LE(16) & 1) && off >= len - 4) break;
          }
          const body = BSON.serialize(safe(handle, cmd));
          const out = Buffer.alloc(21 + body.length);
          out.writeInt32LE(out.length, 0); out.writeInt32LE(reqId + 1, 4); out.writeInt32LE(reqId, 8); out.writeInt32LE(2013, 12); out.writeUInt32LE(0, 16); out.writeUInt8(0, 20);
          body.copy(out, 21); sock.write(out);
        } else if (op === 2004) { // legacy OP_QUERY handshake
          let off = 20; const z = msg.indexOf(0, off); off = z + 1 + 8;
          const sz = msg.readInt32LE(off); const q = BSON.deserialize(msg.subarray(off, off + sz));
          const cmd = q.$query || q;
          const body = BSON.serialize(safe(handle, cmd));
          const out = Buffer.alloc(36 + body.length);
          out.writeInt32LE(out.length, 0); out.writeInt32LE(reqId + 1, 4); out.writeInt32LE(reqId, 8); out.writeInt32LE(1, 12);
          out.writeInt32LE(0, 16); out.writeBigInt64LE(0n, 20); out.writeInt32LE(0, 28); out.writeInt32LE(1, 32); body.copy(out, 36); sock.write(out);
        }
      }
    });
    sock.on('error', () => {});
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => {
    const p = server.address().port;
    resolve({ uri: `mongodb://127.0.0.1:${p}/careerlaunch_test?directConnection=true`, port: p, stop: () => new Promise((r) => server.close(() => r())) });
  }));
}

module.exports = { startMemoryMongo };
