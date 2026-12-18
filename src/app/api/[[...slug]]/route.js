import { PassThrough } from 'stream';
import { EventEmitter } from 'events';
import { createRequire } from 'module';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const require = createRequire(import.meta.url);

let cachedApp = null;

async function getExpressApp() {
  const { connectDB, isMongoConfigured } = require('@/backend/config/db');
  const { createApiApp } = require('@/backend/app');
  const repository = require('@/backend/services/repository');

  if (isMongoConfigured()) {
    await connectDB();
  }

  if (!cachedApp) {
    cachedApp = createApiApp(repository);
  }
  return cachedApp;
}

async function handleRequest(request) {
  const app = await getExpressApp();
  const url = new URL(request.url);
  const targetUrl = `${url.pathname}${url.search}`;

  const bodyBytes =
    request.method !== 'GET' && request.method !== 'HEAD'
      ? Buffer.from(await request.arrayBuffer())
      : Buffer.alloc(0);

  const mockReq = new PassThrough();
  mockReq.method = request.method;
  mockReq.url = targetUrl;
  mockReq.originalUrl = targetUrl;
  mockReq.httpVersion = '1.1';
  mockReq.httpVersionMajor = 1;
  mockReq.httpVersionMinor = 1;

  const headers = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });
  if (bodyBytes.length > 0 && !headers['content-length']) {
    headers['content-length'] = String(bodyBytes.length);
  }
  mockReq.headers = headers;
  mockReq.socket = { remoteAddress: headers['x-forwarded-for'] || '127.0.0.1', encrypted: url.protocol === 'https:' };
  mockReq.connection = mockReq.socket;

  if (bodyBytes.length > 0) {
    mockReq.push(bodyBytes);
  }
  mockReq.push(null);

  return new Promise((resolve, reject) => {
    const mockRes = new EventEmitter();
    const responseHeaders = new Map();
    const chunks = [];
    let ended = false;

    mockRes.statusCode = 200;
    mockRes.statusMessage = 'OK';
    mockRes.headersSent = false;
    mockRes.locals = Object.create(null);

    mockRes.setHeader = (name, value) => {
      responseHeaders.set(String(name).toLowerCase(), value);
      return mockRes;
    };
    mockRes.getHeader = (name) => responseHeaders.get(String(name).toLowerCase());
    mockRes.getHeaders = () => Object.fromEntries(responseHeaders.entries());
    mockRes.hasHeader = (name) => responseHeaders.has(String(name).toLowerCase());
    mockRes.removeHeader = (name) => {
      responseHeaders.delete(String(name).toLowerCase());
    };
    mockRes.writeHead = (statusCode, statusMessage, hdrs) => {
      mockRes.statusCode = statusCode;
      let headerObj = hdrs;
      if (typeof statusMessage === 'object' && statusMessage !== null) {
        headerObj = statusMessage;
      } else if (typeof statusMessage === 'string') {
        mockRes.statusMessage = statusMessage;
      }
      if (headerObj && typeof headerObj === 'object') {
        for (const [k, v] of Object.entries(headerObj)) {
          mockRes.setHeader(k, v);
        }
      }
      mockRes.headersSent = true;
      return mockRes;
    };

    mockRes.write = (chunk) => {
      if (chunk !== undefined && chunk !== null) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      return true;
    };

    mockRes.end = (chunk, encoding) => {
      if (ended) return mockRes;
      ended = true;
      if (chunk !== undefined && chunk !== null) {
        chunks.push(
          Buffer.isBuffer(chunk)
            ? chunk
            : Buffer.from(chunk, typeof encoding === 'string' ? encoding : 'utf8')
        );
      }
      mockRes.headersSent = true;
      mockRes.emit('finish');

      const outHeaders = new Headers();
      for (const [key, val] of responseHeaders.entries()) {
        if (Array.isArray(val)) {
          for (const item of val) outHeaders.append(key, String(item));
        } else if (val !== undefined) {
          outHeaders.set(key, String(val));
        }
      }

      const body = chunks.length > 0 ? Buffer.concat(chunks) : null;
      resolve(
        new Response(request.method === 'HEAD' ? null : body, {
          status: mockRes.statusCode,
          headers: outHeaders,
        })
      );
      return mockRes;
    };

    app(mockReq, mockRes, (err) => {
      if (err) {
        reject(err);
      } else if (!ended) {
        mockRes.statusCode = 404;
        mockRes.end(JSON.stringify({ message: 'Not found' }));
      }
    });
  });
}

export async function GET(request) {
  return handleRequest(request);
}

export async function POST(request) {
  return handleRequest(request);
}

export async function PUT(request) {
  return handleRequest(request);
}

export async function PATCH(request) {
  return handleRequest(request);
}

export async function DELETE(request) {
  return handleRequest(request);
}

export async function OPTIONS(request) {
  return handleRequest(request);
}

export async function HEAD(request) {
  return handleRequest(request);
}
