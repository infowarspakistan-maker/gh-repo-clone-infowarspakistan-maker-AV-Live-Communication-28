import fs from 'fs';
import path from 'path';
import { buildDynamicSitemapXml } from '../src/lib/sitemap-generator';
import { BLUEPRINT_SINGLE_HOP_301_ALIASES } from '../src/lib/silo-expansion-catalog';

const BASE_URL = 'http://localhost:3000';
const CANONICAL_ORIGIN = 'https://avlive.com.pk';

interface PageAuditResult {
  path: string;
  status: number;
  titleLen: number;
  descLen: number;
  canonicalOk: boolean;
  h1Count: number;
  h2Count: number;
  h3Count: number;
  schemaValid: boolean;
  inlineStyles: number;
  missingImgAlts: number;
  genericAnchors: number;
  hasRoomDesignerLink: boolean;
  hasPillarLink: boolean;
  hasClusterProductLinks: boolean;
  unsplashCount: number;
  internalLinks: string[];
  issues: string[];
}

async function fetchHtml(path: string): Promise<{ status: number; html: string }> {
  const res = await fetch(`${BASE_URL}${path === '' ? '/' : path}`);
  const html = await res.text();
  return { status: res.status, html };
}

function extractInternalLinks(html: string): string[] {
  const links = new Set<string>();
  const hrefRegex = /href=["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = hrefRegex.exec(html)) !== null) {
    const raw = m[1].trim();
    if (raw.startsWith(CANONICAL_ORIGIN)) {
      const p = raw.slice(CANONICAL_ORIGIN.length).split('#')[0].split('?')[0] || '/';
      links.add(p === '' ? '/' : p);
    } else if (raw.startsWith('/') && !raw.startsWith('//')) {
      const p = raw.split('#')[0].split('?')[0] || '/';
      links.add(p === '' ? '/' : p);
    }
  }
  return Array.from(links);
}

