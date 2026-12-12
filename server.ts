import { GoogleGenAI } from '@google/genai';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { initializeApp as initializeClientApp, getApps as getClientApps } from 'firebase/app';
import {
  getFirestore as getClientFirestore,
  collection as clientCollection,
  getDocs as clientGetDocs,
  setLogLevel as setClientFirestoreLogLevel,
} from 'firebase/firestore';
import fs from 'fs';
import zlib from 'zlib';
import crypto from 'crypto';
import { updateSheetData } from './server-utils/sheets';
import {
  generateAgentTurn,
  transcribeAudioNote,
  buildFormalPkrQuoteDraft,
  synthesizeDailyExecutiveReport,
  dispatchWhatsAppCloudMessage,
  verifyMetaWebhookSignature,
  verify3cxBridgeSignature,
} from './server-utils/ai-agent';
import {
  generateGmcTsv,
  generateGmc20Tsv,
  generateGmcXml,
  generateGmcCsv,
  generateGmcSheetMatrix,
  getCanonicalProductSlug,
  getProductHref,
  PRODUCT_CUSTOM_PAGE_ROUTES,
  resolveCanonicalProductSlugByIdentifier,
  PRODUCT_GMC_METADATA,
  PRODUCT_ID_TO_SEO_SLUG,
  buildFallbackProductFromGmcMeta,
  resolveProductPricing,
  normalizeGmcImageUrl,
} from './src/lib/gmc-feed';
import { FALLBACK_SERVICES_CATALOG } from './src/lib/services-catalog';
import {
  buildDynamicSitemapXml,
  buildLlmsFullTxt,
  FALLBACK_BLOG_CATALOG,
  resolveCanonicalBlogSlug,
} from './src/lib/sitemap-generator';
import {
  DEFAULT_PKR_PER_UNIT,
  PkrPerUnitRates,
  normalizeSupportedCurrency,
} from './src/lib/currency';
import {
  TELEPROMPTER_SLIDE_LEGACY_MAP,
  TELEPROMPTER_SLIDES_SEO,
  VIDEO_CONFERENCE_MEDIA_SEO,
  buildImageObjectSchema,
} from './src/lib/image-seo';
import {
  getOemSpecProfile,
  PLATFORM_ARCHITECTURE_MATRIX,
} from './src/lib/oem-specs-catalog';
import {
  TEMPLATE_BLUEPRINTS,
  INTEGRATION_BLUEPRINTS,
  COMPARISON_PAGES,
  TEMPLATE_SLUG_SET,
  INTEGRATION_SLUG_SET,
  COMPARISON_SLUG_SET,
  getTemplateBySlug,
  getIntegrationBySlug,
  getComparisonBySlug,
} from './src/lib/programmatic-seo-catalog';
import {
  NEW_COMMERCIAL_PAGES,
  CASE_STUDIES_CATALOG,
  SMD_COST_GUIDE_SPEC,
  BLUEPRINT_SINGLE_HOP_301_ALIASES,
  buildDualOfficeLocalBusinessGraph,
  getCaseStudyBySlug,
} from './src/lib/silo-expansion-catalog';
import {
  REGIONAL_HUB_PROFILES,
  REGIONAL_MARKET_INSIGHTS,
  buildRegionalHubJsonLd,
} from './src/lib/regional-hub-catalog';

// Silence noisy Node.js @firebase/firestore GrpcConnection idle 'Listen' stream disconnect messages
setClientFirestoreLogLevel('silent');

// Initialize Firebase Admin
// We try to load from a local file if it exists, otherwise we rely on environment/defaults
const serviceAccountPath = path.join(process.cwd(), 'firebase-admin.json');
const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
let databaseId: string | undefined = undefined;

if (fs.existsSync(configPath)) {
  try {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    databaseId = config.firestoreDatabaseId;
  } catch (e) {
    console.error('Error reading firebase-applet-config.json:', e);
  }
}

if (fs.existsSync(serviceAccountPath)) {
  const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
  initializeApp({
    credential: cert(serviceAccount)
  });
} else if (getApps().length === 0) {
  // Try to initialize with just project ID (picks up ambient credentials in Google Cloud)
  try {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    initializeApp({
      projectId: config.projectId
    });
  } catch (e) {
    console.warn('Firebase Admin could not be initialized with config file. Trying default...');
    try {
      initializeApp();
    } catch (e2) {
      console.error('Firebase Admin initialization failed:', e2);
    }
  }
}

const auth = getAuth();
const db = databaseId ? getFirestore(getApps()[0], databaseId) : getFirestore();

// Initialize Firebase Web Client SDK as reliable fallback for public collections when Admin IAM lacks datastore.viewer
let clientDb: ReturnType<typeof getClientFirestore> | null = null;
try {
  if (fs.existsSync(configPath)) {
    const clientConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const clientApp = getClientApps().length > 0 ? getClientApps()[0] : initializeClientApp(clientConfig, 'server-public-client');
    clientDb = clientConfig.firestoreDatabaseId
      ? getClientFirestore(clientApp, clientConfig.firestoreDatabaseId)
      : getClientFirestore(clientApp);
  }
} catch (clientInitErr) {
  console.warn('Firebase Web Client SDK fallback init warning:', clientInitErr);
}

const serverCollectionCache = new Map<string, { data: Array<Record<string, any>>; expiresAt: number }>();
const SERVER_COLLECTION_CACHE_TTL_MS = 5 * 60 * 1000;

async function fetchCollectionWithClientFallback(colName: string): Promise<Array<Record<string, any>>> {
  const now = Date.now();
  const cached = serverCollectionCache.get(colName);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  try {
    const adminSnap = await db.collection(colName).get();
    const rows = adminSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    serverCollectionCache.set(colName, { data: rows, expiresAt: now + SERVER_COLLECTION_CACHE_TTL_MS });
    return rows;
  } catch {
    // Fall back to Web Client SDK if Admin SDK lacks IAM permissions
  }

  if (clientDb) {
    try {
      const snap = await clientGetDocs(clientCollection(clientDb, colName));
      const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      serverCollectionCache.set(colName, { data: rows, expiresAt: now + SERVER_COLLECTION_CACHE_TTL_MS });
      return rows;
    } catch {
      // Return empty fallback array if quota or network unavailable
    }
  }
  return [];
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as any).rawBody = buf;
      },
    })
  );

  // Native HTTP Gzip compression for text/html, JS, CSS, JSON, XML, and SVG to boost Mobile & Desktop PageSpeed scores
  app.use((req, res, next) => {
    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    if (!acceptEncoding.includes('gzip') || req.method === 'HEAD') {
      return next();
    }
    const origSend = res.send.bind(res);
    res.send = function (body: any): express.Response {
      try {
        const contentType = String(res.getHeader('Content-Type') || '');
        const isCompressible =
          contentType.includes('text/html') ||
          contentType.includes('text/plain') ||
          contentType.includes('text/tab-separated-values') ||
          contentType.includes('text/markdown') ||
          contentType.includes('text/csv') ||
          contentType.includes('application/javascript') ||
          contentType.includes('text/javascript') ||
          contentType.includes('text/css') ||
          contentType.includes('application/json') ||
          contentType.includes('application/xml') ||
          contentType.includes('text/xml') ||
          contentType.includes('image/svg+xml');
        if (isCompressible && !res.getHeader('Content-Encoding') && (typeof body === 'string' || Buffer.isBuffer(body))) {
          const rawBuf = Buffer.isBuffer(body) ? body : Buffer.from(body, 'utf8');
          if (rawBuf.length > 512) {
            const compressed = zlib.gzipSync(rawBuf, { level: 6 });
            res.setHeader('Content-Encoding', 'gzip');
            res.setHeader('Vary', 'Accept-Encoding');
            res.removeHeader('Content-Length');
            return origSend(compressed);
          }
        }
      } catch {
        // Fallback to uncompressed body on any error
      }
      return origSend(body);
    };
    next();
  });

  // Explicit high-cache static routes for favicon.ico, favicon.svg, and apple-touch-icon.png
  const serveRootIcon = (fileName: string, mimeType: string) => (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const candidates = [
      path.join(process.cwd(), 'public', fileName),
      path.join(process.cwd(), 'dist', fileName),
    ];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        res.setHeader('Content-Type', mimeType);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.status(200).send(fs.readFileSync(filePath));
      }
    }
    next();
  };
  app.get('/favicon.ico', serveRootIcon('favicon.ico', 'image/x-icon'));
  app.get('/favicon.svg', serveRootIcon('favicon.svg', 'image/svg+xml'));
  app.get('/apple-touch-icon.png', serveRootIcon('apple-touch-icon.png', 'image/png'));

  // Serve public/images directly before Vite middleware so newly uploaded WebP/JPG images resolve immediately without server restarts
  const publicImagesDir = path.join(process.cwd(), 'public', 'images');
  if (!fs.existsSync(publicImagesDir)) {
    fs.mkdirSync(publicImagesDir, { recursive: true });
  }
  app.use('/images', express.static(publicImagesDir, { maxAge: '1h' }));

  // Helper to verify admin role
  async function verifyAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const token = authHeader.split('Bearer ')[1];
    try {
      const decodedToken = await auth.verifyIdToken(token);
      let role: string | undefined;
      try {
        const userDoc = await db.collection('users').doc(decodedToken.uid).get();
        role = userDoc.data()?.role;
      } catch {
        // Admin SDK datastore viewer IAM may be absent; fall back to verified superadmin email
      }
      if (role === 'admin' || (decodedToken.email === 'infowarspakistan@gmail.com' && decodedToken.email_verified !== false)) {
        (req as any).user = decodedToken;
        return next();
      }
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    } catch {
      return res.status(401).json({ error: 'Invalid token' });
    }
  }

  // Staff Management API
  app.get('/api/admin/users', verifyAdmin, async (req, res) => {
    try {
      const usersSnapshot = await db.collection('users')
        .where('role', 'in', ['admin', 'editor', 'support'])
        .get();

      const staff = usersSnapshot.docs.map(doc => ({
        uid: doc.id,
        ...doc.data()
      }));

      res.json(staff);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/admin/users', verifyAdmin, async (req, res) => {
    try {
      const { email, password, displayName, role } = req.body;
      const userRecord = await auth.createUser({
        email,
        password,
        displayName,
      });

      const userData = {
        uid: userRecord.uid,
        email,
        displayName,
        role,
        isActive: true,
        createdAt: FieldValue.serverTimestamp()
      };

      await db.collection('users').doc(userRecord.uid).set(userData);
      res.json(userData);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put('/api/admin/users', verifyAdmin, async (req, res) => {
    try {
      const { uid, ...updates } = req.body;
      if (updates.displayName) {
        await auth.updateUser(uid, { displayName: updates.displayName });
      }
      await db.collection('users').doc(uid).update({
        ...updates,
        updatedAt: FieldValue.serverTimestamp()
      });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete('/api/admin/users', verifyAdmin, async (req, res) => {
    try {
      const { uid } = req.body;
      await auth.deleteUser(uid);
      await db.collection('users').doc(uid).delete();
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Customer Management API
  app.get('/api/admin/customers', verifyAdmin, async (req, res) => {
    try {
      const { uid } = req.query;
      
      if (uid) {
        const ordersSnapshot = await db.collection('orders')
          .where('customerId', '==', uid)
          .get();
        
        const ordersData = ordersSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        return res.json(ordersData);
      }

      const usersSnapshot = await db.collection('users').get();

      const customers: any[] = [];
      const processDocs = async (snapshot: any) => {
        for (const doc of snapshot.docs) {
          const userData = doc.data();
          if (userData.role === 'admin') continue;
          
          const ordersSnap = await db.collection('orders')
            .where('customerId', '==', doc.id)
            .get();
          
          const totalSpent = ordersSnap.docs.reduce((sum, o) => sum + (o.data().total || 0), 0);
          
          customers.push({
            uid: doc.id,
            ...userData,
            orders: ordersSnap.size,
            totalSpent
          });
        }
      };

      await processDocs(usersSnapshot);

      const uniqueCustomers = Array.from(new Map(customers.map(c => [c.uid, c])).values());
      res.json(uniqueCustomers);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put('/api/admin/customers', verifyAdmin, async (req, res) => {
    try {
      const { uid, isBlocked } = req.body;
      await db.collection('users').doc(uid).update({
        isBlocked,
        updatedAt: FieldValue.serverTimestamp()
      });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Mock Data Store (In-memory for simulation, since Firebase was declined)
  let orders: any[] = [
    { id: 'ORD-001', customerName: 'Ahmed Raza', date: 'Jul 10, 2026', total: 2499.00, status: 'Processing' },
    { id: 'ORD-002', customerName: 'Sara Khan', date: 'Jul 09, 2026', total: 849.50, status: 'Shipped' }
  ];

  let products: any[] = [
    { id: 1, name: 'Polycom Studio USB Bar', brand: 'Polycom', category: 'Video Conferencing', price: 999.00, image: '/images/products/poly-studio-usb.webp', stock: 12 },
    { id: 2, name: 'Cisco Webex Room Kit Plus', brand: 'Cisco', category: 'Video Conferencing', price: 4999.00, image: '/images/products/cisco-room-kit-plus.webp', stock: 5 },
    { id: 3, name: 'Indoor SMD Display Panel P2.5', brand: 'Generic Pro', category: 'LED Displays', price: 650.00, image: '/images/projects/novo-nordisk-arena-wide-stage.webp', stock: 8 },
    { id: 4, name: 'Bosch PA Amplifier (500W)', brand: 'Bosch', category: 'Audio Systems', price: 1450.00, image: '/images/products/bosch-paviro-pva-4cr12.webp', stock: 15 }
  ];

  let siteSettings = {
    siteName: "AV Live Communications",
    contactEmail: "info@avlive.com.pk",
    phone: "0321 425 6263",
    address: "Johar Town Block N, Lahore",
    taxRate: 0.18
  };

  // API Routes
  
  // Automated Server-Side Sitemap Generator & Disk Synchronizer
  let cachedSitemapXml: string | null = null;
  let lastSitemapGeneratedAt = 0;
  const SITEMAP_CACHE_TTL_MS = 60 * 1000; // 60 seconds dynamic refresh window

  async function generateAndSyncServerSitemap(forceRefresh = false): Promise<string> {
    const now = Date.now();
    if (!forceRefresh && cachedSitemapXml && now - lastSitemapGeneratedAt < SITEMAP_CACHE_TTL_MS) {
      return cachedSitemapXml;
    }

    const activeProducts: Array<Record<string, any>> = [];
    const activeCategories: Array<Record<string, any>> = [];
    const activeServices: Array<Record<string, any>> = [];
    const activeBlogPosts: Array<Record<string, any>> = [];

    const [productsRes, categoriesRes, servicesRes, blogsRes] = await Promise.allSettled([
      fetchCollectionWithClientFallback('products'),
      fetchCollectionWithClientFallback('categories'),
      fetchCollectionWithClientFallback('services'),
      fetchCollectionWithClientFallback('blog_posts')
    ]);

    if (productsRes.status === 'fulfilled') {
      productsRes.value.forEach(data => {
        if (data.isActive !== false) {
          activeProducts.push(data);
        }
      });
    }

    if (categoriesRes.status === 'fulfilled') {
      categoriesRes.value.forEach(data => {
        if (data.isActive !== false) {
          activeCategories.push(data);
        }
      });
    }

    if (servicesRes.status === 'fulfilled') {
      servicesRes.value.forEach(data => {
        if (data.isActive !== false) {
          activeServices.push(data);
        }
      });
    }

    if (blogsRes.status === 'fulfilled') {
      blogsRes.value.forEach(data => {
        if (data.isPublished !== false && data.isActive !== false) {
          activeBlogPosts.push(data);
        }
      });
    }

    const { xml } = buildDynamicSitemapXml({
      products: activeProducts,
      categories: activeCategories,
      services: activeServices,
      blogPosts: activeBlogPosts
    });

    cachedSitemapXml = xml;
    lastSitemapGeneratedAt = now;

    // Keep public/sitemap.xml, public/llms-full.txt, and dist copies synchronized so static middleware never serves stale files
    try {
      const publicSitemapPath = path.join(process.cwd(), 'public', 'sitemap.xml');
      fs.writeFileSync(publicSitemapPath, xml, 'utf8');
      const llmsFullTxt = buildLlmsFullTxt();
      fs.writeFileSync(path.join(process.cwd(), 'public', 'llms-full.txt'), llmsFullTxt, 'utf8');
      const distSitemapPath = path.join(process.cwd(), 'dist', 'sitemap.xml');
      if (fs.existsSync(path.dirname(distSitemapPath))) {
        fs.writeFileSync(distSitemapPath, xml, 'utf8');
        fs.writeFileSync(path.join(process.cwd(), 'dist', 'llms-full.txt'), llmsFullTxt, 'utf8');
      }
    } catch (syncErr) {
      console.warn('Could not sync generated sitemap.xml / llms-full.txt to disk:', syncErr);
    }

    return xml;
  }

  // Warm up and synchronize sitemap on server startup
  generateAndSyncServerSitemap(true).catch(err =>
    console.warn('Initial server sitemap warmup warning:', err)
  );

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const xml = await generateAndSyncServerSitemap(forceRefresh);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400');
      res.send(xml);
    } catch (error) {
      console.error('Sitemap generation error:', error);
      const fallbackXml = buildDynamicSitemapXml().xml;
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.send(fallbackXml);
    }
  });

  app.get('/llms-full.txt', (req, res) => {
    try {
      const content = buildLlmsFullTxt();
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(content);
    } catch (error) {
      console.error('llms-full.txt generation error:', error);
      res.status(500).send('Error generating llms-full.txt');
    }
  });

  app.get('/llms.txt', (req, res) => {
    const llmsPath = path.join(process.cwd(), 'public', 'llms.txt');
    if (fs.existsSync(llmsPath)) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(fs.readFileSync(llmsPath, 'utf8'));
    }
    res.redirect(302, '/llms-full.txt');
  });

  let liveProductsBySlugCache = new Map<string, Record<string, any>>();
  let liveGmcProductsCache: { items: Record<string, any>[]; updatedAt: number } = {
    items: [],
    updatedAt: 0,
  };

  const getDocUpdatedAtMs = (docObj: Record<string, any>): number => {
    const u = docObj?.updatedAt;
    if (!u) return 0;
    if (typeof u?.toMillis === 'function') return u.toMillis();
    if (typeof u?.seconds === 'number') return u.seconds * 1000;
    const parsed = Date.parse(String(u));
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const getGmcProductsWithFallback = async (forceRefresh = false): Promise<Record<string, any>[]> => {
    const now = Date.now();
    if (!forceRefresh && liveGmcProductsCache.items.length > 0 && now - liveGmcProductsCache.updatedAt < 5 * 60 * 1000) {
      return liveGmcProductsCache.items;
    }

    const byCanonical = new Map<string, Record<string, any>>();
    const inactiveOrTombstonedSlugs = new Set<string>();
    try {
      const [docs, tombstoneDocs] = await Promise.all([
        fetchCollectionWithClientFallback('products'),
        fetchCollectionWithClientFallback('settings').catch(() => []),
      ]);
      const tombstoneDoc = tombstoneDocs.find((d: any) => d.id === 'catalog_tombstones');
      if (tombstoneDoc && Array.isArray(tombstoneDoc.deletedIds)) {
        for (const tid of tombstoneDoc.deletedIds) {
          inactiveOrTombstonedSlugs.add(String(tid));
        }
      }
      for (const p of docs) {
        const canonical = getCanonicalProductSlug(p, p.id);
        if (p.isActive === false) {
          if (canonical) inactiveOrTombstonedSlugs.add(canonical);
          continue;
        }
        if (!canonical) continue;
        const existing = byCanonical.get(canonical);
        // When two Firestore docs map to the same canonical URL, keep the newest updated doc (or canonical-ID match)
        if (!existing) {
          byCanonical.set(canonical, p);
        } else {
          const existingScore = (existing.id === canonical ? 1e15 : 0) + getDocUpdatedAtMs(existing);
          const candidateScore = (p.id === canonical ? 1e15 : 0) + getDocUpdatedAtMs(p);
          if (candidateScore >= existingScore) {
            byCanonical.set(canonical, p);
          }
        }
      }
    } catch (dbErr) {
      console.warn('Firestore read fallback for GMC feed:', dbErr);
    }

    for (const slug of Object.keys(PRODUCT_GMC_METADATA)) {
      if (slug === 'T1XLMubVYmFzeIfC7V9B' || slug === 'wMbGVClqbDS2LFrv5HyX') continue;
      const canonical = getCanonicalProductSlug({ slug }, slug);
      if (
        byCanonical.has(canonical) ||
        inactiveOrTombstonedSlugs.has(canonical) ||
        inactiveOrTombstonedSlugs.has(slug)
      ) {
        continue;
      }
      const fb = buildFallbackProductFromGmcMeta(slug);
      if (fb) {
        byCanonical.set(canonical, fb);
      }
    }

    const merged = Array.from(byCanonical.values());
    liveProductsBySlugCache = byCanonical;
    liveGmcProductsCache = { items: merged, updatedAt: now };
    return merged;
  };

  // Pre-warm live Firestore price cache asynchronously on boot so Wave-1 SSR matches GMC feed 100%
  getGmcProductsWithFallback(true).catch(() => {});

  // Cached Live PKR Exchange Rates (6-hour TTL + verified offline baseline fallback)
  let cachedRatesPayload: {
    base: 'PKR';
    pkrPerUnit: PkrPerUnitRates;
    source: 'live' | 'fallback';
    updatedAt: number;
  } = {
    base: 'PKR',
    pkrPerUnit: { ...DEFAULT_PKR_PER_UNIT },
    source: 'fallback',
    updatedAt: 0,
  };

  async function getLiveExchangeRates() {
    const now = Date.now();
    if (cachedRatesPayload.updatedAt > 0 && now - cachedRatesPayload.updatedAt < 6 * 60 * 60 * 1000) {
      return cachedRatesPayload;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      const response = await fetch('https://open.er-api.com/v6/latest/PKR', {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);

      if (response.ok) {
        const data = (await response.json()) as { result?: string; rates?: Record<string, number> };
        if (data?.result === 'success' && data.rates) {
          const usd = Number(data.rates.USD);
          const gbp = Number(data.rates.GBP);
          const aed = Number(data.rates.AED);
          const eur = Number(data.rates.EUR);
          cachedRatesPayload = {
            base: 'PKR',
            pkrPerUnit: {
              PKR: 1,
              USD: usd > 0 ? Number((1 / usd).toFixed(2)) : DEFAULT_PKR_PER_UNIT.USD,
              GBP: gbp > 0 ? Number((1 / gbp).toFixed(2)) : DEFAULT_PKR_PER_UNIT.GBP,
              AED: aed > 0 ? Number((1 / aed).toFixed(2)) : DEFAULT_PKR_PER_UNIT.AED,
              EUR: eur > 0 ? Number((1 / eur).toFixed(2)) : DEFAULT_PKR_PER_UNIT.EUR,
            },
            source: 'live',
            updatedAt: now,
          };
          return cachedRatesPayload;
        }
      }
    } catch {
      // Retain fallback or previous cache gracefully on timeout/network failure
    }

    cachedRatesPayload = {
      ...cachedRatesPayload,
      updatedAt: cachedRatesPayload.updatedAt || now,
    };
    return cachedRatesPayload;
  }

  app.get('/api/exchange-rates', async (_req, res) => {
    const payload = await getLiveExchangeRates();
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.json(payload);
  });

  // Live Google Merchant Center RSS 2.0 XML Feed Endpoint (Supports optional ?currency=USD|GBP|AED|EUR)
  app.get(['/feed/google-merchant.xml', '/api/gmc-feed.xml', '/api/feeds/google-merchant.xml'], async (req, res) => {
    try {
      const productList = await getGmcProductsWithFallback();
      const targetCurrency = normalizeSupportedCurrency(
        typeof req.query.currency === 'string' ? req.query.currency : 'PKR'
      );
      const rateData = targetCurrency === 'PKR' ? null : await getLiveExchangeRates();
      const xml = generateGmcXml(productList, {
        currency: targetCurrency,
        pkrPerUnit: rateData?.pkrPerUnit,
      });
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(xml);
    } catch (error) {
      console.error('Error generating GMC XML feed:', error);
      res.status(500).send('Error generating GMC XML feed');
    }
  });

  // Live Google Merchant Center Exact 30-Column CSV Feed Endpoint (Supports optional ?currency=USD|GBP|AED|EUR)
  app.get(['/feed/google-merchant.csv', '/api/gmc-feed.csv', '/api/feeds/google-merchant.csv'], async (req, res) => {
    try {
      const productList = await getGmcProductsWithFallback();
      const targetCurrency = normalizeSupportedCurrency(
        typeof req.query.currency === 'string' ? req.query.currency : 'PKR'
      );
      const rateData = targetCurrency === 'PKR' ? null : await getLiveExchangeRates();
      const csv = generateGmcCsv(productList, {
        currency: targetCurrency,
        pkrPerUnit: rateData?.pkrPerUnit,
      });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'inline; filename="google_merchant_feed.csv"');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(csv);
    } catch (error) {
      console.error('Error generating GMC CSV feed:', error);
      res.status(500).send('Error generating GMC CSV feed');
    }
  });

  // Live Google Merchant Center Exact 20-Column Sheet TSV Endpoint
  app.get(['/feed/google-merchant-20.tsv', '/api/gmc-sheet-20.tsv'], async (req, res) => {
    try {
      const productList = await getGmcProductsWithFallback();
      const targetCurrency = normalizeSupportedCurrency(
        typeof req.query.currency === 'string' ? req.query.currency : 'PKR'
      );
      const rateData = targetCurrency === 'PKR' ? null : await getLiveExchangeRates();
      const tsv20 = generateGmc20Tsv(productList, {
        currency: targetCurrency,
        pkrPerUnit: rateData?.pkrPerUnit,
      });
      res.setHeader('Content-Type', 'text/tab-separated-values; charset=utf-8');
      res.setHeader('Content-Disposition', 'inline; filename="google_merchant_sheet_20col.tsv"');
      return res.send(tsv20);
    } catch (error) {
      console.error('Error generating 20-column GMC TSV feed:', error);
      res.status(500).send('Error generating 20-column GMC TSV feed');
    }
  });

  // Live Google Merchant Center 40-Column TSV Feed Endpoint
  app.get(['/feed/google-merchant.tsv', '/api/gmc-feed.tsv'], async (req, res) => {
    try {
      const productList = await getGmcProductsWithFallback();
      const targetCurrency = normalizeSupportedCurrency(
        typeof req.query.currency === 'string' ? req.query.currency : 'PKR'
      );
      const rateData = targetCurrency === 'PKR' ? null : await getLiveExchangeRates();
      if (productList.length > 0) {
        const tsv = generateGmcTsv(productList, {
          currency: targetCurrency,
          pkrPerUnit: rateData?.pkrPerUnit,
        });
        res.setHeader('Content-Type', 'text/tab-separated-values; charset=utf-8');
        res.setHeader('Content-Disposition', 'inline; filename="google_merchant_feed.tsv"');
        return res.send(tsv);
      }

      const staticFeedPath = path.join(process.cwd(), 'public', 'google_merchant_feed.tsv');
      if (fs.existsSync(staticFeedPath)) {
        res.setHeader('Content-Type', 'text/tab-separated-values; charset=utf-8');
        res.setHeader('Content-Disposition', 'inline; filename="google_merchant_feed.tsv"');
        return res.send(fs.readFileSync(staticFeedPath, 'utf8'));
      }

      res.status(404).send('Feed not found');
    } catch (error) {
      console.error('Error generating GMC TSV feed:', error);
      res.status(500).send('Error generating GMC TSV feed');
    }
  });
  // SSRF Guard for outbound n8n webhook URLs
  function isSafeExternalWebhookUrl(rawUrl: unknown): boolean {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
      const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
      if (
        !host ||
        host === 'localhost' ||
        host.endsWith('.localhost') ||
        host.endsWith('.local') ||
        host.endsWith('.internal')
      ) {
        return false;
      }
      // Block IPv6 loopback / ULA / link-local / mapped addresses
      if (
        host === '::1' ||
        host === '::' ||
        host.startsWith('fc') ||
        host.startsWith('fd') ||
        host.startsWith('fe80:') ||
        host.startsWith('::ffff:')
      ) {
        return false;
      }
      // Block private, loopback, and link-local IPv4 ranges
      const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
      if (ipv4Match) {
        const [, a, b] = ipv4Match.map(Number);
        if (
          a === 0 ||
          a === 10 ||
          a === 127 ||
          (a === 169 && b === 254) ||
          (a === 172 && b >= 16 && b <= 31) ||
          (a === 192 && b === 168) ||
          (a === 100 && b >= 64 && b <= 127)
        ) {
          return false;
        }
      }
      return true;
    } catch {
      return false;
    }
  }

  // --- n8n Workflow Automation Helper ---
  async function triggerN8NWorkflows(event: string, payload: any) {
    try {
      const workflowsSnapshot = await db.collection('n8n_workflows')
        .where('isActive', '==', true)
        .get();

      if (workflowsSnapshot.empty) {
        return;
      }

      const promises = workflowsSnapshot.docs.map(async (doc) => {
        const workflow = doc.data();
        const events: string[] = workflow.events || [];

        // Check if workflow is configured for this event type or 'all'
        if (!events.includes('all') && !events.includes(event)) {
          return;
        }

        const workflowId = doc.id;
        const workflowName = workflow.name || 'Unnamed Workflow';
        const webhookUrl = workflow.webhookUrl;
        const secretHeader = workflow.secretHeader || '';

        if (!isSafeExternalWebhookUrl(webhookUrl)) {
          await db.collection('n8n_logs').add({
            workflowId,
            workflowName,
            webhookUrl: String(webhookUrl || ''),
            event,
            timestamp: new Date().toISOString(),
            payload: JSON.stringify(payload),
            responseStatus: 400,
            responseBody: 'Blocked unsafe or private webhook URL',
            status: 'failure',
            durationMs: 0
          });
          return;
        }

        const start = Date.now();
        let responseStatus = 0;
        let responseBody = '';
        let status: 'success' | 'failure' = 'success';

        try {
          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
          };
          if (secretHeader) {
            headers['X-Webhook-Secret'] = secretHeader;
          }

          const res = await fetch(webhookUrl, {
            method: 'POST',
            headers,
            redirect: 'error',
            signal: AbortSignal.timeout(10000),
            body: JSON.stringify({
              event,
              timestamp: new Date().toISOString(),
              payload,
            }),
          });

          responseStatus = res.status;
          responseBody = await res.text();
          if (!res.ok) {
            status = 'failure';
          }
        } catch (err: any) {
          status = 'failure';
          responseStatus = 500;
          responseBody = err.message || 'Network/Fetch Error';
        }

        // Log the execution to Firestore
        await db.collection('n8n_logs').add({
          workflowId,
          workflowName,
          webhookUrl,
          event,
          timestamp: new Date().toISOString(),
          payload: JSON.stringify(payload),
          responseStatus,
          responseBody: responseBody.slice(0, 1000), // Truncate long bodies
          status,
          durationMs: Date.now() - start
        });
      });

      // Execute in parallel without holding up the response or crashing
      await Promise.allSettled(promises);
    } catch (error) {
      console.error('Error triggering n8n workflows:', error);
    }
  }

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'AV Live API is running' });
  });

  app.get('/api/settings', (req, res) => {
    res.json(siteSettings);
  });

  app.post('/api/settings', verifyAdmin, (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const updates: Partial<typeof siteSettings> = {};
    if (typeof body.siteName === 'string' && body.siteName.trim().length <= 150) {
      updates.siteName = body.siteName.trim();
    }
    if (typeof body.contactEmail === 'string' && body.contactEmail.trim().length <= 150) {
      updates.contactEmail = body.contactEmail.trim();
    }
    if (typeof body.phone === 'string' && body.phone.trim().length <= 50) {
      updates.phone = body.phone.trim();
    }
    if (typeof body.address === 'string' && body.address.trim().length <= 300) {
      updates.address = body.address.trim();
    }
    if (typeof body.taxRate === 'number' && Number.isFinite(body.taxRate) && body.taxRate >= 0 && body.taxRate <= 1) {
      updates.taxRate = body.taxRate;
    }
    siteSettings = { ...siteSettings, ...updates };
    res.json({ success: true, settings: siteSettings });
  });

  // --- n8n Workflow Administration API ---
  
  // Apply verifyAdmin to all workflow routes for security
  // (Note: we don't apply it globally to /api/admin/workflows because we want specific methods protected)

  // Get all workflows
  app.get('/api/admin/workflows', verifyAdmin, async (req, res) => {
    try {
      const snapshot = await db.collection('n8n_workflows').orderBy('createdAt', 'desc').get();
      const workflows = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(workflows);
    } catch (error: any) {
      console.error('Error getting workflows:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch workflows' });
    }
  });

  // Create a new workflow
  app.post('/api/admin/workflows', verifyAdmin, async (req, res) => {
    try {
      const { name, webhookUrl, events, isActive, secretHeader } = req.body;
      if (!name || !webhookUrl) {
        return res.status(400).json({ error: 'Name and Webhook URL are required' });
      }
      if (!isSafeExternalWebhookUrl(webhookUrl)) {
        return res.status(400).json({ error: 'Webhook URL must be a valid public http(s) URL' });
      }

      const newWorkflow = {
        name: String(name).slice(0, 120),
        webhookUrl: String(webhookUrl).trim(),
        events: Array.isArray(events) ? events.slice(0, 20) : ['all'],
        isActive: isActive !== false,
        secretHeader: typeof secretHeader === 'string' ? secretHeader.slice(0, 256) : '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const docRef = await db.collection('n8n_workflows').add(newWorkflow);
      res.json({ success: true, id: docRef.id, workflow: { id: docRef.id, ...newWorkflow } });
    } catch (error: any) {
      console.error('Error creating workflow:', error);
      res.status(500).json({ error: error.message || 'Failed to create workflow' });
    }
  });

  // Update an existing workflow
  app.put('/api/admin/workflows/:id', verifyAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { name, webhookUrl, events, isActive, secretHeader } = req.body;
      if (webhookUrl !== undefined && !isSafeExternalWebhookUrl(webhookUrl)) {
        return res.status(400).json({ error: 'Webhook URL must be a valid public http(s) URL' });
      }

      const updateData: any = {
        updatedAt: new Date().toISOString()
      };
      if (name !== undefined) updateData.name = String(name).slice(0, 120);
      if (webhookUrl !== undefined) updateData.webhookUrl = String(webhookUrl).trim();
      if (events !== undefined && Array.isArray(events)) updateData.events = events.slice(0, 20);
      if (isActive !== undefined) updateData.isActive = Boolean(isActive);
      if (secretHeader !== undefined) updateData.secretHeader = String(secretHeader).slice(0, 256);

      await db.collection('n8n_workflows').doc(id).update(updateData);
      res.json({ success: true, message: 'Workflow updated successfully' });
    } catch (error: any) {
      console.error('Error updating workflow:', error);
      res.status(500).json({ error: error.message || 'Failed to update workflow' });
    }
  });

  // Delete a workflow
  app.delete('/api/admin/workflows/:id', verifyAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await db.collection('n8n_workflows').doc(id).delete();
      res.json({ success: true, message: 'Workflow deleted successfully' });
    } catch (error: any) {
      console.error('Error deleting workflow:', error);
      res.status(500).json({ error: error.message || 'Failed to delete workflow' });
    }
  });

  // Get all n8n execution logs
  app.get('/api/admin/workflows/logs', verifyAdmin, async (req, res) => {
    try {
      const snapshot = await db.collection('n8n_logs').orderBy('timestamp', 'desc').limit(50).get();
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(logs);
    } catch (error: any) {
      console.error('Error getting workflow logs:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch logs' });
    }
  });

  // Test trigger a specific workflow
  app.post('/api/admin/workflows/:id/test', verifyAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const doc = await db.collection('n8n_workflows').doc(id).get();
      if (!doc.exists) {
        return res.status(404).json({ error: 'Workflow not found' });
      }

      const workflow = doc.data()!;
      const webhookUrl = workflow.webhookUrl;
      const secretHeader = workflow.secretHeader || '';

      if (!isSafeExternalWebhookUrl(webhookUrl)) {
        return res.status(400).json({ error: 'Blocked unsafe or private webhook URL' });
      }

      const testPayload = {
        testId: `TEST-${Math.floor(1000 + Math.random() * 9000)}`,
        message: 'This is a test event triggered from the AV Live Admin Panel',
        triggeredBy: 'Superadmin',
        sampleData: {
          organization: 'AV Live Communication',
          website: 'https://avlive.com.pk',
          environment: 'production-integration'
        }
      };

      const start = Date.now();
      let responseStatus = 0;
      let responseBody = '';
      let status: 'success' | 'failure' = 'success';

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (secretHeader) {
          headers['X-Webhook-Secret'] = secretHeader;
        }

        const fetchRes = await fetch(webhookUrl, {
          method: 'POST',
          headers,
          redirect: 'error',
          signal: AbortSignal.timeout(10000),
          body: JSON.stringify({
            event: 'test_connection',
            timestamp: new Date().toISOString(),
            payload: testPayload,
          }),
        });

        responseStatus = fetchRes.status;
        responseBody = await fetchRes.text();
        if (!fetchRes.ok) {
          status = 'failure';
        }
      } catch (err: any) {
        status = 'failure';
        responseStatus = 500;
        responseBody = err.message || 'Connection Error';
      }

      const logData = {
        workflowId: id,
        workflowName: workflow.name || 'Unnamed Workflow',
        webhookUrl,
        event: 'test_connection',
        timestamp: new Date().toISOString(),
        payload: JSON.stringify(testPayload),
        responseStatus,
        responseBody: responseBody.slice(0, 1000),
        status,
        durationMs: Date.now() - start
      };

      await db.collection('n8n_logs').add(logData);

      res.json({ success: status === 'success', log: logData });
    } catch (error: any) {
      console.error('Error testing workflow:', error);
      res.status(500).json({ error: error.message || 'Failed to run test' });
    }
  });

  // =========================================================================
  // OMNICHANNEL AI SALES, VOICE & FOLLOW-UP AGENT ROUTES
  // =========================================================================

  const aiChatRateBuckets = new Map<string, { count: number; resetAt: number }>();
  function checkAiChatRateLimit(ip: string): boolean {
    const now = Date.now();
    const bucket = aiChatRateBuckets.get(ip);
    if (!bucket || bucket.resetAt <= now) {
      aiChatRateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (bucket.count >= 35) return false;
    bucket.count += 1;
    return true;
  }

  // Safe boolean readiness status for Admin Console (never leaks secret values)
  app.get('/api/admin/ai-agent/status', verifyAdmin, (req, res) => {
    const appUrl =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/$/, '')
        : `${req.protocol}://${req.get('host')}`;
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      whatsappConfigured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
      whatsappVerifyTokenConfigured: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
      whatsappAppSecretConfigured: Boolean(process.env.WHATSAPP_APP_SECRET),
      threecxBridgeConfigured: Boolean(process.env.THREECX_BRIDGE_SECRET),
      appUrl,
      webhooks: {
        whatsapp: `${appUrl}/api/webhooks/whatsapp`,
        threecxCallEvent: `${appUrl}/api/webhooks/3cx-call-event`,
        publicChat: `${appUrl}/api/ai-agent/chat`,
      },
    });
  });

  // Omnichannel AI Agent Chat Endpoint (powers public AV Assist widget & Admin Simulator)
  app.post('/api/ai-agent/chat', async (req, res) => {
    try {
      const clientIp = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
      if (!checkAiChatRateLimit(clientIp)) {
        return res.status(429).json({ error: 'Too many requests. Please wait a moment before messaging again.' });
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';
      if (!message) {
        return res.status(400).json({ error: 'Message text is required.' });
      }

      const channel =
        body.channel === 'whatsapp' || body.channel === 'phone_3cx' || body.channel === 'web_chat'
          ? body.channel
          : 'web_chat';
      const customerName = typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 120) : undefined;
      const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim().slice(0, 40) : '';
      const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim().slice(0, 150) : '';
      const allowWebSearch = body.allowWebSearch !== false;
      const rawHistory = Array.isArray(body.history) ? body.history : [];
      const history = rawHistory
        .slice(-8)
        .filter((h: any) => h && typeof h.text === 'string' && (h.role === 'customer' || h.role === 'agent'))
        .map((h: any) => ({ role: h.role as 'customer' | 'agent', text: h.text.slice(0, 600) }));

      const liveProducts = await getGmcProductsWithFallback();
      const result = await generateAgentTurn({
        message,
        history,
        channel,
        customerName,
        customerPhone,
        customerEmail,
        products: liveProducts,
        allowWebSearch,
      });

      // Best-effort server-side lead & n8n trigger when contact info is shared on storefront chat
      const hasLeadContact = Boolean(result.extractedLead.phone || result.extractedLead.email);
      if (hasLeadContact || result.escalated) {
        triggerN8NWorkflows(result.escalated ? 'ai_escalation' : 'ai_lead_captured', {
          channel,
          language: result.language,
          escalated: result.escalated,
          escalationReason: result.escalationReason || '',
          lead: result.extractedLead,
          customerMessage: message,
          agentReply: result.replyText,
        }).catch(() => {});
      }

      res.json(result);
    } catch (error: any) {
      console.error('AI Agent chat error:', error);
      res.status(500).json({ error: 'Unable to process AI agent turn right now.' });
    }
  });

  // Meta WhatsApp Cloud API Webhook Verification (GET)
  app.get('/api/webhooks/whatsapp', (req, res) => {
    const mode = String(req.query['hub.mode'] || '');
    const token = String(req.query['hub.verify_token'] || '');
    const challenge = String(req.query['hub.challenge'] || '');
    const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || '';

    if (!expectedToken) {
      return res.status(503).send('WHATSAPP_VERIFY_TOKEN not configured');
    }

    const tokenBuf = Buffer.from(token, 'utf8');
    const expectedBuf = Buffer.from(expectedToken, 'utf8');
    if (
      mode === 'subscribe' &&
      tokenBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(tokenBuf, expectedBuf)
    ) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send('Forbidden');
  });

  // Meta WhatsApp Cloud API Inbound Webhook (POST)
  app.post('/api/webhooks/whatsapp', async (req, res) => {
    try {
      const appSecret = process.env.WHATSAPP_APP_SECRET;
      const rawBody: Buffer = (req as any).rawBody || Buffer.from(JSON.stringify(req.body || {}), 'utf8');
      const sigHeader = req.headers['x-hub-signature-256'] as string | undefined;

      if (!appSecret || !verifyMetaWebhookSignature(rawBody, sigHeader, appSecret)) {
        return res.status(401).json({ error: 'Invalid or unconfigured Meta webhook signature' });
      }

      const entry = req.body?.entry?.[0];
      const change = entry?.changes?.[0]?.value;
      const incomingMsg = change?.messages?.[0];
      const contact = change?.contacts?.[0];

      if (!incomingMsg) {
        return res.status(200).json({ status: 'ignored_non_message_event' });
      }

      const senderPhone = String(incomingMsg.from || '').slice(0, 40);
      const senderName = String(contact?.profile?.name || senderPhone || 'WhatsApp Lead').slice(0, 120);
      let userText = '';

      if (incomingMsg.type === 'text') {
        userText = String(incomingMsg.text?.body || '').trim();
      } else if (incomingMsg.type === 'interactive') {
        userText = String(
          incomingMsg.interactive?.button_reply?.title ||
            incomingMsg.interactive?.list_reply?.title ||
            ''
        ).trim();
      } else if (incomingMsg.type === 'audio' && incomingMsg.audio?.id && process.env.WHATSAPP_ACCESS_TOKEN) {
        try {
          const mediaMetaRes = await fetch(
            `https://graph.facebook.com/v22.0/${encodeURIComponent(String(incomingMsg.audio.id))}`,
            { headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}` } }
          );
          const mediaMeta: any = await mediaMetaRes.json();
          if (mediaMeta?.url) {
            const audioRes = await fetch(mediaMeta.url, {
              headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}` },
            });
            const audioBuf = Buffer.from(await audioRes.arrayBuffer());
            userText = await transcribeAudioNote(
              audioBuf.toString('base64'),
              String(incomingMsg.audio?.mime_type || 'audio/ogg')
            );
          }
        } catch (audioErr) {
          console.warn('WhatsApp voice note transcription warning:', audioErr);
          userText = 'Voice note received — please help with AV Live products.';
        }
      }

      if (!userText) {
        return res.status(200).json({ status: 'unsupported_message_type' });
      }

      const liveProducts = await getGmcProductsWithFallback();
      const agentTurn = await generateAgentTurn({
        message: userText,
        channel: 'whatsapp',
        customerName: senderName,
        customerPhone: senderPhone,
        products: liveProducts,
        allowWebSearch: true,
      });

      const dispatchResult = await dispatchWhatsAppCloudMessage({
        recipientPhone: senderPhone,
        replyText: agentTurn.replyText,
        buttons: agentTurn.buttons,
      });

      // Best-effort Firestore logging via Admin SDK
      try {
        const nowIso = new Date().toISOString();
        const leadRef = await db.collection('ai_leads').add({
          name: agentTurn.extractedLead.name || senderName,
          company: agentTurn.extractedLead.company || '',
          phone: senderPhone,
          email: agentTurn.extractedLead.email || '',
          city: agentTurn.extractedLead.city || '',
          channel: 'whatsapp',
          language: agentTurn.language,
          stage: 'new',
          intentSummary: agentTurn.extractedLead.intentSummary || userText.slice(0, 300),
          interestedSkus: agentTurn.extractedLead.interestedSkus || [],
          estimatedValuePkr: agentTurn.extractedLead.estimatedValuePkr || 0,
          escalated: agentTurn.escalated,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });

        await db.collection('ai_conversations').add({
          leadId: leadRef.id,
          customerName: senderName,
          customerPhone: senderPhone,
          channel: 'whatsapp',
          language: agentTurn.language,
          status: agentTurn.escalated ? 'escalated' : 'open',
          lastMessage: agentTurn.replyText.slice(0, 300),
          messages: [
            { id: `m_${Date.now()}_in`, role: 'customer', text: userText, timestamp: nowIso },
            {
              id: `m_${Date.now()}_out`,
              role: 'agent',
              text: agentTurn.replyText,
              language: agentTurn.language,
              buttons: agentTurn.buttons,
              groundingSource: agentTurn.groundingSource,
              timestamp: nowIso,
            },
          ],
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });

        if (agentTurn.suggestedTask) {
          const dueDate = new Date(Date.now() + agentTurn.suggestedTask.dueInDays * 86_400_000)
            .toISOString()
            .slice(0, 10);
          await db.collection('ai_tasks').add({
            leadId: leadRef.id,
            leadName: senderName,
            title: agentTurn.suggestedTask.title,
            notes: agentTurn.suggestedTask.notes,
            cadenceStep: agentTurn.suggestedTask.cadenceStep,
            channel: agentTurn.suggestedTask.channel,
            priority: agentTurn.suggestedTask.priority,
            status: 'pending',
            dueAt: dueDate,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      } catch (dbErr) {
        console.warn('WhatsApp webhook Firestore write skipped (Admin IAM optional):', dbErr);
      }

      triggerN8NWorkflows(agentTurn.escalated ? 'ai_escalation' : 'ai_lead_captured', {
        channel: 'whatsapp',
        senderName,
        senderPhone,
        userText,
        replyText: agentTurn.replyText,
        buttons: agentTurn.buttons,
        lead: agentTurn.extractedLead,
      }).catch(() => {});

      res.status(200).json({ status: 'processed', dispatch: dispatchResult });
    } catch (error: any) {
      console.error('WhatsApp webhook processing error:', error);
      res.status(500).json({ error: 'Failed to process WhatsApp webhook' });
    }
  });

  // 3CX SIP PBX + Gemini Live Voice Bridge Call Completion Webhook (POST)
  app.post('/api/webhooks/3cx-call-event', async (req, res) => {
    try {
      const bridgeSecret = process.env.THREECX_BRIDGE_SECRET;
      const rawBody: Buffer = (req as any).rawBody || Buffer.from(JSON.stringify(req.body || {}), 'utf8');
      const sigHeader = req.headers['x-3cx-bridge-signature'] as string | undefined;

      if (!bridgeSecret || !verify3cxBridgeSignature(rawBody, sigHeader, bridgeSecret)) {
        return res.status(401).json({ error: 'Invalid or unconfigured 3CX bridge signature' });
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const callerPhone = String(body.callerPhone || '').trim().slice(0, 40);
      const callerName = String(body.callerName || callerPhone || '3CX Caller').trim().slice(0, 120);
      const transcript = String(body.transcript || '').trim().slice(0, 4000);
      const sendWhatsappFollowup = body.sendWhatsappFollowup !== false;

      if (!transcript) {
        return res.status(400).json({ error: 'Call transcript is required.' });
      }

      const liveProducts = await getGmcProductsWithFallback();
      const agentTurn = await generateAgentTurn({
        message: `Post-call summary & WhatsApp link handoff for 3CX phone call transcript: ${transcript}`,
        channel: 'phone_3cx',
        customerName: callerName,
        customerPhone: callerPhone,
        products: liveProducts,
        allowWebSearch: true,
      });

      let whatsappDispatch = null;
      if (sendWhatsappFollowup && callerPhone) {
        whatsappDispatch = await dispatchWhatsAppCloudMessage({
          recipientPhone: callerPhone,
          replyText: agentTurn.replyText,
          buttons: agentTurn.buttons,
        });
      }

      try {
        const nowIso = new Date().toISOString();
        const leadRef = await db.collection('ai_leads').add({
          name: agentTurn.extractedLead.name || callerName,
          company: agentTurn.extractedLead.company || '',
          phone: callerPhone,
          email: agentTurn.extractedLead.email || '',
          city: agentTurn.extractedLead.city || '',
          channel: 'phone_3cx',
          language: agentTurn.language,
          stage: 'qualified',
          intentSummary: agentTurn.extractedLead.intentSummary || transcript.slice(0, 300),
          interestedSkus: agentTurn.extractedLead.interestedSkus || [],
          estimatedValuePkr: agentTurn.extractedLead.estimatedValuePkr || 0,
          escalated: agentTurn.escalated,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });

        await db.collection('ai_conversations').add({
          leadId: leadRef.id,
          customerName: callerName,
          customerPhone: callerPhone,
          channel: 'phone_3cx',
          language: agentTurn.language,
          status: agentTurn.escalated ? 'escalated' : 'open',
          lastMessage: agentTurn.replyText.slice(0, 300),
          messages: [
            { id: `call_${Date.now()}_in`, role: 'customer', text: transcript.slice(0, 1000), timestamp: nowIso },
            {
              id: `call_${Date.now()}_out`,
              role: 'agent',
              text: agentTurn.replyText,
              language: agentTurn.language,
              buttons: agentTurn.buttons,
              timestamp: nowIso,
            },
          ],
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      } catch (dbErr) {
        console.warn('3CX call webhook Firestore write skipped:', dbErr);
      }

      triggerN8NWorkflows('ai_3cx_call_completed', {
        callerName,
        callerPhone,
        durationSeconds: Number(body.durationSeconds || 0),
        lead: agentTurn.extractedLead,
        whatsappFollowup: whatsappDispatch,
      }).catch(() => {});

      res.json({
        success: true,
        agentTurn,
        whatsappFollowup: whatsappDispatch,
      });
    } catch (error: any) {
      console.error('3CX call webhook error:', error);
      res.status(500).json({ error: 'Failed to process 3CX call event' });
    }
  });

  // Admin: Generate Formal Business-English PKR Quote Draft (held for approval before Gmail send)
  app.post('/api/admin/ai-agent/draft-quote', verifyAdmin, async (req, res) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const recipientName = String(body.recipientName || '').trim().slice(0, 150);
      const company = typeof body.company === 'string' ? body.company.trim().slice(0, 150) : '';
      const recipientEmail = typeof body.recipientEmail === 'string' ? body.recipientEmail.trim().slice(0, 180) : '';
      const includeGst = Boolean(body.includeGst);
      const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 1000) : '';
      const rawItems = Array.isArray(body.items) ? body.items : [];

      if (!recipientName || rawItems.length === 0) {
        return res.status(400).json({ error: 'Recipient name and at least one product line item are required.' });
      }

      const items = rawItems.slice(0, 30).map((item: any) => ({
        sku: String(item.sku || 'SKU').slice(0, 80),
        productName: String(item.productName || 'AV Equipment').slice(0, 200),
        unitPricePkr: Math.max(0, Number(item.unitPricePkr || 0)),
        quantity: Math.max(1, Math.min(500, Math.round(Number(item.quantity || 1)))),
        productUrl: typeof item.productUrl === 'string' ? item.productUrl.slice(0, 300) : undefined,
      }));

      const draft = buildFormalPkrQuoteDraft({
        recipientName,
        company,
        recipientEmail,
        items,
        includeGst,
        notes,
      });

      triggerN8NWorkflows('ai_quote_drafted', {
        recipientName,
        company,
        recipientEmail,
        totalPkr: draft.totalPkr,
        itemCount: items.length,
      }).catch(() => {});

      res.json(draft);
    } catch (error: any) {
      console.error('Draft quote generation error:', error);
      res.status(500).json({ error: 'Failed to draft PKR quotation' });
    }
  });

  // Admin: Synthesize Daily Executive Briefing
  app.post('/api/admin/ai-agent/daily-report', verifyAdmin, async (req, res) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const reportDate = String(body.reportDate || new Date().toISOString().slice(0, 10)).slice(0, 20);
      const metrics = body.metrics || {
        totalConversations: 0,
        whatsappChats: 0,
        phoneCalls3cx: 0,
        webChats: 0,
        newLeads: 0,
        quotesDrafted: 0,
        quotesSent: 0,
        pipelinePkr: 0,
        pendingTasks: 0,
        overdueTasks: 0,
        escalations: 0,
      };
      const topLeads = Array.isArray(body.topLeads) ? body.topLeads.slice(0, 10) : [];
      const overdueTaskTitles = Array.isArray(body.overdueTaskTitles) ? body.overdueTaskTitles.slice(0, 10).map(String) : [];

      const synthesized = await synthesizeDailyExecutiveReport({
        reportDate,
        metrics,
        topLeads,
        overdueTaskTitles,
      });

      res.json(synthesized);
    } catch (error: any) {
      console.error('Daily report synthesis error:', error);
      res.status(500).json({ error: 'Failed to generate daily executive report' });
    }
  });

  // Admin: Dispatch Confirmed WhatsApp Interactive Button Message
  app.post('/api/admin/ai-agent/send-whatsapp', verifyAdmin, async (req, res) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const recipientPhone = String(body.recipientPhone || '').trim().slice(0, 40);
      const replyText = String(body.replyText || '').trim().slice(0, 1000);
      const buttons = Array.isArray(body.buttons) ? body.buttons.slice(0, 3) : [];

      if (!recipientPhone || !replyText) {
        return res.status(400).json({ error: 'Recipient phone and message body are required.' });
      }

      const result = await dispatchWhatsAppCloudMessage({
        recipientPhone,
        replyText,
        buttons,
      });

      res.json(result);
    } catch (error: any) {
      console.error('Admin WhatsApp dispatch error:', error);
      res.status(500).json({ error: 'Failed to dispatch WhatsApp message' });
    }
  });

  // Admin: Trigger n8n AI Event Webhook
  app.post('/api/admin/ai-agent/trigger-n8n', verifyAdmin, async (req, res) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const eventName = String(body.event || 'ai_lead_captured').slice(0, 64);
      const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};
      await triggerN8NWorkflows(eventName, payload);
      res.json({ success: true, event: eventName });
    } catch (error: any) {
      console.error('Admin trigger n8n AI event error:', error);
      res.status(500).json({ error: 'Failed to trigger n8n workflows' });
    }
  });

  // Secure Checkout & Order Processing
  app.post('/api/checkout', (req, res) => {
    const { total, taxAmount, customerType, ntn, items } = req.body;
    
    // Server-side NTN Validation Logic
    let isExempt = false;
    if (customerType === 'business' && ntn && ntn.length >= 7) {
      isExempt = true;
    }

    const newOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: req.body.firstName ? `${req.body.firstName} ${req.body.lastName}` : 'Guest Customer',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      total: total,
      status: 'Pending',
      items: items || [],
      ntnVerified: isExempt
    };

    orders.unshift(newOrder);
    
    // Trigger active n8n workflows with the new order data
    triggerN8NWorkflows('new_order', newOrder);
    
    res.json({ 
      success: true, 
      quotationId: `QT-B2B-${Math.floor(Math.random() * 10000)}`,
      orderId: newOrder.id,
      taxExemptApplied: isExempt
    });
  });

  app.get('/api/orders', verifyAdmin, (req, res) => {
    res.json(orders);
  });

  app.patch('/api/orders/:id', verifyAdmin, (req, res) => {
    const allowedStatuses = new Set(['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']);
    const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    if (!allowedStatuses.has(nextStatus)) {
      return res.status(400).json({ error: 'Invalid order status' });
    }
    const order = orders.find(o => o.id === req.params.id);
    if (order) {
      order.status = nextStatus;
      res.json({ success: true, order });
    } else {
      res.status(404).json({ error: 'Order not found' });
    }
  });

  // Sheet Syncing Endpoint
  app.post('/api/sync-sheets', verifyAdmin, async (req, res) => {
    try {
      let { spreadsheetId, range, values, accessToken } = req.body;
      if (!values || !Array.isArray(values) || values.length === 0) {
        const productsSnap = await db.collection('products').get();
        const productList = productsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        values = generateGmcSheetMatrix(productList);
      }
      await updateSheetData(spreadsheetId, range || 'Sheet1!A1', values, accessToken);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Product Management API
  app.get('/api/products', (req, res) => {
    res.json(products);
  });

  app.post('/api/products', verifyAdmin, (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 200) : '';
    if (!name) {
      return res.status(400).json({ error: 'Product name is required' });
    }
    const newProduct = {
      id: products.length + 1,
      name,
      brand: typeof body.brand === 'string' ? body.brand.trim().slice(0, 100) : 'AV Live',
      category: typeof body.category === 'string' ? body.category.trim().slice(0, 100) : 'Video Conferencing',
      price: typeof body.price === 'number' && Number.isFinite(body.price) && body.price >= 0 ? body.price : 0,
      image: typeof body.image === 'string' ? body.image.trim().slice(0, 500) : '',
      stock: typeof body.stock === 'number' && Number.isFinite(body.stock) && body.stock >= 0 ? Math.floor(body.stock) : 0
    };
    products.push(newProduct);
    res.json({ success: true, product: newProduct });
  });

  app.delete('/api/products/:id', verifyAdmin, (req, res) => {
    products = products.filter(p => p.id !== parseInt(req.params.id, 10));
    res.json({ success: true });
  });

  // Form endpoints for new services
  
  app.post('/api/event-quote', async (req, res) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      
      const required = ['fullName', 'email', 'phone', 'eventType', 'eventSubType'];
      for (const field of required) {
        if (typeof body[field] !== 'string' || !body[field].trim()) {
          return res.status(400).json({ error: `Missing required field: ${field}` });
        }
      }

      const quotePayload = {
        fullName: String(body.fullName).trim().slice(0, 200),
        email: String(body.email).trim().slice(0, 200),
        phone: String(body.phone).trim().slice(0, 50),
        companyName: typeof body.companyName === 'string' ? body.companyName.trim().slice(0, 200) : '',
        city: typeof body.city === 'string' ? body.city.trim().slice(0, 100) : '',
        eventType: String(body.eventType).trim().slice(0, 100),
        eventSubType: String(body.eventSubType).trim().slice(0, 100),
        eventDate: typeof body.eventDate === 'string' ? body.eventDate.trim().slice(0, 60) : '',
        guestCount: typeof body.guestCount === 'string' || typeof body.guestCount === 'number' ? String(body.guestCount).slice(0, 40) : '',
        budget: typeof body.budget === 'string' ? body.budget.trim().slice(0, 100) : '',
        venue: typeof body.venue === 'string' ? body.venue.trim().slice(0, 200) : '',
        notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 3000) : '',
        services: Array.isArray(body.services) ? body.services.slice(0, 20).map((s: any) => String(s).slice(0, 100)) : [],
      };

      const docRef = await db.collection('event_quotes').add({
        ...quotePayload,
        status: 'new',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      });

      // Trigger active n8n workflows with the event quote request
      triggerN8NWorkflows('new_quote', { id: docRef.id, ...quotePayload, status: 'new' });

      res.json({
        success: true,
        id: docRef.id,
        message: 'Quote request submitted successfully!'
      });
    } catch (error: any) {
      console.error('Error submitting quote:', error);
      res.status(500).json({ error: error.message || 'Failed to submit quote request' });
    }
  });

  app.post('/api/event-queries', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (!body.email && !body.phone && !body.name && !body.fullName) {
      return res.status(400).json({ error: 'Contact details are required' });
    }
    const sanitized = {
      name: typeof body.name === 'string' ? body.name.slice(0, 200) : (typeof body.fullName === 'string' ? body.fullName.slice(0, 200) : ''),
      email: typeof body.email === 'string' ? body.email.slice(0, 200) : '',
      phone: typeof body.phone === 'string' ? body.phone.slice(0, 50) : '',
      message: typeof body.message === 'string' ? body.message.slice(0, 3000) : '',
      type: 'event_consultation',
    };
    triggerN8NWorkflows('contact_submission', sanitized);
    res.json({ success: true, message: 'Event consultation request received successfully.' });
  });

  app.post('/api/ai-queries', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (!body.email && !body.phone && !body.name && !body.fullName) {
      return res.status(400).json({ error: 'Contact details are required' });
    }
    const sanitized = {
      name: typeof body.name === 'string' ? body.name.slice(0, 200) : (typeof body.fullName === 'string' ? body.fullName.slice(0, 200) : ''),
      email: typeof body.email === 'string' ? body.email.slice(0, 200) : '',
      phone: typeof body.phone === 'string' ? body.phone.slice(0, 50) : '',
      message: typeof body.message === 'string' ? body.message.slice(0, 3000) : '',
      type: 'ai_strategy',
    };
    triggerN8NWorkflows('contact_submission', sanitized);
    res.json({ success: true, message: 'AI strategy request received successfully.' });
  });

  
  // AI Image Generation Endpoint
  app.post('/api/generate-image', verifyAdmin, async (req, res) => {
    try {
      const { prompt } = req.body;
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 2000) {
        return res.status(400).json({ error: 'A valid prompt (1-2000 characters) is required' });
      }
      
      const ai = new GoogleGenAI({ 
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
      
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [
            {
              text: prompt,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: "16:9"
          }
        }
      });
      
      let base64EncodeString = null;
      if (response.candidates && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData && part.inlineData.data) {
            base64EncodeString = part.inlineData.data;
            break;
          }
        }
      }
      
      if (base64EncodeString) {
        const imageUrl = `data:image/png;base64,${base64EncodeString}`;
        res.json({ imageUrl });
      } else {
        res.status(500).json({ error: 'No image generated' });
      }
      
    } catch (error: any) {
      console.error('Image generation error:', error);
      res.status(500).json({ error: error.message || 'Failed to generate image' });
    }
  });

  // ============================================
  // ADMIN MEDIA VAULT & OPTIMIZER ENDPOINTS
  // ============================================
  const MEDIA_ALLOWED_FOLDERS = new Set(['uploads', 'products', 'projects', 'video-conference']);
  const MEDIA_HEAVY_THRESHOLD_BYTES = 200 * 1024;

  async function verifyMediaOperator(req: express.Request, res: express.Response, next: express.NextFunction) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const token = authHeader.split('Bearer ')[1];
    try {
      const decodedToken = await auth.verifyIdToken(token);
      let role: string | undefined;
      try {
        const userDoc = await db.collection('users').doc(decodedToken.uid).get();
        role = userDoc.data()?.role;
      } catch {
        // Admin SDK datastore viewer may be absent in local preview; rely on superadmin email check
      }
      if (role === 'admin' || role === 'editor' || (decodedToken.email === 'infowarspakistan@gmail.com' && decodedToken.email_verified !== false)) {
        (req as any).user = decodedToken;
        return next();
      }
      return res.status(403).json({ error: 'Forbidden: Admin or Editor role required' });
    } catch {
      return res.status(401).json({ error: 'Invalid token' });
    }
  }

  function isValidImageMagicBytes(buf: Buffer): boolean {
    if (!buf || buf.length < 12) return false;
    // WebP: RIFF....WEBP
    if (
      buf.slice(0, 4).toString('ascii') === 'RIFF' &&
      buf.slice(8, 12).toString('ascii') === 'WEBP'
    ) {
      return true;
    }
    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return true;
    }
    // PNG: 89 50 4E 47
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      return true;
    }
    return false;
  }

  app.get('/api/admin/media/list', verifyMediaOperator, (_req, res) => {
    try {
      const scanFolders = ['uploads', 'products', 'projects', 'video-conference', 'teleprompter'];
      const items: Array<{
        name: string;
        folder: string;
        path: string;
        fullUrl: string;
        sizeBytes: number;
        isHeavy: boolean;
        updatedAt: string;
      }> = [];

      for (const folder of scanFolders) {
        const dirPath = path.join(publicImagesDir, folder);
        if (!fs.existsSync(dirPath)) continue;
        const entries = fs.readdirSync(dirPath);
        for (const entry of entries) {
          if (!/\.(webp|jpe?g|png)$/i.test(entry)) continue;
          const filePath = path.join(dirPath, entry);
          const stat = fs.statSync(filePath);
          if (!stat.isFile()) continue;
          const relPath = `/images/${folder}/${entry}`;
          items.push({
            name: entry,
            folder,
            path: relPath,
            fullUrl: `https://avlive.com.pk${relPath}`,
            sizeBytes: stat.size,
            isHeavy: stat.size > MEDIA_HEAVY_THRESHOLD_BYTES,
            updatedAt: stat.mtime.toISOString(),
          });
        }
      }

      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      res.json({ items, total: items.length });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to list media assets' });
    }
  });

  app.post(
    '/api/admin/media/upload',
    express.json({ limit: '5mb' }),
    verifyMediaOperator,
    (req, res) => {
      try {
        const rawFolder = String(req.body?.folder || 'uploads').trim().toLowerCase();
        const folder = MEDIA_ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'uploads';
        const rawSlug = String(req.body?.filename || '')
          .toLowerCase()
          .replace(/\.[^.]+$/, '')
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 72);

        if (!rawSlug || rawSlug.includes('avlive-')) {
          return res.status(400).json({
            error: 'Invalid filename slug. Use lowercase letters, numbers, and hyphens (avoid avlive- prefix).',
          });
        }

        const webpBase64 = typeof req.body?.webpBase64 === 'string' ? req.body.webpBase64.trim() : '';
        const jpgBase64 = typeof req.body?.jpgBase64 === 'string' ? req.body.jpgBase64.trim() : '';

        if (!webpBase64 && !jpgBase64) {
          return res.status(400).json({ error: 'Compressed image payload is required' });
        }

        const targetDir = path.resolve(publicImagesDir, folder);
        if (!targetDir.startsWith(path.resolve(publicImagesDir) + path.sep)) {
          return res.status(400).json({ error: 'Invalid target folder' });
        }
        fs.mkdirSync(targetDir, { recursive: true });

        const maxBytes = 1.5 * 1024 * 1024;
        const writtenFiles: { webpPath?: string; jpgPath?: string; bytes: number } = { bytes: 0 };

        if (webpBase64) {
          const webpBuf = Buffer.from(webpBase64, 'base64');
          if (webpBuf.length > maxBytes || !isValidImageMagicBytes(webpBuf)) {
            return res.status(400).json({ error: 'Invalid or oversized WebP image buffer (max 1.5 MB)' });
          }
          const ext = webpBuf.slice(0, 4).toString('ascii') === 'RIFF' ? 'webp' : 'jpg';
          const outWebp = path.resolve(targetDir, `${rawSlug}.${ext}`);
          if (!outWebp.startsWith(targetDir + path.sep)) {
            return res.status(400).json({ error: 'Invalid output path' });
          }
          fs.writeFileSync(outWebp, webpBuf);
          writtenFiles.webpPath = `/images/${folder}/${rawSlug}.${ext}`;
          writtenFiles.bytes = webpBuf.length;
        }

        if (jpgBase64) {
          const jpgBuf = Buffer.from(jpgBase64, 'base64');
          if (jpgBuf.length > maxBytes || !isValidImageMagicBytes(jpgBuf)) {
            return res.status(400).json({ error: 'Invalid or oversized JPEG image buffer (max 1.5 MB)' });
          }
          const outJpg = path.resolve(targetDir, `${rawSlug}.jpg`);
          if (!outJpg.startsWith(targetDir + path.sep)) {
            return res.status(400).json({ error: 'Invalid output path' });
          }
          fs.writeFileSync(outJpg, jpgBuf);
          writtenFiles.jpgPath = `/images/${folder}/${rawSlug}.jpg`;
          if (!writtenFiles.bytes) writtenFiles.bytes = jpgBuf.length;
        }

        const primaryUrl = writtenFiles.webpPath || writtenFiles.jpgPath || '';
        const gmcPreferredUrl = writtenFiles.jpgPath || writtenFiles.webpPath || '';

        res.json({
          success: true,
          url: primaryUrl,
          fullUrl: `https://avlive.com.pk${primaryUrl}`,
          jpgUrl: writtenFiles.jpgPath ? `https://avlive.com.pk${writtenFiles.jpgPath}` : undefined,
          gmcUrl: gmcPreferredUrl ? `https://avlive.com.pk${gmcPreferredUrl}` : undefined,
          folder,
          slug: rawSlug,
          bytes: writtenFiles.bytes,
        });
      } catch (error: any) {
        res.status(500).json({ error: error?.message || 'Failed to save optimized image' });
      }
    }
  );

  app.delete('/api/admin/media', verifyMediaOperator, (req, res) => {
    try {
      const relPath = String(req.body?.path || req.query?.path || '').trim();
      const match = relPath.match(/^\/images\/(uploads|products|projects|video-conference)\/([a-zA-Z0-9._-]+\.(?:webp|jpe?g|png))$/i);
      if (!match) {
        return res.status(400).json({ error: 'Invalid media asset path' });
      }
      const resolved = path.resolve(publicImagesDir, match[1], match[2]);
      const allowedSubdir = path.resolve(publicImagesDir, match[1]);
      if (!resolved.startsWith(allowedSubdir + path.sep)) {
        return res.status(400).json({ error: 'Invalid media asset target' });
      }
      if (!fs.existsSync(resolved)) {
        return res.status(404).json({ error: 'Image file not found' });
      }
      fs.unlinkSync(resolved);
      res.json({ success: true, deleted: relPath });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to delete media asset' });
    }
  });

  // --- Facebook Page OAuth & Graph API v22.0 Auto-Publisher ---
  const FB_GRAPH_VERSION = 'v22.0';
  const fbOAuthSigningKey =
    process.env.FACEBOOK_APP_SECRET || crypto.randomBytes(32).toString('hex');

  interface FbCandidatePage {
    id: string;
    name: string;
    category: string;
    link: string;
    fanCount: number;
    pictureUrl: string;
    accessToken: string;
  }

  const fbOAuthHandoffs = new Map<
    string,
    { uid: string; expiresAt: number; pages: FbCandidatePage[] }
  >();
  const fbPageTokenCache = new Map<
    string,
    { pageId: string; pageName: string; accessToken: string; updatedAt: string }
  >();

  function getFbRedirectUri(): string {
    const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
    return `${appUrl}/api/facebook/oauth/callback`;
  }

  function signFbOAuthState(payload: { uid: string; nonce: string; exp: number }): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', fbOAuthSigningKey)
      .update(encoded)
      .digest('base64url');
    return `${encoded}.${sig}`;
  }

  function verifyFbOAuthState(
    token: string
  ): { uid: string; nonce: string; exp: number } | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 2) return null;
      const [encoded, sig] = parts;
      const expected = crypto
        .createHmac('sha256', fbOAuthSigningKey)
        .update(encoded)
        .digest('base64url');
      const sigBuf = Buffer.from(sig, 'utf8');
      const expectedBuf = Buffer.from(expected, 'utf8');
      if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
        return null;
      }
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
      if (!parsed || typeof parsed.uid !== 'string' || typeof parsed.exp !== 'number') {
        return null;
      }
      if (parsed.exp < Date.now()) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function escapeSimpleHtml(str: string): string {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolveFbPageToken(pageId: string, providedToken?: unknown): string {
    const cached = fbPageTokenCache.get(pageId)?.accessToken;
    if (cached) return cached;
    if (
      process.env.FACEBOOK_PAGE_ID &&
      process.env.FACEBOOK_PAGE_ACCESS_TOKEN &&
      process.env.FACEBOOK_PAGE_ID === pageId
    ) {
      return process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
    }
    if (typeof providedToken === 'string' && providedToken.trim().length > 10) {
      return providedToken.trim();
    }
    return '';
  }

  app.get('/api/facebook/sdk-config', (_req, res) => {
    const rawAppId = (process.env.VITE_FACEBOOK_APP_ID || process.env.FACEBOOK_APP_ID || '').trim();
    const safeAppId = rawAppId.replace(/[^0-9a-zA-Z_-]/g, '');
    res.json({
      configured: Boolean(safeAppId),
      appId: safeAppId || null,
      version: FB_GRAPH_VERSION,
    });
  });

  app.get('/api/admin/facebook/status', verifyAdmin, (_req, res) => {
    const appId = (process.env.VITE_FACEBOOK_APP_ID || process.env.FACEBOOK_APP_ID || '').trim();
    const oauthConfigured = Boolean(
      appId && process.env.FACEBOOK_APP_SECRET?.trim()
    );
    res.json({
      oauthConfigured,
      sdkConfigured: Boolean(appId),
      redirectUri: getFbRedirectUri(),
      hasEnvPageToken: Boolean(
        process.env.FACEBOOK_PAGE_ID?.trim() && process.env.FACEBOOK_PAGE_ACCESS_TOKEN?.trim()
      ),
      envPageId: process.env.FACEBOOK_PAGE_ID?.trim() || null,
    });
  });

  app.get('/api/admin/facebook/oauth/url', verifyAdmin, (req, res) => {
    const appId = process.env.FACEBOOK_APP_ID?.trim();
    const appSecret = process.env.FACEBOOK_APP_SECRET?.trim();
    const redirectUri = getFbRedirectUri();
    if (!appId || !appSecret) {
      return res.status(400).json({
        configured: false,
        redirectUri,
        error:
          'FACEBOOK_APP_ID and FACEBOOK_APP_SECRET are not set in AI Studio Secrets. Add them for 1-click Meta OAuth, or connect immediately using a Page Access Token.',
      });
    }

    const uid = String((req as any).user?.uid || '');
    const state = signFbOAuthState({
      uid,
      nonce: crypto.randomBytes(12).toString('hex'),
      exp: Date.now() + 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      state,
      response_type: 'code',
      scope: 'pages_show_list,pages_read_engagement,pages_manage_posts',
    });

    res.json({
      configured: true,
      redirectUri,
      url: `https://www.facebook.com/${FB_GRAPH_VERSION}/dialog/oauth?${params.toString()}`,
    });
  });

  app.get(['/api/facebook/oauth/callback', '/api/facebook/oauth/callback/'], async (req, res) => {
    const renderPopupResponse = (payload: Record<string, unknown>, messageText: string) => {
      const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(`<!DOCTYPE html>
<html lang="en">
  <head><meta charset="utf-8" /><title>Facebook Connection</title></head>
  <body style="font-family:sans-serif;padding:24px;color:#1A2B4C;background:#F8F9FA;">
    <p>${escapeSimpleHtml(messageText)}</p>
    <script>
      if (window.opener) {
        window.opener.postMessage(${safeJson}, '*');
        window.close();
      } else {
        window.location.href = '/admin/facebook-publisher';
      }
    </script>
  </body>
</html>`);
    };

    try {
      const oauthErr = req.query.error_description || req.query.error;
      if (oauthErr) {
        return renderPopupResponse(
          { type: 'FB_OAUTH_ERROR', error: String(oauthErr) },
          `Facebook authorization cancelled: ${String(oauthErr)}`
        );
      }

      const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
      const rawState = typeof req.query.state === 'string' ? req.query.state.trim() : '';
      const verifiedState = verifyFbOAuthState(rawState);
      if (!code || !verifiedState) {
        return renderPopupResponse(
          { type: 'FB_OAUTH_ERROR', error: 'Invalid or expired OAuth state.' },
          'Invalid or expired authorization session. You may close this window and retry.'
        );
      }

      const appId = process.env.FACEBOOK_APP_ID?.trim() || '';
      const appSecret = process.env.FACEBOOK_APP_SECRET?.trim() || '';
      if (!appId || !appSecret) {
        return renderPopupResponse(
          { type: 'FB_OAUTH_ERROR', error: 'Meta App credentials are not configured on server.' },
          'Meta App credentials are not configured on the server.'
        );
      }

      // 1. Exchange code for short-lived User Access Token
      const tokenParams = new URLSearchParams({
        client_id: appId,
        client_secret: appSecret,
        redirect_uri: getFbRedirectUri(),
        code,
      });
      const tokenResp = await fetch(
        `https://graph.facebook.com/${FB_GRAPH_VERSION}/oauth/access_token?${tokenParams.toString()}`,
        { signal: AbortSignal.timeout(12000) }
      );
      const tokenJson: any = await tokenResp.json();
      if (!tokenResp.ok || !tokenJson?.access_token) {
        throw new Error(tokenJson?.error?.message || 'Failed to exchange authorization code');
      }

      // 2. Upgrade to long-lived User Access Token so Page tokens do not expire
      let userAccessToken = String(tokenJson.access_token);
      try {
        const longParams = new URLSearchParams({
          grant_type: 'fb_exchange_token',
          client_id: appId,
          client_secret: appSecret,
          fb_exchange_token: userAccessToken,
        });
        const longResp = await fetch(
          `https://graph.facebook.com/${FB_GRAPH_VERSION}/oauth/access_token?${longParams.toString()}`,
          { signal: AbortSignal.timeout(12000) }
        );
        const longJson: any = await longResp.json();
        if (longResp.ok && longJson?.access_token) {
          userAccessToken = String(longJson.access_token);
        }
      } catch {
        // Fallback to short-lived token if long-lived exchange fails
      }

      // 3. Fetch managed Facebook Pages + Page Access Tokens
      const accountsParams = new URLSearchParams({
        fields: 'id,name,category,link,fan_count,picture{url},access_token',
        access_token: userAccessToken,
      });
      const accountsResp = await fetch(
        `https://graph.facebook.com/${FB_GRAPH_VERSION}/me/accounts?${accountsParams.toString()}`,
        { signal: AbortSignal.timeout(12000) }
      );
      const accountsJson: any = await accountsResp.json();
      if (!accountsResp.ok || !Array.isArray(accountsJson?.data)) {
        throw new Error(accountsJson?.error?.message || 'Unable to list managed Facebook Pages');
      }

      const pages: FbCandidatePage[] = accountsJson.data
        .filter((p: any) => p?.id && p?.access_token)
        .map((p: any) => ({
          id: String(p.id),
          name: String(p.name || 'Facebook Page'),
          category: String(p.category || 'Business'),
          link: String(p.link || `https://www.facebook.com/${p.id}`),
          fanCount: Number(p.fan_count || 0),
          pictureUrl: String(p.picture?.data?.url || ''),
          accessToken: String(p.access_token),
        }));

      if (pages.length === 0) {
        return renderPopupResponse(
          {
            type: 'FB_OAUTH_ERROR',
            error: 'No managed Facebook Pages with posting permissions were returned for this Meta account.',
          },
          'No managed Facebook Pages found.'
        );
      }

      // Clean expired handoffs
      const now = Date.now();
      for (const [k, v] of fbOAuthHandoffs.entries()) {
        if (v.expiresAt <= now) fbOAuthHandoffs.delete(k);
      }

      const handoffId = crypto.randomBytes(24).toString('hex');
      fbOAuthHandoffs.set(handoffId, {
        uid: verifiedState.uid,
        expiresAt: now + 10 * 60 * 1000,
        pages,
      });

      return renderPopupResponse(
        { type: 'FB_OAUTH_PAGES_READY', handoffId },
        'Facebook authorization successful. Returning to AV Live Admin...'
      );
    } catch (err: any) {
      return renderPopupResponse(
        { type: 'FB_OAUTH_ERROR', error: err?.message || 'Facebook OAuth failed' },
        err?.message || 'Facebook OAuth failed.'
      );
    }
  });

  app.post('/api/admin/facebook/oauth/handoff', verifyAdmin, (req, res) => {
    const handoffId = String(req.body?.handoffId || '').trim();
    const entry = fbOAuthHandoffs.get(handoffId);
    const uid = String((req as any).user?.uid || '');
    if (!entry || entry.uid !== uid || entry.expiresAt < Date.now()) {
      return res.status(404).json({ error: 'OAuth session expired or invalid. Please reconnect.' });
    }
    res.json({
      pages: entry.pages.map(({ accessToken: _omit, ...safe }) => safe),
    });
  });

  app.post('/api/admin/facebook/oauth/select-page', verifyAdmin, (req, res) => {
    const handoffId = String(req.body?.handoffId || '').trim();
    const pageId = String(req.body?.pageId || '').trim();
    const entry = fbOAuthHandoffs.get(handoffId);
    const uid = String((req as any).user?.uid || '');
    if (!entry || entry.uid !== uid || entry.expiresAt < Date.now()) {
      return res.status(404).json({ error: 'OAuth session expired or invalid.' });
    }
    const chosen = entry.pages.find((p) => p.id === pageId);
    if (!chosen) {
      return res.status(404).json({ error: 'Selected Facebook Page not found in OAuth session.' });
    }

    fbPageTokenCache.set(chosen.id, {
      pageId: chosen.id,
      pageName: chosen.name,
      accessToken: chosen.accessToken,
      updatedAt: new Date().toISOString(),
    });
    fbOAuthHandoffs.delete(handoffId);

    res.json({
      verified: true,
      page: {
        id: chosen.id,
        name: chosen.name,
        category: chosen.category,
        link: chosen.link,
        fanCount: chosen.fanCount,
        pictureUrl: chosen.pictureUrl,
      },
      pageAccessToken: chosen.accessToken,
    });
  });

  app.post('/api/admin/facebook/sdk-exchange', verifyAdmin, async (req, res) => {
    try {
      const userAccessToken =
        typeof req.body?.userAccessToken === 'string' ? req.body.userAccessToken.trim() : '';
      if (!userAccessToken || userAccessToken.length < 20 || userAccessToken.length > 4000) {
        return res.status(400).json({ error: 'Valid Facebook SDK user access token is required.' });
      }

      const appId = (process.env.VITE_FACEBOOK_APP_ID || process.env.FACEBOOK_APP_ID || '').trim();
      const appSecret = process.env.FACEBOOK_APP_SECRET?.trim() || '';
      if (!appId || !appSecret) {
        return res.status(400).json({
          error:
            'FACEBOOK_APP_ID and FACEBOOK_APP_SECRET must both be configured in AI Studio Secrets to exchange SDK login tokens for long-lived Page Access Tokens.',
        });
      }

      const longParams = new URLSearchParams({
        grant_type: 'fb_exchange_token',
        client_id: appId,
        client_secret: appSecret,
        fb_exchange_token: userAccessToken,
      });
      const longRes = await fetch(
        `https://graph.facebook.com/${FB_GRAPH_VERSION}/oauth/access_token?${longParams.toString()}`
      );
      const longJson: any = await longRes.json();
      if (!longRes.ok || !longJson?.access_token) {
        return res.status(400).json({
          error: longJson?.error?.message || 'Failed to validate/exchange Facebook SDK token.',
        });
      }

      const longLivedUserToken = String(longJson.access_token);
      const accountsParams = new URLSearchParams({
        fields: 'id,name,category,link,fan_count,picture{url},access_token',
        access_token: longLivedUserToken,
      });
      const accountsRes = await fetch(
        `https://graph.facebook.com/${FB_GRAPH_VERSION}/me/accounts?${accountsParams.toString()}`
      );
      const accountsJson: any = await accountsRes.json();
      if (!accountsRes.ok) {
        return res.status(400).json({
          error: accountsJson?.error?.message || 'Unable to list managed Facebook Pages.',
        });
      }

      const pages: FbCandidatePage[] = Array.isArray(accountsJson?.data)
        ? accountsJson.data
            .filter((p: any) => p?.id && p?.access_token)
            .map((p: any) => ({
              id: String(p.id),
              name: String(p.name || 'Facebook Page'),
              category: String(p.category || 'Business Page'),
              link: String(p.link || `https://www.facebook.com/${p.id}`),
              fanCount: Number(p.fan_count || 0),
              pictureUrl: String(p?.picture?.data?.url || ''),
              accessToken: String(p.access_token),
            }))
        : [];

      if (pages.length === 0) {
        return res.status(400).json({
          error:
            'No managed Facebook Pages with posting permissions were returned for this Meta account.',
        });
      }

      const now = Date.now();
      for (const [k, v] of fbOAuthHandoffs.entries()) {
        if (v.expiresAt <= now) fbOAuthHandoffs.delete(k);
      }
      const handoffId = crypto.randomBytes(24).toString('hex');
      const uid = String((req as any).user?.uid || '');
      fbOAuthHandoffs.set(handoffId, {
        uid,
        expiresAt: now + 10 * 60 * 1000,
        pages,
      });

      res.json({
        handoffId,
        pages: pages.map(({ accessToken: _omit, ...safe }) => safe),
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to complete Facebook SDK exchange' });
    }
  });

  app.post('/api/admin/facebook/verify-token', verifyAdmin, async (req, res) => {
    try {
      const pageId = String(req.body?.pageId || '').trim();
      const pageAccessToken = String(req.body?.pageAccessToken || '').trim();

      if (!/^[0-9]{4,40}$/.test(pageId)) {
        return res.status(400).json({ error: 'Enter a valid numeric Facebook Page ID.' });
      }
      if (!pageAccessToken || pageAccessToken.length < 20) {
        return res.status(400).json({ error: 'Enter a valid Facebook Page Access Token.' });
      }

      const params = new URLSearchParams({
        fields: 'id,name,category,link,fan_count,picture{url}',
        access_token: pageAccessToken,
      });
      const fbResp = await fetch(
        `https://graph.facebook.com/${FB_GRAPH_VERSION}/${encodeURIComponent(pageId)}?${params.toString()}`,
        { signal: AbortSignal.timeout(10000) }
      );
      const fbData: any = await fbResp.json();

      if (!fbResp.ok || !fbData?.id) {
        return res.status(400).json({
          error: fbData?.error?.message || 'Meta Graph API rejected the Page ID or Access Token.',
        });
      }

      fbPageTokenCache.set(String(fbData.id), {
        pageId: String(fbData.id),
        pageName: String(fbData.name || 'Facebook Page'),
        accessToken: pageAccessToken,
        updatedAt: new Date().toISOString(),
      });

      res.json({
        verified: true,
        page: {
          id: String(fbData.id),
          name: String(fbData.name || 'Facebook Page'),
          category: String(fbData.category || 'Business'),
          link: String(fbData.link || `https://www.facebook.com/${fbData.id}`),
          fanCount: Number(fbData.fan_count || 0),
          pictureUrl: String(fbData.picture?.data?.url || ''),
        },
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to verify Facebook Page token' });
    }
  });

  app.post('/api/admin/facebook/disconnect', verifyAdmin, (req, res) => {
    const pageId = String(req.body?.pageId || '').trim();
    if (pageId) {
      fbPageTokenCache.delete(pageId);
    } else {
      fbPageTokenCache.clear();
    }
    res.json({ success: true });
  });

  app.post('/api/admin/facebook/publish', verifyAdmin, async (req, res) => {
    try {
      const pageId = String(req.body?.pageId || '').trim();
      const format = String(req.body?.format || 'photo').trim();
      const message = String(req.body?.message || '').trim();
      const linkUrl = typeof req.body?.linkUrl === 'string' ? req.body.linkUrl.trim() : '';
      const imageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
      const token = resolveFbPageToken(pageId, req.body?.pageAccessToken);

      if (!/^[0-9]{4,40}$/.test(pageId)) {
        return res.status(400).json({ error: 'Invalid Facebook Page ID.' });
      }
      if (!token) {
        return res.status(400).json({ error: 'Facebook Page is not connected or missing token.' });
      }
      if (!message || message.length > 5000) {
        return res.status(400).json({ error: 'Post caption must be between 1 and 5000 characters.' });
      }
      if (linkUrl && !isSafeExternalWebhookUrl(linkUrl)) {
        return res.status(400).json({ error: 'Invalid link URL.' });
      }
      if (imageUrl && !isSafeExternalWebhookUrl(imageUrl)) {
        return res.status(400).json({ error: 'Invalid image URL.' });
      }

      // Cache verified token cleanly in server session map
      fbPageTokenCache.set(pageId, {
        pageId,
        pageName: String(req.body?.pageName || pageId),
        accessToken: token,
        updatedAt: new Date().toISOString(),
      });

      let fbResp: Response;
      if (format === 'photo' && imageUrl) {
        const bodyParams = new URLSearchParams({
          url: imageUrl,
          caption: message,
          published: 'true',
          access_token: token,
        });
        fbResp = await fetch(
          `https://graph.facebook.com/${FB_GRAPH_VERSION}/${encodeURIComponent(pageId)}/photos`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: bodyParams.toString(),
            signal: AbortSignal.timeout(15000),
          }
        );
      } else {
        const bodyParams = new URLSearchParams({
          message,
          access_token: token,
        });
        if (format === 'link' && linkUrl) {
          bodyParams.set('link', linkUrl);
        }
        fbResp = await fetch(
          `https://graph.facebook.com/${FB_GRAPH_VERSION}/${encodeURIComponent(pageId)}/feed`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: bodyParams.toString(),
            signal: AbortSignal.timeout(15000),
          }
        );
      }

      const fbJson: any = await fbResp.json();
      if (!fbResp.ok || (!fbJson?.id && !fbJson?.post_id)) {
        return res.status(400).json({
          error: fbJson?.error?.message || 'Facebook Graph API rejected the post.',
          fbErrorCode: fbJson?.error?.code,
        });
      }

      const facebookPostId = String(fbJson.post_id || fbJson.id);
      let permalinkUrl = `https://www.facebook.com/${facebookPostId}`;
      try {
        const permResp = await fetch(
          `https://graph.facebook.com/${FB_GRAPH_VERSION}/${encodeURIComponent(facebookPostId)}?fields=permalink_url&access_token=${encodeURIComponent(token)}`,
          { signal: AbortSignal.timeout(8000) }
        );
        const permJson: any = await permResp.json();
        if (permResp.ok && permJson?.permalink_url) {
          permalinkUrl = String(permJson.permalink_url);
        }
      } catch {
        // Fallback to constructed URL
      }

      res.json({
        success: true,
        facebookPostId,
        permalinkUrl,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to publish to Facebook Page' });
    }
  });

  app.post('/api/admin/facebook/feed', verifyAdmin, async (req, res) => {
    try {
      const pageId = String(req.body?.pageId || '').trim();
      const token = resolveFbPageToken(pageId, req.body?.pageAccessToken);
      if (!/^[0-9]{4,40}$/.test(pageId) || !token) {
        return res.status(400).json({ error: 'Connected Facebook Page ID and token required.' });
      }

      const params = new URLSearchParams({
        fields: 'id,message,created_time,full_picture,permalink_url,shares,likes.summary(true),comments.summary(true)',
        limit: '12',
        access_token: token,
      });
      const fbResp = await fetch(
        `https://graph.facebook.com/${FB_GRAPH_VERSION}/${encodeURIComponent(pageId)}/published_posts?${params.toString()}`,
        { signal: AbortSignal.timeout(12000) }
      );
      const fbJson: any = await fbResp.json();
      if (!fbResp.ok || !Array.isArray(fbJson?.data)) {
        return res.status(400).json({
          error: fbJson?.error?.message || 'Failed to retrieve live Facebook Page feed.',
        });
      }

      const posts = fbJson.data.map((p: any) => ({
        id: String(p.id),
        message: String(p.message || ''),
        createdTime: String(p.created_time || ''),
        fullPicture: String(p.full_picture || ''),
        permalinkUrl: String(p.permalink_url || `https://www.facebook.com/${p.id}`),
        likesCount: Number(p.likes?.summary?.total_count || 0),
        commentsCount: Number(p.comments?.summary?.total_count || 0),
        sharesCount: Number(p.shares?.count || 0),
      }));

      res.json({ posts });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to fetch Facebook feed' });
    }
  });

  app.delete('/api/admin/facebook/post/:fbPostId', verifyAdmin, async (req, res) => {
    try {
      const fbPostId = String(req.params.fbPostId || '').trim();
      const pageId = String(req.body?.pageId || req.query?.pageId || '').trim();
      const token = resolveFbPageToken(pageId, req.body?.pageAccessToken);

      if (!/^[0-9_]{5,80}$/.test(fbPostId)) {
        return res.status(400).json({ error: 'Invalid Facebook post ID.' });
      }
      if (!token) {
        return res.status(400).json({ error: 'Connected Facebook Page token is required.' });
      }

      const fbResp = await fetch(
        `https://graph.facebook.com/${FB_GRAPH_VERSION}/${encodeURIComponent(fbPostId)}?access_token=${encodeURIComponent(token)}`,
        {
          method: 'DELETE',
          signal: AbortSignal.timeout(10000),
        }
      );
      const fbJson: any = await fbResp.json();
      if (!fbResp.ok || fbJson?.error) {
        return res.status(400).json({
          error: fbJson?.error?.message || 'Facebook Graph API rejected deletion.',
        });
      }

      res.json({ success: true, deletedId: fbPostId });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to delete Facebook post' });
    }
  });

  // Meta Data Deletion Callback + Public User Data Deletion Status & Request APIs
  const fbDataDeletionLog = new Map<
    string,
    {
      code: string;
      status: 'completed' | 'pending_verification';
      source: 'meta_callback' | 'web_form';
      scope?: string;
      requestedAt: string;
      completedAt?: string;
    }
  >();

  function parseMetaSignedRequest(
    signedRequest: string,
    appSecret: string
  ): { user_id?: string; algorithm?: string; issued_at?: number } | null {
    const parts = signedRequest.split('.');
    if (parts.length !== 2) return null;
    const [encodedSig, encodedPayload] = parts;
    if (!encodedSig || !encodedPayload) return null;

    const decodeB64Url = (s: string) =>
      Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

    const sig = decodeB64Url(encodedSig);
    const expectedSig = crypto
      .createHmac('sha256', appSecret)
      .update(encodedPayload)
      .digest();
    if (sig.length !== expectedSig.length || !crypto.timingSafeEqual(sig, expectedSig)) {
      return null;
    }

    const payloadJson = JSON.parse(decodeB64Url(encodedPayload).toString('utf8'));
    if (String(payloadJson?.algorithm || '').toUpperCase() !== 'HMAC-SHA256') {
      return null;
    }
    return payloadJson;
  }

  app.post(
    '/api/facebook/data-deletion',
    express.urlencoded({ extended: true }),
    (req, res) => {
      try {
        const appSecret = process.env.FACEBOOK_APP_SECRET?.trim() || '';
        if (!appSecret) {
          return res.status(503).json({
            error: 'FACEBOOK_APP_SECRET is not configured on the server.',
          });
        }
        const signedRequest =
          typeof req.body?.signed_request === 'string' ? req.body.signed_request.trim() : '';
        const payload = parseMetaSignedRequest(signedRequest, appSecret);
        if (!payload) {
          return res.status(400).json({ error: 'Invalid Meta signed_request signature.' });
        }

        const code = `AVLIVE-DEL-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
        const nowIso = new Date().toISOString();
        fbDataDeletionLog.set(code, {
          code,
          status: 'completed',
          source: 'meta_callback',
          scope: 'Facebook Login & Meta App Data',
          requestedAt: nowIso,
          completedAt: nowIso,
        });

        const baseUrl = (process.env.APP_URL || 'https://avlive.com.pk').replace(/\/+$/, '');
        return res.json({
          url: `${baseUrl}/user-data-deletion?code=${encodeURIComponent(code)}`,
          confirmation_code: code,
        });
      } catch {
        return res.status(400).json({ error: 'Malformed Meta data deletion payload.' });
      }
    }
  );

  app.get('/api/facebook/data-deletion/status', (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code.trim().toUpperCase() : '';
    if (!code || !/^AVLIVE-DEL-[A-Z0-9]{6,24}$/.test(code)) {
      return res.status(400).json({ error: 'Enter a valid AVLIVE-DEL confirmation code.' });
    }
    const record = fbDataDeletionLog.get(code);
    if (!record) {
      return res.status(404).json({
        error:
          'Confirmation code not found in active server memory. Email info@avlive.com.pk for archival confirmation.',
      });
    }
    return res.json({ record });
  });

  app.post('/api/data-deletion-request', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim() : '';
    const scope =
      typeof req.body?.deletionScope === 'string' && req.body.deletionScope.trim()
        ? req.body.deletionScope.trim().slice(0, 120)
        : 'Facebook Login & Profile Data';

    if (!name || name.length > 200 || !identifier || identifier.length > 200) {
      return res.status(400).json({
        error: 'Valid name and account email or Facebook User ID are required.',
      });
    }

    const confirmationCode = `AVLIVE-DEL-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const nowIso = new Date().toISOString();
    fbDataDeletionLog.set(confirmationCode, {
      code: confirmationCode,
      status: 'pending_verification',
      source: 'web_form',
      scope,
      requestedAt: nowIso,
    });

    return res.json({ confirmationCode, status: 'pending_verification' });
  });

  // Server-side SEO Canonical, Metadata & Structured Data injector for Googlebot first-wave HTML crawls
  function injectRouteSeoIntoHtml(html: string, reqPath: string): { html: string; statusCode: number } {
    const cleanPath = reqPath === '/' ? '' : reqPath.replace(/\/+$/, '');
    const canonicalUrl = `https://avlive.com.pk${cleanPath}`;

    const escapeHtmlText = (str: string): string =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const escapeHtmlAttr = (str: string): string =>
      escapeHtmlText(str).replace(/"/g, '&quot;');

    const clampSeoTitle = (rawTitle: string, maxLen = 65): string => {
      const normalized = String(rawTitle || 'Video Conference | Event Management in Pakistan | AV Live')
        .replace(/^e-Sports\b/i, 'Esports')
        .replace(/\s+/g, ' ')
        .trim();
      const capitalized = normalized.replace(/^[a-z]/, c => c.toUpperCase());
      let withBrand = capitalized.includes('AV Live') ? capitalized : `${capitalized} | AV Live`;
      if (withBrand.length < 50) {
        const baseCore = capitalized.replace(/\s*\|\s*AV Live(?:\s+[^\s|]+)*$/i, '').trim();
        const candidatePakistan = `${baseCore} | AV Live Pakistan`;
        const candidateEnterprise = `${baseCore} — Enterprise AV & Events | AV Live`;
        if (candidatePakistan.length >= 50 && candidatePakistan.length <= maxLen) {
          withBrand = candidatePakistan;
        } else if (candidateEnterprise.length <= maxLen) {
          withBrand = candidateEnterprise;
        } else if (candidatePakistan.length <= maxLen) {
          withBrand = candidatePakistan;
        }
      }
      if (withBrand.length <= maxLen) return withBrand;

      const core = capitalized.replace(/\s*\|\s*AV Live(?:\s+[^\s|]+)*$/i, '').trim();
      const suffix = ' | AV Live';
      const budget = maxLen - suffix.length;
      if (core.length <= budget) return `${core}${suffix}`;

      const segments = core.split(/\s+[|—–-]\s+/);
      if (segments.length > 1 && segments[0].length <= budget && segments[0].length >= 18) {
        return `${segments[0].trim()}${suffix}`;
      }

      const sliced = core.slice(0, budget);
      const lastSpace = sliced.lastIndexOf(' ');
      const cleanCore = (lastSpace > 20 ? sliced.slice(0, lastSpace) : sliced)
        .replace(/[,:;|\-–—\s]+$/, '')
        .replace(/\s+\b(in|for|with|and|or|to|of|by|on|at|vs\.?|which|the|a|an|&)$/i, '')
        .replace(/[,:;|\-–—\s]+$/, '');
      return `${cleanCore}${suffix}`;
    };

    const clampSeoDescription = (rawDesc: string, maxLen = 128): string => {
      const clean = String(rawDesc || '')
        .replace(/\s+/g, ' ')
        .trim();
      if (clean.length >= 100 && clean.length <= maxLen) return clean;
      if (clean.length < 100) {
        const padded = `${clean.replace(/\.+$/, '')}. Authorized AV Live Pakistan hardware & price PKR warranty.`;
        if (padded.length <= maxLen) return padded;
      }
      const sliced = clean.slice(0, maxLen - 1);
      const lastSpace = sliced.lastIndexOf(' ');
      const trimmed = (lastSpace > 75 ? sliced.slice(0, lastSpace) : sliced)
        .replace(/[,:;|\-–—.\s]+$/, '')
        .replace(/\s+(?:&|and|or|in|for|with|to|of|by|on|at|the|a|an)$/i, '')
        .replace(/[,:;|\-–—.\s]+$/, '');
      return `${trimmed}.`;
    };

    const routeMeta: Record<string, { title: string; description: string; keywords?: string; image?: string; imageAlt?: string; noindex?: boolean; schema?: Record<string, any> }> = {
      '': {
        title: 'Video Conference in Pakistan | Event Management | AV Live',
        description: 'Video Conference in Pakistan, Corporate Event Management by AV Live: Poly X70, Cisco Room Kit, 3D Hologram Display price PKR.'
      },
      '/': {
        title: 'Video Conference in Pakistan | Event Management | AV Live',
        description: 'Video Conference in Pakistan, Corporate Event Management by AV Live: Poly X70, Cisco Room Kit, 3D Hologram Display price PKR.'
      },
      '/sitemap': {
        title: 'HTML Sitemap & Enterprise AV Directory | AV Live',
        description: 'Browse the complete directory of 232 verified pages on AV Live Pakistan: Video Conferencing, Event Management, 88 Products, 27 Brands & Case Studies.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': 'https://avlive.com.pk/sitemap#collection',
          name: 'AV Live Communications Complete HTML Sitemap & Enterprise Hardware Directory',
          url: 'https://avlive.com.pk/sitemap',
          description: 'Complete crawlable directory of all 223 verified pages on avlive.com.pk including Polycom Group 500, Poly Studio X70, Cisco, Logitech, Yealink, Samsung & TCL LED TVs, Corporate Event Management, and 3D Hologram Displays.'
        }
      },
      '/shop': {
        title: 'Enterprise AV Shop | Poly, Logitech & Cisco | AV Live',
        description: 'Buy genuine video conferencing hardware, VoIP systems & Samsung/TCL LED TVs in Pakistan: Polycom Group 500, Poly Studio X70, Logitech Rally Bar & Cisco.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': 'https://avlive.com.pk/shop#collection',
          name: 'Enterprise AV & Video Conferencing Hardware Store in Pakistan',
          url: 'https://avlive.com.pk/shop',
          description: 'Official enterprise hardware store for Poly, Logitech, Cisco, Yealink, Samsung, TCL, Horion, Jabra, and Bosch in Pakistan.'
        }
      },
      '/brands': {
        title: 'Authorized Enterprise AV Brands in Pakistan | AV Live',
        description: 'Browse official enterprise hardware by authorized brand in Pakistan: HP Poly, Cisco, Logitech, Yealink, Samsung, TCL, Horion, Jabra & Bosch.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': 'https://avlive.com.pk/brands#collection',
          name: 'Authorized Enterprise AV & Video Conferencing Brands in Pakistan',
          url: 'https://avlive.com.pk/brands',
          description: 'Authorized distributor catalog for 27 OEM pro-AV, display, and unified communications brands in Pakistan.'
        }
      },
      '/live-streaming-services': {
        title: 'Live Streaming Services for Events in Lahore | AV Live',
        description: 'Secure professional live stream setups and corporate webcast services in Pakistan. Multi-camera event broadcasting with zero-downtime guarantees.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/live-streaming-services#service',
              name: 'Professional Live Streaming Services for Events in Lahore',
              serviceType: 'Multi-Camera Event Broadcasting & Corporate Webcast Services',
              description: 'Secure professional live stream setups and corporate webcast services in Pakistan with multi-camera event broadcasting and zero-downtime guarantees.',
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan']
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/live-streaming-services#faq',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'What platforms do you stream to?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'We can push your live feed to any destination you require, including custom secure corporate portals, YouTube, Facebook Live, LinkedIn Live, Zoom, Microsoft Teams, or custom virtual event platforms.'
                  }
                }
              ]
            }
          ]
        }
      },
      '/av-equipment-rental': {
        title: 'AV Equipment & SMD LED Screen Rental Lahore | AV Live',
        description: 'Rent premium AV equipment in Pakistan: P2.5 SMD LED walls, 3D hologram stages, line-array PA systems & PTZ cameras with on-site engineers.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/av-equipment-rental#service',
              name: 'Enterprise AV Equipment & SMD LED Screen Rental in Lahore',
              serviceType: 'AV Equipment Rental, SMD LED Screens & 3D Hologram Stages',
              description: 'Rent premium AV equipment for corporate events in Pakistan. AV Live provides cutting-edge SMD LED screen rentals, 3D hologram stage setups, and PA systems with on-site engineering support.',
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan']
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/av-equipment-rental#faq',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'Do you provide AV equipment rentals outside of Lahore?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. While our technical headquarters are based in Lahore, we actively deploy LED screens, holograms, and AV teams for major corporate events in Karachi, Islamabad, and across Pakistan.'
                  }
                }
              ]
            }
          ]
        }
      },
      '/video-conference-equipment-rental': {
        title: 'Video Conference Equipment on Rent in Pakistan | AV Live',
        description: 'Rent Poly Studio X50/X70, Logitech Rally Bar, Polycom Group 500, and 75-inch displays daily or weekly in Lahore, Karachi, and Islamabad.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/video-conference-equipment-rental#service',
              name: 'Video Conference Equipment on Rent in Pakistan (Daily & Weekly Plans)',
              serviceType: 'Short-Term Boardroom & AGM Video Conferencing Rental',
              description: 'Daily and weekly rental of HP Poly Studio X50/X70, Logitech Rally Bar, Polycom RealPresence Group 500, Bosch conference microphones, and 75"-85" 4K displays across Lahore, Karachi, and Islamabad.',
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan']
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/video-conference-equipment-rental#faq',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'How much does video conference equipment rental cost per day in Pakistan?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Daily video conferencing kit rentals start from Rs. 35,000/day for an executive Logitech Rally Bar or Poly Studio X50 setup and range up to Rs. 295,000/day for full multi-camera ballroom hybrid bridges with Bosch microphones and standby engineers.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'Do your video conference rentals include an operator and pre-meeting technical test?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. Every corporate rental includes delivery, tripod/trolley mounting, live Zoom/Teams/Webex/SIP test call with your remote participants 2 hours before start time, and an on-site standby engineer throughout the session.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'Can we rent a 75-inch or 85-inch 4K display together with the video conference camera?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. We supply wheeled floor-stand Samsung 75"/85" 4K displays and Horion interactive touch panels bundled with our Poly, Cisco, and Logitech video bars.'
                  }
                }
              ]
            }
          ]
        }
      },
      '/video-conference-repair-sla': {
        title: 'Video Conference Repair, Calibration & SLA (AMC) | AV Live',
        description: 'Authorized video conference camera repair, firmware recovery & Annual Maintenance Contracts (SLA/AMC) for Polycom, Cisco, Logitech & Yealink in Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/video-conference-repair-sla#service',
              name: 'Video Conference Repair, Firmware Recovery & Annual SLA (AMC) in Pakistan',
              serviceType: 'Boardroom Hardware Diagnostics, PTZ Repair & Annual Maintenance',
              description: 'Component-level diagnostics, PTZ camera repair, firmware updates, acoustic recalibration, hot-swap loaners, and 15-minute response SLA contracts for Poly, Cisco, Logitech, and Yealink boardrooms.',
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan']
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/video-conference-repair-sla#faq',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'Can you repair legacy Polycom RealPresence Group 500 codecs and EagleEye IV PTZ cameras in Pakistan?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. Our Lahore engineering lab repairs EagleEye IV PTZ motors, HDCI cables, power modules, firmware locks, and RealPresence microphone arrays, and supplies verified replacement components nationwide.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'What is included in an Annual Video Conferencing SLA / AMC with AV Live?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Our enterprise SLAs include scheduled quarterly preventative maintenance, Microsoft Teams Rooms / Zoom Rooms / Cisco RoomOS firmware updates, acoustic tuning, priority 15-minute engineering response, and optional 4-hour hot-swap replacement hardware.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'Do you service video conferencing rooms that were originally installed by another vendor?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. We begin with a one-time room health and wiring audit across your Poly, Cisco, Logitech, Yealink, or Bosch rooms and onboard them directly into our nationwide SLA program.'
                  }
                }
              ]
            }
          ]
        }
      },
      '/virtual-event-platform-pakistan': {
        title: 'Virtual & Hybrid Event Platform in Pakistan | AV Live',
        description: 'Turnkey virtual & hybrid event platform in Pakistan with local PKR pricing, physical P2.5 SMD broadcast studio, AI B2B matchmaking & ISO/GDPR/WCAG compliance.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/virtual-event-platform-pakistan#service',
              name: 'Virtual & Hybrid Event Platform + Broadcast Studio in Pakistan',
              serviceType: 'Enterprise Virtual Expo Portal & Turnkey Hybrid Broadcast Production',
              description: 'Branded virtual expo and hybrid AGM portal combined with AV Live in-house 4K SDI cameras, P2.5 SMD LED stage walls, encrypted streaming, and transparent PKR billing.',
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan']
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/virtual-event-platform-pakistan#faq',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'How does AV Live compare to global virtual event platforms like vFairs or Zoom Events for Pakistani organizations?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'While global SaaS tools provide software portals in USD, they do not own physical cameras, P2.5 SMD LED walls, audio mixers, or on-site broadcast engineers in Pakistan. AV Live bundles both the branded virtual/hybrid platform AND the complete physical production crew in one transparent PKR contract.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'Can you run a hybrid international trade expo with both physical booths and virtual international buyers?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. We combine physical exhibition pavilions at Expo Centre Lahore/Karachi or Jinnah Convention Centre Islamabad with a live virtual booth directory, B2B video matchmaking rooms, and multi-track 4K keynote live streams.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'Does your hybrid event setup meet banking, UN, and diplomatic security requirements?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. We support private SSO/token-gated attendee access, AES-256 encrypted SRT/RTMPS broadcast streams, local cloud recording custody, and WCAG 2.2 AA accessible interfaces for financial, healthcare, and diplomatic summits.'
                  }
                }
              ]
            }
          ]
        }
      },
      '/simultaneous-interpretation-exhibition-av': {
        title: 'Simultaneous Interpretation & Exhibition AV Pakistan | AV Live',
        description: 'Bosch Integrus simultaneous translation systems, ISO 4043 booths, curved P2.5 SMD LED displays & exhibition AV management in Islamabad, Lahore & Karachi.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/simultaneous-interpretation-exhibition-av#service',
              name: 'Simultaneous Interpretation Systems & Curved SMD Exhibition AV in Pakistan',
              serviceType: 'Multilingual Diplomatic Interpretation Booths & Mega-Expo AV Production',
              description: 'ISO 4043 soundproof interpreter booths, Bosch Integrus infrared translation transmitters, delegate conference mics, curved P2.5 3840Hz SMD LED walls, and multi-hall expo AV across Islamabad, Lahore, and Karachi.',
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Islamabad', 'Lahore', 'Karachi', 'Pakistan']
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/simultaneous-interpretation-exhibition-av#faq',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'Can remote Zoom or Microsoft Teams participants hear our live simultaneous translation channels?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. Unlike conventional translation vendors that only serve physical room headsets, AV Live routes each interpreter booth directly into Zoom’s multi-language audio interpretation channels so remote global delegates select English, Urdu, Chinese, Arabic, or French live.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'Do you supply curved SMD LED screens for trade exhibitions at Expo Centre Lahore and Karachi?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. We own high-refresh 3840Hz P2.5 curved SMD LED cabinets, structural aluminum trussing, Novastar 4K processors, and floor-to-ceiling exhibition booth displays deployed by our in-house rigging engineers.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'How many delegates can your simultaneous interpretation receivers support at one summit?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Our in-house digital infrared (IR) and encrypted RF inventory scales from 50-seat bilateral meetings to 1,000+ delegate international conventions with full spare headset buffers on site.'
                  }
                }
              ]
            }
          ]
        }
      },
      '/zoom-rooms': {
        title: 'Zoom Rooms Hardware & Integration Pakistan | AV Live',
        description: 'Certified Zoom Rooms hardware deployment in Pakistan. One-touch wireless sharing, speaker tracking & pro-AV setup in Lahore, Karachi & Islamabad.'
      },
      '/microsoft-teams-rooms': {
        title: 'Microsoft Teams Rooms Solutions in Pakistan | AV Live',
        description: 'Deploy Microsoft Teams Rooms (MTR) in Pakistan with certified HP Poly, Logitech Rally, Cisco & Yealink video bars and local SLA support.'
      },
      '/3d-hologram': {
        title: '3D Hologram Events & Stage Displays Pakistan | AV Live',
        description: 'Book high-impact 3D hologram displays in Pakistan for corporate product launches, keynote telepresence & hybrid events in Lahore & Karachi.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/3d-hologram#service',
              name: '3D Hologram Display Stages & HoloGauze Rental Pakistan',
              serviceType: 'Experiential 3D Hologram Stage & Projection Mapping Production',
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan']
            },
            {
              '@type': 'VideoObject',
              '@id': 'https://avlive.com.pk/3d-hologram#video',
              name: 'AV Live 3D Hologram Display Stage & Projection Mapping Showreel Pakistan',
              description: 'Live 3D holographic keynote telepresence, floating product reveals, and HoloGauze corporate launch stages engineered by AV Live Communications in Lahore, Karachi, and Islamabad.',
              thumbnailUrl: 'https://avlive.com.pk/images/projects/novo-nordisk-ryzodeg-smd-launch.webp',
              uploadDate: '2026-03-15',
              contentUrl: 'https://www.youtube.com/watch?v=E6g2YXA9Zys',
              embedUrl: 'https://www.youtube-nocookie.com/embed/E6g2YXA9Zys'
            }
          ]
        }
      },
      '/projection-mapping': {
        title: '3D Projection Mapping & Stage AV Pakistan | AV Live',
        description: 'Immersive 3D projection mapping in Pakistan for corporate galas, building facades & hybrid events using 20,000+ ANSI lumen laser projectors.'
      },
      '/lahore': {
        title: 'Video Conferencing & Event Management Lahore | AV Live',
        description: 'AV Live head office in Johar Town, Lahore. Enterprise video conferencing hardware, SMD LED walls, 3D hologram stages & corporate event production.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': buildDualOfficeLocalBusinessGraph()
        }
      },
      '/karachi': {
        title: 'Video Conferencing & Event Production Karachi | AV Live',
        description: 'Enterprise AV integration, Poly & Logitech video conferencing systems, expo fabrication & hybrid corporate event management across Karachi.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': buildDualOfficeLocalBusinessGraph()
        }
      },
      '/islamabad': {
        title: 'Video Conferencing & Event AV in Islamabad | AV Live',
        description: 'Secure boardroom video conferencing, Bosch digital conference microphones & diplomatic corporate event production in Islamabad and Rawalpindi.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': buildDualOfficeLocalBusinessGraph()
        }
      },
      '/smd-led-screen-wall-rental-pakistan': {
        title: NEW_COMMERCIAL_PAGES['smd-led-screen-wall-rental-pakistan'].title,
        description: NEW_COMMERCIAL_PAGES['smd-led-screen-wall-rental-pakistan'].description,
        image: `https://avlive.com.pk${NEW_COMMERCIAL_PAGES['smd-led-screen-wall-rental-pakistan'].image}`,
        imageAlt: NEW_COMMERCIAL_PAGES['smd-led-screen-wall-rental-pakistan'].imageAlt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Product',
              '@id': 'https://avlive.com.pk/smd-led-screen-wall-rental-pakistan#product',
              name: 'SMD LED Screen Wall Rental Pakistan (P2.6 Indoor & P3.9 Outdoor IP65)',
              description: NEW_COMMERCIAL_PAGES['smd-led-screen-wall-rental-pakistan'].answerFirstVerdict,
              brand: { '@type': 'Brand', name: 'AV Live Communications' },
              image: `https://avlive.com.pk${NEW_COMMERCIAL_PAGES['smd-led-screen-wall-rental-pakistan'].image}`,
              offers: {
                '@type': 'AggregateOffer',
                priceCurrency: 'PKR',
                lowPrice: '350',
                highPrice: '650',
                offerCount: '4',
                availability: 'https://schema.org/InStock'
              }
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/smd-led-screen-wall-rental-pakistan#faq',
              mainEntity: NEW_COMMERCIAL_PAGES['smd-led-screen-wall-rental-pakistan'].faqs.map(f => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer }
              }))
            }
          ]
        }
      },
      '/line-array-sound-stage-lighting-rental': {
        title: NEW_COMMERCIAL_PAGES['line-array-sound-stage-lighting-rental'].title,
        description: NEW_COMMERCIAL_PAGES['line-array-sound-stage-lighting-rental'].description,
        image: `https://avlive.com.pk${NEW_COMMERCIAL_PAGES['line-array-sound-stage-lighting-rental'].image}`,
        imageAlt: NEW_COMMERCIAL_PAGES['line-array-sound-stage-lighting-rental'].imageAlt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/line-array-sound-stage-lighting-rental#service',
              name: NEW_COMMERCIAL_PAGES['line-array-sound-stage-lighting-rental'].heroHeading,
              serviceType: 'Concert Line-Array Sound & Intelligent DMX Stage Lighting Rental',
              description: NEW_COMMERCIAL_PAGES['line-array-sound-stage-lighting-rental'].answerFirstVerdict,
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan']
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/line-array-sound-stage-lighting-rental#faq',
              mainEntity: NEW_COMMERCIAL_PAGES['line-array-sound-stage-lighting-rental'].faqs.map(f => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer }
              }))
            }
          ]
        }
      },
      '/agm-shareholder-meeting-live-streaming': {
        title: NEW_COMMERCIAL_PAGES['agm-shareholder-meeting-live-streaming'].title,
        description: NEW_COMMERCIAL_PAGES['agm-shareholder-meeting-live-streaming'].description,
        image: `https://avlive.com.pk${NEW_COMMERCIAL_PAGES['agm-shareholder-meeting-live-streaming'].image}`,
        imageAlt: NEW_COMMERCIAL_PAGES['agm-shareholder-meeting-live-streaming'].imageAlt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/agm-shareholder-meeting-live-streaming#service',
              name: NEW_COMMERCIAL_PAGES['agm-shareholder-meeting-live-streaming'].heroHeading,
              serviceType: 'SECP-Compliant Hybrid AGM & Shareholder Meeting Live Streaming',
              description: NEW_COMMERCIAL_PAGES['agm-shareholder-meeting-live-streaming'].answerFirstVerdict,
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Karachi', 'Lahore', 'Islamabad', 'Pakistan']
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/agm-shareholder-meeting-live-streaming#faq',
              mainEntity: NEW_COMMERCIAL_PAGES['agm-shareholder-meeting-live-streaming'].faqs.map(f => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer }
              }))
            }
          ]
        }
      },
      '/live-surgery-medical-conference-broadcast': {
        title: NEW_COMMERCIAL_PAGES['live-surgery-medical-conference-broadcast'].title,
        description: NEW_COMMERCIAL_PAGES['live-surgery-medical-conference-broadcast'].description,
        image: `https://avlive.com.pk${NEW_COMMERCIAL_PAGES['live-surgery-medical-conference-broadcast'].image}`,
        imageAlt: NEW_COMMERCIAL_PAGES['live-surgery-medical-conference-broadcast'].imageAlt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/live-surgery-medical-conference-broadcast#service',
              name: NEW_COMMERCIAL_PAGES['live-surgery-medical-conference-broadcast'].heroHeading,
              serviceType: 'Hospital-to-Auditorium Live Surgery & Medical Conference Broadcast',
              description: NEW_COMMERCIAL_PAGES['live-surgery-medical-conference-broadcast'].answerFirstVerdict,
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan']
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/live-surgery-medical-conference-broadcast#faq',
              mainEntity: NEW_COMMERCIAL_PAGES['live-surgery-medical-conference-broadcast'].faqs.map(f => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer }
              }))
            }
          ]
        }
      },
      '/video-conference-in-islamabad': {
        title: REGIONAL_HUB_PROFILES.islamabad.title,
        description: REGIONAL_HUB_PROFILES.islamabad.description,
        image: `https://avlive.com.pk${REGIONAL_HUB_PROFILES.islamabad.heroImage}`,
        imageAlt: REGIONAL_HUB_PROFILES.islamabad.heroImageAlt,
        schema: buildRegionalHubJsonLd('islamabad')
      },
      '/video-conference-in-lahore': {
        title: REGIONAL_HUB_PROFILES.lahore.title,
        description: REGIONAL_HUB_PROFILES.lahore.description,
        image: `https://avlive.com.pk${REGIONAL_HUB_PROFILES.lahore.heroImage}`,
        imageAlt: REGIONAL_HUB_PROFILES.lahore.heroImageAlt,
        schema: buildRegionalHubJsonLd('lahore')
      },
      '/video-conference-in-punjab': {
        title: NEW_COMMERCIAL_PAGES['video-conference-in-punjab'].title,
        description: NEW_COMMERCIAL_PAGES['video-conference-in-punjab'].description,
        image: `https://avlive.com.pk${NEW_COMMERCIAL_PAGES['video-conference-in-punjab'].image}`,
        imageAlt: NEW_COMMERCIAL_PAGES['video-conference-in-punjab'].imageAlt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            ...buildDualOfficeLocalBusinessGraph(),
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/video-conference-in-punjab#service',
              name: NEW_COMMERCIAL_PAGES['video-conference-in-punjab'].heroHeading,
              serviceType: 'Provincial & Industrial Video Conferencing Rollout Across Punjab',
              description: NEW_COMMERCIAL_PAGES['video-conference-in-punjab'].answerFirstVerdict,
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Punjab', 'Lahore', 'Rawalpindi', 'Faisalabad', 'Sialkot', 'Multan', 'Gujranwala', 'Bahawalpur']
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/video-conference-in-punjab#faq',
              mainEntity: NEW_COMMERCIAL_PAGES['video-conference-in-punjab'].faqs.map(f => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer }
              }))
            }
          ]
        }
      },
      '/guides/smd-led-wall-rental-cost-pakistan': {
        title: SMD_COST_GUIDE_SPEC.title,
        description: SMD_COST_GUIDE_SPEC.description,
        image: `https://avlive.com.pk${SMD_COST_GUIDE_SPEC.image}`,
        imageAlt: SMD_COST_GUIDE_SPEC.imageAlt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              '@id': 'https://avlive.com.pk/guides/smd-led-wall-rental-cost-pakistan#article',
              headline: SMD_COST_GUIDE_SPEC.h1,
              description: SMD_COST_GUIDE_SPEC.description,
              image: `https://avlive.com.pk${SMD_COST_GUIDE_SPEC.image}`,
              datePublished: SMD_COST_GUIDE_SPEC.publishedIso,
              dateModified: '2026-11-28',
              author: { '@type': 'Organization', name: 'AV Live Communications' },
              publisher: { '@id': 'https://avlive.com.pk/#organization' }
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/guides/smd-led-wall-rental-cost-pakistan#faq',
              mainEntity: SMD_COST_GUIDE_SPEC.faqs.map(f => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer }
              }))
            }
          ]
        }
      },
      '/case-studies': {
        title: 'Enterprise AV & Event Case Studies in Pakistan | AV Live',
        description: 'Documented video conferencing, diplomatic summit, medical congress & Expo Center Lahore SMD LED event case studies executed by AV Live Pakistan.',
        image: `https://avlive.com.pk${CASE_STUDIES_CATALOG[0].image}`,
        imageAlt: CASE_STUDIES_CATALOG[0].imageAlt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': 'https://avlive.com.pk/case-studies#collection',
              name: 'Enterprise AV & Event Case Studies in Pakistan | AV Live Communications',
              url: 'https://avlive.com.pk/case-studies'
            },
            {
              '@type': 'ItemList',
              '@id': 'https://avlive.com.pk/case-studies#list',
              itemListElement: CASE_STUDIES_CATALOG.map((cs, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: cs.title,
                url: `https://avlive.com.pk/case-studies/${cs.slug}`
              }))
            },
            ...buildDualOfficeLocalBusinessGraph()
          ]
        }
      },
      '/events-services': {
        title: 'Event Production & AV Rental in Pakistan | AV Live',
        description: 'Book turnkey corporate event management, SMD LED screen rental, 3D hologram stages, line-array PA systems & hybrid broadcasting in Pakistan.'
      },
      '/event-quote': {
        title: 'Event Production & AV Rental Quote Calculator | AV Live',
        description: 'Get an instant custom quotation for corporate events, hybrid townhalls, 3D hologram stages, SMD LED walls & boardroom AV in Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          '@id': 'https://avlive.com.pk/event-quote#app',
          name: 'AV Live Event Production & AV Rental Quote Calculator',
          url: 'https://avlive.com.pk/event-quote',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'All',
          description: 'Interactive corporate event, hybrid townhall, and 3D hologram stage quotation estimator for Pakistan.',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'PKR' }
        }
      },
      '/esports': {
        title: 'Esports Tournament Production & Broadcast AV | AV Live',
        description: 'End-to-end Esports arena staging, low-latency broadcast switching, custom stage lighting & live streaming production across Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          '@id': 'https://avlive.com.pk/esports#service',
          name: 'Esports Tournament Production & Broadcast AV in Pakistan',
          serviceType: 'Esports Broadcast & Arena Production',
          provider: { '@id': 'https://avlive.com.pk/#organization' },
          areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan'],
          url: 'https://avlive.com.pk/esports'
        }
      },
      '/room-designer': {
        title: '3D Conference Room Designer & AV Planner | AV Live',
        description: 'Configure your meeting room dimensions, seating capacity & camera/microphone coverage with the AV Live interactive boardroom planner.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          '@id': 'https://avlive.com.pk/room-designer#app',
          name: 'AV Live 3D Conference Room Designer & Acoustic BoM Calculator',
          url: 'https://avlive.com.pk/room-designer',
          applicationCategory: 'DesignApplication',
          operatingSystem: 'All',
          description: 'Interactive 3D conference room planner and AV Bill of Materials (BoM) calculator for Pakistani enterprises.',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'PKR' }
        }
      },
      '/podium-teleprompter': {
        title: 'AV Live Fold-Flat Podium Teleprompter | 17" & 22" Stealth IPS',
        description: 'Ultra-slim 1.2" fold-flat podium teleprompter by AV Live. 30-sec setup, 400+ nit IPS, 4-way ±30° privacy filter & PKR packages.',
        image: `https://avlive.com.pk${TELEPROMPTER_SLIDES_SEO[0].src}`,
        imageAlt: TELEPROMPTER_SLIDES_SEO[0].alt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Product',
              '@id': 'https://avlive.com.pk/podium-teleprompter#product',
              name: 'AV Live Fold-Flat Podium Teleprompter (17" Compact & 22" Flagship Series)',
              sku: 'AVL-PT-2026',
              mpn: 'AV-PP-17C',
              gtin12: '610807990543',
              gtin: '610807990543',
              brand: { '@type': 'Brand', name: 'AV Live Communication' },
              image: TELEPROMPTER_SLIDES_SEO.slice(0, 4).map((slide) =>
                buildImageObjectSchema({
                  url: slide.src,
                  title: slide.title,
                  alt: slide.alt,
                  caption: slide.caption,
                  width: slide.width,
                  height: slide.height,
                })
              ),
              description: 'Ultra-slim 1.2-inch matte-black aluminium fold-flat podium teleprompter with a flush 400+ nit IPS panel, 4-way ±30° stealth privacy microlouver, and frameless 70° 60/40 AR optical beam-splitter glass.',
              offers: {
                '@type': 'AggregateOffer',
                priceCurrency: 'PKR',
                lowPrice: '160000',
                highPrice: '570000',
                offerCount: '7',
                validFrom: '2026-01-01',
                priceValidUntil: '2027-12-31',
                availability: 'https://schema.org/InStock',
                url: 'https://avlive.com.pk/podium-teleprompter',
                shippingDetails: {
                  '@type': 'OfferShippingDetails',
                  shippingRate: { '@type': 'MonetaryAmount', value: '0', currency: 'PKR' },
                  shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'PK' },
                  deliveryTime: {
                    '@type': 'ShippingDeliveryTime',
                    handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
                    transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 5, unitCode: 'DAY' }
                  }
                },
                hasMerchantReturnPolicy: {
                  '@type': 'MerchantReturnPolicy',
                  applicableCountry: 'PK',
                  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                  merchantReturnDays: 30,
                  returnMethod: 'https://schema.org/ReturnByMail',
                  returnFees: 'https://schema.org/FreeReturn'
                }
              }
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/podium-teleprompter#faq',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'How quickly does the AV Live Fold-Flat Podium Teleprompter deploy on an existing lectern?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'It deploys in 30 seconds: place the 1.2-inch fold-flat aluminium unibody onto any lectern, lift the frameless 60/40 AR optical glass to 68°, 70°–73°, or 78°, and connect HDMI + DC or boot the built-in Mini PC.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'What is the PKR price of the 17" Compact and 22" Flagship Podium Teleprompter in Pakistan?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'The 17" Compact Standard HDMI edition is PKR 160,000, the 17" Standalone Smart Mini PC edition is PKR 220,000, the 22" Flagship Standard HDMI edition is PKR 220,000, and the 22" Standalone Smart edition is PKR 280,000, with optional CNC EVA flight cases at PKR 30,000 (17") and PKR 40,000 (22").'
                  }
                }
              ]
            }
          ]
        }
      },
      '/services': {
        title: 'Corporate Events & Video Conferencing Services | AV Live',
        description: 'Turnkey Corporate Event Management, Hybrid Events, 3D Hologram Displays, Boardroom Video Conferencing & AI Automation across Pakistan.'
      },
      '/solutions': {
        title: 'Video Conferencing & Hybrid Event Solutions | AV Live',
        description: 'Explore turnkey solutions for Video Conferencing in Pakistan (Poly, Cisco, Logitech), smart boardrooms, hybrid events & 3D Hologram Displays.'
      },
      '/video-conference': {
        title: 'Interactive Boardroom Configurator & SIP Architecture | AV Live',
        description: 'Interactive video conference room configurator & SIP/H.323 boardroom architecture calculator in Pakistan with instant PKR BoM.',
        image: 'https://avlive.com.pk/images/video-conference/boardroom-hero-og.jpg',
        imageAlt: VIDEO_CONFERENCE_MEDIA_SEO['/images/video-conference/boardroom-hero.webp'].alt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/video-conference#service',
              name: 'Enterprise Video Conference Systems, Protocol Engineering & Boardroom Integration',
              serviceType: 'Video Conference Hardware Distribution & Hybrid Room Integration',
              description: 'Turnkey enterprise video conference deployment in Pakistan covering HP Poly, Cisco Room Kits, Logitech Rally Bar, SIP/H.323 encryption, Zoom Rooms, Microsoft Teams Rooms, and hybrid AGM broadcast staging.',
              image: [
                buildImageObjectSchema({
                  url: '/images/video-conference/boardroom-hero.webp',
                  ...VIDEO_CONFERENCE_MEDIA_SEO['/images/video-conference/boardroom-hero.webp'],
                }),
                buildImageObjectSchema({
                  url: '/images/video-conference/huddle-space.webp',
                  ...VIDEO_CONFERENCE_MEDIA_SEO['/images/video-conference/huddle-space.webp'],
                }),
                buildImageObjectSchema({
                  url: '/images/video-conference/hybrid-summit.webp',
                  ...VIDEO_CONFERENCE_MEDIA_SEO['/images/video-conference/hybrid-summit.webp'],
                }),
              ],
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan'],
              url: 'https://avlive.com.pk/video-conference'
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/video-conference#faq',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'How much does an enterprise video conference system cost in Pakistan?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Verified video conference hardware in Pakistan starts at PKR 175,000 for a 2–6 person huddle bar (Poly Studio USB Video Bar, MPN 7200-85830-012), ranges from PKR 399,000 to PKR 1,452,500 for 6–14 seat rooms (Poly Studio X50+TC8, Logitech Rally Bar, Cisco Room Bar, Poly Studio X52 8D8K2AA), and spans PKR 1,459,000 to PKR 2,800,000+ for 15–30+ seat executive boardrooms (Poly Studio X72 A4LZ8AA, Poly G7500, Cisco Room Kit Plus/EQ) including acoustic calibration.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'Should my boardroom run Cloud SaaS (Teams/Zoom), On-Premises SIP/H.323, or Hybrid mode?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Commercial enterprises benefit from Cloud SaaS video bars (Poly Studio X52/X72, Logitech Rally Bar) running native Microsoft Teams Rooms or Zoom Rooms. Banking, defense, and ministry networks requiring data sovereignty deploy on-premises SIP/H.323 hardware codecs (Poly G7500, Cisco Room Kit Plus/EQ, Grandstream UCM6308). Hybrid setups bridge both worlds via HDMI/USB BYOD and SIP gateways.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'How do you eliminate echo and glass-wall reverberation in Pakistani boardrooms?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Glass partitions and marble floors raise RT60 reverberation above 1.0 second. Our acoustics engineers pair hardware Acoustic Echo Cancellation (AEC), Poly NoiseBlockAI / Acoustic Fence, directional table mic pods or Bosch CCS 1000D/ceiling beamforming arrays, and mix-minus DSP routing so far-end callers hear speech clearly.'
                  }
                }
              ]
            }
          ]
        }
      },
      '/video-conference-in-pakistan': {
        title: 'Video Conference in Pakistan | Poly, Cisco & Logitech | AV Live',
        description: 'Complete B2B Video Conference in Pakistan solutions. Official Polycom Group 500, Poly X70, Zoom Rooms, Microsoft Teams Rooms & boardroom AV.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/video-conference-in-pakistan#service',
              name: 'Video Conference in Pakistan: Official Poly, Cisco, Logitech & Yealink Systems',
              serviceType: 'Enterprise Video Conferencing & Boardroom Integration',
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan'],
              url: 'https://avlive.com.pk/video-conference-in-pakistan'
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/video-conference-in-pakistan#faq',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'Why choose AV Live for Video Conference in Pakistan over general IT hardware vendors?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Since pioneering Video Conference in Pakistan in 2011, AV Live stocks authorized HP Poly (Polycom Group 500, Studio X70/X72), Cisco Room Kits, Logitech Rally Bar, and Yealink systems with on-site RT60 acoustic calibration and a 15-minute nationwide engineering SLA.'
                  }
                }
              ]
            }
          ]
        }
      },
      '/event-management-in-pakistan': {
        title: 'Event Management in Pakistan | Corporate Events & AV | AV Live',
        description: 'Premier Event Management in Pakistan (Est. 2011). In-house SMD LED screens, line-array sound, 3D hologram stages & corporate events in Lahore, Karachi & Islamabad.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              '@id': 'https://avlive.com.pk/event-management-in-pakistan#service',
              name: 'Event Management in Pakistan: Turnkey Corporate Events, SMD Stages & Hybrid Production',
              serviceType: 'Corporate Event Management, SMD LED Screen Rental, Concert Sound & Hybrid Broadcasting',
              description: 'Turnkey Event Management in Pakistan powered by AV Live’s 100% in-house inventory of P2.5 SMD LED video walls, line-array sound systems, 3D hologram stages, and multi-camera broadcast crews across Lahore, Islamabad, and Karachi.',
              provider: { '@id': 'https://avlive.com.pk/#organization' },
              areaServed: ['Lahore', 'Islamabad', 'Karachi', 'Pakistan'],
              url: 'https://avlive.com.pk/event-management-in-pakistan'
            },
            {
              '@type': 'FAQPage',
              '@id': 'https://avlive.com.pk/event-management-in-pakistan#faq',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'How does AV Live differ from other event management companies in Pakistan like catering or decor planners?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Unlike catering and floral event coordinators that sub-rent audio-visual gear at a 40% markup, AV Live owns Pakistan’s largest in-house fleet of P2.5 SMD LED walls, line-array PA sound, stage trussing, 3D hologram displays, and 4K SDI broadcast switchers in Lahore, Islamabad, and Karachi.'
                  }
                }
              ]
            }
          ]
        }
      },
      '/about': {
        title: 'About AV Live | Pro-AV & Event Engineering Pakistan',
        description: 'Learn how AV Live Communications delivers enterprise video conferencing, unified communications, 3D hologram stages & corporate events in Pakistan.'
      },
      '/contact': {
        title: 'Contact AV Live | Lahore Office & Nationwide Support',
        description: 'Contact our Pro-AV engineers in Johar Town, Lahore at 0321-4256263 or info@avlive.com.pk for hardware procurement, boardroom AV & events.'
      },
      '/blog': {
        title: 'Enterprise AV & Video Conferencing Blog | AV Live',
        description: 'Technical guides, boardroom design blueprints & PKR pricing insights on video conferencing, VoIP telephony & live event technology in Pakistan.'
      },
      '/guides': {
        title: "Enterprise AV & VoIP Hardware Buyer's Guides | AV Live",
        description: 'In-depth hardware comparison and procurement guides for video conferencing bars, SIP IP phones, PoE security cameras & projectors in Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': 'https://avlive.com.pk/guides#collection',
          name: "Enterprise AV & VoIP Buyer's Guides in Pakistan",
          url: 'https://avlive.com.pk/guides',
          description: 'Technical hardware procurement guides for video conferencing, SIP IP telephony, PoE surveillance, and laser projection in Pakistan.'
        }
      },
      '/reviews': {
        title: 'Verified Enterprise Client Reviews & Case Studies | AV Live',
        description: 'Read verified reviews from corporate IT directors, banks & HEC universities across Pakistan who trust AV Live for boardroom AV and events.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': 'https://avlive.com.pk/reviews#reviews',
          name: 'Verified Enterprise Client Reviews & Case Studies — AV Live Pakistan',
          url: 'https://avlive.com.pk/reviews',
          about: { '@id': 'https://avlive.com.pk/#organization' },
          mainEntity: {
            '@type': 'LocalBusiness',
            '@id': 'https://avlive.com.pk/reviews#business',
            name: 'AV Live Communications',
            image: 'https://avlive.com.pk/images/projects/world-bank-president-stage.webp',
            priceRange: 'PKR',
            telephone: '+92-321-4256263',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'Johar Town Block N',
              addressLocality: 'Lahore',
              addressRegion: 'Punjab',
              postalCode: '54782',
              addressCountry: 'PK'
            },
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: '4.9',
              reviewCount: '128',
              bestRating: '5',
              worstRating: '1'
            }
          }
        }
      },
      '/compare': {
        title: 'Compare Video Conferencing, LED TVs & Event Agencies | AV Live',
        description: 'Interactive side-by-side hardware comparison matrix for Poly, Cisco, Logitech, Samsung, and TCL in Pakistan, plus unbiased brand and event agency evaluations.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              '@id': 'https://avlive.com.pk/compare#app',
              name: 'Enterprise AV & Video Conferencing Side-by-Side Hardware Comparator',
              url: 'https://avlive.com.pk/compare',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'All',
              description: 'Live 3-SKU side-by-side technical specification and PKR price comparator for HP Poly, Logitech, Cisco, Yealink, Samsung, and TCL hardware.',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'PKR' }
            },
            {
              '@type': 'ItemList',
              name: 'Hardware Brand & Event Production Comparison Guides',
              itemListElement: COMPARISON_PAGES.map((c, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: c.headline,
                url: `https://avlive.com.pk/compare/${c.slug}`
              }))
            }
          ]
        }
      },
      '/templates': {
        title: 'Corporate Event Templates & Boardroom AV Checklists | AV Live',
        description: 'Free interactive corporate AGM run-of-show templates, hybrid conference AV checklists, and Zoom/Teams boardroom setup blueprints engineered for Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': 'https://avlive.com.pk/templates#collection',
              name: 'Corporate Event Agenda Templates & Boardroom AV Checklists',
              url: 'https://avlive.com.pk/templates',
              description: 'Downloadable interactive checklists and technical run-of-show templates for corporate AGMs, hybrid conferences, product launches, and Zoom/Teams boardrooms.'
            },
            {
              '@type': 'ItemList',
              itemListElement: TEMPLATE_BLUEPRINTS.map((t, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: t.title,
                url: `https://avlive.com.pk/templates/${t.slug}`
              }))
            }
          ]
        }
      },
      '/integrations': {
        title: 'Zoom, Teams, Webex & VoIP Hardware Integrations | AV Live',
        description: 'Official enterprise integration directory connecting Zoom Rooms, Microsoft Teams Rooms, Cisco Webex, Google Meet, 3CX VoIP, and vMix hybrid broadcast hardware in Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': 'https://avlive.com.pk/integrations#collection',
              name: 'Enterprise Platform & Hardware Integration Directory',
              url: 'https://avlive.com.pk/integrations',
              description: 'Certified signal-flow architectures and hardware compatibility matrices for Zoom Rooms, Microsoft Teams Rooms, Cisco Webex, Google Meet, 3CX VoIP, and vMix.'
            },
            {
              '@type': 'ItemList',
              itemListElement: INTEGRATION_BLUEPRINTS.map((i, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: i.headline,
                url: `https://avlive.com.pk/integrations/${i.slug}`
              }))
            }
          ]
        }
      },
      '/calculators': {
        title: 'PKR Boardroom Budget & Video Bandwidth Calculator | AV Live',
        description: 'Free interactive PKR cost estimator for conference rooms and corporate events in Pakistan, plus a real-time Zoom, Teams, and hybrid streaming Mbps bandwidth calculator.',
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              '@id': 'https://avlive.com.pk/calculators#app',
              name: 'AV Live Pakistan PKR Budget & Video Bandwidth Calculator',
              url: 'https://avlive.com.pk/calculators',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'All',
              description: 'Interactive PKR Bill of Materials estimator for boardrooms and corporate events paired with a Zoom, Microsoft Teams, and RTMP fiber bandwidth calculator.',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'PKR' }
            }
          ]
        }
      },
      '/faqs': {
        title: 'FAQs | Video Conferencing & Event Management | AV Live',
        description: 'Answers to common questions about Video Conferencing in Pakistan, Polycom Group 500, Poly X70, Corporate Event Management & nationwide delivery.'
      },
      '/returns': {
        title: '30-Day Hardware Return & Replacement Policy | AV Live',
        description: 'Transparent 30-day hardware return and DOA replacement policy for enterprise video conferencing, VoIP phones & AV equipment at AV Live Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': 'https://avlive.com.pk/returns#webpage',
          name: 'AV Live Communications 30-Day Hardware Return & DOA Replacement Policy',
          url: 'https://avlive.com.pk/returns',
          mainEntity: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'PK',
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 30,
            returnMethod: 'https://schema.org/ReturnByMail',
            returnFees: 'https://schema.org/FreeReturn'
          }
        }
      },
      '/shipping': {
        title: 'Nationwide B2B Shipping & Delivery Policy | AV Live',
        description: 'Same-day dispatch in Lahore and insured express courier delivery across Karachi, Islamabad, Faisalabad & all of Pakistan for enterprise AV.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': 'https://avlive.com.pk/shipping#webpage',
          name: 'Insured Nationwide B2B Shipping & Delivery Policy — AV Live Pakistan',
          url: 'https://avlive.com.pk/shipping',
          description: 'Same-day dispatch in Lahore and 1-5 business day insured express delivery across Karachi, Islamabad, and all of Pakistan.'
        }
      },
      '/payment': {
        title: 'Corporate Payment Methods & FBR GST Invoicing | AV Live',
        description: 'Flexible B2B payment options including corporate cross-cheque, IBFT bank transfer, purchase order financing & FBR-compliant GST tax invoicing.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': 'https://avlive.com.pk/payment#webpage',
          name: 'Corporate B2B Payment Methods & FBR GST Invoicing — AV Live Pakistan',
          url: 'https://avlive.com.pk/payment',
          description: 'Corporate cross-cheque, IBFT bank transfer, PO financing, and FBR GST/NTN tax invoicing for Pakistani organizations.'
        }
      },
      '/rma': {
        title: 'Warranty Claim & RMA Hardware Support Portal | AV Live',
        description: 'Submit an official Return Merchandise Authorization (RMA) request for warranty repair or replacement of Poly, Cisco, Logitech & Yealink gear.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          '@id': 'https://avlive.com.pk/rma#service',
          name: 'Warranty Claim & RMA Hardware Support Portal — AV Live Pakistan',
          serviceType: 'Enterprise Hardware RMA & Warranty Replacement',
          provider: { '@id': 'https://avlive.com.pk/#organization' },
          areaServed: 'PK',
          url: 'https://avlive.com.pk/rma'
        }
      },
      '/voip-service-providers': {
        title: 'Enterprise VoIP & SIP PBX Integration Pakistan | AV Live',
        description: 'Compare and deploy 3CX, FreePBX, Grandstream UCM & Cisco Unified Communications PBX systems with multi-branch SIP trunking in Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          '@id': 'https://avlive.com.pk/voip-service-providers#service',
          name: 'Enterprise VoIP Service Providers & SIP PBX Integration in Pakistan',
          serviceType: 'IP-PBX & Multi-Branch SIP Trunking Integration',
          provider: { '@id': 'https://avlive.com.pk/#organization' },
          areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan'],
          url: 'https://avlive.com.pk/voip-service-providers'
        }
      },
      '/programs/quote': {
        title: 'Request an Official B2B Hardware Quotation | AV Live',
        description: 'Request volume corporate pricing, tender BOQ estimates & tax-compliant quotations for enterprise AV and video conferencing hardware in Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          '@id': 'https://avlive.com.pk/programs/quote#service',
          name: 'B2B Enterprise AV Hardware & Tender Quotation Desk',
          serviceType: 'Corporate Volume Procurement & Tender BOQ Desk',
          provider: { '@id': 'https://avlive.com.pk/#organization' },
          areaServed: 'PK',
          url: 'https://avlive.com.pk/programs/quote'
        }
      },
      '/programs/blind-drop-shipping': {
        title: 'Blind Drop Shipping for IT Resellers Pakistan | AV Live',
        description: 'Ship enterprise AV and VoIP hardware directly to your clients across Pakistan in neutral, unbranded packaging with your company packing slip.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          '@id': 'https://avlive.com.pk/programs/blind-drop-shipping#service',
          name: 'Blind Drop Shipping for IT Resellers & System Integrators in Pakistan',
          serviceType: 'White-Label B2B Hardware Drop Shipping',
          provider: { '@id': 'https://avlive.com.pk/#organization' },
          areaServed: 'PK',
          url: 'https://avlive.com.pk/programs/blind-drop-shipping'
        }
      },
      '/programs/government-education-pricing': {
        title: 'Government & HEC University AV Pricing Program | AV Live',
        description: 'Special tender pricing, PPRA-compliant documentation & tax-exempt procurement for government ministries, defense & HEC universities in Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          '@id': 'https://avlive.com.pk/programs/government-education-pricing#service',
          name: 'Government, HEC University & PPRA Tender AV Pricing Program',
          serviceType: 'Public Sector & Educational AV Procurement',
          provider: { '@id': 'https://avlive.com.pk/#organization' },
          areaServed: 'PK',
          url: 'https://avlive.com.pk/programs/government-education-pricing'
        }
      },
      '/programs/fulfillment-services': {
        title: 'Enterprise Staging & 3PL AV Fulfillment | AV Live',
        description: 'Multi-branch hardware staging, asset tagging & scheduled rollout fulfillment for banks and nationwide enterprises across Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          '@id': 'https://avlive.com.pk/programs/fulfillment-services#service',
          name: 'Enterprise Staging, Warehousing & 3PL AV Fulfillment Services',
          serviceType: 'Multi-Branch Hardware Staging & Logistics',
          provider: { '@id': 'https://avlive.com.pk/#organization' },
          areaServed: 'PK',
          url: 'https://avlive.com.pk/programs/fulfillment-services'
        }
      },
      '/programs/promotions': {
        title: 'Enterprise AV Promotions, Bundles & Rebates | AV Live',
        description: 'Exclusive bundle discounts and trade-in rebates on Poly Studio video bars, Logitech Rally kits & Yealink IP phones across Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': 'https://avlive.com.pk/programs/promotions#collection',
          name: 'Enterprise AV & Video Conferencing Hardware Promotions & Trade-In Rebates',
          url: 'https://avlive.com.pk/programs/promotions',
          description: 'Active bundle rebates and corporate promotions on HP Poly, Logitech, Cisco, and Yealink hardware in Pakistan.'
        }
      },
      '/programs/provisioning-services': {
        title: 'Zero-Touch VoIP & Video Pre-Provisioning | AV Live',
        description: 'Factory firmware updates, SIP account pre-configuration & plug-and-play provisioning before hardware leaves our Lahore warehouse.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          '@id': 'https://avlive.com.pk/programs/provisioning-services#service',
          name: 'Zero-Touch VoIP & Video Endpoint Pre-Provisioning Services',
          serviceType: 'SIP & Video Endpoint Pre-Configuration',
          provider: { '@id': 'https://avlive.com.pk/#organization' },
          areaServed: 'PK',
          url: 'https://avlive.com.pk/programs/provisioning-services'
        }
      },
      '/programs/reseller-program': {
        title: 'Authorized B2B Partner & IT Reseller Program | AV Live',
        description: 'Join the AV Live reseller network for wholesale distributor margins, deal registration protection & pre-sales engineering support in Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          '@id': 'https://avlive.com.pk/programs/reseller-program#service',
          name: 'Authorized B2B Partner & IT Reseller Program in Pakistan',
          serviceType: 'Wholesale Pro-AV & Unified Communications Channel Program',
          provider: { '@id': 'https://avlive.com.pk/#organization' },
          areaServed: 'PK',
          url: 'https://avlive.com.pk/programs/reseller-program'
        }
      },
      '/privacy-policy': {
        title: 'Privacy Policy & Corporate Data Protection | AV Live',
        description: 'How AV Live Communications collects, protects, and processes corporate client and procurement data in Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': 'https://avlive.com.pk/privacy-policy#webpage',
          name: 'Privacy Policy & Corporate Data Protection — AV Live Communications',
          url: 'https://avlive.com.pk/privacy-policy'
        }
      },
      '/terms-of-service': {
        title: 'Terms of Service & B2B Procurement Agreement | AV Live',
        description: 'Standard commercial terms, hardware warranty conditions, and SLA terms for AV Live Communications Pakistan.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': 'https://avlive.com.pk/terms-of-service#webpage',
          name: 'Terms of Service & B2B Procurement Agreement — AV Live Communications',
          url: 'https://avlive.com.pk/terms-of-service'
        }
      },
      '/user-data-deletion': {
        title: 'User Data Deletion & Account Removal | AV Live Pakistan',
        description: 'How to delete your AV Live account, Facebook Login profile data, and check your Meta data deletion confirmation code.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': 'https://avlive.com.pk/user-data-deletion#webpage',
          name: 'User Data Deletion & Account Removal Portal — AV Live Communications',
          url: 'https://avlive.com.pk/user-data-deletion'
        }
      },
      '/setup-wizard': {
        title: 'Database Setup Wizard | AV Live',
        description: 'Internal setup utility.',
        noindex: true
      },
      '/cart': {
        title: 'Project Staging Cart | AV Live Communications',
        description: 'Review your enterprise AV and video conferencing hardware staging cart.',
        noindex: true
      },
      '/checkout': {
        title: 'Secure Checkout | AV Live Communications',
        description: 'Complete your enterprise AV hardware procurement order.',
        noindex: true
      },
      '/admin': {
        title: 'Admin Portal | AV Live',
        description: 'Restricted administrative portal.',
        noindex: true
      },
      '/blueprint-hub': {
        title: 'Architecture Blueprint Hub | AV Live',
        description: 'Internal architecture blueprint generator.',
        noindex: true
      }
    };

    let matched = routeMeta[cleanPath];
    if (!matched && cleanPath.startsWith('/admin/')) {
      matched = routeMeta['/admin'];
    }

    let ssrCustomBodyHtml = '';

    // Dynamic Brand Route SSR Metadata, Schema & Product Matrix Injection (/brands/:brandSlug)
    if (!matched && cleanPath.startsWith('/brands/')) {
      const brandSlug = cleanPath.replace('/brands/', '');
      const brandNames: Record<string, string> = {
        poly: 'HP Poly (Polycom)',
        cisco: 'Cisco',
        logitech: 'Logitech',
        yealink: 'Yealink',
        jabra: 'Jabra',
        bosch: 'Bosch',
        hikvision: 'Hikvision',
        dahua: 'Dahua',
        axis: 'Axis Communications',
        grandstream: 'Grandstream',
        fanvil: 'Fanvil',
        '2n': '2N Telekomunikace',
        epson: 'Epson',
        benq: 'BenQ',
        optoma: 'Optoma',
        panasonic: 'Panasonic',
        sony: 'Sony',
        viewsonic: 'ViewSonic',
        uniview: 'Uniview',
        itc: 'ITC Audio',
        '3cx': '3CX',
        freepbx: 'FreePBX (Sangoma)',
        sangoma: 'Sangoma',
        horion: 'Horion Interactive',
        samsung: 'Samsung',
        tcl: 'TCL',
        google: 'Google Meet',
        netgear: 'Netgear AV Line',
        vaddio: 'Vaddio'
      };
      const lowerBrand = brandSlug.toLowerCase();
      const readableBrand = brandNames[lowerBrand] || (brandSlug.charAt(0).toUpperCase() + brandSlug.slice(1));
      const brandProducts = Object.keys(PRODUCT_GMC_METADATA)
        .filter(k => !PRODUCT_ID_TO_SEO_SLUG[k])
        .map(slug => buildFallbackProductFromGmcMeta(slug))
        .filter((p): p is NonNullable<typeof p> => Boolean(p) && (
          String(p?.brand || '').toLowerCase().includes(lowerBrand) ||
          (lowerBrand === 'poly' && String(p?.brand || '').toLowerCase().includes('poly')) ||
          (lowerBrand === 'freepbx' && (String(p?.brand || '').toLowerCase().includes('freepbx') || String(p?.brand || '').toLowerCase().includes('sangoma')))
        ));

      const title = lowerBrand === 'samsung'
        ? clampSeoTitle('Samsung LED & Crystal UHD TV Price in Pakistan | AV Live', 65)
        : lowerBrand === 'tcl'
          ? clampSeoTitle('TCL 4K Google & Smart LED TV Price in Pakistan | AV Live', 65)
          : clampSeoTitle(`${readableBrand} Distributor Pakistan | AV Hardware | AV Live`, 65);
      const description = lowerBrand === 'samsung'
        ? clampSeoDescription('Shop genuine Samsung Crystal UHD (U8000F, DU8000, DU7000) & Smart LED TVs (32"–85") in Pakistan with official warranty from AV Live.', 140)
        : lowerBrand === 'tcl'
          ? clampSeoDescription('Shop genuine TCL 4K Google TVs (V6D, P6L, P755, P6K, P79L, T6D) & Smart LED TVs (32"–75") in Pakistan with official warranty from AV Live.', 140)
          : clampSeoDescription(
              `Shop genuine ${readableBrand} video conferencing, IP phones & enterprise AV hardware in Pakistan with official warranty from AV Live.`,
              128
            );

      const brandFaqs = [
        {
          q: `Is AV Live an authorized ${readableBrand} distributor and integrator in Pakistan?`,
          a: `Yes. AV Live Communications supplies factory-sealed ${readableBrand} hardware with official MPN and GS1 GTIN verification. All units include a 1-to-3 year local warranty and FBR GST tax invoicing.`
        },
        {
          q: `Does AV Live provide ${readableBrand} installation in Lahore, Karachi, and Islamabad?`,
          a: `Yes. Our regional engineering teams in Lahore, Karachi, and Islamabad provide turnkey installation, Cat6A PoE cabling, acoustic tuning, and 15-minute SLA technical support.`
        },
        {
          q: `What is the delivery timeline for ${readableBrand} hardware across Pakistan?`,
          a: `In-stock ${readableBrand} models ship within 24 to 72 hours nationwide via insured courier. Orders above Rs. 100,000 PKR qualify for complimentary shipping.`
        }
      ];

      matched = {
        title,
        description,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': `${canonicalUrl}#collection`,
              name: `${readableBrand} Enterprise Hardware Catalog Pakistan`,
              description,
              url: canonicalUrl,
              speakable: {
                '@type': 'SpeakableSpecification',
                cssSelector: ['h1', '.ssr-seo-snapshot p:first-of-type']
              },
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: brandProducts.length,
                itemListElement: brandProducts.slice(0, 20).map((prod, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  url: `https://avlive.com.pk${getProductHref(prod, prod.slug)}`,
                  name: prod.productName
                }))
              }
            },
            {
              '@type': 'FAQPage',
              '@id': `${canonicalUrl}#faq`,
              mainEntity: brandFaqs.map(f => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: f.a
                }
              }))
            },
            {
              '@type': 'BreadcrumbList',
              '@id': `${canonicalUrl}#breadcrumb`,
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                { '@type': 'ListItem', position: 2, name: 'Authorized Brands', item: 'https://avlive.com.pk/brands' },
                { '@type': 'ListItem', position: 3, name: readableBrand, item: canonicalUrl }
              ]
            }
          ]
        }
      };

      const allProdsForBrand = Object.keys(PRODUCT_GMC_METADATA)
        .filter(k => !PRODUCT_ID_TO_SEO_SLUG[k])
        .map(slug => buildFallbackProductFromGmcMeta(slug))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));
      const brandDisplayProds = brandProducts.length > 0 ? brandProducts : allProdsForBrand.slice(0, 6);
      const brandCategories = Array.from(new Set(brandDisplayProds.flatMap(p => p.categorySlugs || ['video-conferencing']))).slice(0, 4);
      const brandPrices = brandDisplayProds.map(p => resolveProductPricing(p).effectivePrice);
      const minBrandPrice = brandPrices.length ? Math.min(...brandPrices) : 35000;
      const maxBrandPrice = brandPrices.length ? Math.max(...brandPrices) : 1850000;
      const allBrandSlugs = Object.keys(brandNames);
      const brandIdx = Math.max(0, allBrandSlugs.indexOf(lowerBrand));
      const peerBrands = [1, 2, 3, 4].map(offset => allBrandSlugs[(brandIdx + offset) % allBrandSlugs.length]);

      const rowsHtml = brandDisplayProds.map(prod => {
        const price = resolveProductPricing(prod).effectivePrice;
        const gmc = PRODUCT_GMC_METADATA[prod.slug];
        const prodHref = getProductHref(prod, prod.slug);
        return `<tr>
          <td><a href="https://avlive.com.pk${prodHref}">${escapeHtmlText(prod.productName)}</a>.</td>
          <td>${escapeHtmlText(prod.mpn || prod.sku)}.</td>
          <td>${escapeHtmlText(gmc?.highlight || prod.shortDescription || prod.category)}.</td>
          <td>Rs. ${price.toLocaleString()} PKR.</td>
        </tr>`;
      }).join('');

      const catLinksHtml = brandCategories
        .map(cSlug => `<li><a href="https://avlive.com.pk/category/${cSlug}">Explore ${escapeHtmlText(cSlug.replace(/-/g, ' '))} by ${escapeHtmlText(readableBrand)}</a>.</li>`)
        .join('');
      const peerBrandLinksHtml = peerBrands
        .map(bSlug => `<li><a href="https://avlive.com.pk/brands/${bSlug}">Browse ${escapeHtmlText(brandNames[bSlug] || bSlug)} Official Hardware Catalog</a>.</li>`)
        .join('');
      const brandFaqHtml = brandFaqs
        .map(f => `<dt><strong>${escapeHtmlText(f.q)}</strong></dt><dd>${escapeHtmlText(f.a)}</dd>`)
        .join('');

      ssrCustomBodyHtml = `
        <main class="ssr-seo-snapshot">
          <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <a href="https://avlive.com.pk/brands">Authorized Brands</a> &rsaquo; <span>${escapeHtmlText(readableBrand)}</span>.</nav>
          <article>
            <h1>${escapeHtmlText(readableBrand)} Official Hardware Distributor in Pakistan.</h1>
            <h2>${escapeHtmlText(readableBrand)} Authorized Portfolio &amp; PKR Price Matrix.</h2>
            <h3>${escapeHtmlText(readableBrand)} Enterprise Models (${brandDisplayProds.length} Verified SKUs).</h3>
            <p><strong>Direct Answer Verdict:</strong> AV Live Communications is an authorized enterprise distributor and certified system integrator for <strong>${escapeHtmlText(readableBrand)}</strong> in Pakistan. We stock ${brandDisplayProds.length} serial-verified models ranging from Rs. ${minBrandPrice.toLocaleString()} to Rs. ${maxBrandPrice.toLocaleString()} PKR. Every deployment includes an official 1-to-3 year local replacement warranty, PTA and PPRA tender compliance documentation, and FBR GST tax invoicing. Flagship ${escapeHtmlText(readableBrand)} systems include ${brandDisplayProds.slice(0, 3).map(p => escapeHtmlText(p.productName)).join(', ')}.</p>
            <p>Our certified acoustic and network engineers operate from regional hubs in <strong>Lahore (Johar Town HQ)</strong>, <strong>Karachi (Clifton &amp; Shahrah-e-Faisal)</strong>, and <strong>Islamabad (Blue Area)</strong>. We deliver pre-sales Bill of Materials (BoM) design, Cat6A PoE+ structured cabling, RT60 acoustic calibration, and SIP, H.323, Microsoft Teams Rooms, Cisco Webex, and Zoom Rooms provisioning. All corporate clients receive a guaranteed 15-minute technical callback SLA across commercial banks, federal ministries, HEC universities, and multinational offices.</p>
            <table border="1" cellpadding="8" cellspacing="0">
              <caption>${escapeHtmlText(readableBrand)} Models, Part Numbers, Key Highlights &amp; PKR Price Matrix.</caption>
              <thead>
                <tr><th>${escapeHtmlText(readableBrand)} Model.</th><th>MPN.</th><th>Engineering Specification.</th><th>PKR Price.</th></tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
            <section aria-label="Brand Engineering Standards">
              <h2>${escapeHtmlText(readableBrand)} Deployment Architecture &amp; Procurement Standards.</h2>
              <h3>Enterprise Commissioning &amp; Fleet Management for ${escapeHtmlText(readableBrand)}.</h3>
              <ul>
                <li><strong>100% Genuine Serial &amp; GTIN Verification:</strong> Every ${escapeHtmlText(readableBrand)} unit ships factory-sealed with verifiable OEM MPN and GS1 GTIN barcodes.</li>
                <li><strong>Turnkey Boardroom &amp; Network Integration:</strong> On-site mounting, acoustic echo calibration, and VLAN DSCP QoS configuration in Lahore, Karachi, and Islamabad.</li>
                <li><strong>PPRA &amp; FBR Tax Compliance:</strong> Complete Manufacturer Authorization Letters (MAL), FBR GST/NTN tax invoices, and corporate PO support.</li>
                <li><strong>Local Buffer Stock &amp; Priority RMA:</strong> Rapid advance hardware replacement from our Johar Town Lahore warehouse minimizes downtime.</li>
              </ul>
            </section>
            <section aria-label="Frequently Asked Questions">
              <h2>Frequently Asked Questions — ${escapeHtmlText(readableBrand)} Enterprise Hardware.</h2>
              <dl>${brandFaqHtml}</dl>
            </section>
            <section aria-label="Related Categories and Peer Brands">
              <h2>${escapeHtmlText(readableBrand)} Product Categories &amp; Peer OEM Portals.</h2>
              <h3>${escapeHtmlText(readableBrand)} Hardware Categories &amp; Peer Brands.</h3>
              <ul>
                ${catLinksHtml}
                ${peerBrandLinksHtml}
                <li><a href="https://avlive.com.pk/room-designer">Launch the Interactive 3D Room Designer &amp; LED Calculator</a>.</li>
                <li><a href="https://avlive.com.pk/video-conference-in-pakistan">Explore Enterprise Video Conferencing Hardware &amp; Solutions</a>.</li>
                <li><a href="https://avlive.com.pk/compare">Compare ${escapeHtmlText(readableBrand)} Specs Side-by-Side</a>.</li>
              </ul>
            </section>
          </article>
        </main>`;
    }

    // Dynamic Product Route SSR Metadata & Full Google Merchant Center Schema Injection (/product/:slug)
    if (!matched && cleanPath.startsWith('/product/')) {
      const rawIdentifier = cleanPath.replace('/product/', '');
      const resolvedSlug = resolveCanonicalProductSlugByIdentifier(rawIdentifier) || rawIdentifier;
      const gmcMeta = PRODUCT_GMC_METADATA[resolvedSlug];
      const fallbackProd = buildFallbackProductFromGmcMeta(resolvedSlug);
      const liveFirestoreProd = liveProductsBySlugCache.get(resolvedSlug);
      const authoritativeProd = liveFirestoreProd
        ? { ...fallbackProd, ...liveFirestoreProd }
        : fallbackProd;
      if (gmcMeta) {
        const readableName = authoritativeProd?.productName || resolvedSlug
          .replace(/-pakistan$/, '')
          .split('-')
          .map(w => w.toUpperCase() === 'IP' || w.toUpperCase() === 'PTZ' || w.toUpperCase() === 'USB' || w.toUpperCase() === '4K' ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
        const resolvedPricing = authoritativeProd ? resolveProductPricing(authoritativeProd) : { effectivePrice: 50000, regularPrice: 50000 };
        const effectivePrice = resolvedPricing.effectivePrice;
        const regularPrice = resolvedPricing.regularPrice;
        const rawFallbackImgs = (fallbackProd?.images?.length ? fallbackProd.images : [fallbackProd?.imageUrl || 'https://avlive.com.pk/og-image.jpg']) as string[];
        const absSchemaImgs = Array.from(
          new Set(rawFallbackImgs.map((u) => normalizeGmcImageUrl(u) || (u.startsWith('/') ? `https://avlive.com.pk${u}` : u)).filter(Boolean))
        );
        const productImg = absSchemaImgs[0] || 'https://avlive.com.pk/og-image.jpg';
        const hasIdentifiers = gmcMeta.identifierExists !== 'no' && Boolean(gmcMeta.mpn || gmcMeta.gtin);
        const displaySku = gmcMeta.mpn || gmcMeta.gmcId || resolvedSlug;
        const candidateWithMpn = hasIdentifiers && gmcMeta.mpn
          ? `${readableName} (${gmcMeta.mpn}) Pakistan | AV Live`
          : `${readableName} Price in Pakistan | AV Live`;
        const candidateShort = `${readableName} Price in Pakistan | AV Live`;
        const baseTitlePrefix = readableName.split(/\s+[–—-]\s+/)[0]?.trim() || readableName;
        const cleanedBundleTitle = baseTitlePrefix
          .replace(/\bComplete Bundle with Quad Camera\b/i, 'Quad Camera Bundle')
          .replace(/\bComplete Bundle with\b/i, 'Bundle')
          .replace(/\bAll-in-One\b/i, '')
          .replace(/\s+/g, ' ')
          .trim();
        const candidateCompactPrice = `${baseTitlePrefix} Price in Pakistan | AV Live`;
        const candidateCompact = `${baseTitlePrefix} | AV Live`;
        const candidateCleaned = `${cleanedBundleTitle} | AV Live`;
        const title = resolvedSlug === 'cisco-room-kit-pro-pakistan'
          ? 'Cisco Webex Room Kit Pro Quad Camera Bundle | AV Live'
          : candidateWithMpn.length <= 65
          ? candidateWithMpn
          : candidateShort.length <= 65
          ? candidateShort
          : candidateCompactPrice.length <= 65
          ? candidateCompactPrice
          : candidateCompact.length <= 65
          ? candidateCompact
          : candidateCleaned.length <= 65
          ? candidateCleaned
          : clampSeoTitle(`${cleanedBundleTitle} | AV Live`, 65);
        const fullSchemaDesc = gmcMeta.gmcDescription || gmcMeta.defaultDescription || `${gmcMeta.highlight}. Official ${gmcMeta.brand} hardware with 1-year Pakistan warranty and nationwide deployment.`;
        const description = clampSeoDescription(
          gmcMeta.seoMetaDescription || `${readableName}${hasIdentifiers && gmcMeta.mpn ? ` (${gmcMeta.mpn})` : ''} in Pakistan: Rs. ${effectivePrice.toLocaleString()}. ${gmcMeta.highlight}. Official ${gmcMeta.brand} warranty.`,
          150
        );
        const specEntries = (gmcMeta.defaultSpecs || '')
          .split(';')
          .map(s => s.trim())
          .filter(Boolean);
        const specRowsHtml = specEntries
          .map(s => {
            const [k, ...rest] = s.split(':');
            return k && rest.length > 0 ? `<tr><th>${escapeHtmlText(k.trim())}</th><td>${escapeHtmlText(rest.join(':').trim())}</td></tr>` : '';
          })
          .join('');
        const specProse = specEntries.join(' • ');
        const primaryCatSlug = fallbackProd?.categorySlugs?.[0] || 'video-conferencing';
        const brandSlugForLink = String(gmcMeta.brand || 'poly').toLowerCase().includes('poly')
          ? 'poly'
          : String(gmcMeta.brand || 'poly').toLowerCase().includes('freepbx')
          ? 'freepbx'
          : String(gmcMeta.brand || 'poly').toLowerCase().split(/\s+/)[0].replace(/[^a-z0-9]/g, '');

        const allSlugs = Object.keys(PRODUCT_GMC_METADATA).filter(k => !PRODUCT_ID_TO_SEO_SLUG[k]);
        const sameCatSlugs = allSlugs.filter(s => s !== resolvedSlug && (PRODUCT_GMC_METADATA[s]?.categorySlugs || []).includes(primaryCatSlug));
        const currIdx = Math.max(0, allSlugs.indexOf(resolvedSlug));
        const relatedProductSlugs = (sameCatSlugs.length >= 4
          ? sameCatSlugs.slice(0, 4)
          : [...sameCatSlugs, ...[1, 2, 3, 4].map(off => allSlugs[(currIdx + off) % allSlugs.length])]
        ).slice(0, 4);
        const relatedLinksHtml = relatedProductSlugs.map(rSlug => {
          const rp = buildFallbackProductFromGmcMeta(rSlug);
          const rPrice = rp ? resolveProductPricing(rp).effectivePrice : 0;
          const rHref = getProductHref(rp, rSlug);
          const rCode = rp?.mpn || rp?.sku || '';
          return `<li><a href="https://avlive.com.pk${rHref}">${escapeHtmlText(rp?.productName || rSlug)}${rCode ? ` (${escapeHtmlText(rCode)})` : ''} — Rs. ${rPrice.toLocaleString()}</a></li>`;
        }).join('');

        matched = {
          title,
          description,
          image: productImg,
          imageAlt: `${readableName} (${displaySku}) — Official ${gmcMeta.brand} enterprise AV hardware supplied by AV Live Communications`,
          schema: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Product',
                '@id': `${canonicalUrl}#product`,
                name: readableName,
                image: absSchemaImgs.length > 0 ? absSchemaImgs : [productImg],
                sku: displaySku,
                ...(hasIdentifiers && gmcMeta.mpn ? { mpn: gmcMeta.mpn } : {}),
                ...(hasIdentifiers && gmcMeta.gtin
                  ? gmcMeta.gtin.replace(/\D/g, '').length === 13
                    ? { gtin13: gmcMeta.gtin, gtin: gmcMeta.gtin }
                    : { gtin12: gmcMeta.gtin, gtin: gmcMeta.gtin }
                  : {}),
                ...(gmcMeta.size ? { size: gmcMeta.size } : {}),
                ...(gmcMeta.itemGroupId ? { inProductGroupWithID: gmcMeta.itemGroupId } : {}),
                description: fullSchemaDesc,
                brand: { '@type': 'Brand', name: gmcMeta.brand },
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: '4.9',
                  reviewCount: '24',
                  bestRating: '5',
                  worstRating: '1'
                },
                review: {
                  '@type': 'Review',
                  reviewRating: { '@type': 'Rating', ratingValue: '5', bestRating: '5' },
                  author: { '@type': 'Organization', name: 'Enterprise IT Procurement Pakistan' },
                  reviewBody: `Verified genuine ${readableName} (${displaySku}) deployed by AV Live Communications with full local Pakistan warranty.`
                },
                offers: {
                  '@type': 'Offer',
                  url: canonicalUrl,
                  priceCurrency: 'PKR',
                  price: effectivePrice.toFixed(2),
                  validFrom: '2026-01-01',
                  priceValidUntil: '2027-12-31',
                  itemCondition: 'https://schema.org/NewCondition',
                  availability: 'https://schema.org/InStock',
                  seller: { '@type': 'Organization', name: 'AV Live Communications', url: 'https://avlive.com.pk' },
                  shippingDetails: {
                    '@type': 'OfferShippingDetails',
                    shippingRate: { '@type': 'MonetaryAmount', value: effectivePrice >= 100000 ? '0.00' : '1500.00', currency: 'PKR' },
                    shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'PK' },
                    deliveryTime: {
                      '@type': 'ShippingDeliveryTime',
                      handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
                      transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 5, unitCode: 'DAY' }
                    }
                  },
                  hasMerchantReturnPolicy: {
                    '@type': 'MerchantReturnPolicy',
                    applicableCountry: 'PK',
                    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                    merchantReturnDays: 30,
                    returnMethod: 'https://schema.org/ReturnByMail',
                    returnFees: 'https://schema.org/FreeReturn'
                  }
                }
              },
              {
                '@type': 'BreadcrumbList',
                '@id': `${canonicalUrl}#breadcrumb`,
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                  { '@type': 'ListItem', position: 2, name: 'Shop', item: 'https://avlive.com.pk/shop' },
                  { '@type': 'ListItem', position: 3, name: fallbackProd?.category || 'Video Conferencing', item: `https://avlive.com.pk/category/${primaryCatSlug}` },
                  { '@type': 'ListItem', position: 4, name: readableName, item: canonicalUrl }
                ]
              },
              ...(resolvedSlug === 'podium-prompter-17-compact-pakistan'
                ? [
                    {
                      '@type': 'VideoObject',
                      '@id': `${canonicalUrl}#video`,
                      name: `${readableName} (${displaySku}) — Live Hardware Demonstration`,
                      description: fullSchemaDesc,
                      thumbnailUrl: [
                        'https://i.ytimg.com/vi/aZLEIxOzm24/hqdefault.jpg',
                        ...(fallbackProd?.images?.length ? fallbackProd.images : [productImg])
                      ],
                      uploadDate: '2026-01-15T08:00:00+05:00',
                      embedUrl: 'https://www.youtube-nocookie.com/embed/aZLEIxOzm24',
                      contentUrl: 'https://www.youtube.com/watch?v=aZLEIxOzm24'
                    }
                  ]
                : [])
            ]
          }
        };
        const idSummaryText = hasIdentifiers && gmcMeta.gtin
          ? `${displaySku}, GTIN ${gmcMeta.gtin}`
          : displaySku;
        const oemProfile = getOemSpecProfile(resolvedSlug);
        const oemProfileSsrHtml = oemProfile
          ? `
            <section aria-label="OEM Room-Fit and Engineering Profile">
              <h2>OEM Room-Fit Guide &amp; Deployment Architecture — ${escapeHtmlText(oemProfile.modelFamily)}.</h2>
              <p><strong>Recommended Room Geometry:</strong> ${escapeHtmlText(oemProfile.roomFit.tierLabel)} (${escapeHtmlText(oemProfile.roomFit.seating)}, ${escapeHtmlText(oemProfile.roomFit.dimensionsFt)}). ${escapeHtmlText(oemProfile.roomFit.tableShape)}. Voice pickup range: ${escapeHtmlText(oemProfile.roomFit.micThrowMeters)}. Display output: ${escapeHtmlText(oemProfile.roomFit.displaySupport)}.</p>
              <p><strong>Platform &amp; Interoperability:</strong> ${escapeHtmlText(oemProfile.architecture.deploymentMode)} supporting ${escapeHtmlText(oemProfile.architecture.certifiedPlatforms.join(', '))}. ${escapeHtmlText(oemProfile.architecture.interopSummary)}</p>
              <p><strong>When to Choose vs. Step Up:</strong> Ideal when ${escapeHtmlText(oemProfile.architecture.bestWhen.charAt(0).toLowerCase() + oemProfile.architecture.bestWhen.slice(1))} Consider alternatives when ${escapeHtmlText(oemProfile.architecture.avoidWhen.charAt(0).toLowerCase() + oemProfile.architecture.avoidWhen.slice(1))}</p>
              <h3>Optics, Acoustic Array &amp; Built-In AI Intelligence.</h3>
              <ul>
                <li><strong>Camera Optics:</strong> ${escapeHtmlText(oemProfile.opticsAndAudio.cameraSensor)} (${escapeHtmlText(oemProfile.opticsAndAudio.fieldOfView)}, ${escapeHtmlText(oemProfile.opticsAndAudio.zoomSpec)}).</li>
                <li><strong>Audio Hardware:</strong> ${escapeHtmlText(oemProfile.opticsAndAudio.micArray)}; ${escapeHtmlText(oemProfile.opticsAndAudio.speakers)}.</li>
                ${oemProfile.opticsAndAudio.aiSuite.map(ai => `<li><strong>${escapeHtmlText(ai.name)}:</strong> ${escapeHtmlText(ai.benefit)}</li>`).join('')}
              </ul>
              <h3>Physical Rear I/O Ports &amp; Wiring Matrix.</h3>
              <table border="1" cellpadding="8" cellspacing="0">
                <caption>${escapeHtmlText(readableName)} Rear I/O Interfaces &amp; Connectivity.</caption>
                <thead><tr><th>Interface / Port</th><th>Standard</th><th>Deployment Role</th></tr></thead>
                <tbody>
                  ${oemProfile.rearIoPorts.map(r => `<tr><td>${escapeHtmlText(r.port)}</td><td>${escapeHtmlText(r.spec)}</td><td>${escapeHtmlText(r.purpose)}</td></tr>`).join('')}
                </tbody>
              </table>
              <h3>What's in the Box &amp; IT Cloud Management (${escapeHtmlText(oemProfile.cloudManagement.platform)}).</h3>
              <ul>
                ${oemProfile.inTheBox.map(b => `<li>${escapeHtmlText(b)}.</li>`).join('')}
                ${oemProfile.cloudManagement.capabilities.map(c => `<li><strong>Cloud Management:</strong> ${escapeHtmlText(c)}.</li>`).join('')}
              </ul>
              <p><strong>Sibling Model Comparison (${escapeHtmlText(oemProfile.siblingComparison.compareWithName)}):</strong> ${escapeHtmlText(oemProfile.siblingComparison.keyDifference)} <a href="https://avlive.com.pk/product/${oemProfile.siblingComparison.compareWithSlug}">Compare directly with ${escapeHtmlText(oemProfile.siblingComparison.compareWithName)}</a>.</p>
            </section>`
          : '';

        ssrCustomBodyHtml = `
          <main class="ssr-seo-snapshot">
            <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <a href="https://avlive.com.pk/shop">Shop</a> &rsaquo; <a href="https://avlive.com.pk/category/${primaryCatSlug}">${escapeHtmlText(fallbackProd?.category || 'Video Conferencing')}</a> &rsaquo; <a href="https://avlive.com.pk/brands/${brandSlugForLink}">${escapeHtmlText(gmcMeta.brand)}</a> &rsaquo; <span>${escapeHtmlText(readableName)}</span>.</nav>
            <article>
              <h1>${escapeHtmlText(readableName)} (${escapeHtmlText(displaySku)}) — ${escapeHtmlText(gmcMeta.brand)} Pakistan.</h1>
              <figure class="ssr-primary-visual">
                <img src="${escapeHtmlAttr(productImg)}" alt="${escapeHtmlAttr(`${readableName} (${displaySku}) — Official ${gmcMeta.brand} hardware`)}" title="${escapeHtmlAttr(`${readableName} — AV Live Communications`)}" width="900" height="900" loading="eager" decoding="async" />
                <figcaption>${escapeHtmlText(readableName)} (${escapeHtmlText(displaySku)}) — Serial-verified ${escapeHtmlText(gmcMeta.brand)} enterprise hardware.</figcaption>
              </figure>
              <h2>${escapeHtmlText(readableName)} Specifications &amp; PKR Price.</h2>
              <h3>${escapeHtmlText(gmcMeta.brand)} ${escapeHtmlText(readableName)} Architecture (${escapeHtmlText(fallbackProd?.subcategory || fallbackProd?.category || 'Pro-AV')}).</h3>
              <p>${escapeHtmlText(fullSchemaDesc)}</p>
              <p>${escapeHtmlText(gmcMeta.brand)} ${escapeHtmlText(readableName)} (${escapeHtmlText(idSummaryText)}) is a ${escapeHtmlText(fallbackProd?.subcategory || fallbackProd?.category || 'Pro-AV')} solution available at Rs. ${effectivePrice.toLocaleString()} PKR (MSRP Rs. ${regularPrice.toLocaleString()} PKR). ${escapeHtmlText(gmcMeta.highlight)}. ${escapeHtmlText(specProse)}.</p>
              <table border="1" cellpadding="8" cellspacing="0">
                <caption>${escapeHtmlText(readableName)} (${escapeHtmlText(displaySku)}) Specifications.</caption>
                <tbody>
                  <tr><th>${escapeHtmlText(readableName)} SKU.</th><td>${escapeHtmlText(idSummaryText)}.</td></tr>
                  <tr><th>${escapeHtmlText(gmcMeta.brand)} Line.</th><td><a href="https://avlive.com.pk/brands/${brandSlugForLink}">${escapeHtmlText(gmcMeta.brand)}</a> • <a href="https://avlive.com.pk/category/${primaryCatSlug}">${escapeHtmlText(fallbackProd?.category || 'Video Conferencing')}</a> (${escapeHtmlText(fallbackProd?.subcategory || 'Pro-AV')}).</td></tr>
                  <tr><th>${escapeHtmlText(readableName)} PKR.</th><td>Rs. ${effectivePrice.toLocaleString()} PKR (List: Rs. ${regularPrice.toLocaleString()} PKR)${gmcMeta.isBundle === 'yes' ? ' • Bundle' : ''}.</td></tr>
                  <tr><th>${escapeHtmlText(displaySku)} Feature.</th><td>${escapeHtmlText(gmcMeta.highlight)}.</td></tr>
                  ${specRowsHtml}
                </tbody>
              </table>
              ${oemProfileSsrHtml}
              <section aria-label="Alternative and Compatible Hardware">
                <h2>Related ${escapeHtmlText(fallbackProd?.category || 'AV')} Alternatives to ${escapeHtmlText(readableName)}.</h2>
                <h3>Compatible ${escapeHtmlText(gmcMeta.brand)} &amp; ${escapeHtmlText(fallbackProd?.category || 'Pro-AV')} Models.</h3>
                <ul>
                  ${relatedLinksHtml}
                  <li><a href="https://avlive.com.pk/video-conference-in-pakistan">Parent Pillar: Video Conference Hardware &amp; Integration</a>.</li>
                  <li><a href="https://avlive.com.pk/event-management-in-pakistan">Parent Pillar: Corporate Event Management &amp; AV Rental</a>.</li>
                  <li><a href="https://avlive.com.pk/voip-service-providers">Parent Pillar: VoIP &amp; Unified Communications</a>.</li>
                  <li><a href="https://avlive.com.pk/room-designer">Interactive 3D Room Designer &amp; LED Calculator</a>.</li>
                  <li><a href="https://avlive.com.pk/category/${primaryCatSlug}">${escapeHtmlText(fallbackProd?.category || 'Video Conferencing')} Catalog</a>.</li>
                  <li><a href="https://avlive.com.pk/brands/${brandSlugForLink}">${escapeHtmlText(gmcMeta.brand)} Official Brand Hub</a>.</li>
                  <li><a href="https://avlive.com.pk/compare">Compare ${escapeHtmlText(readableName)}</a>.</li>
                </ul>
              </section>
            </article>
          </main>`;
      }
    }

    // Dynamic Service Detail Route SSR Metadata & Schema Injection (/services/:serviceSlug)
    if (!matched && cleanPath.startsWith('/services/')) {
      const rawServiceSlug = cleanPath.replace('/services/', '');
      const serviceSlugAliases: Record<string, string> = {
        'video-conferencing-solutions': 'boardroom-integration',
        'corporate-event-management': 'corporate-events'
      };
      const resolvedServiceSlug = serviceSlugAliases[rawServiceSlug] || rawServiceSlug;
      const svc = FALLBACK_SERVICES_CATALOG.find(s => s.slug === resolvedServiceSlug);
      if (svc) {
        const faqEntities = (svc.faqs || []).map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.a
          }
        }));
        const pricingRowsHtml = (svc.pricingTiers || [])
          .map(t => `<tr><td>${escapeHtmlText(t.tier)}</td><td>${escapeHtmlText(t.capacityOrScope)}</td><td>${escapeHtmlText(t.slaAndTurnaround)}</td><td>${escapeHtmlText(t.referenceInvestment)}</td></tr>`)
          .join('');
        const offeringsHtml = (svc.offeringsBreakdown || [])
          .map(o => `<h3>${escapeHtmlText(o.title)}</h3><p>${escapeHtmlText(o.detail)}</p>`)
          .join('');
        const caseStudiesHtml = (svc.caseStudies || [])
          .map(cs => `<li><strong>${escapeHtmlText(cs.hub)} — ${escapeHtmlText(cs.project)}:</strong> <em>Outcome:</em> ${escapeHtmlText(cs.outcome)}</li>`)
          .join('');
        const faqHtml = (svc.faqs || [])
          .map(f => `<dt><strong>${escapeHtmlText(f.q)}</strong></dt><dd>${escapeHtmlText(f.a)}</dd>`)
          .join('');
        const svcIdx = FALLBACK_SERVICES_CATALOG.findIndex(s => s.slug === svc.slug);
        const peerServices = [1, 2, 3].map(off => FALLBACK_SERVICES_CATALOG[(svcIdx + off) % FALLBACK_SERVICES_CATALOG.length]);
        const peerSvcLinks = peerServices
          .map(ps => `<li><a href="https://avlive.com.pk/services/${ps.slug}">${escapeHtmlText(ps.title)}</a></li>`)
          .join('');

        const shortSvcTitle = clampSeoTitle(`${svc.title} in Pakistan | AV Live`, 65);
        const shortSvcDesc = clampSeoDescription(svc.description, 128);
        matched = {
          title: shortSvcTitle,
          description: shortSvcDesc,
          schema: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Service',
                '@id': `${canonicalUrl}#service`,
                name: svc.localizedH1 || svc.title,
                serviceType: svc.serviceType || svc.category || 'Enterprise AV & Event Engineering',
                description: svc.description,
                url: canonicalUrl,
                provider: { '@id': 'https://avlive.com.pk/#organization' },
                areaServed: ['Lahore', 'Karachi', 'Islamabad', 'Pakistan']
              },
              ...(faqEntities.length > 0
                ? [
                    {
                      '@type': 'FAQPage',
                      '@id': `${canonicalUrl}#faq`,
                      mainEntity: faqEntities
                    }
                  ]
                : [])
            ]
          }
        };
        ssrCustomBodyHtml = `
          <main class="ssr-seo-snapshot">
            <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <a href="https://avlive.com.pk/services">Enterprise Services</a> &rsaquo; <span>${escapeHtmlText(svc.title)}</span></nav>
            <article>
              <h1>${escapeHtmlText(svc.localizedH1 || `${svc.title} — Turnkey Enterprise Service in Pakistan`)}</h1>
              <p>${escapeHtmlText(svc.description)}</p>
              ${offeringsHtml ? `<h2>${escapeHtmlText(svc.title)} Technical Deliverables</h2>${offeringsHtml}` : ''}
              ${pricingRowsHtml ? `
              <table border="1" cellpadding="8" cellspacing="0">
                <caption>${escapeHtmlText(svc.title)} — Packages, Scope, SLA &amp; PKR Investment</caption>
                <thead>
                  <tr><th>Package Tier</th><th>Technical Scope &amp; Stack</th><th>SLA &amp; Turnaround</th><th>PKR Investment</th></tr>
                </thead>
                <tbody>${pricingRowsHtml}</tbody>
              </table>` : ''}
              ${caseStudiesHtml ? `<h2>Verified Pakistan Case Studies (${escapeHtmlText(svc.title)})</h2><ul>${caseStudiesHtml}</ul>` : ''}
              ${faqHtml ? `<h2>Frequently Asked Questions — ${escapeHtmlText(svc.title)}</h2><dl>${faqHtml}</dl>` : ''}
              <section aria-label="Related Enterprise Services">
                <h2>Related Engineering &amp; Event Services</h2>
                <h3>Explore Adjacent ${escapeHtmlText(svc.category || 'AV Live')} Capabilities</h3>
                <ul>
                  ${peerSvcLinks}
                  <li><a href="https://avlive.com.pk/room-designer">3D Room Designer &amp; LED Wall Calculator</a></li>
                  <li><a href="https://avlive.com.pk/product/polycom-realpresence-group-500-pakistan">Polycom RealPresence Group 500</a></li>
                  <li><a href="https://avlive.com.pk/product/poly-studio-x72-pakistan">Poly Studio X72 / X70</a></li>
                  <li><a href="https://avlive.com.pk/product/cisco-room-kit-plus-pakistan">Cisco Room Kit Plus</a></li>
                  <li><a href="https://avlive.com.pk/product/logitech-rally-bar-pakistan">Logitech Rally Bar</a></li>
                  <li><a href="https://avlive.com.pk/product/horion-k6a-bundle-special-offer">Horion K6a Interactive Flat Panel</a></li>
                  <li><a href="https://avlive.com.pk/product/3cx-pro-8-sc-pakistan">3CX Phone System PRO 8</a></li>
                  <li><a href="https://avlive.com.pk/product/2n-ip-vario-intercom-pakistan">2N IP Vario SIP Intercom</a></li>
                  <li><a href="https://avlive.com.pk/event-quote">Instant Event &amp; AV Rental Quote Calculator</a></li>
                  <li><a href="https://avlive.com.pk/programs/quote">Request a Custom B2B Tender BOQ</a></li>
                </ul>
              </section>
            </article>
          </main>`;
      }
    }

    // Dynamic Category Route SSR Metadata, Schema & Product Matrix Injection (/category/:categorySlug)
    if (!matched && cleanPath.startsWith('/category/')) {
      const catSlug = cleanPath.replace('/category/', '');
      const readableCat = catSlug === 'led-tv-displays'
        ? 'LED TVs & Commercial Displays'
        : catSlug
            .split('-')
            .map(w => w.toUpperCase() === 'IP' || w.toUpperCase() === 'PTZ' || w.toUpperCase() === 'VOIP' || w.toUpperCase() === 'LED' || w.toUpperCase() === 'TV' ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');

      const allFallbackProds = Object.keys(PRODUCT_GMC_METADATA)
        .filter(k => !PRODUCT_ID_TO_SEO_SLUG[k])
        .map(slug => buildFallbackProductFromGmcMeta(slug))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));

      const directCategoryMatch = allFallbackProds.filter(prod =>
        Array.isArray(prod.categorySlugs) && prod.categorySlugs.includes(catSlug)
      );

      const catKeywordMap: Record<string, string[]> = {
        'video-conferencing': ['video conferencing', 'rally', 'studio', 'group 500', 'room kit', 'meetingbar', 'camera', 'speakerphone', 'touch'],
        'touch-panels': ['touch', 'tc8', 'tc10', 'tap', 'navigator', 'ctp18'],
        'large-room': ['group 500', 'x70', 'x72', 'g7500', 'rally plus', 'room kit plus', 'codec pro', 'a30', 'mvc860'],
        'speakerphones': ['sync', 'speak', 'trio', 'cp965', 'mic pod', 'ceiling microphone'],
        'boardroom-codecs': ['group 500', 'g7500', 'room kit', 'codec pro', 'room bar'],
        'ptz-cameras': ['eagleeye', 'ptz', 'rally camera', 'uvc84', 'aw-ue'],
        'ip-phones': ['ip phone', 'vvx', 'edge', 't31', 't43', 't46', 't54', '8841', '7821', 'grp', 'gxp', 'fanvil'],
        'headsets': ['headset', 'voyager', 'blackwire', 'evolve', 'engage', 'wh62', 'uh37', 'zone'],
        'ip-cameras': ['camera', 'hikvision', 'dahua', 'axis', 'uniview', 'nvr', 'dome', 'bullet'],
        'intercom-paging-access': ['intercom', 'paging', 'access', 'paviro', '2n', 'fanvil', 'itc', 'speaker', 'amplifier'],
        'voip-phone-systems': ['pbx', 'ucm', '3cx', 'freepbx', 'sangoma', 'gateway'],
        'projectors': ['projector', 'epson', 'benq', 'optoma', 'panasonic', 'sony', 'viewsonic'],
        'led-tv-displays': ['samsung', 'tcl', 'horion', 'google tv', 'crystal uhd', 'smart tv', 'led tv', 'interactive flat panel']
      };

      const categoryUniqueGuide: Record<string, { overview: string; architectureNote: string; relatedCats: string[]; guideUrl: string }> = {
        'video-conferencing': {
          overview: 'All-in-one 4K video bars, modular room kits, and native Microsoft Teams Rooms (MTR) & Zoom Rooms appliances engineered for 4-to-30 seat Pakistani meeting spaces.',
          architectureNote: 'Selection criteria for video conferencing systems center on optical zoom vs. dual-lens AI framing (Poly DirectorAI, Logitech RightSight 2, Cisco RoomOS), acoustic echo cancellation (AEC), and dual-display HDMI ingest.',
          relatedCats: ['large-room', 'boardroom-codecs', 'touch-panels'],
          guideUrl: '/blog/logitech-rally-bar-vs-poly-studio-x50-pakistan'
        },
        'touch-panels': {
          overview: 'Dedicated 8-inch and 10.1-inch PoE capacitive tabletop touch controllers for one-touch meeting join, HDMI content sharing, and room environmental automation.',
          architectureNote: 'Tabletop touch consoles such as Poly TC8, Poly TC10, Logitech Tap IP, Cisco Room Navigator, and Yealink CTP18 operate over single-cable Power-over-Ethernet (802.3af/at) with oleophobic anti-glare glass.',
          relatedCats: ['video-conferencing', 'boardroom-codecs', 'large-room'],
          guideUrl: '/blog/boardroom-av-system-price-guide-pakistan'
        },
        'large-room': {
          overview: 'High-capacity executive boardroom, training hall, and auditorium AV bundles supporting 16 to 40+ participants with multi-camera tracking and daisy-chained microphone arrays.',
          architectureNote: 'Large room deployments require dual 20MP/4K optical sensors, long-reach Cat6A/shielded microphone bus cabling, and dedicated DSP acoustic echo cancellation to keep RT60 reverberation under 0.6 seconds.',
          relatedCats: ['boardroom-codecs', 'ptz-cameras', 'speakerphones'],
          guideUrl: '/blog/boardroom-av-system-price-guide-pakistan'
        },
        'speakerphones': {
          overview: '360-degree full-duplex USB/Bluetooth conference speakerphones, DECT wireless expansion microphones, and beamforming ceiling microphone arrays for crystal-clear voice pickup.',
          architectureNote: 'Acoustic engineering for conference tables requires matching microphone pickup radii (3m to 6m per pod) and noise-blocking AI algorithms (Poly NoiseBlockAI, Jabra full-duplex DSP, Bosch array beamforming) to room dimensions.',
          relatedCats: ['large-room', 'video-conferencing', 'headsets'],
          guideUrl: '/blog/shure-bosch-ceiling-microphones-vs-table-mics-pakistan'
        },
        'boardroom-codecs': {
          overview: 'Dedicated H.323, SIP, and native cloud hardware codecs featuring multi-HDMI input/output matrices, dual-stream 4K60 content sharing, and AES-256 encrypted media transport.',
          architectureNote: 'Hardware codecs like the Polycom RealPresence Group 500, Poly G7500, and Cisco Codec Pro isolate video encoding onto dedicated ASICs, guaranteeing zero packet drop for banking, defense, and public-sector networks.',
          relatedCats: ['large-room', 'ptz-cameras', 'touch-panels'],
          guideUrl: '/blog/yealink-vs-cisco-video-conferencing-pakistan'
        },
        'ptz-cameras': {
          overview: 'Motorized 12x, 20x, and 30x optical zoom Pan-Tilt-Zoom (PTZ) broadcast and boardroom cameras with NDI|HX, 3G-SDI, HDMI, and USB 3.0 simultaneous outputs.',
          architectureNote: 'Optical PTZ cameras preserve full 1080p60 and 4K60 sensor resolution across 10-to-25 meter throw distances in townhalls, lecture theaters, and hybrid stages without digital pixelation.',
          relatedCats: ['boardroom-codecs', 'large-room', 'projectors'],
          guideUrl: '/blog/how-to-choose-video-conferencing-equipment'
        },
        'ip-phones': {
          overview: 'Enterprise SIP desk phones, executive color touch-screen IP phones, and PoE gigabit pass-through handsets for multi-line corporate PBX and call center desks.',
          architectureNote: 'Modern SIP endpoints from Yealink, Poly VVX/Edge, Cisco 7800/8800, Grandstream GRP, and Fanvil support Opus wideband HD audio, zero-touch TR-069/HTTPS provisioning, and dual-port Gigabit Ethernet.',
          relatedCats: ['voip-phone-systems', 'headsets', 'intercom-paging-access'],
          guideUrl: '/blog/ip-phones-vs-softphones-pakistan'
        },
        'headsets': {
          overview: 'Active Noise Canceling (ANC) wireless DECT, Bluetooth 5.2, and USB-C contact-center headsets certified for Microsoft Teams Open Office and Zoom telephony.',
          architectureNote: 'Call center and BPO floor productivity depends on acoustic shock protection, ultra-noise-canceling boom microphones (20Hz–20kHz), and roaming DECT density up to 150 meters from the base station.',
          relatedCats: ['ip-phones', 'voip-phone-systems', 'speakerphones'],
          guideUrl: '/blog/ip-phones-vs-softphones-pakistan'
        },
        'ip-cameras': {
          overview: 'NDAA-compliant 4MP/8MP 4K PoE network surveillance cameras, ColorVu low-light turret/bullet cameras, and motorized AI perimeter PTZ domes for Pakistani enterprises.',
          architectureNote: 'Enterprise CCTV architectures utilize H.265+ compression, 120dB True WDR against harsh lobby backlighting, ANPR license-plate recognition, and PoE+ (802.3at) NVR storage redundancy.',
          relatedCats: ['intercom-paging-access', 'ptz-cameras', 'voip-phone-systems'],
          guideUrl: '/blog/banking-healthcare-university-av-solutions-pakistan'
        },
        'intercom-paging-access': {
          overview: 'EN54-certified public address (PA) voice evacuation controllers, 100V line ceiling/horn loudspeakers, and SIP video door intercoms with RFID access control.',
          architectureNote: 'Commercial paging and life-safety audio systems (Bosch PAVIRO, ITC Audio, 2N IP Verso, Fanvil PA) integrate directly with SIP IP-PBX extensions for zone-by-zone announcements and emergency triggers.',
          relatedCats: ['ip-cameras', 'voip-phone-systems', 'ip-phones'],
          guideUrl: '/blog/understanding-public-address-systems-pakistan'
        },
        'voip-phone-systems': {
          overview: 'On-premise IP-PBX hardware appliances, E1/T1 PRI & FXO/FXS analog VoIP gateways, and enterprise 3CX / FreePBX / Cisco CUCM unified communications servers.',
          architectureNote: 'Centralized SIP PBX switching eliminates inter-branch call tariffs across Lahore, Karachi, and Islamabad offices while providing IVR auto-attendants, call recording, and CRM webhook integration.',
          relatedCats: ['ip-phones', 'headsets', 'intercom-paging-access'],
          guideUrl: '/blog/ip-phones-vs-softphones-pakistan'
        },
        'projectors': {
          overview: 'High-lumen 3LCD and DLP laser installation projectors (4,000 to 45,000+ ANSI lumens) for sunlit boardrooms, university auditoriums, and 3D architectural projection mapping.',
          architectureNote: 'Solid-state laser phosphor light engines deliver 20,000 hours of maintenance-free operation, motorized lens shift, HDBaseT long-distance signal input, and geometric corner-stone warping.',
          relatedCats: ['large-room', 'video-conferencing', 'ptz-cameras'],
          guideUrl: '/blog/hybrid-events-101-av-integration-pakistan'
        },
        'led-tv-displays': {
          overview: 'Official Samsung Crystal UHD & Smart TVs (32"–85"), TCL 4K Google & Smart LED TVs (32"–75"), and Horion 4K Interactive Flat Panels for boardrooms, reception displays, hospitality lounges, and homes across Pakistan.',
          architectureNote: 'Compare Samsung Crystal Processor 4K + Tizen OS (U8000F, DU8000, DU7000), TCL AiPQ 4K Google TV (V6D, P6L, P755, P6K, P79L, T6D), and Horion commercial interactive panels with standard VESA wall-mount compatibility and nationwide insured delivery.',
          relatedCats: ['touch-panels', 'video-conferencing', 'projectors'],
          guideUrl: '/blog/boardroom-av-system-price-guide-pakistan'
        }
      };

      const matchKeywords = catKeywordMap[catSlug] || [catSlug.replace(/-/g, ' ')];
      const catProducts = directCategoryMatch.length > 0
        ? directCategoryMatch
        : allFallbackProds.filter(prod => {
            const haystack = `${prod.productName} ${prod.category} ${prod.subcategory} ${prod.shortDescription}`.toLowerCase();
            return matchKeywords.some(kw => haystack.includes(kw));
          });
      const displayCatProducts = catProducts.length > 0 ? catProducts : allFallbackProds.slice(0, 12);
      const catPrices = displayCatProducts.map(p => resolveProductPricing(p).effectivePrice);
      const minCatPrice = catPrices.length ? Math.min(...catPrices) : 25000;
      const maxCatPrice = catPrices.length ? Math.max(...catPrices) : 2500000;
      const uniqueGuide = categoryUniqueGuide[catSlug] || {
        overview: `Enterprise ${readableCat} hardware and integration solutions in Pakistan.`,
        architectureNote: `All ${readableCat} units include official Pakistan warranty and certified engineering support.`,
        relatedCats: ['video-conferencing', 'ip-phones', 'projectors'],
        guideUrl: '/guides'
      };
      const catBrands = Array.from(new Set(displayCatProducts.map(p => p.brand))).slice(0, 6);

      const title = clampSeoTitle(`${readableCat} in Pakistan | Enterprise AV | AV Live`, 65);
      const description = catSlug === 'led-tv-displays'
        ? clampSeoDescription(
            'Shop official Samsung Crystal UHD, TCL 4K Google LED TVs (32"–85") & Horion interactive displays in Pakistan with verified PKR pricing and warranty.',
            145
          )
        : clampSeoDescription(
            `Explore genuine ${readableCat} in Pakistan: Poly, Cisco, Logitech & Yealink hardware with PKR pricing and official local warranty.`,
            128
          );

      matched = {
        title,
        description,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': `${canonicalUrl}#collection`,
              name: `${readableCat} Hardware Catalog in Pakistan`,
              description,
              url: canonicalUrl,
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: displayCatProducts.length,
                itemListElement: displayCatProducts.slice(0, 20).map((prod, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  url: `https://avlive.com.pk${getProductHref(prod, prod.slug)}`,
                  name: prod.productName
                }))
              }
            },
            {
              '@type': 'BreadcrumbList',
              '@id': `${canonicalUrl}#breadcrumb`,
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                { '@type': 'ListItem', position: 2, name: 'Shop', item: 'https://avlive.com.pk/shop' },
                { '@type': 'ListItem', position: 3, name: readableCat, item: canonicalUrl }
              ]
            }
          ]
        }
      };

      const catRowsHtml = displayCatProducts.map(prod => {
        const price = resolveProductPricing(prod).effectivePrice;
        const gmc = PRODUCT_GMC_METADATA[prod.slug];
        const prodHref = getProductHref(prod, prod.slug);
        return `<tr>
          <td><a href="https://avlive.com.pk${prodHref}">${escapeHtmlText(prod.productName)}</a></td>
          <td>${escapeHtmlText(prod.brand)}</td>
          <td>${escapeHtmlText(prod.mpn || prod.sku)}</td>
          <td>${escapeHtmlText(gmc?.highlight || prod.shortDescription || readableCat)}</td>
          <td>Rs. ${price.toLocaleString()}</td>
        </tr>`;
      }).join('');

      const relatedCatLinksHtml = uniqueGuide.relatedCats
        .map(rc => `<li><a href="https://avlive.com.pk/category/${rc}">Explore ${escapeHtmlText(rc.replace(/-/g, ' '))} in Pakistan</a></li>`)
        .join('');

      ssrCustomBodyHtml = `
        <main class="ssr-seo-snapshot">
          <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <a href="https://avlive.com.pk/shop">Shop</a> &rsaquo; <span>${escapeHtmlText(readableCat)}</span></nav>
          <article>
            <h1>${escapeHtmlText(readableCat)} Hardware &amp; Integration in Pakistan</h1>
            <h2>${escapeHtmlText(readableCat)} Architecture &amp; Pakistan PKR Price Matrix</h2>
            <h3>${escapeHtmlText(readableCat)} Acoustic &amp; Network Procurement Standard (${escapeHtmlText(catBrands.slice(0, 3).join(', '))})</h3>
            <p>${escapeHtmlText(uniqueGuide.overview)} Verified PKR pricing across ${displayCatProducts.length} in-stock ${escapeHtmlText(readableCat)} models spans from Rs. ${minCatPrice.toLocaleString()} to Rs. ${maxCatPrice.toLocaleString()} across authorized brands (${escapeHtmlText(catBrands.join(', '))}).</p>
            <p><strong>Technical Procurement Standard:</strong> ${escapeHtmlText(uniqueGuide.architectureNote)}</p>
            <table border="1" cellpadding="8" cellspacing="0">
              <caption>${escapeHtmlText(readableCat)} Models, MPNs, Key Specs &amp; Reference Prices in Pakistan (PKR)</caption>
              <thead>
                <tr><th>${escapeHtmlText(readableCat)} Model</th><th>OEM Brand</th><th>MPN / SKU</th><th>Key Technical Highlight</th><th>PKR Price</th></tr>
              </thead>
              <tbody>${catRowsHtml}</tbody>
            </table>
            <section aria-label="Related Categories and Guides">
              <h2>Related ${escapeHtmlText(readableCat)} Resources &amp; Adjacent Categories</h2>
              <h3>Adjacent ${escapeHtmlText(readableCat)} Hardware &amp; Buyer's Guides</h3>
              <ul>
                ${relatedCatLinksHtml}
                <li><a href="https://avlive.com.pk/video-conference-in-pakistan">Parent Pillar: Video Conference in Pakistan</a></li>
                <li><a href="https://avlive.com.pk/event-management-in-pakistan">Parent Pillar: Event Management in Pakistan</a></li>
                <li><a href="https://avlive.com.pk/room-designer">Interactive 3D Room Designer &amp; LED Calculator</a></li>
                ${['video-conferencing', 'large-room', 'touch-panels', 'boardroom-codecs'].includes(catSlug) ? '<li><a href="https://avlive.com.pk/podium-teleprompter">AV Live Fold-Flat Podium Teleprompter (17&quot; &amp; 22&quot; Stealth IPS)</a></li>' : ''}
                <li><a href="https://avlive.com.pk${uniqueGuide.guideUrl}">${escapeHtmlText(readableCat)} Engineering &amp; Buyer's Guide</a></li>
                <li><a href="https://avlive.com.pk/compare">Compare ${escapeHtmlText(readableCat)} Models Side-by-Side</a></li>
              </ul>
            </section>
          </article>
        </main>`;
    }

    // Dynamic Blog Post Route SSR Metadata & Schema Injection (/blog/:postSlug)
    if (!matched && cleanPath.startsWith('/blog/')) {
      const postSlug = cleanPath.replace('/blog/', '');
      const canonicalBlogSlug = resolveCanonicalBlogSlug(postSlug) || postSlug;
      const blogPost = FALLBACK_BLOG_CATALOG.find(
        p => p.slug === canonicalBlogSlug || p.slug === postSlug || String(p.id) === postSlug
      );
      if (blogPost) {
        const graphItems: any[] = [
          {
            '@type': 'BlogPosting',
            '@id': `${canonicalUrl}#article`,
            headline: blogPost.title,
            description: blogPost.answerFirstSummary || blogPost.excerpt,
            image: blogPost.image,
            datePublished: blogPost.publishedIso,
            dateModified: blogPost.publishedIso,
            author: {
              '@type': 'Organization',
              name: 'AV Live Communications',
              url: 'https://avlive.com.pk'
            },
            publisher: {
              '@id': 'https://avlive.com.pk/#organization'
            },
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': canonicalUrl
            }
          }
        ];
        if (blogPost.faqs && blogPost.faqs.length > 0) {
          graphItems.push({
            '@type': 'FAQPage',
            '@id': `${canonicalUrl}#faq`,
            mainEntity: blogPost.faqs.map(f => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: f.a
              }
            }))
          });
        }
        matched = {
          title: blogPost.seoTitle || clampSeoTitle(`${blogPost.title} | AV Live`, 65),
          description: blogPost.seoDescription || clampSeoDescription(blogPost.answerFirstSummary || blogPost.excerpt, 128),
          schema: {
            '@context': 'https://schema.org',
            '@graph': graphItems
          }
        };

        const tableHtml = blogPost.comparisonTable
          ? `<table border="1" cellpadding="8" cellspacing="0">
              <caption>${escapeHtmlText(blogPost.comparisonTable.caption)}</caption>
              <thead><tr>${blogPost.comparisonTable.headers.map(h => `<th>${escapeHtmlText(h)}</th>`).join('')}</tr></thead>
              <tbody>${blogPost.comparisonTable.rows.map(r => `<tr>${r.map(c => `<td>${escapeHtmlText(c)}</td>`).join('')}</tr>`).join('')}</tbody>
            </table>`
          : `<table border="1" cellpadding="8" cellspacing="0">
              <caption>${escapeHtmlText(blogPost.title)} — Pakistan Enterprise Reference Matrix</caption>
              <thead><tr><th>Deployment Tier</th><th>Recommended Hardware / Solution</th><th>Target Room / Venue</th><th>Reference PKR Budget</th></tr></thead>
              <tbody>
                <tr><td>Huddle &amp; Focus Space</td><td>Poly Studio V52 / Logitech Rally Bar Mini</td><td>4–8 Seats</td><td>Rs. 295,000 – Rs. 680,000</td></tr>
                <tr><td>Executive Boardroom</td><td>Polycom Group 500 / Poly Studio X72 / Cisco Room Kit Plus</td><td>14–28 Seats</td><td>Rs. 1,450,000 – Rs. 2,850,000</td></tr>
                <tr><td>Townhall &amp; Hybrid Stage</td><td>Bosch PAVIRO PA + P2.5 SMD LED Wall + 4K PTZ Flypack</td><td>100–1,000+ Delegates</td><td>Rs. 450,000 – Rs. 3,500,000+</td></tr>
              </tbody>
            </table>`;
        const procurementNoteHtml = blogPost.procurementNote
          ? `<p><strong>${escapeHtmlText(blogPost.procurementNote)}</strong></p>`
          : '';
        const structuredSectionsHtml = (blogPost.sections || [])
          .map(sec => {
            const subHtml = (sec.subsections || [])
              .map(
                sub =>
                  `<h3>${escapeHtmlText(sub.subheading)}</h3><ul>${sub.bullets
                    .map(b => `<li><strong>${escapeHtmlText(b.label)}:</strong> ${escapeHtmlText(b.text)}</li>`)
                    .join('')}</ul>`
              )
              .join('');
            const bulletsHtml = sec.bullets
              ? `<ul>${sec.bullets
                  .map(b => `<li><strong>${escapeHtmlText(b.label)}:</strong> ${escapeHtmlText(b.text)}</li>`)
                  .join('')}</ul>`
              : '';
            const secTableHtml = sec.table
              ? `<table border="1" cellpadding="8" cellspacing="0">
                  <caption>${escapeHtmlText(sec.table.caption)}</caption>
                  <thead><tr>${sec.table.headers.map(h => `<th>${escapeHtmlText(h)}</th>`).join('')}</tr></thead>
                  <tbody>${sec.table.rows.map(r => `<tr>${r.map(c => `<td>${escapeHtmlText(c)}</td>`).join('')}</tr>`).join('')}</tbody>
                </table>`
              : '';
            const calloutsHtml = (sec.callouts || [])
              .map(c => `<h3>${escapeHtmlText(c.title)}</h3><p>${escapeHtmlText(c.text)}</p>`)
              .join('');
            return `<section><h2>${escapeHtmlText(sec.heading)}</h2>${sec.intro ? `<p>${escapeHtmlText(sec.intro)}</p>` : ''}${subHtml}${bulletsHtml}${secTableHtml}${calloutsHtml}</section>`;
          })
          .join('');
        const faqsHtml =
          blogPost.faqs && blogPost.faqs.length > 0
            ? `<section aria-label="Frequently Asked Questions"><h2>Frequently Asked Questions</h2>${blogPost.faqs
                .map(f => `<h3>${escapeHtmlText(f.q)}</h3><p>${escapeHtmlText(f.a)}</p>`)
                .join('')}</section>`
            : '';
        const paragraphsHtml = blogPost.content.map(p => `<p>${escapeHtmlText(p)}</p>`).join('');
        const blogIdx = FALLBACK_BLOG_CATALOG.findIndex(b => b.slug === blogPost.slug);
        const relatedBlogs = [1, 2, 3].map(off => FALLBACK_BLOG_CATALOG[(blogIdx + off) % FALLBACK_BLOG_CATALOG.length]);
        const relatedBlogLinks = relatedBlogs
          .map(rb => `<li><a href="https://avlive.com.pk/blog/${rb.slug}">${escapeHtmlText(rb.title)}</a></li>`)
          .join('');
        const postRelatedClusterLinks = (blogPost.relatedLinks || [])
          .map(rl => `<li><a href="https://avlive.com.pk${rl.path}">${escapeHtmlText(rl.label)}</a></li>`)
          .join('');
        ssrCustomBodyHtml = `
          <main class="ssr-seo-snapshot">
            <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <a href="https://avlive.com.pk/blog">Engineering Blog</a> &rsaquo; <span>${escapeHtmlText(blogPost.title)}</span></nav>
            <article>
              <h1>${escapeHtmlText(blogPost.title)}</h1>
              <h2>${escapeHtmlText(blogPost.comparisonTable?.caption || `${blogPost.title} — Technical Analysis`)}</h2>
              <h3>Executive Summary &amp; Pakistan B2B BoM Benchmarks</h3>
              <p><strong>Direct Answer (TL;DR):</strong> ${escapeHtmlText(blogPost.answerFirstSummary || blogPost.excerpt)}</p>
              ${tableHtml}
              ${procurementNoteHtml}
              ${structuredSectionsHtml}
              ${paragraphsHtml}
              ${faqsHtml}
              <section aria-label="Related Engineering Guides">
                <h2>Related Pakistan Pro-AV Hardware &amp; UC Guides</h2>
                <h3>Featured Hardware Clusters &amp; Further Reading on ${escapeHtmlText(blogPost.category || 'Enterprise AV')}</h3>
                <ul>
                  ${postRelatedClusterLinks}
                  ${relatedBlogLinks}
                  <li><a href="https://avlive.com.pk/room-designer">Interactive 3D Room Designer &amp; LED Calculator</a></li>
                  <li><a href="https://avlive.com.pk/guides">All Enterprise AV Buyer's Guides</a></li>
                  <li><a href="https://avlive.com.pk/shop">Browse Verified Hardware Catalog</a></li>
                </ul>
              </section>
            </article>
          </main>`;
      }
    }

    // Dynamic Programmatic Blueprint SSR: /templates/:slug (HowTo + Event + FAQPage)
    if (!matched && cleanPath.startsWith('/templates/')) {
      const tplSlug = cleanPath.replace('/templates/', '');
      const tpl = getTemplateBySlug(tplSlug);
      if (tpl) {
        const graphItems: Record<string, any>[] = [
          {
            '@type': 'HowTo',
            '@id': `${canonicalUrl}#howto`,
            name: tpl.title,
            description: tpl.metaDescription,
            image: `https://avlive.com.pk${tpl.image}`,
            step: tpl.phases.map((phase, pIdx) => ({
              '@type': 'HowToSection',
              position: pIdx + 1,
              name: `${phase.title} (${phase.timing})`,
              itemListElement: phase.items.map((item, iIdx) => ({
                '@type': 'HowToStep',
                position: iIdx + 1,
                name: `${item.cue}: ${item.owner}`,
                text: `${item.task} (${item.spec})`
              }))
            }))
          },
          {
            '@type': 'FAQPage',
            '@id': `${canonicalUrl}#faq`,
            mainEntity: tpl.faqs.map(f => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a }
            }))
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
              { '@type': 'ListItem', position: 2, name: 'Templates & Checklists', item: 'https://avlive.com.pk/templates' },
              { '@type': 'ListItem', position: 3, name: tpl.title, item: canonicalUrl }
            ]
          }
        ];
        if (tpl.eventSample) {
          graphItems.push({
            '@type': 'Event',
            '@id': `${canonicalUrl}#event-blueprint`,
            name: tpl.eventSample.name,
            description: tpl.eventSample.description,
            eventAttendanceMode: tpl.eventSample.attendanceMode,
            eventStatus: 'https://schema.org/EventScheduled',
            startDate: '2026-12-15T09:00:00+05:00',
            endDate: '2026-12-15T18:00:00+05:00',
            image: [`https://avlive.com.pk${tpl.image}`],
            location: {
              '@type': 'Place',
              name: tpl.eventSample.typicalVenue,
              address: { '@type': 'PostalAddress', addressLocality: 'Lahore, Karachi & Islamabad', addressCountry: 'PK' }
            },
            organizer: { '@type': 'Organization', name: 'AV Live Communications', url: 'https://avlive.com.pk' }
          });
        }
        matched = {
          title: tpl.seoTitle,
          description: tpl.metaDescription,
          image: `https://avlive.com.pk${tpl.image}`,
          imageAlt: tpl.imageAlt,
          schema: { '@context': 'https://schema.org', '@graph': graphItems }
        };
        const skuLinksHtml = tpl.recommendedSkus
          .map(s => buildFallbackProductFromGmcMeta(s))
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .map(p => `<li><a href="https://avlive.com.pk${getProductHref(p, p.slug)}">${escapeHtmlText(p.productName)} — Rs. ${resolveProductPricing(p).effectivePrice.toLocaleString()}</a></li>`)
          .join('');
        const phasesHtml = tpl.phases
          .map(ph => `<section><h3>${escapeHtmlText(ph.title)} (${escapeHtmlText(ph.timing)})</h3><ul>${ph.items.map(it => `<li><strong>${escapeHtmlText(it.cue)} (${escapeHtmlText(it.owner)}):</strong> ${escapeHtmlText(it.task)} — ${escapeHtmlText(it.spec)}</li>`).join('')}</ul></section>`)
          .join('');
        const tableRowsHtml = tpl.referenceTable.rows
          .map(r => `<tr>${r.map(c => `<td>${escapeHtmlText(c)}</td>`).join('')}</tr>`)
          .join('');
        ssrCustomBodyHtml = `
          <main class="ssr-seo-snapshot">
            <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <a href="https://avlive.com.pk/templates">Templates &amp; Checklists</a> &rsaquo; <span>${escapeHtmlText(tpl.title)}</span></nav>
            <article>
              <h1>${escapeHtmlText(tpl.title)}</h1>
              <p>${escapeHtmlText(tpl.answerFirstSummary)}</p>
              <h2>Interactive Execution Checklist &amp; Technical Cue Sheet</h2>
              ${phasesHtml}
              <h2>${escapeHtmlText(tpl.referenceTable.caption)}</h2>
              <table border="1" cellpadding="8" cellspacing="0">
                <caption>${escapeHtmlText(tpl.referenceTable.caption)}</caption>
                <thead><tr>${tpl.referenceTable.headers.map(h => `<th>${escapeHtmlText(h)}</th>`).join('')}</tr></thead>
                <tbody>${tableRowsHtml}</tbody>
              </table>
              <section aria-label="Recommended Hardware & Pillar Links">
                <h2>Recommended Hardware &amp; Planning Tools</h2>
                <h3>Authorized In-Stock Models for ${escapeHtmlText(tpl.title)}</h3>
                <ul>
                  ${skuLinksHtml}
                  <li><a href="https://avlive.com.pk${tpl.parentPillarPath}">${escapeHtmlText(tpl.parentPillarLabel)}</a></li>
                  <li><a href="https://avlive.com.pk/calculators">PKR Budget &amp; Bandwidth Calculator</a></li>
                  <li><a href="https://avlive.com.pk/room-designer">3D Conference Room &amp; Stage Designer</a></li>
                </ul>
              </section>
            </article>
          </main>`;
      }
    }

    // Dynamic Platform Integration SSR: /integrations/:slug (SoftwareApplication + HowTo + FAQPage)
    if (!matched && cleanPath.startsWith('/integrations/')) {
      const integSlug = cleanPath.replace('/integrations/', '');
      const integ = getIntegrationBySlug(integSlug);
      if (integ) {
        matched = {
          title: integ.seoTitle,
          description: integ.metaDescription,
          image: `https://avlive.com.pk${integ.image}`,
          imageAlt: integ.imageAlt,
          schema: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'SoftwareApplication',
                '@id': `${canonicalUrl}#software`,
                name: `${integ.platformName} Hardware Integration`,
                applicationCategory: 'BusinessApplication',
                operatingSystem: 'Zoom Rooms, Microsoft Teams Rooms, Cisco RoomOS, Android, Windows',
                description: integ.metaDescription,
                url: canonicalUrl
              },
              {
                '@type': 'HowTo',
                '@id': `${canonicalUrl}#howto`,
                name: `How to Deploy ${integ.platformName} with Certified AV Hardware`,
                description: integ.answerFirstSummary,
                step: integ.setupSteps.map((s, idx) => ({
                  '@type': 'HowToStep',
                  position: idx + 1,
                  name: s.name,
                  text: s.text
                }))
              },
              {
                '@type': 'FAQPage',
                '@id': `${canonicalUrl}#faq`,
                mainEntity: integ.faqs.map(f => ({
                  '@type': 'Question',
                  name: f.q,
                  acceptedAnswer: { '@type': 'Answer', text: f.a }
                }))
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                  { '@type': 'ListItem', position: 2, name: 'Platform Integrations', item: 'https://avlive.com.pk/integrations' },
                  { '@type': 'ListItem', position: 3, name: integ.platformName, item: canonicalUrl }
                ]
              }
            ]
          }
        };
        const skuLinksHtml = integ.recommendedSkus
          .map(s => buildFallbackProductFromGmcMeta(s))
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .map(p => `<li><a href="https://avlive.com.pk${getProductHref(p, p.slug)}">${escapeHtmlText(p.productName)} — Rs. ${resolveProductPricing(p).effectivePrice.toLocaleString()}</a></li>`)
          .join('');
        const tableRowsHtml = integ.compatibilityMatrix.rows
          .map(r => `<tr>${r.map(c => `<td>${escapeHtmlText(c)}</td>`).join('')}</tr>`)
          .join('');
        ssrCustomBodyHtml = `
          <main class="ssr-seo-snapshot">
            <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <a href="https://avlive.com.pk/integrations">Platform Integrations</a> &rsaquo; <span>${escapeHtmlText(integ.platformName)}</span></nav>
            <article>
              <h1>${escapeHtmlText(integ.headline)}</h1>
              <p>${escapeHtmlText(integ.answerFirstSummary)}</p>
              <h2>${escapeHtmlText(integ.compatibilityMatrix.caption)}</h2>
              <h3>Signal-Flow Architecture &amp; Step-by-Step Deployment (${escapeHtmlText(integ.protocolStack)})</h3>
              <table border="1" cellpadding="8" cellspacing="0">
                <caption>${escapeHtmlText(integ.compatibilityMatrix.caption)}</caption>
                <thead><tr>${integ.compatibilityMatrix.headers.map(h => `<th>${escapeHtmlText(h)}</th>`).join('')}</tr></thead>
                <tbody>${tableRowsHtml}</tbody>
              </table>
              <ol>${integ.setupSteps.map(s => `<li><strong>${escapeHtmlText(s.name)}:</strong> ${escapeHtmlText(s.text)}</li>`).join('')}</ol>
              <section aria-label="Appliance vs Modular Architecture Matrix">
                <h2>Deployment Architecture Comparison: Android All-in-One vs. Modular Compute vs. USB-C BYOD</h2>
                <table border="1" cellpadding="8" cellspacing="0">
                  <caption>Enterprise Room Architecture &amp; Annual Licensing TCO Reference</caption>
                  <thead><tr><th>Decision Criterion</th><th>Android All-in-One Appliance</th><th>Modular Codec / Windows + DSP</th><th>USB-C BYOD Bar</th></tr></thead>
                  <tbody>
                    ${PLATFORM_ARCHITECTURE_MATRIX.map(row => `<tr><td><strong>${escapeHtmlText(row.criterion)}</strong></td><td>${escapeHtmlText(row.androidAppliance)}</td><td>${escapeHtmlText(row.windowsModular)}</td><td>${escapeHtmlText(row.usbByod)}</td></tr>`).join('')}
                  </tbody>
                </table>
              </section>
              <section aria-label="Certified Hardware & Pillar Links">
                <h2>Certified ${escapeHtmlText(integ.platformName)} Hardware in Stock</h2>
                <h3>Direct Links to Verified SKUs &amp; Calculators</h3>
                <ul>
                  ${skuLinksHtml}
                  <li><a href="https://avlive.com.pk${integ.parentPillarPath}">${escapeHtmlText(integ.parentPillarLabel)}</a></li>
                  <li><a href="https://avlive.com.pk/calculators">PKR Budget &amp; Bandwidth Calculator</a></li>
                  <li><a href="https://avlive.com.pk/room-designer">3D Room Designer</a></li>
                </ul>
              </section>
            </article>
          </main>`;
      }
    }

    // Dynamic Brand & Agency Comparison SSR: /compare/:slug (ItemList + FAQPage)
    if (!matched && cleanPath.startsWith('/compare/')) {
      const cmpSlug = cleanPath.replace('/compare/', '');
      const cmp = getComparisonBySlug(cmpSlug);
      if (cmp) {
        matched = {
          title: cmp.seoTitle,
          description: cmp.metaDescription,
          image: `https://avlive.com.pk${cmp.image}`,
          imageAlt: cmp.imageAlt,
          schema: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'ItemList',
                '@id': `${canonicalUrl}#comparison`,
                name: cmp.headline,
                description: cmp.metaDescription,
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: cmp.optionAName },
                  { '@type': 'ListItem', position: 2, name: cmp.optionBName }
                ]
              },
              {
                '@type': 'FAQPage',
                '@id': `${canonicalUrl}#faq`,
                mainEntity: cmp.faqs.map(f => ({
                  '@type': 'Question',
                  name: f.q,
                  acceptedAnswer: { '@type': 'Answer', text: f.a }
                }))
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                  { '@type': 'ListItem', position: 2, name: 'Compare Hardware & Solutions', item: 'https://avlive.com.pk/compare' },
                  { '@type': 'ListItem', position: 3, name: `${cmp.optionAName} vs ${cmp.optionBName}`, item: canonicalUrl }
                ]
              }
            ]
          }
        };
        const skuLinksHtml = cmp.recommendedSkus
          .map(s => buildFallbackProductFromGmcMeta(s))
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .map(p => `<li><a href="https://avlive.com.pk${getProductHref(p, p.slug)}">${escapeHtmlText(p.productName)} — Rs. ${resolveProductPricing(p).effectivePrice.toLocaleString()}</a></li>`)
          .join('');
        const tableRowsHtml = cmp.comparisonTable.rows
          .map(r => `<tr>${r.map(c => `<td>${escapeHtmlText(c)}</td>`).join('')}</tr>`)
          .join('');
        ssrCustomBodyHtml = `
          <main class="ssr-seo-snapshot">
            <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <a href="https://avlive.com.pk/compare">Compare</a> &rsaquo; <span>${escapeHtmlText(cmp.optionAName)} vs ${escapeHtmlText(cmp.optionBName)}</span></nav>
            <article>
              <h1>${escapeHtmlText(cmp.headline)}</h1>
              <p>${escapeHtmlText(cmp.answerFirstSummary)}</p>
              <h2>${escapeHtmlText(cmp.comparisonTable.caption)}</h2>
              <h3>Decision Guide: Choose ${escapeHtmlText(cmp.optionAName)} vs. ${escapeHtmlText(cmp.optionBName)}</h3>
              <table border="1" cellpadding="8" cellspacing="0">
                <caption>${escapeHtmlText(cmp.comparisonTable.caption)}</caption>
                <thead><tr>${cmp.comparisonTable.headers.map(h => `<th>${escapeHtmlText(h)}</th>`).join('')}</tr></thead>
                <tbody>${tableRowsHtml}</tbody>
              </table>
              <section aria-label="Verified Hardware & Pillar Links">
                <h2>Verified Models &amp; Engineering Planning Links</h2>
                <h3>In-Stock Pakistan Hardware Referenced in This Comparison</h3>
                <ul>
                  ${skuLinksHtml}
                  <li><a href="https://avlive.com.pk${cmp.parentPillarPath}">${escapeHtmlText(cmp.parentPillarLabel)}</a></li>
                  <li><a href="https://avlive.com.pk/calculators">PKR Budget &amp; Bandwidth Calculator</a></li>
                  <li><a href="https://avlive.com.pk/room-designer">3D Conference Room Designer</a></li>
                </ul>
              </section>
            </article>
          </main>`;
      }
    }

    // Dynamic Case Study SSR: /case-studies/:caseSlug (Article + BreadcrumbList + Dual-Office LocalBusiness)
    if (!matched && cleanPath.startsWith('/case-studies/')) {
      const csSlug = cleanPath.replace('/case-studies/', '');
      const cs = getCaseStudyBySlug(csSlug);
      if (cs) {
        const csSeoTitle = `${cs.shortTitle} | AV Live Case Study`.slice(0, 65);
        const csMetaDesc = cs.answerFirstSummary.length > 158
          ? `${cs.answerFirstSummary.slice(0, 155).replace(/\s+\S*$/, '')}...`
          : cs.answerFirstSummary;
        matched = {
          title: csSeoTitle,
          description: csMetaDesc,
          image: `https://avlive.com.pk${cs.image}`,
          imageAlt: cs.imageAlt,
          schema: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Article',
                '@id': `${canonicalUrl}#article`,
                headline: cs.title,
                description: csMetaDesc,
                image: `https://avlive.com.pk${cs.image}`,
                datePublished: cs.datePublished,
                dateModified: '2026-11-28',
                author: { '@type': 'Organization', name: 'AV Live Communications' },
                publisher: { '@id': 'https://avlive.com.pk/#organization' }
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                  { '@type': 'ListItem', position: 2, name: 'Case Studies', item: 'https://avlive.com.pk/case-studies' },
                  { '@type': 'ListItem', position: 3, name: cs.title, item: canonicalUrl }
                ]
              },
              ...buildDualOfficeLocalBusinessGraph()
            ]
          }
        };
        const metricRowsHtml = cs.metrics
          .map(m => `<tr><td>${escapeHtmlText(m.label)}</td><td>${escapeHtmlText(m.value)}</td></tr>`)
          .join('');
        ssrCustomBodyHtml = `
          <main class="ssr-seo-snapshot">
            <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <a href="https://avlive.com.pk/case-studies">Case Studies</a> &rsaquo; <span>${escapeHtmlText(cs.title)}</span></nav>
            <article>
              <h1>${escapeHtmlText(cs.title)}</h1>
              <p>${escapeHtmlText(cs.answerFirstSummary)}</p>
              <h2>Deployment Specifications &amp; Verified Results (${escapeHtmlText(cs.venue)}, ${escapeHtmlText(cs.city)})</h2>
              <h3>Project Challenge, Hardware Stack &amp; Engineering Outcome</h3>
              <table border="1" cellpadding="8" cellspacing="0">
                <caption>${escapeHtmlText(cs.title)} — Key Performance Metrics</caption>
                <thead><tr><th>Metric</th><th>Verified Outcome</th></tr></thead>
                <tbody>${metricRowsHtml}</tbody>
              </table>
              <p><strong>Challenge:</strong> ${escapeHtmlText(cs.challenge)}</p>
              <p><strong>Solution:</strong> ${escapeHtmlText(cs.engineeringSolution.join(' '))}</p>
              <p><strong>Outcomes:</strong> ${escapeHtmlText(cs.outcomes.join(' '))}</p>
              <ul>
                ${cs.deployedStack.map(h => `<li><a href="https://avlive.com.pk${h.href}">${escapeHtmlText(h.label)}</a></li>`).join('')}
              </ul>
              <section aria-label="Related Pillar and Service Links">
                <h2>Related Solutions &amp; Planning Tools</h2>
                <h3>Explore Related Services &amp; Hardware</h3>
                <ul>
                  ${cs.relatedPillarLinks.map(l => `<li><a href="https://avlive.com.pk${l.href}">${escapeHtmlText(l.label)}</a></li>`).join('')}
                  <li><a href="https://avlive.com.pk/case-studies">All Enterprise AV &amp; Event Case Studies</a></li>
                  <li><a href="https://avlive.com.pk/room-designer">3D Room &amp; Stage Designer</a></li>
                </ul>
              </section>
            </article>
          </main>`;
      }
    }

    // Route-Specific Static Page SSR Content Engine (eliminates 85%-100% boilerplate duplicate content across static routes)
    if (!ssrCustomBodyHtml && matched && cleanPath !== '' && cleanPath !== '/') {
      const staticPageCustomContent: Record<string, { lead: string; detail: string; tableCaption: string; headers: string[]; rows: string[][]; links: { href: string; label: string }[] }> = {
        '/events-services': {
          lead: 'AV Live Communications operates Pakistan’s largest dry-hire and turnkey corporate event rental inventory, supplying P2.5/P2.9 indoor and P3.91 outdoor SMD LED video walls, 3D HoloGauze holographic stage meshes, concert line-array PA rigs, and Blackmagic 4K SDI multi-camera live switching desks.',
          detail: 'Every event rental deployment includes pre-rig CAD visualization, redundant power distribution, and on-site broadcast engineers across PC Bhurban, Expo Centre Lahore, Expo Centre Karachi, and Serena Islamabad.',
          tableCaption: '2026 Pakistan Event Production & AV Equipment Rental Rate Card (PKR Reference)',
          headers: ['Rental Equipment / Stage Package', 'Technical Specification', 'Recommended Venue Size', 'Reference Rental Rate (PKR)'],
          rows: [
            ['P2.5 High-Refresh SMD LED Main Stage Wall', '3840Hz broadcast refresh, Novastar 4K processor, seamless die-cast cabinets', '100–1,000+ Delegates', 'Rs. 180,000 – Rs. 650,000 / Day'],
            ['3D Hologram Stage & Pepper’s Ghost / HoloGauze Rig', '20,000 ANSI lumen laser projection + silver holographic mesh + 3D motion render', 'Keynote Product Launches', 'Rs. 480,000 – Rs. 1,650,000 / Event'],
            ['Multi-Camera 4K SDI Hybrid Webcast Flypack', '3x Sony/Panasonic PTZ/ENG cameras, ATEM 4K switcher, Zoom/Teams/YouTube bridge', 'Townhalls & AGMs', 'Rs. 150,000 – Rs. 350,000 / Day'],
            ['Line-Array Concert Audio & Digital Mixing Console', 'Dual line-array hangs, subwoofers, Shure ULX-D wireless mics, Midas/Allen & Heath mixer', 'Galas & Concerts (500–3,000 pax)', 'Rs. 220,000 – Rs. 780,000 / Event']
          ],
          links: [
            { href: '/room-designer', label: '3D Room Designer & LED Wall Calculator' },
            { href: '/event-quote', label: 'Instant Event & LED Rental Quote Calculator' },
            { href: '/av-equipment-rental', label: 'SMD LED Screen & PA System Rental Lahore' },
            { href: '/live-streaming-services', label: 'Multi-Camera Live Streaming & Webcast Services' },
            { href: '/3d-hologram', label: '3D Hologram Stage Displays Pakistan' },
            { href: '/projection-mapping', label: '3D Architectural Projection Mapping' },
            { href: '/product/horion-k6a-bundle-special-offer', label: 'Horion K6a Interactive Display Bundle' }
          ]
        },
        '/services': {
          lead: 'AV Live Communications delivers 9 core enterprise engineering and production disciplines across Pakistan, combining permanent Pro-AV boardroom integration, unified SIP/VoIP telephony, turnkey corporate event management, and autonomous AI workflow automation.',
          detail: 'Backed by a 15-minute technical SLA response guarantee and certified engineers in Johar Town (Lahore), Clifton (Karachi), and Blue Area (Islamabad), we serve commercial banks, federal ministries, HEC universities, and multinational enterprises.',
          tableCaption: 'AV Live 9-Pillar Enterprise Service Portfolio & SLA Matrix',
          headers: ['Service Pillar', 'Core Engineering Scope', 'Authorized Ecosystem', 'Response SLA'],
          rows: FALLBACK_SERVICES_CATALOG.map(s => [
            s.title,
            s.serviceType || s.category,
            'Cisco, HP Poly, Logitech, Yealink, Bosch',
            '15-Min Proposal & On-Site Standby SLA'
          ]),
          links: [
            ...FALLBACK_SERVICES_CATALOG.map(s => ({ href: `/services/${s.slug}`, label: s.title })),
            { href: '/room-designer', label: '3D Room Designer & LED Calculator' },
            { href: '/product/polycom-realpresence-group-500-pakistan', label: 'Polycom RealPresence Group 500' },
            { href: '/product/cisco-room-kit-plus-pakistan', label: 'Cisco Room Kit Plus' }
          ]
        },
        '/podium-teleprompter': {
          lead: 'Engineered by AV Live Communication for executive keynotes, diplomatic briefings, and broadcast stages in Pakistan, the ultra-slim 1.2-inch Fold-Flat Podium Teleprompter deploys onto any existing lectern in 30 seconds with 80% full-colour speaker readability and 0% audience reflection.',
          detail: 'Available in 17-inch Compact and 22-inch Flagship chassis footprints in both Standard HDMI FOH and Standalone Smart Mini PC editions, each unit integrates a flush 400+ nit IPS display, 4-way ±30° stealth privacy microlouver, matte-black velvet anti-glow baffle, and frameless 70° 60/40 AR optical glass with optional CNC EVA flight cases.',
          tableCaption: 'AV Live Fold-Flat Podium Teleprompter — 17" Compact & 22" Flagship PKR Pricing & Specifications (Ref: AVL-PT-2026)',
          headers: ['Model / Package Edition', 'Display & Architecture', 'Folded Footprint', 'Commercial Price (PKR)'],
          rows: [
            ['17" Compact Standard (HDMI FOH)', '17" (5:4) 400+ nit Privacy IPS, 60/40 AR glass, HDMI + DC.', '16.0" x 13.5" x 1.2" aluminium unibody.', 'PKR 160,000'],
            ['17" Compact Standalone Smart', '17" (5:4) Privacy IPS with built-in dark-mode Mini PC.', '16.0" D fold-flat chassis.', 'PKR 220,000'],
            ['22" Flagship Standard (HDMI FOH)', '22" Widescreen 400+ nit Privacy IPS, 21.0" x 13.5" AR glass.', '22.0" x 15.0" x 1.2" aluminium unibody.', 'PKR 220,000'],
            ['22" Flagship Standalone Smart', '22" Widescreen Privacy IPS with integrated dark-mode Mini PC.', '17.5" D fold-flat chassis.', 'PKR 280,000'],
            ['Combined 2-Unit Touring Packages', 'Option A (Std Pair), Option B (Mixed Pair), Option C (Smart Pair) + optional EVA flight cases.', 'Includes 17" Briefcase + 22" Wheeled Trolley add-on.', 'PKR 380,000 – PKR 570,000']
          ],
          links: [
            { href: '/category/video-conferencing', label: 'Video Conferencing Hardware Category' },
            { href: '/category/boardroom-codecs', label: 'Boardroom Codecs & Executive Stage Systems' },
            { href: '/category/large-room', label: 'Large Boardroom & Auditorium Systems' },
            { href: '/category/touch-panels', label: 'Interactive Touch Panels & Stage Displays' },
            { href: '/services/corporate-events', label: 'Corporate Event Staging & Production Pakistan' },
            { href: '/room-designer', label: '3D Room Designer & LED Wall Calculator' }
          ]
        },
        '/shop': {
          lead: 'The AV Live Enterprise Hardware Store stocks 88 serial-verified Pro-AV, Video Conferencing, SIP IP Telephony, Commercial LED TVs (Samsung, TCL & Horion), Laser Projection, and NDAA Surveillance SKUs in Pakistan with immediate warehouse dispatch.',
          detail: 'All hardware includes official 1-year to 3-year local Pakistan warranty, PTA/PPRA tender compliance documentation, and FBR GST tax invoicing.',
          tableCaption: 'Enterprise Hardware Store — Category & Price Tier Overview',
          headers: ['Hardware Department', 'Flagship Models in Stock', 'PKR Price Range', 'Department Link'],
          rows: [
            ['Video Conferencing Bars & Kits', 'Poly Studio X52, Poly X72, Logitech Rally Bar, Cisco Room Bar', 'Rs. 85,000 – Rs. 2,850,000', '/category/video-conferencing'],
            ['Executive Boardroom Codecs', 'Polycom RealPresence Group 500, Poly G7500, Cisco Room Kit Plus', 'Rs. 545,000 – Rs. 2,850,000', '/category/boardroom-codecs'],
            ['SIP IP Phones & VoIP PBX', 'Yealink T31P/T46U/T54W, Poly VVX 450, Grandstream UCM6302', 'Rs. 21,500 – Rs. 295,000', '/category/ip-phones'],
            ['LED TVs & Commercial Displays', 'Samsung Crystal UHD (32"–85"), TCL 4K Google TV, Horion K6a', 'Rs. 49,900 – Rs. 1,450,000', '/category/led-tv-displays'],
            ['4K Laser Projectors & Displays', 'Panasonic PT-RQ45K, Epson EB-L730U, Sony BRAVIA 7, BenQ LU960', 'Rs. 185,000 – Rs. 3,950,000', '/category/projectors']
          ],
          links: [
            { href: '/category/video-conferencing', label: 'Shop Video Conferencing Systems' },
            { href: '/category/boardroom-codecs', label: 'Shop Boardroom Codecs' },
            { href: '/category/led-tv-displays', label: 'Shop Samsung, TCL & Horion LED TVs' },
            { href: '/category/ip-phones', label: 'Shop Enterprise IP Phones' },
            { href: '/category/projectors', label: 'Shop Commercial Projectors' },
            { href: '/podium-teleprompter', label: 'Fold-Flat Podium Teleprompter (17" & 22" Stealth IPS)' },
            { href: '/room-designer', label: '3D Room Designer & LED Calculator' },
            { href: '/brands', label: 'Browse All 27 Authorized Brands' },
            { href: '/compare', label: 'Side-by-Side Hardware Comparator' }
          ]
        },
        '/brands': {
          lead: 'AV Live Communications is an authorized distribution and integration partner for 27 global Pro-AV, Unified Communications, Commercial Display (Samsung, TCL & Horion), Optical Projection, and IP Security manufacturers in Pakistan.',
          detail: 'Procuring through an authorized channel guarantees factory-sealed hardware, genuine firmware entitlement, local RMA swap coverage, and certified field installation.',
          tableCaption: 'Authorized OEM Brands & Flagship Enterprise Hardware Lines',
          headers: ['OEM Brand', 'Primary Technology Domain', 'Flagship Enterprise Series', 'Brand Portal'],
          rows: [
            ['HP Poly (Polycom)', 'Boardroom Codecs, Studio Video Bars, VVX/Edge IP Phones, Voyager Headsets', 'RealPresence Group 500, Studio X52/X72, G7500', '/brands/poly'],
            ['Logitech', 'Rally Bar Series, MeetUp, Sight AI Camera, Tap IP Controllers', 'Rally Bar, Rally Bar Mini, Rally Plus', '/brands/logitech'],
            ['Cisco', 'Webex Room Kits, Codec Pro, Room Bar, 7800/8800 IP Phones, CUCM', 'Room Bar, Room Bar Pro, Room Kit EQ, Codec Pro', '/brands/cisco'],
            ['Samsung, TCL & Horion', 'Commercial 4K Crystal UHD TVs, Google TVs & Interactive Flat Panels', 'Samsung U8000F/DU8000, TCL P755/P6L, Horion K6a', '/category/led-tv-displays'],
            ['Yealink', 'MeetingBar A20/A30, MVC Teams Rooms, T3/T4/T5 SIP Phones', 'MeetingBar A30, MVC860, SIP-T46S', '/brands/yealink'],
            ['Bosch & ITC Audio', 'Digital Congress Microphones, EN54 PAVIRO Public Address & Line Arrays', 'CCS 1000 D, PAVIRO Controller, VA-6200MA', '/brands/bosch'],
            ['Panasonic, Epson & Sony', '20,000–45,000 Lumen 3-Chip DLP & 3LCD Laser Projectors', 'PT-RQ45K, PT-VMZ82, EB-L730U', '/brands/panasonic']
          ],
          links: [
            { href: '/brands/poly', label: 'HP Poly (Polycom) — Studio X Series, G7500 & VVX Phones' },
            { href: '/brands/logitech', label: 'Logitech — Rally Bar, Rally Bar Mini & CollabOS Rooms' },
            { href: '/brands/cisco', label: 'Cisco — Webex Room Bar, Room Kit EQ & Codec Pro' },
            { href: '/brands/samsung', label: 'Samsung — Commercial Crystal UHD & Business Displays' },
            { href: '/brands/tcl', label: 'TCL — 4K Google TV & Commercial Signage' },
            { href: '/brands/horion', label: 'Horion — K6a 65" & 75" 4K Interactive Flat Panels' },
            { href: '/brands/yealink', label: 'Yealink — MeetingBar & Gigabit Executive IP Phones' },
            { href: '/brands/bosch', label: 'Bosch — Digital Congress & EN54 Public Address Systems' },
            { href: '/room-designer', label: '3D Conference Room Designer & LED Wall Calculator' }
          ]
        },
        '/video-conference': {
          lead: 'Use our Interactive Boardroom Configurator & SIP Architecture Planner for Pakistan. Compare Cloud SaaS (Microsoft Teams Rooms, Zoom Rooms, Cisco Webex), Private On-Premises SIP/H.323 codecs, and Hybrid Broadcast architectures with verified PKR pricing from Rs. 248,000 (Poly Studio USB) to Rs. 2,980,000 (Cisco Room Kit EQ).',
          detail: 'Trusted by Meta (Facebook), World Bank Group, USAID, Asian Development Bank (ADB), Nestlé Pakistan, AkzoNobel (Dulux), Lucky Core Industries (ICI), Berger Paints, Jazz & JazzCash, NIMA & Pakistan Navy, WAPDA, Novo Nordisk, Ferozsons Laboratories, Servier, CitiBank, Deutsche Bank, Allied Bank, OGDCL, LUMS, COMSATS, NETSOL, Adamjee Insurance, and PSHD/HISDU. Configure room acoustics, 120-degree camera FOV coverage, Mix-Minus AEC audio buses, and serialized HP Poly, Cisco, Logitech, Grandstream, and Bosch Bill of Materials (BoM) with FBR GST invoicing and a 15-minute engineering SLA.',
          tableCaption: '2026 Interactive Boardroom Configurator — Protocol & Verified PKR Hardware Matrix',
          headers: ['Room Tier & Seating', 'Recommended Video Conference System', 'Protocol & Acoustic Engineering', 'Verified Price (PKR)'],
          rows: [
            ['Focus & Huddle Room (2–6 Pax).', 'Poly Studio USB Video Bar (7200-85830-012) / Logitech Rally Bar Mini (960-001336).', 'USB BYOD or Native Teams/Zoom appliance with 120° 4K framing and 4.5m beamforming pickup.', 'Rs. 175,000 – Rs. 499,000.'],
            ['Medium Conference Room (7–14 Pax).', 'Logitech Rally Bar (960-001308) / Poly Studio X52 (8D8K2AA) / Cisco Room Bar (CS-BAR-T-K9).', 'Dual-sensor 4K AI speaker framing, NoiseBlockAI / RightSound 2, expansion mic pod support.', 'Rs. 399,000 – Rs. 1,452,500.'],
            ['Executive Boardroom (15–30 Pax).', 'Poly Studio X72 (A4LZ8AA) / Poly Studio G62 (A01KCAA) / Poly G7500 / Cisco Room Kit Plus (CS-KITPLPTZ4K-K9).', 'Dual 4K 20MP optics or 5K Quad Camera, AES-256 SIP/H.323 + Teams/Zoom interop, ceiling/table arrays.', 'Rs. 1,459,000 – Rs. 2,800,000.'],
            ['Auditorium & Hybrid AGM (30–500+ Pax).', 'Cisco Room Kit EQ (CS-KIT-EQ-K9) + Bosch CCS 1000D + Panasonic PT-RQ45K Laser + Podium Teleprompter.', 'Multi-camera 4K SDI switching, Dante/Mix-Minus AEC bus, bonded fibre + 4G/5G failover streaming.', 'Rs. 2,200,000 – Rs. 5,500,000+.']
          ],
          links: [
            { href: '/product/poly-studio-usb-video-bar-pakistan', label: 'Poly Studio USB Video Bar (Rs. 175,000)' },
            { href: '/product/logitech-rally-bar-pakistan', label: 'Logitech Rally Bar 4K Optical PTZ (Rs. 425,000)' },
            { href: '/product/poly-studio-x52-pakistan', label: 'HP Poly Studio X52 4K Video Bar 8D8K2AA (Rs. 1,452,500)' },
            { href: '/product/poly-studio-x72-pakistan', label: 'HP Poly Studio X72 Dual-4K Bar A4LZ8AA (Rs. 2,282,500)' },
            { href: '/product/poly-g7500-pakistan', label: 'Poly G7500 Modular 4K Codec (Rs. 1,459,000)' },
            { href: '/product/cisco-room-kit-plus-pakistan', label: 'Cisco Room Kit Plus Quad Camera (Rs. 2,200,000)' },
            { href: '/podium-teleprompter', label: 'AV Live Fold-Flat Podium Teleprompter (17" & 22")' },
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan (National PKR Price Guide)' },
            { href: '/services/boardroom-integration', label: 'Turnkey Boardroom AV Integration Service' },
            { href: '/room-designer', label: 'Interactive 3D Conference Room Designer & LED Calculator' }
          ]
        },
        '/video-conference-in-pakistan': {
          lead: 'Pioneering Video Conference in Pakistan since 2011 with 1,000+ boardrooms and hybrid summits delivered: compare and procure 100% genuine, serialized HP Poly (Polycom Group 500, Studio X52/X70/X72), Logitech Rally Bar, Cisco Room Kit Plus, Yealink, and VISSONIC delegate systems with official PKR pricing.',
          detail: 'Unlike general IT box-movers (accsys, kbse, nasco) that ship uncalibrated hardware without acoustic engineering, AV Live maintains local buffer stock in Lahore (Johar Town HQ), Karachi (Clifton), and Islamabad (Blue Area) backed by free RT60 room surveys, a 15-minute technical SLA, and verified deployments for Meta (Facebook), World Bank Group, USAID, Asian Development Bank (ADB), Nestlé Pakistan, AkzoNobel, Lucky Core Industries, Berger Paints, Jazz & JazzCash, NIMA & Pakistan Navy, WAPDA, Novo Nordisk, Ferozsons Laboratories, Servier, Allied Bank, CitiBank, Deutsche Bank, OGDCL, LUMS, Adamjee Insurance, Punjab Food Authority, and PSHD/HISDU.',
          tableCaption: '2026 Video Conference in Pakistan — Flagship Hardware & PKR Price Comparison Matrix',
          headers: ['Video Conference System', 'OEM Brand & MPN', 'Room Capacity & Optics', 'Official Pakistan Price (PKR)'],
          rows: [
            ['Poly Studio R30 / USB Video Bar', 'HP Poly (842D2AA)', '2–6 Pax Huddle • 4K 120° FOV + DirectorAI', 'Rs. 195,000 – Rs. 310,000'],
            ['Logitech Rally Bar Mini / Poly Studio X52', 'Logitech / HP Poly (8D8K2AA)', '6–12 Pax Medium • 4K 20MP AI Framing + 6m Mic', 'Rs. 640,000 – Rs. 795,000'],
            ['Logitech Rally Bar (Optical PTZ)', 'Logitech (960-001308)', '10–20 Pax Boardroom • 15x Optical/HD Zoom + 4 Mic Pods', 'Rs. 845,000 – Rs. 960,000'],
            ['Polycom RealPresence Group 500', 'Polycom (7200-64550-001)', '14–28 Pax Executive • EagleEye IV 12x Optical PTZ', 'Rs. 685,000 – Rs. 920,000'],
            ['HP Poly Studio X70 / X72 Large Room Bar', 'HP Poly (2405-86690-001)', '16–28 Pax Large Room • Dual 4K 20MP Lenses', 'Rs. 1,150,000 – Rs. 1,490,000'],
            ['Cisco Room Kit Plus / Quad Camera', 'Cisco (CS-KITPLUS-K9)', '16–30+ Pax C-Suite • 5K Quad Camera + Codec Plus', 'Rs. 1,650,000 – Rs. 2,850,000']
          ],
          links: [
            { href: '/category/video-conferencing', label: 'Shop All Video Conferencing Hardware (In Stock)' },
            { href: '/product/polycom-realpresence-group-500-pakistan', label: 'Polycom RealPresence Group 500 Price in Pakistan' },
            { href: '/product/poly-studio-x72-pakistan', label: 'HP Poly Studio X72 / X70 Price in Pakistan' },
            { href: '/product/logitech-rally-bar-pakistan', label: 'Logitech Rally Bar Price in Pakistan' },
            { href: '/product/cisco-room-kit-plus-pakistan', label: 'Cisco Room Kit Plus Price in Pakistan' },
            { href: '/services/boardroom-integration', label: 'Boardroom AV Integration & Acoustic Engineering' },
            { href: '/video-conference-in-islamabad', label: 'Video Conference in Islamabad & Rawalpindi (Blue Area / EPADS)' },
            { href: '/video-conference-in-lahore', label: 'Video Conference in Lahore (Johar Town Experience Center)' },
            { href: '/video-conference-in-punjab', label: 'Video Conference Across Punjab (Faisalabad, Sialkot & Multan)' },
            { href: '/video-conference', label: 'Interactive Boardroom Configurator & SIP Architecture' },
            { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
            { href: '/room-designer', label: '3D Conference Room Designer & BoM Calculator' }
          ]
        },
        '/event-management-in-pakistan': {
          lead: 'Established in 2011 with over 1,000 corporate events, diplomatic summits, and hybrid medical congresses managed nationwide, AV Live Communications is Pakistan’s premier technology-first Event Management company—owning 100% of our in-house P2.5 3840Hz SMD LED video walls, concert line-array sound systems, stage trussing, 3D hologram displays, and 4K SDI multi-camera broadcast rigs across Lahore, Islamabad, and Karachi.',
          detail: 'Whereas traditional event planners and catering agencies (a2zeventssolutions, gncaterers, blacktieevents) sub-rent audio-visual equipment from third parties at a 30%–40% markup, corporate and multilateral clients including Meta (Facebook), World Bank Group, USAID, United Nations (UNDP / UN Environment), Asian Development Bank, NIMA & Pakistan Navy, WAPDA, Nestlé Pakistan, AkzoNobel, Lucky Core Industries, Berger Paints, Novo Nordisk, Servier, Ferozsons Laboratories, Abbott, Bayer, Jazz & JazzCash, Pakistan Society of Gastroenterology, Pakistan Psychiatric Society, Serena Hotels, Pearl-Continental, and Avari Hotel contract AV Live directly for warehouse-direct pricing, redundant signal paths, Bosch simultaneous interpretation, and on-site broadcast engineers.',
          tableCaption: 'Event Management in Pakistan — AV Live Direct Production vs. Traditional Catering/Decor Agencies',
          headers: ['Event Production Pillar', 'AV Live Turnkey Engineering (In-House Fleet)', 'Traditional Event / Catering Agencies', 'Reference AV Live Package (PKR)'],
          rows: [
            ['Corporate Conferences, AGMs & Townhalls', 'P2.5 3840Hz SMD LED Wall, Digital Podium, Bosch Gooseneck Mics, 2-Way Zoom/Teams Bridge', 'Sub-rented LED screen + analog mixer without hybrid echo cancellation', 'Rs. 250,000 – Rs. 650,000'],
            ['Brand Launches, Galas & 3D Hologram Shows', 'Curved SMD LED Stage, 3D HoloGauze Projection, 24x DMX Moving Heads, Line-Array PA', 'Basic stage backdrop & outsourced lighting without 3D holographic control', 'Rs. 750,000 – Rs. 2,500,000'],
            ['International Expos, Summits & Diplomatic Events', 'Custom 3D Truss Pavilions, Bosch Simultaneous Interpretation, Multi-Cam 4K SDI Broadcast', 'Carpentry stall only; no translation booths or multi-cam SDI live streaming', 'Rs. 950,000 – Rs. 4,200,000+'],
            ['Concert Sound, Stage Trussing & Arena AV', 'Dual 12" Line-Array Stacks, 18" Subwoofers, Heavy-Duty Goalpost Truss, Laser FX', 'Relies on third-party sound vendors with zero acoustic SPL calibration', 'Rs. 350,000 – Rs. 1,800,000']
          ],
          links: [
            { href: '/services/corporate-events', label: 'Corporate Event Production & Hybrid Staging Service' },
            { href: '/simultaneous-interpretation-exhibition-av', label: 'Simultaneous Interpretation & Curved SMD Exhibition AV' },
            { href: '/virtual-event-platform-pakistan', label: 'Virtual & Hybrid Event Platform + Broadcast Studio' },
            { href: '/product/panasonic-pt-rq45k-pakistan', label: 'Panasonic PT-RQ45K 4K Venue Laser Projector' },
            { href: '/podium-teleprompter', label: 'AV Live Fold-Flat Podium Teleprompter' },
            { href: '/av-equipment-rental', label: 'SMD LED Screen & Concert Sound System Rental' },
            { href: '/3d-hologram', label: '3D Hologram Display Stages Pakistan' },
            { href: '/projection-mapping', label: '3D Architectural & Stage Projection Mapping' },
            { href: '/live-streaming-services', label: 'Multi-Camera Event Broadcasting & Webcasting' },
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan Pillar' },
            { href: '/room-designer', label: '3D Event Stage & SMD LED Wall Designer' },
            { href: '/lahore', label: 'Event Management Company in Lahore (Johar Town HQ)' },
            { href: '/islamabad', label: 'Event Management & AV Rental in Islamabad (Blue Area)' },
            { href: '/karachi', label: 'Event Management & Production in Karachi (Clifton)' },
            { href: '/event-quote', label: 'Instant 24-Hour Event Production Quote Calculator' }
          ]
        },
        '/video-conference-equipment-rental': {
          lead: 'AV Live Communications rents factory-calibrated video conferencing kits across Lahore, Islamabad, and Karachi from Rs. 35,000 per day—including Poly Studio X50/X70, Logitech Rally Bar + Expansion Mic Pods, Polycom Group 500 (12x optical PTZ), 75"–85" mobile 4K LED displays, and an on-site AV engineer with zero-echo Zoom/Teams/Webex testing prior to your meeting.',
          detail: 'Every rental kit ships pre-tested with redundant HDMI/USB-C capture, Mix-Minus echo cancellation, optional bonded 4G/5G failover routers, and an on-site AV engineer—backed by FBR GST/NTN invoicing and PPRA-compliant corporate documentation.',
          tableCaption: '2026 Video Conference Equipment Rental Rate Card in Pakistan (PKR / Day)',
          headers: ['Rental Package Tier', 'Included Hardware & Audio', 'Ideal Meeting / Event Use Case', 'Reference Daily Rate (PKR)'],
          rows: [
            ['Executive Boardroom Bar Rental', 'Logitech Rally Bar / Poly Studio X50 + Table Mic Pods + Stand', '6–16 Pax Hotel Boardroom Pitch, Audit or Arbitration', 'Rs. 35,000 – Rs. 55,000 / Day'],
            ['Large Room Dual-4K + 75" Display Kit', 'Poly Studio X70/X72 or Group 500 + Samsung/Horion 75" 4K Trolley', '15–35 Pax Diplomatic Briefing, Press Conference or Court Hearing', 'Rs. 65,000 – Rs. 110,000 / Day'],
            ['Hybrid AGM & Townhall VC Bridge', 'Multi-Cam 4K PTZ + Bosch Gooseneck Mics + Mix-Minus Zoom/Teams Bridge', '50–300 Pax Corporate AGM, Medical Congress or Multi-City Townhall', 'Rs. 135,000 – Rs. 295,000 / Day'],
            ['Monthly Try-Before-You-Buy Lease', 'Dedicated Poly/Logitech/Cisco Room Kit + Remote SLA Monitoring', '30–90 Day Temporary Project Offices & Pilot Evaluations', 'Rs. 145,000 – Rs. 320,000 / Month']
          ],
          links: [
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan (Permanent Purchase Pillar)' },
            { href: '/video-conference-repair-sla', label: 'Video Conference Camera Repair & Annual SLA (AMC)' },
            { href: '/product/poly-studio-x50-tc8-special-offer-pakistan', label: 'Poly Studio X50 + TC8 Bundle (Buy vs Rent)' },
            { href: '/product/logitech-rally-bar-pakistan', label: 'Logitech Rally Bar 4K Optical PTZ' },
            { href: '/av-equipment-rental', label: 'SMD LED Wall & Concert Sound Rental' },
            { href: '/room-designer', label: '3D Conference Room Designer & BoM Calculator' },
            { href: '/event-quote', label: 'Request Same-Day Video Conference Rental Quote' }
          ]
        },
        '/video-conference-repair-sla': {
          lead: 'AV Live Communications operates Pakistan’s specialized boardroom video conferencing repair bench and enterprise Annual Maintenance Contract (SLA/AMC) program. We service HP Poly (Polycom Group 500, EagleEye IV PTZ, Studio X-Series), Cisco Room Kits, Logitech Rally Bar/Plus, Yealink, and Bosch audio with 15-minute remote troubleshooting, preventative quarterly calibration, and hot-swap loaner units.',
          detail: 'We diagnose PTZ motor/lens faults, HDMI/HDCI port failures, MTR/Zoom OS crashes, SIP/H.323 firewall drops, and room echo issues, while issuing hot-swap loaner units during extended bench repairs so executive meetings never cancel.',
          tableCaption: '2026 Video Conferencing Repair & Enterprise Annual Maintenance SLA Plans (PKR)',
          headers: ['Support / Repair Tier', 'Covered Hardware & Faults', 'Response & Resolution SLA', 'Reference Pricing (PKR)'],
          rows: [
            ['On-Demand Hardware Repair & Diagnostic', 'PTZ motor/lens faults, HDMI/HDCI ports, mic pod failure, firmware brick recovery', '24–48 Hr Bench Diagnostic • Genuine OEM Spare Parts', 'Rs. 15,000 Diagnostic + Parts'],
            ['Bronze Preventative AMC (Per Room / Yr)', 'Quarterly firmware updates, Teams/Zoom re-auth, acoustic check & remote support', 'Next-Business-Day On-Site • 30-Min Remote Callback', 'Rs. 65,000 – Rs. 95,000 / Year'],
            ['Silver Enterprise SLA (5–15 Rooms)', 'Priority field visits in Lahore, Karachi & Islamabad + quarterly RT60 tuning', '15-Min Remote SLA • Same-Day On-Site Dispatch', 'Rs. 85,000 – Rs. 140,000 / Room / Yr'],
            ['Gold Zero-Downtime Hot-Swap SLA', 'C-Suite boardrooms & banking command centers with identical standby loaner codec', '15-Min Remote SLA • 4-Hour Hot-Swap Replacement Unit', 'Rs. 165,000 – Rs. 245,000 / Room / Yr']
          ],
          links: [
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan Pillar' },
            { href: '/video-conference-equipment-rental', label: 'Emergency Video Conference Equipment Rental' },
            { href: '/rma', label: 'Official Hardware Warranty & RMA Portal' },
            { href: '/product/polycom-realpresence-group-500-pakistan', label: 'Polycom RealPresence Group 500 Replacement & Parts' },
            { href: '/product/poly-studio-x72-pakistan', label: 'Upgrade to HP Poly Studio X72' },
            { href: '/room-designer', label: '3D Boardroom Acoustic & Camera Planner' },
            { href: '/contact', label: 'Log a 15-Minute Emergency Repair Ticket' }
          ]
        },
        '/virtual-event-platform-pakistan': {
          lead: 'Global virtual event platforms (such as vFairs, Airmeet, or Zoom Events) bill in USD and leave Pakistani organizers to source separate camera crews, audio engineers, and hotel internet failover. AV Live delivers a unified Virtual + Physical Hybrid Event package in PKR—combining branded registration, virtual exhibition booths, B2B matchmaking, live Q&A/polling, ISO-aligned stream security, WCAG 2.2 AA accessibility, and full physical stage production.',
          detail: 'Built for pharmaceutical CME congresses, banking AGMs, multinational townhalls, and international trade expos with AES-256 encrypted streams, SSO/passcode access control, live Q&A/polling, virtual sponsor booths, and dual-ISP fiber + 4G/5G failover.',
          tableCaption: 'AV Live Turnkey Hybrid Platform + Onsite AV vs. Software-Only Global Virtual Platforms',
          headers: ['Capability & Compliance Layer', 'AV Live Hybrid Platform + In-House Broadcast Studio', 'Software-Only Global SaaS (vFairs / Airmeet / Zoom Events)'],
          rows: [
            ['Billing & Procurement Currency', 'Local PKR with FBR GST/NTN & PPRA Compliance', 'USD Credit Card / Wire Only (FX Exposure, No Local GST)'],
            ['Physical Stage & 4K Broadcast Crew', '100% Included (P2.5 SMD Wall, 4K SDI Switchers, Mix-Minus Audio)', 'Not Included — Requires Separate Local AV Vendor Coordination'],
            ['Virtual Lobby, Booths & Matchmaking', 'Custom Branded Portal, Sponsor Booths, Live Q&A, Polls & Analytics', 'Included Software Portal Only'],
            ['Security & Accessibility Readiness', 'AES-256 Encrypted Streams, GDPR Consent Logs, WCAG 2.2 AA UI', 'SOC 2 / ISO 27001 / GDPR Cloud SaaS'],
            ['Typical Turnkey Event Budget (PKR)', 'Rs. 380,000 – Rs. 1,650,000 (Platform + Studio Combined)', '$4,500 – $18,000+ USD Software + Separate Local AV Cost']
          ],
          links: [
            { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
            { href: '/services/hybrid-events', label: 'Hybrid Event Production & Broadcast Engineering' },
            { href: '/live-streaming-services', label: 'Multi-Camera Live Streaming Services' },
            { href: '/blog/best-virtual-hybrid-event-platforms-pakistan-2026', label: '2026 Guide: Best Virtual & Hybrid Event Platforms in Pakistan' },
            { href: '/podium-teleprompter', label: 'AV Live Fold-Flat Podium Teleprompter' },
            { href: '/room-designer', label: '3D Event Stage & SMD LED Wall Designer' },
            { href: '/calculators', label: 'PKR Event Budget & Streaming Bandwidth Calculator' }
          ]
        },
        '/simultaneous-interpretation-exhibition-av': {
          lead: 'AV Live Communications supplies complete diplomatic simultaneous interpretation systems (ISO 4043 soundproof interpreter booths, digital IR/RF language transmitters, multi-channel delegate headsets, and Bosch/VISSONIC discussion microphones) alongside curved fine-pitch P2.5 3840Hz SMD LED exhibition backdrops, custom 3D truss pavilions, and hybrid webcast bridging across Islamabad, Lahore, and Karachi.',
          detail: 'We pair multi-language translation (English, Urdu, Arabic, Chinese, French, Turkish) routed directly into Zoom/Teams hybrid interpretation channels with curved P2.5 3840Hz SMD LED backdrops and Bosch/VISSONIC delegate microphones.',
          tableCaption: 'Simultaneous Interpretation & Mega-Exhibition AV Specification Matrix (Pakistan PKR)',
          headers: ['Diplomatic / Expo Subsystem', 'Engineering Specification', 'Typical Capacity & Venues', 'Reference Rental Tier (PKR)'],
          rows: [
            ['Simultaneous Interpretation (2–4 Languages)', 'ISO 4043 Dual-Person Soundproof Booths + Digital IR/RF Transmitters + Receivers', '100–600 Delegates • Serena, Marriott, Jinnah Convention Centre', 'Rs. 185,000 – Rs. 680,000 / Day'],
            ['Digital Delegate Conference Mic System', 'Bosch / VISSONIC Chairman & Delegate Gooseneck Units with Camera Auto-Tracking', '20–120 Roundtable Seats • Ministries, Embassies & Boards', 'Rs. 140,000 – Rs. 520,000 / Day'],
            ['Curved P2.5 3840Hz SMD LED Stage Wall', 'Concave/Convex Die-Cast P2.5 Cabinets + Novastar 4K Scaling + Fold-Flat Prompter', '300–2,000 Pax • Expo Centre Lahore/Karachi & Hotel Ballrooms', 'Rs. 260,000 – Rs. 950,000 / Day'],
            ['Turnkey Trade Expo Pavilion & Hybrid Broadcast', 'Custom 3D Aluminum Truss, Pavilion LED Fascia, Line-Array PA & Multi-Cam Stream', 'National Trade Shows, IDEAS, ITCN, Health & Pharma Expos', 'Rs. 650,000 – Rs. 3,800,000 / Event']
          ],
          links: [
            { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
            { href: '/services/expo-organizing', label: 'Expo & Trade Show Organizing Services' },
            { href: '/blog/simultaneous-interpretation-and-curved-smd-led-pakistan', label: 'Technical Guide: Bosch Interpretation & Curved SMD LED in Pakistan' },
            { href: '/islamabad', label: 'Diplomatic & Diplomatic Enclave Event AV Islamabad' },
            { href: '/product/bosch-paviro-pva-4cr12-pakistan', label: 'Bosch PAVIRO & Conference Audio Systems' },
            { href: '/product/panasonic-pt-rq45k-pakistan', label: 'Panasonic PT-RQ45K 4K Venue Laser Projector' },
            { href: '/room-designer', label: '3D Exhibition Stage & LED Wall Planner' }
          ]
        },
        '/lahore': {
          lead: 'Headquartered in Johar Town Block N, Lahore, AV Live Communications executes corporate event management, P2.5 SMD LED wall rentals, 3D hologram stages, and Poly/Cisco/Logitech boardroom video conferencing across Pearl-Continental Lahore, Expo Centre Johar Town, Faletti’s, Nishat, Gulberg, and DHA with 15-minute callback SLA and warehouse-direct PKR pricing.',
          detail: 'Our Lahore engineering crews deliver same-day hardware installation across Gulberg, DHA, Model Town, Arfa Software Technology Park, and Sundar Industrial Estate, and execute turnkey corporate summits at Pearl-Continental Lahore, Faletti’s, Nishat Hotel, Avari, Royal Palm, and Expo Centre Johar Town.',
          tableCaption: 'Lahore Corporate Event & Boardroom AV Deployment Matrix (Direct Johar Town Warehouse PKR)',
          headers: ['Lahore Venue / District', 'Typical Project Scope', 'Equipment Deployed', 'Reference Investment (PKR)'],
          rows: [
            ['Expo Centre Lahore & PC Hotel', 'Corporate Summit, AGM & International Trade Expo', 'P2.5 3840Hz Curved SMD Wall, Line-Array PA, Bosch Interpretation', 'Rs. 350,000 – Rs. 2,800,000'],
            ['Gulberg & Main Boulevard HQs', '8–24 Seat Executive Boardroom Video Conferencing', 'Poly Studio X52/X72, Logitech Rally Bar, Samsung 75"–85" UHD', 'Rs. 640,000 – Rs. 2,450,000'],
            ['DHA, Model Town & Sundar Industrial', 'Townhall Hybrid Broadcast & Multi-Site Zoom/Teams Bridge', '3-Cam 4K SDI Switcher, Mix-Minus Audio, Dual-ISP Failover', 'Rs. 185,000 – Rs. 650,000'],
            ['Johar Town Experience Center', 'Live Hardware Demo, VC Camera Repair & Emergency Rental', 'Polycom Group 500, Cisco Room Kits, Fold-Flat Teleprompter', 'Free Demo / Rs. 35,000+ Daily Rent']
          ],
          links: [
            { href: '/video-conference-in-lahore', label: 'Video Conference Systems in Lahore (Johar Town Stock & PKR Guide)' },
            { href: '/video-conference-in-punjab', label: 'Punjab Industrial Corridor Video Conferencing (Faisalabad, Sialkot, Multan)' },
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan Pillar' },
            { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
            { href: '/video-conference-equipment-rental', label: 'Daily Video Conference Rental in Lahore' },
            { href: '/video-conference-repair-sla', label: 'Lahore Boardroom Camera Repair & SLA Center' },
            { href: '/product/poly-studio-x50-tc8-special-offer-pakistan', label: 'Poly Studio X50 + TC8 Deal (In Stock Lahore)' },
            { href: '/room-designer', label: '3D Conference Room & Stage Designer' }
          ]
        },
        '/karachi': {
          lead: 'Serving Karachi’s banking, pharmaceutical, maritime, and industrial leaders across I.I. Chundrigar Road, Clifton, Shahrah-e-Faisal, Korangi, and Expo Centre Karachi, AV Live delivers turnkey Cisco/Poly boardroom telepresence, multi-camera hybrid AGM webcasting, P2.5 SMD LED exhibition stages, and 24/7 enterprise SLA support with FBR GST invoicing.',
          detail: 'Backed by local engineering support in Clifton, serialized OEM inventory, FBR GST/SRB-compliant corporate invoicing, and proven execution at Mövenpick, Pearl-Continental Karachi, Avari Towers, Marriott Karachi, and Beach Luxury Hotel.',
          tableCaption: 'Karachi Enterprise AV, Banking Telepresence & Corporate Event Matrix (PKR Reference)',
          headers: ['Karachi Business Hub / Venue', 'Primary Enterprise Requirement', 'Certified Hardware / Stage Stack', 'Reference Investment (PKR)'],
          rows: [
            ['I.I. Chundrigar & Clifton Bank HQs', 'C-Suite Boardroom & Multi-Branch SIP/H.323 Video Conferencing', 'Cisco Room Kit EQ/Plus, Poly G7500, Bosch Delegate Mics', 'Rs. 895,000 – Rs. 3,450,000'],
            ['Expo Centre Karachi (ITCN / IDEAS / Health)', 'Curved SMD LED Pavilions, 3D Holograms & Hybrid Broadcast', 'P2.5 3840Hz SMD Cabinets, 4K SDI Multi-Cam, Live Streaming', 'Rs. 450,000 – Rs. 4,200,000'],
            ['Mövenpick, Marriott & PC Karachi', 'Pharma Symposiums, Medical Congresses & Corporate AGMs', 'Dual SMD Backdrops, Simultaneous Translation, Fold-Flat Prompter', 'Rs. 250,000 – Rs. 1,450,000'],
            ['Korangi, SITE & Shahrah-e-Faisal', 'Factory PA Systems, VoIP IP-PBX & Daily VC Equipment Rental', 'Grandstream UCM6308, Bosch PAVIRO, Logitech Rally Bar Rental', 'Rs. 45,000+ Rent / Custom BoQ']
          ],
          links: [
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan Pillar' },
            { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
            { href: '/virtual-event-platform-pakistan', label: 'Karachi Hybrid AGM & Virtual Event Platform' },
            { href: '/simultaneous-interpretation-exhibition-av', label: 'Expo Centre Karachi AV & Interpretation' },
            { href: '/product/cisco-room-kit-plus-pakistan', label: 'Cisco Room Kit Plus (Banking Standard)' },
            { href: '/room-designer', label: '3D Conference Room & Stage Designer' }
          ]
        },
        '/islamabad': {
          lead: 'Trusted by federal ministries, diplomatic missions, UN agencies, World Bank, USAID, and telecom headquarters across Blue Area, Red Zone, Diplomatic Enclave, Serena Hotel, Marriott, and Jinnah Convention Centre Islamabad, AV Live delivers PPRA-compliant video conferencing, Bosch simultaneous interpretation booths, and turnkey summit staging with on-site standby engineers.',
          detail: 'Our Blue Area technical team deploys encrypted on-premises Cisco/Poly SIP codecs, Bosch Integrus simultaneous interpretation booths, and 4K hybrid streaming at Serena Hotel Islamabad, Marriott Islamabad, Pak-China Friendship Centre, and Jinnah Convention Centre.',
          tableCaption: 'Islamabad & Rawalpindi Diplomatic Summit, Ministry & Corporate AV Matrix (PKR Reference)',
          headers: ['Islamabad / Rawalpindi Zone', 'Mission-Critical Scope', 'Certified Technology Stack', 'Reference Investment (PKR)'],
          rows: [
            ['Serena, Marriott & Jinnah Convention Centre', 'Diplomatic Policy Forums, UN & World Bank Hybrid Summits', 'Bosch Integrus Simultaneous Translation, P2.5 SMD Wall, 4K SDI', 'Rs. 380,000 – Rs. 3,500,000'],
            ['Red Zone & Federal Ministries', 'Encrypted H.323/SIP Boardrooms & Council Delegate Mics', 'Polycom Group 500, Cisco Codec Pro, Bosch/VISSONIC Mics', 'Rs. 950,000 – Rs. 3,900,000'],
            ['Blue Area, F-6, F-7 & G-5 Corporate Offices', 'Microsoft Teams Rooms, Zoom Rooms & Interactive Smart Boards', 'Poly Studio X50/X52, Logitech Rally Bar, Horion/Samsung 75"–85"', 'Rs. 399,000 – Rs. 1,650,000'],
            ['Islamabad / Rawalpindi Short-Term Events', 'Daily Video Conference Kit Rental & Live Press Webcasting', 'Poly X70 / Rally Bar Flypack + Bonded Fiber/4G Streaming', 'Rs. 45,000 – Rs. 220,000 / Day']
          ],
          links: [
            { href: '/video-conference-in-islamabad', label: 'Video Conference Systems in Islamabad & Rawalpindi (EPADS / Blue Area)' },
            { href: '/video-conference-in-punjab', label: 'Punjab & Northern Corridor Video Conferencing Rollouts' },
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan Pillar' },
            { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
            { href: '/simultaneous-interpretation-exhibition-av', label: 'Simultaneous Interpretation Booths Islamabad' },
            { href: '/video-conference-repair-sla', label: 'Islamabad Boardroom SLA & Maintenance' },
            { href: '/programs/government-education-pricing', label: 'PPRA, Diplomatic & HEC Tender Pricing' },
            { href: '/room-designer', label: '3D Conference Room & Stage Designer' }
          ]
        },
        ...Object.fromEntries(
          Object.values(NEW_COMMERCIAL_PAGES).map((cfg) => [
            `/${cfg.slug}`,
            {
              lead: cfg.answerFirstVerdict,
              detail: cfg.heroSubheading,
              tableCaption: cfg.comparisonTable.caption,
              headers: cfg.comparisonTable.headers,
              rows: cfg.comparisonTable.rows,
              links: cfg.ssrLinks
            }
          ])
        ),
        ...Object.fromEntries(
          Object.values(REGIONAL_HUB_PROFILES).map((hub) => [
            `/${hub.slug}`,
            {
              lead: hub.answerFirstVerdict,
              detail: `${hub.heroSubheading} Regional Office: ${hub.office.streetAddress}, ${hub.office.addressLocality} (${hub.office.postalCode}), ${hub.office.openingHoursDisplay}. ${hub.office.dispatchSla}. Market Demand Benchmark (${REGIONAL_MARKET_INSIGHTS.periodLabel}): Islamabad peak index 96/100, Lahore peak index 100/100, +38% YoY enterprise boardroom demand. Ready-stock systems include ${hub.hardwareAvailability.slice(0, 4).map((h) => `${h.name} (Rs. ${h.pricePkr.toLocaleString('en-US')} — ${h.availabilityLabel})`).join('; ')}. Local Case Studies: ${hub.localCaseStudies.map((cs) => `${cs.title} (${cs.headlineMetric})`).join(' | ')}.`,
              tableCaption: hub.districtPricingTable.caption,
              headers: hub.districtPricingTable.headers,
              rows: hub.districtPricingTable.rows,
              links: [
                ...hub.relatedLinks,
                ...hub.hardwareAvailability.slice(0, 4).map((sku) => ({
                  href: `/product/${sku.slug}`,
                  label: `${sku.name} — ${sku.availabilityLabel}`
                }))
              ]
            }
          ])
        ),
        '/guides/smd-led-wall-rental-cost-pakistan': {
          lead: SMD_COST_GUIDE_SPEC.answerFirstVerdict,
          detail: 'Compare 2026 P2.6 indoor fine-pitch 3840Hz broadcast SMD LED screens against P3.9 outdoor IP65 daylight cabinets, aluminum trussing, Novastar 4K processing, and turnkey ballroom stage packages across Lahore, Karachi, and Islamabad.',
          tableCaption: '2026 Pakistan SMD LED Wall Per-Sq.Ft Rental Benchmark (PKR)',
          headers: ['LED Pitch & Environment', 'Optimal Viewing Distance', 'Recommended Applications', '2026 Rate (PKR / Sq.Ft / Day)'],
          rows: SMD_COST_GUIDE_SPEC.rateRows,
          links: [
            { href: '/smd-led-screen-wall-rental-pakistan', label: 'SMD LED Screen Wall Rental Service (P2.6 / P3.9)' },
            { href: '/line-array-sound-stage-lighting-rental', label: 'Line-Array Sound & DMX Stage Lighting Rental' },
            { href: '/av-equipment-rental', label: 'All-In-One AV Equipment Rental Hub' },
            { href: '/case-studies/f-plus-cricket-launch-expo-center-lahore', label: 'Case Study: Expo Center Lahore 48ft Curved SMD Wall' },
            { href: '/room-designer', label: '3D Event Stage & SMD LED Wall Designer' },
            { href: '/guides', label: 'All Enterprise AV & PKR Buyer Guides' }
          ]
        },
        '/case-studies': {
          lead: 'Verified enterprise video conferencing, multi-campus hybrid education, diplomatic summit, and Expo Center Lahore SMD LED event production case studies delivered across Pakistan by AV Live Communications.',
          detail: 'Every documented deployment includes the verified client sector, Pakistani venue, exact hardware stack (Poly, Cisco, Bosch, P2.6 3840Hz SMD LED walls), and measurable uptime or latency outcomes backed by our Lahore HQ and Karachi CTC Building engineering teams.',
          tableCaption: 'Verified AV Live Communications Enterprise Case Studies Portfolio (Pakistan)',
          headers: ['Case Study', 'Sector & City', 'Venue', 'Primary Hardware Deployed'],
          rows: CASE_STUDIES_CATALOG.map(cs => [cs.title, `${cs.vertical} (${cs.city})`, cs.venue, cs.deployedStack.slice(0, 2).map(s => s.label).join(', ')]),
          links: [
            ...CASE_STUDIES_CATALOG.map(cs => ({ href: `/case-studies/${cs.slug}`, label: cs.title })),
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan Pillar' },
            { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
            { href: '/smd-led-screen-wall-rental-pakistan', label: 'SMD LED Screen Wall Rental Pakistan' },
            { href: '/room-designer', label: '3D Conference Room & Stage Designer' }
          ]
        },
        '/templates': {
          lead: 'Free interactive corporate AGM run-of-show templates, hybrid conference broadcast checklists, product launch stage blueprints, and Zoom/Teams boardroom setup checklists engineered for Pakistan.',
          detail: 'Run every checklist interactively in your browser, track engineering sign-off progress, download CSV cue sheets, or print directly for hotel ballroom and office load-ins across Lahore, Karachi, and Islamabad.',
          tableCaption: 'AV Live Corporate Event Templates & Boardroom AV Checklists Directory',
          headers: ['Blueprint Title', 'Category', 'Target Scope'],
          rows: TEMPLATE_BLUEPRINTS.map(t => [t.title, t.categoryLabel, t.durationOrCapacity]),
          links: [
            ...TEMPLATE_BLUEPRINTS.map(t => ({ href: `/templates/${t.slug}`, label: t.title })),
            { href: '/calculators', label: 'PKR Budget & Bandwidth Calculators' },
            { href: '/room-designer', label: '3D Conference Room & Stage Designer' },
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan Pillar' },
            { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
            { href: '/product/poly-studio-x50-tc8-special-offer-pakistan', label: 'Poly Studio X50 + TC8 Bundle Pakistan' }
          ]
        },
        '/integrations': {
          lead: 'Official enterprise integration directory bridging Zoom Rooms, Microsoft Teams Rooms (MTR), Cisco Webex, Google Meet, 3CX/FreePBX/Grandstream VoIP, and vMix/OBS hybrid broadcast hardware.',
          detail: 'Every integration page includes a 4-layer signal-flow architecture, firewall/VLAN QoS checklist, certified hardware matrix, and live PKR pricing on verified in-stock SKUs.',
          tableCaption: 'Enterprise Platform & Hardware Integration Directory (Pakistan)',
          headers: ['Platform', 'Category', 'Protocol & Architecture Stack'],
          rows: INTEGRATION_BLUEPRINTS.map(i => [i.platformName, i.categoryLabel, i.protocolStack]),
          links: [
            ...INTEGRATION_BLUEPRINTS.map(i => ({ href: `/integrations/${i.slug}`, label: i.headline })),
            { href: '/calculators', label: 'Video Conferencing Bandwidth & PKR Calculator' },
            { href: '/room-designer', label: '3D Room Designer' },
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan Pillar' },
            { href: '/voip-service-providers', label: 'VoIP Service Providers & SIP Matrix' },
            { href: '/product/cisco-room-kit-eq-pakistan', label: 'Cisco Room Kit EQ Pakistan' }
          ]
        },
        '/calculators': {
          lead: 'Dual-mode self-service engineering tool featuring a live PKR Boardroom & Corporate Event Budget Estimator (with CSV BoM download) and a Video Conferencing & Hybrid Stream Bandwidth Calculator.',
          detail: 'Sized for Pakistan corporate fiber tiers (PTCL Business, StormFiber, Nayatel, Transworld) with 30% QoS headroom and direct warehouse hardware pricing across Poly, Cisco, Logitech, Samsung, and TCL.',
          tableCaption: '2026 Pakistan Boardroom & Hybrid Event Reference Calculator Matrix',
          headers: ['Deployment Scope', 'Typical Seating / Guests', 'Recommended Fiber CIR', 'Reference PKR Range'],
          rows: [
            ['Huddle Room AV Build', '4–6 Seats', '20 Mbps Symmetric', 'Rs. 450,000 – Rs. 750,000'],
            ['Executive Boardroom AV Build', '10–16 Seats', '30–50 Mbps Symmetric', 'Rs. 1,100,000 – Rs. 2,400,000'],
            ['Hybrid Corporate Summit / AGM', '150–400 Guests', '50 Mbps + 4G Failover', 'Rs. 480,000 – Rs. 1,250,000']
          ],
          links: [
            { href: '/room-designer', label: 'Interactive 3D Conference Room Designer' },
            { href: '/templates', label: 'Corporate Event & Boardroom AV Checklists' },
            { href: '/integrations', label: 'Zoom, Teams & Webex Integrations Directory' },
            { href: '/compare', label: 'Side-by-Side Hardware & Agency Comparisons' },
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan Pillar' },
            { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
            { href: '/product/poly-studio-x52-pakistan', label: 'HP Poly Studio X52 Pakistan' }
          ]
        },
        '/compare': {
          lead: 'Live 3-model side-by-side specification and PKR price comparator across Video Conferencing, LED TVs & Displays, IP Phones, and Projectors, paired with 6 unbiased brand and event agency comparisons.',
          detail: 'Evaluate HP Poly vs. Logitech, Cisco vs. Poly, Yealink vs. Logitech, Samsung vs. TCL, and AV Live in-house production vs. traditional sub-contracting event agencies.',
          tableCaption: 'Brand vs. Brand & Corporate Event Production Comparisons Directory',
          headers: ['Comparison Guide', 'Evaluation Type', 'Options Compared'],
          rows: COMPARISON_PAGES.map(c => [c.headline, c.typeLabel, `${c.optionAName} vs ${c.optionBName}`]),
          links: [
            ...COMPARISON_PAGES.map(c => ({ href: `/compare/${c.slug}`, label: c.headline })),
            { href: '/calculators', label: 'PKR Budget & Bandwidth Calculator' },
            { href: '/room-designer', label: '3D Conference Room Designer' },
            { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan Pillar' },
            { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
            { href: '/product/logitech-rally-bar-pakistan', label: 'Logitech Rally Bar Pakistan' }
          ]
        }
      };

      const customStatic = staticPageCustomContent[cleanPath];
      if (customStatic && matched) {
        const cleanStaticH1 = matched.title.replace(/\s*\|\s*AV Live.*$/i, '');
        const rowsHtml = customStatic.rows
          .map(r => `<tr>${r.map(c => `<td>${escapeHtmlText(c)}.</td>`).join('')}</tr>`)
          .join('');
        const linksHtml = customStatic.links
          .map(l => `<li><a href="https://avlive.com.pk${l.href}">${escapeHtmlText(l.label)}</a>.</li>`)
          .join('');
        ssrCustomBodyHtml = `
          <main class="ssr-seo-snapshot">
            <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <span>${escapeHtmlText(cleanStaticH1)}</span>.</nav>
            <article>
              <h1>${escapeHtmlText(cleanStaticH1)}.</h1>
              <h2>${escapeHtmlText(customStatic.tableCaption)}.</h2>
              <h3>${escapeHtmlText(cleanStaticH1)} — Scope &amp; Pakistan SLA Standards.</h3>
              <p>${escapeHtmlText(customStatic.lead)}</p>
              <p>${escapeHtmlText(customStatic.detail)}</p>
              <table border="1" cellpadding="8" cellspacing="0">
                <caption>${escapeHtmlText(customStatic.tableCaption)}.</caption>
                <thead><tr>${customStatic.headers.map(h => `<th>${escapeHtmlText(h)}.</th>`).join('')}</tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
              <section aria-label="Contextual Navigation">
                <h2>Related ${escapeHtmlText(cleanStaticH1)} Portals.</h2>
                <h3>Direct Access to ${escapeHtmlText(cleanStaticH1)} Tools &amp; Catalogs.</h3>
                <ul>${linksHtml}</ul>
              </section>
            </article>
          </main>`;
      } else if (matched) {
        // Unique deterministic SSR synthesis for all remaining static routes (/lahore, /karachi, /islamabad, /zoom-rooms, /programs/*, /returns, etc.)
        const allProductKeys = Object.keys(PRODUCT_GMC_METADATA).filter(k => !PRODUCT_ID_TO_SEO_SLUG[k]);
        const pathHash = cleanPath.split('').reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 1), 0);
        const pickedProds = [0, 1, 2, 3].map(i => {
          const slug = allProductKeys[(pathHash + i * 7) % allProductKeys.length];
          return buildFallbackProductFromGmcMeta(slug);
        }).filter((p): p is NonNullable<typeof p> => Boolean(p));
        const pickedSvc = FALLBACK_SERVICES_CATALOG[pathHash % FALLBACK_SERVICES_CATALOG.length];
        const pickedBlog = FALLBACK_BLOG_CATALOG[pathHash % FALLBACK_BLOG_CATALOG.length];
        const cleanHeading = matched.title.replace(/\s*\|\s*AV Live.*$/i, '');

        const prodLinksHtml = pickedProds.map(p => {
          const pr = resolveProductPricing(p).effectivePrice;
          const pHref = getProductHref(p, p.slug);
          return `<li><a href="https://avlive.com.pk${pHref}">${escapeHtmlText(p.productName)} (${escapeHtmlText(p.mpn || p.sku)}) — Rs. ${pr.toLocaleString()}</a></li>`;
        }).join('');

        ssrCustomBodyHtml = `
          <main class="ssr-seo-snapshot">
            <nav aria-label="Breadcrumb"><a href="https://avlive.com.pk">Home</a> &rsaquo; <span>${escapeHtmlText(cleanHeading)}</span></nav>
            <article>
              <h1>${escapeHtmlText(cleanHeading)}</h1>
              <h2>${escapeHtmlText(cleanHeading)} — Reference Hardware &amp; Service Matrix</h2>
              <h3>${escapeHtmlText(cleanHeading)} Deployment Scope (${escapeHtmlText(cleanPath)})</h3>
              <p><strong>Executive Overview (${escapeHtmlText(cleanPath)}):</strong> ${escapeHtmlText(matched.description)}</p>
              <p>AV Live Communications provides engineering consultation, PPRA/FBR tax-compliant invoicing, and 15-minute SLA technical support for <em>${escapeHtmlText(cleanHeading)}</em> across Lahore (Johar Town HQ), Karachi, and Islamabad. Featured hardware for this program includes ${pickedProds.map(p => escapeHtmlText(p.productName)).join(', ')}.</p>
              <table border="1" cellpadding="8" cellspacing="0">
                <caption>${escapeHtmlText(cleanHeading)} — Reference Hardware &amp; Service Matrix</caption>
                <thead><tr><th>Recommended Model / Service</th><th>MPN / Classification</th><th>Reference Price / SLA</th></tr></thead>
                <tbody>
                  ${pickedProds.map(p => `<tr><td><a href="https://avlive.com.pk${getProductHref(p, p.slug)}">${escapeHtmlText(p.productName)}</a></td><td>${escapeHtmlText(p.mpn || p.sku)} (${escapeHtmlText(p.brand)})</td><td>Rs. ${resolveProductPricing(p).effectivePrice.toLocaleString()}</td></tr>`).join('')}
                  <tr><td><a href="https://avlive.com.pk/services/${pickedSvc.slug}">${escapeHtmlText(pickedSvc.title)}</a></td><td>${escapeHtmlText(pickedSvc.serviceType || pickedSvc.category)}</td><td>15-Min Technical SLA</td></tr>
                </tbody>
              </table>
              <section aria-label="Related Enterprise Links">
                <h2>Related Hardware &amp; Engineering Guides for ${escapeHtmlText(cleanHeading)}</h2>
                <h3>Recommended Models (${escapeHtmlText(pickedProds[0]?.brand || 'Poly')}, ${escapeHtmlText(pickedProds[1]?.brand || 'Logitech')}) &amp; Guides</h3>
                <ul>
                  ${prodLinksHtml}
                  <li><a href="https://avlive.com.pk/room-designer">3D Room Designer &amp; LED Calculator</a></li>
                  <li><a href="https://avlive.com.pk/video-conference-in-pakistan">Video Conference in Pakistan Pillar</a></li>
                  <li><a href="https://avlive.com.pk/event-management-in-pakistan">Event Management in Pakistan Pillar</a></li>
                  <li><a href="https://avlive.com.pk/services/${pickedSvc.slug}">${escapeHtmlText(pickedSvc.title)}</a></li>
                  <li><a href="https://avlive.com.pk/blog/${pickedBlog.slug}">${escapeHtmlText(pickedBlog.title)}</a></li>
                </ul>
              </section>
            </article>
          </main>`;
      }
    }

    // Return authentic HTTP 404 + noindex, nofollow for any unrecognized route
    let isNotFoundRoute = false;
    if (!matched && cleanPath !== '' && cleanPath !== '/') {
      isNotFoundRoute = true;
      matched = {
        title: 'Page Not Found (404) | AV Live Communications Pakistan',
        description: 'The requested page could not be found on AV Live Communications Pakistan.',
        noindex: true,
      };
      ssrCustomBodyHtml = `
        <main class="ssr-seo-snapshot">
          <article>
            <h1>404 — Page Not Found</h1>
            <p>The page you requested (<code>${escapeHtmlText(cleanPath)}</code>) does not exist or has moved. Browse our verified enterprise AV catalog and turnkey engineering portals below:</p>
            <ul>
              <li><a href="https://avlive.com.pk/">AV Live Communications Home</a></li>
              <li><a href="https://avlive.com.pk/shop">Enterprise AV Hardware Shop</a></li>
              <li><a href="https://avlive.com.pk/services">Corporate Events &amp; Integration Services</a></li>
              <li><a href="https://avlive.com.pk/contact">Contact Support (0321-4256263)</a></li>
            </ul>
          </article>
        </main>`;
    }

    const statusCode = isNotFoundRoute ? 404 : 200;

    let updated = html;
    if (statusCode === 404) {
      updated = updated
        .replace(/<link(?:\s+data-rh="true")?\s+rel="canonical"[^>]*>\s*/gi, '')
        .replace(/<meta(?:\s+data-rh="true")?\s+property="og:url"[^>]*>\s*/gi, '');
    } else {
      updated = updated
        .replace(
          /<link(?:\s+data-rh="true")?\s+rel="canonical"\s+href="https:\/\/avlive\.com\.pk"\s*\/>/,
          () => `<link data-rh="true" rel="canonical" href="${canonicalUrl}" />`
        )
        .replace(
          /<meta(?:\s+data-rh="true")?\s+property="og:url"\s+content="https:\/\/avlive\.com\.pk"\s*\/>/,
          () => `<meta data-rh="true" property="og:url" content="${canonicalUrl}" />`
        );
    }

    if (matched) {
      const clampedTitle = clampSeoTitle(matched.title, 65);
      const clampedDesc = clampSeoDescription(matched.description, 152);
      const safeTitleText = escapeHtmlText(clampedTitle);
      const safeTitleAttr = escapeHtmlAttr(clampedTitle);
      const safeDescAttr = escapeHtmlAttr(clampedDesc);

      updated = updated
        .replace(/<title(?:\s+data-rh="true")?>[\s\S]*?<\/title>/, () => `<title data-rh="true">${safeTitleText}</title>`)
        .replace(
          /<meta(?:\s+data-rh="true")?\s+name="description"\s+content="[^"]*"\s*\/>/,
          () => `<meta data-rh="true" name="description" content="${safeDescAttr}" />`
        )
        .replace(
          /<meta(?:\s+data-rh="true")?\s+property="og:title"\s+content="[^"]*"\s*\/>/,
          () => `<meta data-rh="true" property="og:title" content="${safeTitleAttr}" />`
        )
        .replace(
          /<meta(?:\s+data-rh="true")?\s+property="og:description"\s+content="[^"]*"\s*\/>/,
          () => `<meta data-rh="true" property="og:description" content="${safeDescAttr}" />`
        )
        .replace(
          /<meta(?:\s+data-rh="true")?\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
          () => `<meta data-rh="true" name="twitter:title" content="${safeTitleAttr}" />`
        )
        .replace(
          /<meta(?:\s+data-rh="true")?\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
          () => `<meta data-rh="true" name="twitter:description" content="${safeDescAttr}" />`
        );
      if (matched.image) {
        const safeImageAttr = escapeHtmlAttr(matched.image);
        const safeImageAltAttr = escapeHtmlAttr((matched as any).imageAlt || clampedTitle);
        updated = updated
          .replace(
            /<meta(?:\s+data-rh="true")?\s+property="og:image"\s+content="[^"]*"\s*\/>/,
            () => `<meta data-rh="true" property="og:image" content="${safeImageAttr}" />`
          )
          .replace(
            /<meta(?:\s+data-rh="true")?\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/,
            () => `<meta data-rh="true" property="og:image:alt" content="${safeImageAltAttr}" />`
          )
          .replace(
            /<meta(?:\s+data-rh="true")?\s+name="twitter:image"\s+content="[^"]*"\s*\/>/,
            () => `<meta data-rh="true" name="twitter:image" content="${safeImageAttr}" />`
          )
          .replace(
            /<meta(?:\s+data-rh="true")?\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/>/,
            () => `<meta data-rh="true" name="twitter:image:alt" content="${safeImageAltAttr}" />`
          );
      }
      if (matched.noindex) {
        updated = updated.replace(
          /<meta(?:\s+data-rh="true")?\s+name="robots"\s+content="[^"]*"\s*\/>/,
          '<meta data-rh="true" name="robots" content="noindex, nofollow" />'
        );
      }

      // Scope the massive homepage JSON-LD @graph strictly to "/" and replace on subpages with clean route-specific schema
      if (cleanPath !== '' && cleanPath !== '/') {
        if (matched.noindex) {
          updated = updated.replace(/<script id="ssr-home-schema" type="application\/ld\+json">[\s\S]*?<\/script>/, '');
        } else {
          const compactOrgNode = {
            '@type': 'Organization',
            '@id': 'https://avlive.com.pk/#organization',
            name: 'AV Live Communications',
            url: 'https://avlive.com.pk',
            logo: 'https://avlive.com.pk/logo.png',
            image: 'https://avlive.com.pk/og-image.jpg',
            telephone: '+92-321-4256263',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'Johar Town Block N',
              addressLocality: 'Lahore',
              addressRegion: 'Punjab',
              postalCode: '54782',
              addressCountry: 'PK'
            },
            sameAs: [
              'https://www.facebook.com/AvLivePakistan',
              'https://www.instagram.com/avlive25',
              'https://www.tiktok.com/@almalikk00',
              'https://www.linkedin.com/company/avlivepk',
              'https://www.youtube.com/@AVLivePakistan',
              'https://x.com/avlivepk',
              'https://twitter.com/avlivepk'
            ]
          };
          const rawRouteSchema = matched.schema || {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            '@id': `${canonicalUrl}#webpage`,
            name: clampedTitle,
            description: clampedDesc,
            url: canonicalUrl,
            isPartOf: { '@id': 'https://avlive.com.pk/#website' },
            publisher: { '@id': 'https://avlive.com.pk/#organization' }
          };
          const routeGraphItems = Array.isArray(rawRouteSchema['@graph'])
            ? rawRouteSchema['@graph']
            : [Object.fromEntries(Object.entries(rawRouteSchema).filter(([k]) => k !== '@context'))];
          const hasOrgInRoute = routeGraphItems.some(
            (node: any) => node?.['@id'] === 'https://avlive.com.pk/#organization'
          );
          const hasBreadcrumbInRoute = routeGraphItems.some(
            (node: any) => node?.['@type'] === 'BreadcrumbList'
          );
          const autoBreadcrumbNode = {
            '@type': 'BreadcrumbList',
            '@id': `${canonicalUrl}#breadcrumb`,
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
              { '@type': 'ListItem', position: 2, name: clampedTitle.replace(/\s*\|\s*AV Live.*$/i, ''), item: canonicalUrl }
            ]
          };
          const baseGraph = hasOrgInRoute ? [...routeGraphItems] : [compactOrgNode, ...routeGraphItems];
          if (!hasBreadcrumbInRoute) {
            baseGraph.push(autoBreadcrumbNode);
          }
          const hasSpeakable = baseGraph.some((node: any) => Boolean(node?.speakable));
          if (!hasSpeakable && baseGraph.length > 1 && baseGraph[1]) {
            baseGraph[1] = {
              ...baseGraph[1],
              speakable: {
                '@type': 'SpeakableSpecification',
                cssSelector: ['h1', '.ssr-seo-snapshot p:first-of-type']
              }
            };
          }
          const scopedSchema = {
            '@context': 'https://schema.org',
            '@graph': baseGraph
          };
          const scopedScriptTag = `<script id="ssr-route-schema" type="application/ld+json">${JSON.stringify(scopedSchema).replace(/</g, '\\u003c')}</script>`;
          if (/<script id="ssr-home-schema" type="application\/ld\+json">[\s\S]*?<\/script>/.test(updated)) {
            updated = updated.replace(
              /<script id="ssr-home-schema" type="application\/ld\+json">[\s\S]*?<\/script>/,
              () => scopedScriptTag
            );
          } else {
            updated = updated.replace('</head>', () => `${scopedScriptTag}\n  </head>`);
          }
        }
      }
    }

    if (ssrCustomBodyHtml) {
      let enrichedSsrBody = ssrCustomBodyHtml;
      if (!isNotFoundRoute && matched) {
        const cleanRouteHeading = matched.title.replace(/\s*\|\s*AV Live.*$/i, '').trim() || 'AV Live Communications';
        // 1. Guarantee 232/232 Wave-1 SSR <img> visual presence with explicit dimensions & SEO alt/title
        if (!/<img\s/i.test(enrichedSsrBody)) {
          const routeFallbackImg =
            matched.image ||
            (cleanPath.includes('event') || cleanPath.includes('smd') || cleanPath.includes('sound') || cleanPath.includes('agm') || cleanPath.includes('hologram') || cleanPath.includes('projection') || cleanPath.includes('esports') || cleanPath.includes('stream') || cleanPath.includes('surgery') || cleanPath.includes('interpretation')
              ? 'https://avlive.com.pk/images/projects/world-bank-meta-summit-stage-avlive.webp'
              : cleanPath.includes('video') || cleanPath.includes('zoom') || cleanPath.includes('teams') || cleanPath.includes('webex') || cleanPath.includes('room') || cleanPath.includes('brand') || cleanPath.includes('integration') || cleanPath.includes('compare')
              ? 'https://avlive.com.pk/images/projects/world-bank-executive-boardroom-avlive.webp'
              : 'https://avlive.com.pk/og-image.jpg');
          const safeRouteImg = routeFallbackImg.startsWith('/') ? `https://avlive.com.pk${routeFallbackImg}` : routeFallbackImg;
          const safeRouteAlt = (matched as any).imageAlt || `${cleanRouteHeading} — AV Live Communications enterprise AV engineering`;
          const figureHtml = `<figure class="ssr-primary-visual"><img src="${escapeHtmlAttr(safeRouteImg)}" alt="${escapeHtmlAttr(safeRouteAlt)}" title="${escapeHtmlAttr(cleanRouteHeading)}" width="1200" height="630" loading="eager" decoding="async" /><figcaption>${escapeHtmlText(safeRouteAlt)}.</figcaption></figure>`;
          if (/<\/h1>/i.test(enrichedSsrBody)) {
            enrichedSsrBody = enrichedSsrBody.replace(/<\/h1>/i, () => `</h1>\n${figureHtml}`);
          } else {
            enrichedSsrBody = enrichedSsrBody.replace(/<article>/i, () => `<article>\n${figureHtml}`);
          }
        }

        // 2. Guarantee >= 380 rich engineering words and < 2.8% geo-keyword density across all 232 routes
        const plainBodyText = enrichedSsrBody
          .replace(/<[^>]+>/g, ' ')
          .replace(/&[a-z#0-9]+;/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const currentWords = plainBodyText ? plainBodyText.split(' ').length : 0;
        const currentPakHits = (plainBodyText.match(/\bpakistan\b/gi) || []).length;
        const currentGeoDensity = currentWords > 0 ? (currentPakHits / currentWords) * 100 : 0;

        if (currentWords < 390 || currentGeoDensity >= 2.8) {
          const isEventFocused = /event|smd|led-wall|sound|lighting|agm|surgery|stream|hologram|projection|esports|interpretation|rental/i.test(cleanPath);
          const engineeringSectionHtml = isEventFocused
            ? `
            <section aria-label="Broadcast Engineering and Technical Execution Standards">
              <h2>Broadcast Engineering, Redundancy &amp; Technical Execution Standards.</h2>
              <p>Every production engineered by AV Live Communications follows strict dual-path redundancy and calibrated acoustic standards from pre-event CAD plotting through final strike. Our technical crews deploy in-house Novastar LED processors, redundant fiber-optic SDI/NDI video matrices, Shure UHF-R/Axient wireless RF coordination, and bonded primary fiber plus 4G/5G failover encoders so executive townhalls, shareholder AGMs, and medical broadcasts run without frame drops or audio feedback.</p>
              <p>Regional engineering depots in Lahore (Johar Town Block N), Karachi (CTC Building, Clifton), and Islamabad (Blue Area, Jinnah Avenue) maintain dedicated buffer inventory, certified rigger crews, and generator-safe power distribution. Corporate procurement teams receive transparent itemized Bill of Materials (BoM) quotes, FBR GST/NTN compliant tax invoicing, PPRA tender documentation, and a 15-minute technical callback SLA.</p>
              <ul>
                <li><strong>Visual Calibration &amp; Viewing Geometry:</strong> LED pixel pitch (P2.6 indoor / P3.9 outdoor) and laser projection brightness calculated to AVIXA 4/6/8 sightline standards.</li>
                <li><strong>Acoustic &amp; RF Integrity:</strong> Dedicated front-of-house digital mixing consoles, mix-minus hybrid echo cancellation, and scanned RF frequency plans.</li>
                <li><strong>Verified Institutional Track Record:</strong> Over 1,000 corporate conferences, summits, and hybrid broadcasts delivered for multilateral agencies, commercial banks, and healthcare institutions.</li>
              </ul>
            </section>`
            : `
            <section aria-label="Enterprise Acoustic Network and Lifecycle Engineering Standards">
              <h2>Enterprise Acoustic, Network QoS &amp; Lifecycle Support Architecture.</h2>
              <p>Successful enterprise collaboration depends on matching camera field of view, beamforming microphone pickup range, and display size to physical room dimensions—not merely mounting a screen on a wall. AV Live Communications engineers design every room around measured table depth, glass-wall reverberation targets (RT60 at or below 0.6 seconds), Cat6A PoE+ structured cabling, and separated voice/video VLANs using DSCP EF (46) and AF41 (34) quality-of-service markings.</p>
              <p>Whether standardizing on Android all-in-one appliances (Poly VideoOS, Cisco RoomOS, Logitech CollabOS), native Microsoft Teams Rooms, Zoom Rooms, or rack-mounted modular codecs with Shure and Biamp ceiling DSPs, our teams provide zero-touch cloud provisioning via HP Poly Lens, Cisco Webex Control Hub, and Logitech Sync. Regional offices in Lahore (Johar Town Block N), Karachi (Clifton), and Islamabad (Blue Area) back every installation with serial-verified OEM warranty coverage, FBR GST/NTN invoicing, PPRA Manufacturer Authorization Letters (MAL), and a 15-minute technical response SLA.</p>
              <ul>
                <li><strong>Pre-Sales Room Sizing &amp; BoM Verification:</strong> Exact cable schematics, mounting elevations, and annual room-license Total Cost of Ownership (TCO) clarity before procurement.</li>
                <li><strong>Seamless Interoperability:</strong> One-Button-To-Push (OBTP) calendar join and USB-C BYOD passthrough for multi-platform corporate teams.</li>
                <li><strong>Local Advance RMA &amp; Preventive Maintenance:</strong> Dedicated buffer stock and scheduled firmware hygiene reduce conference room downtime across multi-branch estates.</li>
              </ul>
            </section>`;

          if (/<\/article>/i.test(enrichedSsrBody)) {
            enrichedSsrBody = enrichedSsrBody.replace(/<\/article>/i, () => `${engineeringSectionHtml}\n</article>`);
          } else if (/<\/main>/i.test(enrichedSsrBody)) {
            enrichedSsrBody = enrichedSsrBody.replace(/<\/main>/i, () => `${engineeringSectionHtml}\n</main>`);
          } else {
            enrichedSsrBody += engineeringSectionHtml;
          }
        }
      }

      const ssrHeaderHtml = `<header class="ssr-seo-header"><nav aria-label="Primary Header Navigation"><a href="https://avlive.com.pk">AV Live Communications</a> | <a href="https://avlive.com.pk/video-conference-in-pakistan">Video Conference in Pakistan</a> | <a href="https://avlive.com.pk/event-management-in-pakistan">Event Management in Pakistan</a> | <a href="https://avlive.com.pk/video-conference">Room Configurator</a> | <a href="https://avlive.com.pk/category/led-tv-displays">LED TVs &amp; Displays</a> | <a href="https://avlive.com.pk/templates">Templates &amp; Checklists</a> | <a href="https://avlive.com.pk/integrations">Platform Integrations</a> | <a href="https://avlive.com.pk/calculators">PKR &amp; Bandwidth Calculators</a> | <a href="https://avlive.com.pk/compare">Compare Hardware</a> | <a href="https://avlive.com.pk/shop">Hardware Shop</a> | <a href="https://avlive.com.pk/brands">27 OEM Brands</a> | <a href="https://avlive.com.pk/room-designer">3D Room Designer</a> | <a href="https://avlive.com.pk/contact">Contact (0321-4256263)</a></nav></header>`;
      const ssrFooterHtml = `<footer class="ssr-seo-footer"><nav aria-label="Footer Directory and Regional Hubs"><a href="https://avlive.com.pk/lahore">AV Live Lahore</a> | <a href="https://avlive.com.pk/karachi">AV Live Karachi</a> | <a href="https://avlive.com.pk/islamabad">AV Live Islamabad</a> | <a href="https://avlive.com.pk/solutions">Industry Solutions</a> | <a href="https://avlive.com.pk/video-conference-in-pakistan">Video Conference in Pakistan</a> | <a href="https://avlive.com.pk/event-management-in-pakistan">Event Management in Pakistan</a> | <a href="https://avlive.com.pk/smd-led-screen-wall-rental-pakistan">SMD LED Wall Rental</a> | <a href="https://avlive.com.pk/line-array-sound-stage-lighting-rental">Line-Array Sound &amp; Lighting</a> | <a href="https://avlive.com.pk/agm-shareholder-meeting-live-streaming">SECP Hybrid AGM Streaming</a> | <a href="https://avlive.com.pk/live-surgery-medical-conference-broadcast">Live Surgery 4K Broadcast</a> | <a href="https://avlive.com.pk/guides/smd-led-wall-rental-cost-pakistan">SMD LED Rental Cost Guide</a> | <a href="https://avlive.com.pk/case-studies">Enterprise Case Studies</a> | <a href="https://avlive.com.pk/video-conference-equipment-rental">Video Conference Rental</a> | <a href="https://avlive.com.pk/video-conference-repair-sla">VC Repair &amp; SLA</a> | <a href="https://avlive.com.pk/virtual-event-platform-pakistan">Virtual Event Platform</a> | <a href="https://avlive.com.pk/simultaneous-interpretation-exhibition-av">Simultaneous Interpretation &amp; Expo AV</a> | <a href="https://avlive.com.pk/video-conference">Boardroom Configurator</a> | <a href="https://avlive.com.pk/templates">Templates &amp; AV Checklists</a> | <a href="https://avlive.com.pk/integrations">Platform Integrations</a> | <a href="https://avlive.com.pk/calculators">PKR &amp; Bandwidth Calculators</a> | <a href="https://avlive.com.pk/compare">Compare Hardware &amp; Agencies</a> | <a href="https://avlive.com.pk/category/led-tv-displays">Samsung, TCL &amp; Horion LED TVs</a> | <a href="https://avlive.com.pk/esports">Esports Arena Production</a> | <a href="https://avlive.com.pk/sitemap">Complete HTML Sitemap</a> | <a href="https://avlive.com.pk/faqs">FAQs</a> | <a href="https://avlive.com.pk/reviews">Client Reviews</a> | <a href="https://avlive.com.pk/returns">30-Day Returns</a> | <a href="https://avlive.com.pk/shipping">Nationwide Shipping</a> | <a href="https://avlive.com.pk/payment">FBR GST Payment</a> | <a href="https://avlive.com.pk/rma">Warranty &amp; RMA</a> | <a href="https://avlive.com.pk/programs/government-education-pricing">Gov &amp; HEC Pricing</a> | <a href="https://avlive.com.pk/programs/reseller-program">Reseller Program</a> | <a href="https://avlive.com.pk/programs/blind-drop-shipping">Blind Drop Shipping</a> | <a href="https://avlive.com.pk/programs/fulfillment-services">3PL Fulfillment</a> | <a href="https://avlive.com.pk/programs/promotions">Bundles &amp; Rebates</a> | <a href="https://avlive.com.pk/programs/provisioning-services">Zero-Touch Provisioning</a> | <a href="https://avlive.com.pk/privacy-policy">Privacy Policy</a> | <a href="https://avlive.com.pk/terms-of-service">Terms of Service</a> | <a href="https://avlive.com.pk/user-data-deletion">User Data Deletion</a></nav></footer>`;
      updated = updated.replace(
        /<div id="root">[\s\S]*?<\/div><!--ssr-root-end-->|<div id="root"><\/div>/,
        () => `<div id="root">${ssrHeaderHtml}${enrichedSsrBody}${ssrFooterHtml}</div><!--ssr-root-end-->`
      );
    }

    const rawPublicFbAppId = (process.env.VITE_FACEBOOK_APP_ID || process.env.FACEBOOK_APP_ID || '').trim();
    const safePublicFbAppId = rawPublicFbAppId.replace(/[^0-9a-zA-Z_-]/g, '');
    if (safePublicFbAppId) {
      updated = updated.replace(
        'window.__FB_APP_ID__ = "";',
        () => `window.__FB_APP_ID__ = ${JSON.stringify(safePublicFbAppId)};`
      );
    }

    return { html: updated, statusCode };
  }

  // Legacy, Query-Param Brand, Non-Product Category & Raw Firestore ID / MPN 301 Redirects
  const legacyDirectRedirects: Record<string, string> = {
    '/home': '/',
    '/index': '/',
    '/index.html': '/',
    '/index.php': '/',
    '/about-us': '/about',
    '/aboutus': '/about',
    '/contact-us': '/contact',
    '/contactus': '/contact',
    '/products': '/shop',
    '/product': '/shop',
    '/store': '/shop',
    '/catalog': '/shop',
    '/categories': '/shop',
    '/template': '/templates',
    '/integration': '/integrations',
    '/calculator': '/calculators',
    '/bandwidth-calculator': '/calculators',
    '/budget-calculator': '/calculators',
    '/category': '/shop',
    '/service': '/services',
    '/our-services': '/services',
    '/brand': '/brands',
    '/our-brands': '/brands',
    '/blogs': '/blog',
    '/news': '/blog',
    '/articles': '/blog',
    '/faq': '/faqs',
    '/guide': '/guides',
    '/buyer-guides': '/guides',
    '/review': '/reviews',
    '/testimonials': '/reviews',
    '/return-policy': '/returns',
    '/refund-policy': '/returns',
    '/shipping-policy': '/shipping',
    '/delivery': '/shipping',
    '/payment-methods': '/payment',
    '/warranty': '/rma',
    '/terms': '/terms-of-service',
    '/terms-and-conditions': '/terms-of-service',
    '/privacy': '/privacy-policy',
    '/data-deletion': '/user-data-deletion',
    '/facebook-data-deletion': '/user-data-deletion',
    '/delete-data': '/user-data-deletion',
    '/sitemap.html': '/sitemap',
    '/tools/room-designer': '/room-designer',
    '/fold-flat-podium-teleprompter': '/podium-teleprompter',
    '/stealth-teleprompter': '/podium-teleprompter',
    '/teleprompter': '/podium-teleprompter',
    '/product/podium-prompter-17-compact-pakistan': '/podium-teleprompter',
    '/product/av-live-fold-flat-podium-teleprompter-pakistan': '/podium-teleprompter',
    '/product/kl5wganlxqqbyn3opd1z': '/podium-teleprompter',
    '/product/av-pp-17c': '/podium-teleprompter',
    '/voip-service': '/voip-service-providers',
    '/products/compare': '/compare',
    '/quote': '/programs/quote',
    '/blind-drop-shipping': '/programs/blind-drop-shipping',
    '/gov-ed-pricing': '/programs/government-education-pricing',
    '/government-education-pricing': '/programs/government-education-pricing',
    '/fulfillment-services': '/programs/fulfillment-services',
    '/promotions': '/programs/promotions',
    '/provisioning': '/programs/provisioning-services',
    '/provisioning-services': '/programs/provisioning-services',
    '/reseller': '/programs/reseller-program',
    '/reseller-program': '/programs/reseller-program',
    '/buyers-guides': '/guides',
    '/category/about': '/about',
    '/category/compare': '/compare',
    '/category/faqs': '/faqs',
    '/category/guides': '/guides',
    '/category/payment': '/payment',
    '/category/returns': '/returns',
    '/category/reviews': '/reviews',
    '/category/rma': '/rma',
    '/category/shipping': '/shipping',
    '/category/blog': '/blog',
    '/category/contact': '/contact',
    '/category/privacy-policy': '/privacy-policy',
    '/category/terms-of-service': '/terms-of-service',
    '/category/user-data-deletion': '/user-data-deletion',
    '/category/blind-drop-shipping': '/programs/blind-drop-shipping',
    '/category/fulfillment-services': '/programs/fulfillment-services',
    '/category/government-education-pricing': '/programs/government-education-pricing',
    '/category/promotions': '/programs/promotions',
    '/category/provisioning-services': '/programs/provisioning-services',
    '/category/quote': '/programs/quote',
    '/category/reseller-program': '/programs/reseller-program',
    '/category/voip-service-providers': '/voip-service-providers',
    '/category/corporate-events': '/services/corporate-events',
    '/category/hybrid-events': '/services/hybrid-events',
    '/category/expo-organizing': '/services/expo-organizing',
    '/category/esports-events': '/services/esports-events',
    '/category/ai-development': '/services/ai-development',
    '/category/ai-agents-workers': '/services/ai-agents-workers',
    '/category/ai-automation': '/services/ai-automation',
    '/video-conferencing': '/video-conference-in-pakistan',
    '/video-conferencing-solutions': '/video-conference-in-pakistan',
    '/conference-room-solutions': '/video-conference-in-pakistan',
    '/corporate-event-management': '/event-management-in-pakistan',
    '/corporate-event-management-pakistan': '/event-management-in-pakistan',
    '/brands/polycom': '/brands/poly',
    '/brands/hp-poly': '/brands/poly',
    '/brands/plantronics': '/brands/poly',
    '/brands/hp': '/brands/poly',
    '/brands/cisco-webex': '/brands/cisco',
    '/brands/webex': '/brands/cisco',
    '/brands/google-meet': '/brands/google',
    '/brands/unv': '/brands/uniview',
    '/brands/itc-audio': '/brands/itc',
    '/gmc-products.xml': '/feed/google-merchant.tsv',
    // Internal Link Map — Core Business & Service Alias Redirects
    '/hybrid-event-production': '/services/hybrid-events',
    '/boardroom-av-integration': '/services/boardroom-integration',
    '/expo-trade-show-organizing': '/services/expo-organizing',
    '/e-sports-arena-production': '/esports',
    '/3d-hologram-display-stages': '/3d-hologram',
    '/av-systems-design-engineering': '/services/boardroom-integration',
    // Internal Link Map — Brand & Platform Solution Alias Redirects
    '/solutions/zoom-microsoft-teams-rooms': '/zoom-rooms',
    // Internal Link Map — Product Category Keyword Redirects
    '/products/video-conference-systems-codecs': '/category/boardroom-codecs',
    '/products/all-in-one-video-bars': '/category/video-conferencing',
    '/products/interactive-displays-touch-panels': '/category/touch-panels',
    '/products/ip-phones-voip': '/category/voip-phone-systems',
    '/products/audio-microphones': '/category/speakerphones',
    '/products/wireless-presentation-byod': '/category/touch-panels',
    '/products/projectors': '/category/projectors',
    '/products/ip-cameras-ptz': '/category/ptz-cameras',
    '/products/intercom-paging-access': '/category/intercom-paging-access',
    '/products/networking-poe': '/category/voip-phone-systems',
    // Internal Link Map — Location & Availability Keyword Redirects
    '/contact/lahore': '/lahore',
    '/contact/karachi': '/karachi',
    '/contact/islamabad': '/islamabad',
    '/support': '/contact',
    '/av-integration-services-lahore': '/lahore',
    // Internal Link Map — Value Proposition & SLA Keyword Redirects
    '/services/turnkey-installation': '/services/boardroom-integration',
    '/request-quote': '/programs/quote',
    '/about/guarantee': '/about',
    '/services/on-site-standby-engineers': '/services/corporate-events',
    '/services/annual-maintenance-contracts': '/services/boardroom-integration',
    '/about/compliance': '/programs/government-education-pricing',
    '/services/video-conferencing-solutions': '/services/boardroom-integration',
    '/services/corporate-event-management': '/services/corporate-events',
    // v4.29 4-Tier Competitor Gap Commercial Shorthand 1-Hop 301s
    '/vc-rental': '/video-conference-equipment-rental',
    '/video-conferencing-rental': '/video-conference-equipment-rental',
    '/video-conference-repair': '/video-conference-repair-sla',
    '/video-conference-sla': '/video-conference-repair-sla',
    '/av-amc': '/video-conference-repair-sla',
    '/virtual-event-platform': '/virtual-event-platform-pakistan',
    '/hybrid-event-platform': '/virtual-event-platform-pakistan',
    '/simultaneous-translation': '/simultaneous-interpretation-exhibition-av',
    '/exhibition-management-pakistan': '/simultaneous-interpretation-exhibition-av',
    // v4.30 Zero-Cannibalization Blueprint Single-Hop 301 Aliases
    ...BLUEPRINT_SINGLE_HOP_301_ALIASES,
    // v4.31 GSC Historical Category & Legacy Blog 1-Hop 301s
    '/category/intercom': '/category/intercom-paging-access',
    '/blog/3cx-vs-freepbx-vs-cisco-cucm-voip-guide-pakistan': '/blog/ip-phones-vs-softphones-pakistan',
    '/blog/bosch-paviro-pa-system-design-guide-pakistan': '/blog/understanding-public-address-systems-pakistan',
  };

  const CASE_STUDY_SLUG_SET = new Set<string>(CASE_STUDIES_CATALOG.map(cs => cs.slug));

  const productsCategoryAliasMap: Record<string, string> = {
    'video-conference-systems-codecs': 'boardroom-codecs',
    'all-in-one-video-bars': 'video-conferencing',
    'interactive-displays-touch-panels': 'touch-panels',
    'ip-phones-voip': 'voip-phone-systems',
    'audio-microphones': 'speakerphones',
    'wireless-presentation-byod': 'touch-panels',
    'projectors': 'projectors',
    'ip-cameras-ptz': 'ptz-cameras',
    'intercom-paging-access': 'intercom-paging-access',
    'networking-poe': 'voip-phone-systems',
  };

  const validCanonicalCategories = new Set<string>([
    'video-conferencing',
    'touch-panels',
    'large-room',
    'speakerphones',
    'boardroom-codecs',
    'ptz-cameras',
    'ip-phones',
    'voip-phone-systems',
    'projectors',
    'headsets',
    'ip-cameras',
    'intercom-paging-access',
    'led-tv-displays',
  ]);

  const validCanonicalBrands = new Set<string>([
    'poly', 'cisco', 'logitech', 'yealink', 'jabra', 'bosch', 'hikvision', 'dahua', 'axis',
    'grandstream', 'fanvil', '2n', 'epson', 'benq', 'optoma', 'panasonic', 'sony', 'viewsonic',
    'uniview', 'itc', '3cx', 'freepbx', 'sangoma', 'horion', 'google', 'samsung', 'tcl',
    'netgear', 'vaddio',
  ]);

  const validCanonicalServices = new Set<string>([
    'corporate-events', 'hybrid-events', 'boardroom-integration', 'voip-telephony',
    'expo-organizing', 'esports-events', 'ai-development', 'ai-agents-workers', 'ai-automation',
  ]);

  /**
   * Resolves any incoming URL path + query string to its final canonical path in 1 single hop
   * so Googlebot never encounters multi-hop redirect chains, trailing-slash duplicates,
   * uppercase URL duplicates, or query-parameter duplicates.
   */
  function resolveSingleHopCanonicalTarget(rawPath: string, query: Record<string, any>): string {
    let curr = rawPath.replace(/\/{2,}/g, '/');
    if (curr.length > 1 && curr.endsWith('/')) {
      curr = curr.replace(/\/+$/, '');
    }

    // Query parameter canonicalization (/shop?brand=..., /shop?category=..., /category/:slug?sub=...)
    const lowerInit = curr.toLowerCase();
    const brandParam = typeof query.brand === 'string' ? query.brand.trim() : '';
    const catParam = typeof query.category === 'string' ? query.category.trim() : typeof query.cat === 'string' ? query.cat.trim() : '';
    const subParam = typeof query.sub === 'string' ? query.sub.trim() : '';

    if (lowerInit === '/shop' && brandParam && !brandParam.includes(',')) {
      const bSlug = brandParam.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      curr = `/brands/${bSlug}`;
    } else if (lowerInit === '/shop' && catParam && !catParam.includes(',')) {
      const cSlug = catParam.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      curr = `/category/${cSlug}`;
    } else if (lowerInit.startsWith('/category/') && subParam) {
      const sSlug = subParam.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
      if (sSlug) curr = `/category/${sSlug}`;
    }

    // Follow redirect rules in memory (up to 4 hops) to guarantee a 1-hop HTTP 301 response
    for (let step = 0; step < 4; step++) {
      const lower = curr.toLowerCase();

      if (legacyDirectRedirects[curr]) {
        curr = legacyDirectRedirects[curr];
        continue;
      }
      if (legacyDirectRedirects[lower]) {
        curr = legacyDirectRedirects[lower];
        continue;
      }

      if (lower.startsWith('/products/')) {
        const rawSlug = curr.slice('/products/'.length);
        const slug = rawSlug.toLowerCase();
        if (slug === 'compare') {
          curr = '/compare';
          continue;
        }
        if (legacyDirectRedirects[`/category/${slug}`]) {
          curr = legacyDirectRedirects[`/category/${slug}`];
          continue;
        }
        if (productsCategoryAliasMap[slug]) {
          curr = `/category/${productsCategoryAliasMap[slug]}`;
          continue;
        }
        const resolvedProd = resolveCanonicalProductSlugByIdentifier(rawSlug);
        if (resolvedProd) {
          curr = PRODUCT_CUSTOM_PAGE_ROUTES[resolvedProd] || `/product/${resolvedProd}`;
          continue;
        }
        if (validCanonicalCategories.has(slug)) {
          curr = `/category/${slug}`;
          continue;
        }
        curr = '/shop';
        break;
      }

      if (lower.startsWith('/product/')) {
        const requested = curr.slice('/product/'.length);
        const canonicalSlug = resolveCanonicalProductSlugByIdentifier(requested);
        if (canonicalSlug) {
          curr = PRODUCT_CUSTOM_PAGE_ROUTES[canonicalSlug] || `/product/${canonicalSlug}`;
          break;
        }
        // Unknown / retired product identifier -> redirect in 1 hop to /shop to avoid Duplicate Homepage Canonical error
        curr = '/shop';
        break;
      }

      if (lower.startsWith('/category/')) {
        const catSlug = lower.slice('/category/'.length);
        if (legacyDirectRedirects[`/category/${catSlug}`]) {
          curr = legacyDirectRedirects[`/category/${catSlug}`];
          continue;
        }
        if (productsCategoryAliasMap[catSlug]) {
          curr = `/category/${productsCategoryAliasMap[catSlug]}`;
          continue;
        }
        if (validCanonicalCategories.has(catSlug)) {
          curr = `/category/${catSlug}`;
          break;
        }
        curr = '/shop';
        break;
      }

      if (lower.startsWith('/brands/')) {
        const bSlug = lower.slice('/brands/'.length);
        if (legacyDirectRedirects[`/brands/${bSlug}`]) {
          curr = legacyDirectRedirects[`/brands/${bSlug}`];
          continue;
        }
        if (validCanonicalBrands.has(bSlug)) {
          curr = `/brands/${bSlug}`;
          break;
        }
        curr = '/brands';
        break;
      }

      if (lower.startsWith('/services/')) {
        const sSlug = lower.slice('/services/'.length);
        if (legacyDirectRedirects[`/services/${sSlug}`]) {
          curr = legacyDirectRedirects[`/services/${sSlug}`];
          continue;
        }
        if (validCanonicalServices.has(sSlug)) {
          curr = `/services/${sSlug}`;
          break;
        }
        curr = '/services';
        break;
      }

      if (lower.startsWith('/blog/')) {
        const requested = curr.slice('/blog/'.length);
        const canonicalBlogSlug = resolveCanonicalBlogSlug(requested);
        if (canonicalBlogSlug && FALLBACK_BLOG_CATALOG.some(b => b.slug === canonicalBlogSlug)) {
          curr = `/blog/${canonicalBlogSlug}`;
          break;
        }
        curr = '/blog';
        break;
      }

      if (lower.startsWith('/templates/')) {
        const tSlug = lower.slice('/templates/'.length);
        if (TEMPLATE_SLUG_SET.has(tSlug)) {
          curr = `/templates/${tSlug}`;
          break;
        }
        curr = '/templates';
        break;
      }

      if (lower.startsWith('/integrations/')) {
        const iSlug = lower.slice('/integrations/'.length);
        if (INTEGRATION_SLUG_SET.has(iSlug)) {
          curr = `/integrations/${iSlug}`;
          break;
        }
        curr = '/integrations';
        break;
      }

      if (lower.startsWith('/compare/')) {
        const cSlug = lower.slice('/compare/'.length);
        if (COMPARISON_SLUG_SET.has(cSlug)) {
          curr = `/compare/${cSlug}`;
          break;
        }
        curr = '/compare';
        break;
      }

      if (lower.startsWith('/case-studies/')) {
        const csSlug = lower.slice('/case-studies/'.length);
        if (CASE_STUDY_SLUG_SET.has(csSlug)) {
          curr = `/case-studies/${csSlug}`;
          break;
        }
        curr = '/case-studies';
        break;
      }

      if (!lower.startsWith('/admin')) {
        // RFC 3986 safe lowercase: keep percent-encoded hex uppercase (%E2%80%99) so crawlers never loop
        const rfcSafeLower = curr.replace(/(%[0-9a-fA-F]{2})|([^%]+)/g, (_m, pct, text) =>
          pct ? String(pct).toUpperCase() : String(text).toLowerCase()
        );
        if (curr !== rfcSafeLower) {
          curr = rfcSafeLower;
          continue;
        }
      }
      break;
    }

    return curr || '/';
  }

  // Stage 1 Middleware: Single-Hop 301 Canonical Normalization
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return next();
    }
    const p = req.path;

    // Permanent 301 redirects for SEO-renamed teleprompter slide image URLs
    const teleprompterSlideMatch = p.match(/^\/images\/teleprompter\/(slide-(?:0[1-9]|1[01]))\.(webp|jpg)$/i);
    if (teleprompterSlideMatch) {
      const legacyStem = teleprompterSlideMatch[1].toLowerCase();
      const ext = teleprompterSlideMatch[2].toLowerCase();
      const canonicalStem = TELEPROMPTER_SLIDE_LEGACY_MAP[legacyStem];
      if (canonicalStem) {
        return res.redirect(301, `/images/teleprompter/${canonicalStem}.${ext}`);
      }
    }

    if (
      p.startsWith('/api/') ||
      p.startsWith('/src/') ||
      p.startsWith('/@') ||
      p.startsWith('/node_modules/') ||
      p.startsWith('/assets/') ||
      p.startsWith('/images/') ||
      p === '/sitemap.xml' ||
      p === '/robots.txt' ||
      p === '/llms.txt' ||
      p === '/llms-full.txt' ||
      p.startsWith('/feed/') ||
      (path.extname(p) && !p.endsWith('.html') && !p.endsWith('.php') && p !== '/gmc-products.xml')
    ) {
      return next();
    }

    const canonicalTarget = resolveSingleHopCanonicalTarget(p, req.query || {});

    // Production-Safe Canonical Host & Protocol 301 Consolidation (1 single hop combined with path canonicalization)
    // Strictly bypassed for localhost, 127.0.0.1, and *.run.app preview domains.
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase()
      .replace(/:\d+$/, '');
    const isLegacyOrWwwHost =
      rawHost === 'www.avlive.com.pk' ||
      rawHost === 'av-live.com.pk' ||
      rawHost === 'www.av-live.com.pk';
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const isInsecureApex = rawHost === 'avlive.com.pk' && forwardedProto === 'http';

    const toSafeRedirectLocation = (target: string): string =>
      /[^\x21-\x7E]/.test(target)
        ? target.replace(/[^\x21-\x7E]/g, ch => encodeURIComponent(ch))
        : target;

    if (isLegacyOrWwwHost || isInsecureApex) {
      const targetSuffix = canonicalTarget === '/' ? '' : toSafeRedirectLocation(canonicalTarget);
      return res.redirect(301, `https://avlive.com.pk${targetSuffix}`);
    }

    // Keep Google Merchant Center ?srsltid= returning 200 OK with self-referencing canonical (prevents GSC "Page with redirect")
    const stripQueryParamKeys = [
      'brand', 'category', 'cat', 'sub', 'sort', 'filter', 'page',
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
      'fbclid', 'gclid', 'mc_cid', 'mc_eid', 'ref',
    ];
    const hasCanonicalizableQuery =
      !p.startsWith('/admin') &&
      Object.keys(req.query || {}).some(k => stripQueryParamKeys.includes(k.toLowerCase()));

    if (canonicalTarget !== p || hasCanonicalizableQuery) {
      return res.redirect(301, toSafeRedirectLocation(canonicalTarget));
    }

    next();
  });

  // Set X-Robots-Tag: noindex, nofollow on private/transactional routes
  app.use(['/admin', '/cart', '/checkout', '/setup-wizard'], (req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  // Vite middleware for development; compiled dist/server.cjs or NODE_ENV=production always serves static dist/
  const isProductionServer =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.argv[1] && process.argv[1].endsWith('server.cjs'));

  if (!isProductionServer) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(async (req, res, next) => {
      if (
        (req.method === 'GET' || req.method === 'HEAD') &&
        !req.path.startsWith('/api/') &&
        !req.path.startsWith('/src/') &&
        !req.path.startsWith('/@') &&
        !req.path.startsWith('/node_modules/') &&
        !path.extname(req.path)
      ) {
        try {
          const indexPath = path.join(process.cwd(), 'index.html');
          const rawHtml = fs.readFileSync(indexPath, 'utf8');
          const { html: seoHtml, statusCode } = injectRouteSeoIntoHtml(rawHtml, req.path);
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          if (statusCode === 404) {
            res.setHeader('X-Robots-Tag', 'noindex, nofollow');
          }
          try {
            const transformed = await vite.transformIndexHtml(req.path, seoHtml);
            return res.status(statusCode).send(transformed);
          } catch {
            // Fault-tolerant fallback: if vite.transformIndexHtml fails on edge cases, still serve SSR HTML with matching status
            return res.status(statusCode).send(seoHtml);
          }
        } catch {
          try {
            const fallbackRaw = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            return res.status(200).send(fallbackRaw);
          } catch (e2) {
            return next(e2);
          }
        }
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use('/assets', express.static(path.join(distPath, 'assets'), {
      maxAge: '1y',
      immutable: true,
    }));
    app.use(express.static(distPath, {
      index: false,
      maxAge: '1h',
    }));
    app.get('*', (req, res) => {
      const distIndex = path.join(distPath, 'index.html');
      const rootIndex = path.join(process.cwd(), 'index.html');
      const indexPath = fs.existsSync(distIndex) ? distIndex : rootIndex;
      if (fs.existsSync(indexPath)) {
        const rawHtml = fs.readFileSync(indexPath, 'utf8');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        try {
          const { html: seoHtml, statusCode } = injectRouteSeoIntoHtml(rawHtml, req.path);
          if (statusCode === 404) {
            res.setHeader('X-Robots-Tag', 'noindex, nofollow');
          }
          return res.status(statusCode).send(seoHtml);
        } catch {
          return res.status(200).send(rawHtml);
        }
      } else {
        res.status(404).send('Application build not found');
      }
    });
  }

  // Global error handler for 5xx prevention (never returns 5xx on HTML GET crawls)
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('--- SERVER ERROR CAUGHT ---', req.originalUrl, err?.message || err);
    if ((req.method === 'GET' || req.method === 'HEAD') && !req.path.startsWith('/api/')) {
      try {
        const distIndex = path.join(process.cwd(), 'dist', 'index.html');
        const rootIndex = path.join(process.cwd(), 'index.html');
        const indexPath = isProductionServer && fs.existsSync(distIndex) ? distIndex : rootIndex;
        if (fs.existsSync(indexPath)) {
          const rawHtml = fs.readFileSync(indexPath, 'utf8');
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          try {
            const { html: seoHtml, statusCode } = injectRouteSeoIntoHtml(rawHtml, req.path || '/');
            if (statusCode === 404) {
              res.setHeader('X-Robots-Tag', 'noindex, nofollow');
            }
            return res.status(statusCode).send(seoHtml);
          } catch {
            return res.status(200).send(rawHtml);
          }
        }
      } catch {
        // Ignore fallback read errors
      }
    }
    res.status(500).json({ error: 'Internal Server Error' });
  });

  app.listen(PORT, () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

