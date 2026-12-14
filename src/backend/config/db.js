const mongoose = require('mongoose');
const { SEED_PRODUCTS } = require('./fallbackStore');

mongoose.set('bufferCommands', false);

function normalizeMongoUri(rawUri) {
  if (typeof rawUri !== 'string') return '';
  let uri = rawUri.trim();
  if (uri.startsWith('MONGODB_URI=')) {
    uri = uri.slice('MONGODB_URI='.length).trim();
  }
  if (
    (uri.startsWith('"') && uri.endsWith('"')) ||
    (uri.startsWith("'") && uri.endsWith("'"))
  ) {
    uri = uri.slice(1, -1).trim();
  }
  return uri;
}

function encodeSegmentIfNeeded(segment) {
  try {
    const decoded = decodeURIComponent(segment);
    if (encodeURIComponent(decoded) === segment) {
      return segment;
    }
    return encodeURIComponent(decoded);
  } catch {
    return encodeURIComponent(segment);
  }
}

function encodeMongoUriCredentials(uri) {
  const schemeIdx = uri.indexOf('://');
  if (schemeIdx === -1) return uri;

  const afterSchemeIdx = schemeIdx + 3;
  const tail = uri.slice(afterSchemeIdx);
  const match = tail.match(
    /^(.+)@([A-Za-z0-9._-]+(?::\d+)?(?:,[A-Za-z0-9._-]+(?::\d+)?)*)([/?].*)?$/
  );

  if (!match) return uri;

  const [, userInfo, hosts, suffix = ''] = match;
  const colonIdx = userInfo.indexOf(':');
  if (colonIdx === -1) return uri;

  const rawUser = userInfo.slice(0, colonIdx);
  const rawPass = userInfo.slice(colonIdx + 1);
  const encodedUser = encodeSegmentIfNeeded(rawUser);
  const encodedPass = encodeSegmentIfNeeded(rawPass);

  return `${uri.slice(0, afterSchemeIdx)}${encodedUser}:${encodedPass}@${hosts}${suffix}`;
}

function hasPlaceholderCredentials(uri) {
  return /<[^>]+>/.test(uri);
}

function isMongoConfigured() {
  return normalizeMongoUri(process.env.MONGODB_URI).length > 0;
}

function getCache(uri) {
  if (!globalThis.__mongooseCache || globalThis.__mongooseCache.uriKey !== uri) {
    globalThis.__mongooseCache = {
      uriKey: uri,
      conn: null,
      promise: null,
      seeded: false,
      failed: false,
      lastError: null,
      loggedFallback: false,
    };
  }
  return globalThis.__mongooseCache;
}

function getDbStatus() {
  const uri = normalizeMongoUri(process.env.MONGODB_URI);
  if (!uri) {
    return { mode: 'fallback', configured: false, warning: null };
  }
  const cache = getCache(uri);
  if (cache.conn && mongoose.connection.readyState === 1) {
    return { mode: 'mongodb', configured: true, warning: null };
  }
  return { mode: 'fallback', configured: true, warning: cache.lastError };
}

async function tryConnectWithFallbackUri(uri) {
  const options = {
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: 10,
  };

  try {
    return await mongoose.connect(uri, options);
  } catch (primaryErr) {
    const encodedUri = encodeMongoUriCredentials(uri);
    const retryUris = [];
    if (encodedUri !== uri) {
      retryUris.push({ uri: encodedUri, opts: options });
    }
    if (!/[?&]authSource=/i.test(encodedUri)) {
      retryUris.push({ uri: encodedUri, opts: { ...options, authSource: 'admin' } });
    }

    for (const attempt of retryUris) {
      try {
        return await mongoose.connect(attempt.uri, attempt.opts);
      } catch {
        // try next fallback form
      }
    }
    throw primaryErr;
  }
}

async function connectDB() {
  const uri = normalizeMongoUri(process.env.MONGODB_URI);
  if (!uri) {
    return null;
  }

  const cache = getCache(uri);
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (cache.failed) {
    return null;
  }

  if (hasPlaceholderCredentials(uri)) {
    cache.failed = true;
    cache.lastError = 'MONGODB_URI contains placeholder credentials';
    if (!cache.loggedFallback) {
      cache.loggedFallback = true;
      console.log('MongoDB Atlas URI contains placeholders; using local fallback store.');
    }
    return null;
  }

  if (!cache.promise) {
    cache.promise = tryConnectWithFallbackUri(uri)
      .then((m) => m)
      .catch((err) => {
        cache.promise = null;
        cache.conn = null;
        cache.failed = true;
        cache.lastError = err?.message || 'Connection failed';
        if (!cache.loggedFallback) {
          cache.loggedFallback = true;
          console.log(
            `Using local fallback store (MongoDB Atlas auth/connection pending: ${cache.lastError}).`
          );
        }
        return null;
      });
  }

  cache.conn = await cache.promise;
  if (!cache.conn) {
    return null;
  }

  if (!cache.seeded) {
    const Product = require('../models/Product');
    const count = await Product.countDocuments();
    if (count === 0) {
      const docs = SEED_PRODUCTS.map(({ _id, ...rest }) => rest);
      await Product.insertMany(docs);
    }
    cache.seeded = true;
  }

  return cache.conn;
}

module.exports = {
  isMongoConfigured,
  connectDB,
  getDbStatus,
  normalizeMongoUri,
  encodeMongoUriCredentials,
};