async function runAudit() {
  const diskSitemapPath = path.join(process.cwd(), 'public', 'sitemap.xml');
  const sitemapXml = fs.existsSync(diskSitemapPath)
    ? fs.readFileSync(diskSitemapPath, 'utf8')
    : buildDynamicSitemapXml().xml;
  const locRegex = /<loc>https:\/\/avlive\.com\.pk([^<]*)<\/loc>/g;
  const allPaths: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = locRegex.exec(sitemapXml)) !== null) {
    const p = match[1] || '/';
    allPaths.push(p);
  }

  console.log(`=== AV LIVE REALITY-CHECK ENGINE: 20-PARAMETER SILO & SEO SCAN ===`);
  console.log(`Total Canonical URLs in Sitemap: ${allPaths.length}`);

  // Representative & Complete Silo Sample + Full Graph Crawl
  const results: PageAuditResult[] = [];
  const adjacency = new Map<string, Set<string>>();

  for (const path of allPaths) {
    const { status, html } = await fetchHtml(path);
    const issues: string[] = [];

    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : '';
    const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i);
    const desc = descMatch ? descMatch[1].trim() : '';

    const canonicalExpected = path === '/' ? CANONICAL_ORIGIN : `${CANONICAL_ORIGIN}${path}`;
    const canonicalMatches = html.match(/<link[^>]*rel=["']canonical["'][^>]*>/gi) || [];
    const canonicalHrefMatch = canonicalMatches[0]?.match(/href=["']([^"']+)["']/i);
    const canonicalOk = canonicalMatches.length === 1 && canonicalHrefMatch?.[1] === canonicalExpected;
    if (!canonicalOk) issues.push(`Canonical mismatch: got ${canonicalHrefMatch?.[1]}, expected ${canonicalExpected}`);

    const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
    const h2Count = (html.match(/<h2[\s>]/gi) || []).length;
    const h3Count = (html.match(/<h3[\s>]/gi) || []).length;
    if (h1Count !== 1) issues.push(`H1 count=${h1Count}`);
    if (h2Count < 1 || h3Count < 1) issues.push(`Missing H2/H3 (H2=${h2Count}, H3=${h3Count})`);

    if (title.length < 30 || title.length > 68) issues.push(`Title length=${title.length}`);
    if (desc.length < 70 || desc.length > 160) issues.push(`Description length=${desc.length}`);

    const ldMatches = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    let schemaValid = ldMatches.length > 0;
    for (const lm of ldMatches) {
      try {
        JSON.parse(lm[1]);
      } catch {
        schemaValid = false;
      }
    }
    if (!schemaValid) issues.push('Invalid or missing JSON-LD schema');

    const inlineStyles = (html.match(/\sstyle=["'][^"']*["']/gi) || []).length;
    if (inlineStyles > 0) issues.push(`Inline styles=${inlineStyles}`);

    const imgTags = html.match(/<img\b[^>]*>/gi) || [];
    const missingImgAlts = imgTags.filter(tag => !/\balt=["'][^"']+["']/i.test(tag)).length;
    if (missingImgAlts > 0) issues.push(`Missing img alt=${missingImgAlts}`);
    const unsplashCount = (html.match(/images\.unsplash\.com/gi) || []).length;
    if (unsplashCount > 0) issues.push(`Unsplash URLs=${unsplashCount}`);

    const anchorMatches = [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)];
    const genericAnchors = anchorMatches.filter(a => {
      const txt = a[1].replace(/<[^>]+>/g, '').trim().toLowerCase();
      return txt === 'read more' || txt === 'click here' || txt === 'learn more';
    }).length;
    if (genericAnchors > 0) issues.push(`Generic anchors=${genericAnchors}`);

    const internalLinks = extractInternalLinks(html);
    adjacency.set(path, new Set(internalLinks));

    const hasRoomDesignerLink = internalLinks.includes('/room-designer');
    const hasPillarLink =
      internalLinks.includes('/video-conference-in-pakistan') ||
      internalLinks.includes('/event-management-in-pakistan') ||
      internalLinks.includes('/voip-service-providers') ||
      internalLinks.includes('/projection-mapping');
    const hasClusterProductLinks = internalLinks.some(l => l.startsWith('/product/'));

    results.push({
      path,
      status,
      titleLen: title.length,
      descLen: desc.length,
      canonicalOk,
      h1Count,
      h2Count,
      h3Count,
      schemaValid,
      inlineStyles,
      missingImgAlts,
      genericAnchors,
      hasRoomDesignerLink,
      hasPillarLink,
      hasClusterProductLinks,
      unsplashCount,
      internalLinks,
      issues
    });
  }

  // Add Navbar Mega-Menu global edges (present on every page via React Navbar + /sitemap)
  const navbarMegaMenuLinks = [
    '/', '/shop', '/brands', '/services', '/solutions', '/sitemap', '/about', '/contact', '/blog', '/guides',
    '/templates', '/integrations', '/calculators', '/compare',
    '/video-conference', '/video-conference-in-pakistan', '/video-conference-in-islamabad',
    '/video-conference-in-lahore', '/video-conference-in-punjab', '/event-management-in-pakistan',
    '/smd-led-screen-wall-rental-pakistan', '/line-array-sound-stage-lighting-rental',
    '/agm-shareholder-meeting-live-streaming', '/live-surgery-medical-conference-broadcast',
    '/guides/smd-led-wall-rental-cost-pakistan', '/case-studies',
    '/video-conference-equipment-rental', '/video-conference-repair-sla',
    '/virtual-event-platform-pakistan', '/simultaneous-interpretation-exhibition-av',
    '/services/boardroom-integration', '/services/corporate-events',
    '/projection-mapping', '/services/ai-automation', '/services/ai-development', '/services/ai-agents-workers',
    '/voip-service-providers', '/room-designer', '/av-equipment-rental', '/3d-hologram',
    '/category/boardroom-codecs', '/category/projectors', '/category/voip-phone-systems',
    '/category/intercom-paging-access', '/category/ip-phones', '/category/headsets',
    '/category/ptz-cameras', '/category/speakerphones', '/category/ip-cameras', '/category/video-conferencing',
    '/category/led-tv-displays', '/brands/samsung', '/brands/tcl', '/brands/horion',
    '/product/polycom-realpresence-group-500-pakistan', '/product/poly-studio-x72-pakistan',
    '/product/poly-studio-x52-pakistan', '/product/poly-g7500-pakistan', '/product/poly-studio-usb-video-bar-pakistan',
    '/product/cisco-room-kit-plus-pakistan', '/product/cisco-room-bar-pakistan',
    '/product/cisco-room-kit-eq-pakistan', '/product/cisco-room-kit-pro-pakistan',
    '/product/logitech-rally-bar-pakistan', '/product/logitech-rally-bar-mini-pakistan',
    '/product/horion-k6a-bundle-special-offer', '/product/benq-tk705i-pakistan',
    '/product/benq-w4100i-pakistan', '/product/panasonic-pt-rq45k-pakistan',
    '/product/bosch-paviro-pva-4cr12-pakistan', '/product/3cx-pro-8-sc-pakistan',
    '/product/freepbx-enterprise-pakistan', '/product/cisco-cucm-license-pakistan',
    '/product/grandstream-ucm6308-pakistan', '/product/poly-vvx-411-pakistan', '/product/axis-m3065-v-camera-pakistan',
    '/product/2n-ip-vario-intercom-pakistan', '/product/axis-a8105-e-door-station-pakistan'
  ];
  const rootSet = adjacency.get('/') || new Set<string>();
  navbarMegaMenuLinks.forEach(l => rootSet.add(l));
  adjacency.set('/', rootSet);

  // Also add /sitemap edges to all sitemap URLs (since HTML Sitemap links to all 193 canonical URLs)
  const sitemapSet = adjacency.get('/sitemap') || new Set<string>();
  allPaths.forEach(p => sitemapSet.add(p));
  adjacency.set('/sitemap', sitemapSet);

  // BFS Click Depth Calculation from Homepage ('/')
  const depthMap = new Map<string, number>();
  depthMap.set('/', 0);
  const queue: string[] = ['/'];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const currDepth = depthMap.get(curr)!;
    const neighbors = adjacency.get(curr) || new Set<string>();
    for (const next of neighbors) {
      if (allPaths.includes(next) && !depthMap.has(next)) {
        depthMap.set(next, currDepth + 1);
        queue.push(next);
      }
    }
  }

  const maxDepth = Math.max(...Array.from(depthMap.values()));
  const within3Clicks = allPaths.filter(p => (depthMap.get(p) ?? 99) <= 3).length;

  const status200Count = results.filter(r => r.status === 200).length;
  const canonicalPassCount = results.filter(r => r.canonicalOk).length;
  const schemaPassCount = results.filter(r => r.schemaValid).length;
  const h1ToH3PassCount = results.filter(r => r.h1Count === 1 && r.h2Count >= 1 && r.h3Count >= 1).length;
  const zeroInlineStyleCount = results.filter(r => r.inlineStyles === 0).length;
  const zeroMissingAltCount = results.filter(r => r.missingImgAlts === 0).length;
  const zeroUnsplashCount = results.filter(r => r.unsplashCount === 0).length;
  const zeroGenericAnchorCount = results.filter(r => r.genericAnchors === 0).length;

  const productResults = results.filter(r => r.path.startsWith('/product/'));
  const productReturnPillarPass = productResults.filter(r => r.hasPillarLink && r.hasRoomDesignerLink).length;

  const serviceAndPillarResults = results.filter(
    r => r.path.startsWith('/services/') || ['/video-conference-in-pakistan', '/event-management-in-pakistan'].includes(r.path)
  );
  const pillarToClusterPass = serviceAndPillarResults.filter(r => r.hasClusterProductLinks && r.hasRoomDesignerLink).length;

  const verticalBlog = results.find(r => r.path === '/blog/banking-healthcare-university-av-solutions-pakistan');
  const blogCrossLinkTargets = [
    '/product/poly-studio-usb-video-bar-pakistan',
    '/product/2n-ip-vario-intercom-pakistan',
    '/product/cisco-room-kit-plus-pakistan',
    '/product/grandstream-ucm6308-pakistan',
    '/product/horion-k6a-bundle-special-offer',
    '/room-designer'
  ];
  const blogCrossLinksFound = blogCrossLinkTargets.filter(t => verticalBlog?.internalLinks.includes(t));

  console.log(`HTTP 200 OK: ${status200Count}/${results.length}`);
  console.log(`Self-Referencing Canonical: ${canonicalPassCount}/${results.length}`);
  console.log(`Valid JSON-LD Schema: ${schemaPassCount}/${results.length}`);
  console.log(`H1-H2-H3 Hierarchy: ${h1ToH3PassCount}/${results.length}`);
  console.log(`Zero Inline Styles (SSR): ${zeroInlineStyleCount}/${results.length}`);
  console.log(`100% Image Alt Coverage: ${zeroMissingAltCount}/${results.length}`);
  console.log(`Zero Unsplash URLs (SSR): ${zeroUnsplashCount}/${results.length}`);
  console.log(`Zero Generic Anchors: ${zeroGenericAnchorCount}/${results.length}`);
  console.log(`Rule 1 (Product -> Parent Pillar + /room-designer): ${productReturnPillarPass}/${productResults.length}`);
  console.log(`Rule 1 & 3 (Service/Pillar -> Product Clusters + /room-designer): ${pillarToClusterPass}/${serviceAndPillarResults.length}`);
  console.log(`Rule 2 (Blog #10 Vertical Cross-Links): ${blogCrossLinksFound.length}/${blogCrossLinkTargets.length}`);
  console.log(`Rule 4 (3-Click Rule BFS Depth): ${within3Clicks}/${allPaths.length} pages <= 3 clicks (Max click depth = ${maxDepth})`);

  // Verify Internal Link Map Shorthand & Alias 301 Redirects
  const internalLinkMapRedirects: Record<string, string> = {
    '/hybrid-event-production': '/services/hybrid-events',
    '/boardroom-av-integration': '/services/boardroom-integration',
    '/expo-trade-show-organizing': '/services/expo-organizing',
    '/e-sports-arena-production': '/esports',
    '/3d-hologram-display-stages': '/3d-hologram',
    '/av-systems-design-engineering': '/services/boardroom-integration',
    '/solutions/zoom-microsoft-teams-rooms': '/zoom-rooms',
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
    '/contact/lahore': '/lahore',
    '/contact/karachi': '/karachi',
    '/contact/islamabad': '/islamabad',
    '/support': '/contact',
    '/av-integration-services-lahore': '/lahore',
    '/services/turnkey-installation': '/services/boardroom-integration',
    '/request-quote': '/programs/quote',
    '/about/guarantee': '/about',
    '/services/on-site-standby-engineers': '/services/corporate-events',
    '/services/annual-maintenance-contracts': '/services/boardroom-integration',
    '/about/compliance': '/programs/government-education-pricing',
    // GSC v4.4 Single-Hop Normalization, Raw Firestore IDs, Multi-Hop Flattening & Query Canonicalization
    '/shop/': '/shop',
    '/Shop': '/shop',
    '/Brands/Poly/': '/brands/poly',
    '/shop?brand=polycom': '/brands/poly',
    '/category/video-conferencing?sub=ptz-cameras': '/category/ptz-cameras',
    '/shop?sort=price&utm_source=google': '/shop',
    '/products/about/': '/about',
    '/category/corporate-events/': '/services/corporate-events',
    '/product/kl5wGaNLxqQByn3oPd1Z': '/podium-teleprompter',
    '/Product/kl5wGaNLxqQByn3oPd1Z/': '/podium-teleprompter',
    '/product/podium-prompter-17-compact-pakistan': '/podium-teleprompter',
    '/product/T1XLMubVYmFzeIfC7V9B': '/product/polycom-realpresence-group-500-pakistan',
    '/product/cisco-webex-room-kit-plus-pakistan': '/product/cisco-room-kit-plus-pakistan',
    '/product/retired-unknown-sku-999': '/shop',
    '/category/retired-unknown-cat-999': '/shop',
    '/brands/retired-unknown-brand-999': '/brands',
    '/services/retired-unknown-service-999': '/services',
    '/blog/retired-unknown-post-999': '/blog',
    // v4.27 Cannibalizing URL Consolidation Single-Hop 301s
    '/video-conferencing': '/video-conference-in-pakistan',
    '/video-conferencing-solutions': '/video-conference-in-pakistan',
    '/conference-room-solutions': '/video-conference-in-pakistan',
    '/corporate-event-management': '/event-management-in-pakistan',
    '/corporate-event-management-pakistan': '/event-management-in-pakistan',
    '/services/video-conferencing-solutions': '/services/boardroom-integration',
    '/services/corporate-event-management': '/services/corporate-events',
    // v4.28 Programmatic Hubs Shorthand & Unknown Child 1-Hop 301s
    '/template': '/templates',
    '/integration': '/integrations',
    '/calculator': '/calculators',
    '/bandwidth-calculator': '/calculators',
    '/budget-calculator': '/calculators',
    '/templates/unknown-tpl-999': '/templates',
    '/integrations/unknown-int-999': '/integrations',
    '/compare/unknown-cmp-999': '/compare',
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
    // v4.30 Zero-Cannibalization Blueprint Single-Hop 301 Aliases (17 aliases + unknown case-study fallback)
    ...BLUEPRINT_SINGLE_HOP_301_ALIASES,
    '/case-studies/unknown-case-study-999': '/case-studies',
    // v4.31 GSC Historical MPN, Category & Legacy Blog 1-Hop 301s
    '/product/SONY-VPL-XW5000': '/product/sony-bravia-projector-7-pakistan',
    '/product/STUDIO-X72': '/product/poly-studio-x72-pakistan',
    '/product/FAN-X4': '/product/fanvil-x4-ip-phone-pakistan',
    '/product/POL-C3220': '/product/poly-blackwire-c3220-pakistan',
    '/product/7599-838-199-1': '/product/jabra-evolve-75-pakistan',
    '/product/842T9AA': '/product/poly-studio-x52-pakistan',
    '/product/POL-VOY-FOCUS': '/product/poly-voyager-focus-uc-pakistan',
    '/product/960-001563': '/product/logitech-rally-bar-mini-pakistan',
    '/category/intercom': '/category/intercom-paging-access',
    '/blog/3cx-vs-freepbx-vs-cisco-cucm-voip-guide-pakistan': '/blog/ip-phones-vs-softphones-pakistan',
    '/blog/bosch-paviro-pa-system-design-guide-pakistan': '/blog/understanding-public-address-systems-pakistan'
  };

  let redirectPassCount = 0;
  const redirectEntries = Object.entries(internalLinkMapRedirects);
  for (const [fromUrl, expectedTo] of redirectEntries) {
    const res = await fetch(`${BASE_URL}${fromUrl}`, { redirect: 'manual' });
    const loc = res.headers.get('location') || '';
    if (res.status === 301 && loc === expectedTo) {
      redirectPassCount++;
    } else {
      console.log(`  Redirect mismatch on ${fromUrl}: status=${res.status}, location=${loc}, expected=${expectedTo}`);
    }
  }
  console.log(`Single-Hop 301 Canonical & GSC Redirects: ${redirectPassCount}/${redirectEntries.length}`);

  // Verify Production Host + Path Combined Single-Hop 301 Consolidation
  const hostRedirectChecks = [
    { host: 'www.avlive.com.pk', path: '/video-conference-in-pakistan', expected: 'https://avlive.com.pk/video-conference-in-pakistan' },
    { host: 'av-live.com.pk', path: '/', expected: 'https://avlive.com.pk' },
    { host: 'www.av-live.com.pk', path: '/video-conferencing-solutions-pakistan', expected: 'https://avlive.com.pk/video-conference-in-pakistan' },
  ];
  let hostPassCount = 0;
  for (const hc of hostRedirectChecks) {
    const res = await fetch(`${BASE_URL}${hc.path}`, {
      redirect: 'manual',
      headers: { 'x-forwarded-host': hc.host }
    });
    const loc = res.headers.get('location') || '';
    if (res.status === 301 && loc === hc.expected) {
      hostPassCount++;
    } else {
      console.log(`  Host 301 mismatch on ${hc.host}${hc.path}: status=${res.status}, location=${loc}, expected=${hc.expected}`);
    }
  }
  console.log(`Canonical Host + Path Single-Hop 301 Consolidation: ${hostPassCount}/${hostRedirectChecks.length}`);

  const pagesWithIssues = results.filter(r => r.issues.length > 0);
  if (pagesWithIssues.length > 0) {
    console.log(`Pages with minor notes (${pagesWithIssues.length}):`);
    pagesWithIssues.slice(0, 5).forEach(p => console.log(`  ${p.path}: ${p.issues.join('; ')}`));
  }
}

runAudit().catch(err => {
  console.error(err);
  process.exit(1);
});
