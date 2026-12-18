const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'layerforge-data')
  : path.resolve(process.cwd(), '.data');
const DB_PATH = path.resolve(DATA_DIR, 'layerforge-db.json');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

const SEED_PRODUCTS = [
  {
    _id: '1',
    id: 1,
    productName: 'Professional 3D Printing',
    description:
      'High-quality 3D printing service with industrial-grade materials.\nResolution: 50-100 microns\nBuild Volume: 250 x 250 x 300 mm\nPrint Speed: Up to 150 mm/s',
    price: 299.99,
    category: 'printing',
    materials: ['PLA', 'ABS', 'PETG'],
    thumbnail: '/images/product-printing.jpg',
    images: ['/images/product-printing.jpg', '/images/product-prototyping.jpg'],
    modelUrl: '/models/bracket.stl',
    modelPublicId: null,
    specs: {
      resolution: '50-100 microns',
      buildVolume: '250 x 250 x 300 mm',
      speed: 'Up to 150 mm/s',
    },
    features: [
      'Industrial-grade materials',
      'High precision printing',
      'Fast turnaround time',
      'Custom color options',
      'Post-processing available',
    ],
  },
  {
    _id: '2',
    id: 2,
    productName: 'Rapid Prototyping',
    description:
      'Quick turnaround prototyping service with expert consultation.\nAccuracy: ±0.1mm\nMinimum Feature Size: 0.2mm\nTurnaround: 24-48 hours',
    price: 199.99,
    category: 'prototyping',
    materials: ['Resin', 'Nylon', 'TPU'],
    thumbnail: '/images/product-prototyping.jpg',
    images: ['/images/product-prototyping.jpg', '/images/product-printing.jpg'],
    modelUrl: '/models/gear.stl',
    modelPublicId: null,
    specs: {
      accuracy: '±0.1mm',
      minFeatureSize: '0.2mm',
      turnaround: '24-48 hours',
    },
    features: [
      'Rapid iteration cycles',
      'Expert design consultation',
      'Multiple material options',
      'Functional testing',
      'Design optimization',
    ],
  },
  {
    _id: '3',
    id: 3,
    productName: 'Custom Manufacturing',
    description:
      'Tailored manufacturing solutions for your specific needs.\nBatch Size: 1-1000 units\nQuality Standard: ISO 9001:2015\nConsulting: Included',
    price: 499.99,
    category: 'manufacturing',
    materials: ['Metal', 'Composite', 'Ceramic'],
    thumbnail: '/images/product-manufacturing.jpg',
    images: ['/images/product-manufacturing.jpg', '/images/product-printing.jpg'],
    modelUrl: '/models/enclosure.stl',
    modelPublicId: null,
    specs: {
      batchSize: '1-1000 units',
      quality: 'ISO 9001:2015',
      consulting: 'Included',
    },
    features: [
      'Custom batch sizes',
      'Quality certification',
      'Material selection assistance',
      'Assembly services',
      'Quality control',
    ],
  },
  {
    _id: '4',
    id: 4,
    productName: 'Carbon-Reinforced Drone Frame',
    description:
      'Lightweight PA12-CF aerospace-grade quadcopter chassis engineered for rigidity and vibration damping.\nWeight: 82g\nWall Thickness: 2.4mm\nFinish: Matte Bead-Blasted',
    price: 349.0,
    category: 'manufacturing',
    materials: ['PA12-CF', 'PETG-CF'],
    thumbnail: '/images/product-manufacturing.jpg',
    images: ['/images/product-manufacturing.jpg', '/images/product-prototyping.jpg'],
    modelUrl: '/models/drone-frame.stl',
    modelPublicId: null,
    specs: {
      weight: '82g',
      material: 'PA12 Carbon Fiber',
      tolerance: '±0.15mm',
    },
    features: [
      'Carbon fiber reinforced nylon',
      'High stiffness-to-weight ratio',
      'Heat resistant up to 165°C',
      'Ready for M3 brass heat-set inserts',
    ],
  },
  {
    _id: '5',
    id: 5,
    productName: 'Precision Planetary Gearbox',
    description:
      'Multi-stage functional planetary gear assembly printed in self-lubricating engineering Nylon.\nGear Ratio: 5:1\nBacklash: <0.4°\nShaft Bore: 8mm D-Shaft',
    price: 149.0,
    category: 'prototyping',
    materials: ['Nylon PA12', 'POM', 'Resin'],
    thumbnail: '/images/product-prototyping.jpg',
    images: ['/images/product-prototyping.jpg', '/images/product-printing.jpg'],
    modelUrl: '/models/gear.stl',
    modelPublicId: null,
    specs: {
      ratio: '5:1',
      bore: '8mm D-Shaft',
      tolerance: '±0.08mm',
    },
    features: [
      'Low-friction tooth profile',
      'Pre-assembled and tested',
      'Custom shaft bore options',
    ],
  },
  {
    _id: '6',
    id: 6,
    productName: 'IP65 Electronics Enclosure',
    description:
      'Custom snap-fit and gasket-ready IoT enclosure printed with UV-stabilized ASA filament.\nRating: IP65 Ready\nDimensions: 140 x 95 x 45 mm\nMounting: DIN-Rail & Flange',
    price: 249.0,
    category: 'printing',
    materials: ['ASA', 'ABS', 'PETG'],
    thumbnail: '/images/product-printing.jpg',
    images: ['/images/product-printing.jpg', '/images/product-manufacturing.jpg'],
    modelUrl: '/models/enclosure.stl',
    modelPublicId: null,
    specs: {
      dimensions: '140 x 95 x 45 mm',
      protection: 'UV & Weather Resistant',
      inserts: '4x M3 Brass',
    },
    features: [
      'Outdoor UV stability',
      'Precision port cutouts',
      'Brass threaded inserts installed',
    ],
  },
];

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function getDefaultDb() {
  return {
    customers: [],
    products: SEED_PRODUCTS.map((p) => ({ ...p })),
    requests: [],
    orders: [],
    consultations: [],
  };
}

function getFallbackDb() {
  if (!globalThis.__layerforgeFallbackDb) {
    ensureDirectories();
    if (!fs.existsSync(DB_PATH)) {
      const initial = getDefaultDb();
      fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
      globalThis.__layerforgeFallbackDb = initial;
    } else {
      try {
        const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
        globalThis.__layerforgeFallbackDb = {
          customers: Array.isArray(parsed.customers) ? parsed.customers : [],
          products:
            Array.isArray(parsed.products) && parsed.products.length > 0
              ? parsed.products
              : SEED_PRODUCTS.map((p) => ({ ...p })),
          requests: Array.isArray(parsed.requests) ? parsed.requests : [],
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          consultations: Array.isArray(parsed.consultations) ? parsed.consultations : [],
        };
      } catch {
        globalThis.__layerforgeFallbackDb = getDefaultDb();
      }
    }
  }
  return globalThis.__layerforgeFallbackDb;
}

function saveFallbackDb(db) {
  ensureDirectories();
  globalThis.__layerforgeFallbackDb = db;
  const tempPath = `${DB_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_PATH);
}

function generateId() {
  return crypto.randomBytes(12).toString('hex');
}

module.exports = {
  UPLOADS_DIR,
  SEED_PRODUCTS,
  ensureDirectories,
  getFallbackDb,
  saveFallbackDb,
  generateId,
};
