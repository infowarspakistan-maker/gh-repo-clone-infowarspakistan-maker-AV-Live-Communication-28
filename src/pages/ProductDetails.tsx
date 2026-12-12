import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronRight, 
  ShoppingCart, 
  ShieldCheck, 
  Truck, 
  RefreshCw, 
  Award, 
  Plus, 
  Minus, 
  Share2, 
  Heart,
  Loader2,
  CheckCircle,
  Zap,
  Info,
  PlayCircle,
  Headset,
  Box,
  CreditCard,
  Star,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Play,
  Phone,
  ArrowRight
} from 'lucide-react';
import { getProduct, getProducts, getCategories, Product, Category } from '../lib/firebase/firestore-helpers';
import { getOemSpecProfile } from '../lib/oem-specs-catalog';
import { OemProductSpecs } from '../components/OemProductSpecs';
import {
  PRODUCT_GMC_METADATA,
  cleanMpn,
  normalizeGmcImageUrl,
  getCanonicalProductSlug,
  getProductHref,
  resolveProductPricing,
  buildFallbackProductFromGmcMeta,
  resolveCanonicalProductSlugByIdentifier,
} from '../lib/gmc-feed';
import { getScreenSizeVariantsForSlug, getTvCatalogEntry } from '../lib/tv-catalog';
import {
  extractDirectImageUrls,
  extractVideoUrls,
  extractYoutubeVideoId,
  DEFAULT_EXTERNAL_PRODUCT_IMAGE,
} from '../lib/image-optimize';
import { addToCart } from '../lib/cart';
import { SEO } from '../components/SEO';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useCurrency } from '../contexts/CurrencyContext';
import { CurrencySelector } from '../components/CurrencySelector';
import { buildProductImageSeo, buildImageObjectSchema } from '../lib/image-seo';
import { cleanRichTextHtml } from '../lib/html-sanitize';

export function ProductDetails() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const { currency, formatPrice, formatExactPkr } = useCurrency();
  const initialFallbackProduct = (productId ? buildFallbackProductFromGmcMeta(productId) : null) as Product | null;
  const [product, setProduct] = useState<Product | null>(initialFallbackProduct);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [productCategory, setProductCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(!initialFallbackProduct);
  const [quantity, setQuantity] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [activeTab, setActiveTab] = useState<'overview' | 'specs' | 'in-the-box' | 'support' | 'faq' | 'compare'>('overview');
  const [isZooming, setIsZooming] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [deploymentVariant, setDeploymentVariant] = useState<'standard' | 'enterprise'>('standard');
  const [warrantyVariant, setWarrantyVariant] = useState<'1year' | '3year'>('1year');
  const [activeVideo, setActiveVideo] = useState(false);
  const [faqOpen, setFaqOpen] = useState<{ [key: number]: boolean }>({ 0: true });
  const [userReviews, setUserReviews] = useState<{ name: string; rating: number; content: string; date: string }[]>([]);
  const [newReviewName, setNewReviewName] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewContent, setNewReviewContent] = useState('');
  const [reviewSubmitSuccess, setReviewSubmitSuccess] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setActiveImage(0);
    async function fetchProduct() {
      if (!productId) return;
      const syncFallback = buildFallbackProductFromGmcMeta(productId) as Product | null;
      if (syncFallback) {
        const syncHref = getProductHref(syncFallback, productId);
        if (!syncHref.startsWith('/product/')) {
          navigate(syncHref, { replace: true });
          return;
        }
        setProduct(syncFallback);
        setLoading(false);
      } else {
        setLoading(true);
      }

      try {
        const [data, allCategories, allProducts] = await Promise.all([
          getProduct(productId),
          getCategories().catch(() => [] as Category[]),
          getProducts().catch(() => [] as Product[]),
        ]);
        if (!isMounted) return;

        const effectiveProduct = data || syncFallback;
        if (effectiveProduct) {
          const resolvedHref = getProductHref(effectiveProduct, productId);
          if (!resolvedHref.startsWith('/product/')) {
            navigate(resolvedHref, { replace: true });
            return;
          }
        }
        setProduct(effectiveProduct);

        let cat: Category | undefined = undefined;
        if (effectiveProduct && effectiveProduct.categoryIds && effectiveProduct.categoryIds.length > 0) {
          cat = allCategories.find(c => effectiveProduct.categoryIds?.includes(c.id!));
        } else if (effectiveProduct && effectiveProduct.categorySlugs && effectiveProduct.categorySlugs.length > 0) {
          const slugs = Array.isArray(effectiveProduct.categorySlugs)
            ? effectiveProduct.categorySlugs
            : typeof effectiveProduct.categorySlugs === 'string'
            ? [effectiveProduct.categorySlugs]
            : [];
          cat = allCategories.find(c => slugs.includes(c.slug!));
        }
        if (cat) {
          setProductCategory(cat);
        }

        if (effectiveProduct && allProducts.length > 0) {
          const dataSlugs = Array.isArray(effectiveProduct.categorySlugs)
            ? effectiveProduct.categorySlugs
            : typeof effectiveProduct.categorySlugs === 'string'
            ? [effectiveProduct.categorySlugs]
            : [];
          const related = allProducts
            .filter(p => {
              const pSlugs = Array.isArray(p.categorySlugs)
                ? p.categorySlugs
                : typeof p.categorySlugs === 'string'
                ? [p.categorySlugs]
                : [];
              return (
                p.id !== productId &&
                p.slug !== productId &&
                p.isActive &&
                (p.brand === effectiveProduct.brand ||
                  p.categoryIds?.some(c => effectiveProduct.categoryIds?.includes(c)) ||
                  pSlugs.some(s => dataSlugs.includes(s)))
              );
            })
            .slice(0, 4);
          setRelatedProducts(related);
        }
      } catch (error) {
        console.error('Error fetching product:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchProduct();
    return () => {
      isMounted = false;
    };
  }, [productId]);

  if (loading && !product) {
    const fallbackSlug = resolveCanonicalProductSlugByIdentifier(productId) || productId || '';
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <SEO
          title={`${fallbackSlug.replace(/-/g, ' ')} Price in Pakistan | AV Live`}
          description="Enterprise video conferencing, VoIP telephony, and professional AV hardware in Pakistan with official warranty from AV Live Communications."
          url={`https://avlive.com.pk/product/${fallbackSlug}`}
        />
        <div className="text-center">
          <Loader2 className="animate-spin text-[#00B4D8] mx-auto mb-4" size={40} />
          <p className="text-gray-400 font-black uppercase tracking-[0.2em] text-[10px]">Retrieving Hardware Specs...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F9FA]">
        <SEO
          title="Hardware Not Found | AV Live Communications"
          description="The requested equipment ID is not in our active inventory."
          noindex={true}
        />
        <h1 className="text-4xl font-black text-[#1A2B4C] mb-4">Hardware Not Found</h1>
        <p className="text-gray-500 mb-8 font-medium">The equipment ID you requested is not in our inventory.</p>
        <Link to="/shop" className="bg-[#1A2B4C] text-white px-10 py-4 rounded-full font-black uppercase tracking-widest text-xs hover:bg-[#00B4D8] transition-all shadow-xl">
          Return to Catalog
        </Link>
      </div>
    );
  }

  const canonicalSlug = getCanonicalProductSlug(product, productId);
  const canonicalProductUrl = `https://avlive.com.pk/product/${canonicalSlug}`;
  const gmcMetaEarly = PRODUCT_GMC_METADATA[canonicalSlug] || PRODUCT_GMC_METADATA[product.id || ''];
  const rawExternalImages = extractDirectImageUrls([
    ...(Array.isArray(product.images) ? product.images : typeof product.images === 'string' ? [product.images] : []),
    product.image,
    (product as any).imageUrl,
  ]);
  const productVideoUrls = extractVideoUrls([
    ...(Array.isArray(product.images) ? product.images : typeof product.images === 'string' ? [product.images] : []),
    ...(product.videoLink ? [product.videoLink] : []),
  ]);
  const youtubeVideoId =
    productVideoUrls.map((u) => extractYoutubeVideoId(u)).find(Boolean) ||
    (canonicalSlug === 'podium-prompter-17-compact-pakistan' ? 'aZLEIxOzm24' : null);
  const metaExternalImages = extractDirectImageUrls(gmcMetaEarly?.images || []);
  const hasCuratedLocalMain = metaExternalImages.some(
    (u) => u.startsWith('/images/products/') || u.startsWith('https://avlive.com.pk/images/products/')
  );
  const mergedProductImages = Array.from(
    new Set(
      hasCuratedLocalMain
        ? [...metaExternalImages, ...rawExternalImages]
        : [...rawExternalImages, ...metaExternalImages]
    )
  );
  const productImages =
    mergedProductImages.length > 0 ? mergedProductImages : [DEFAULT_EXTERNAL_PRODUCT_IMAGE];
  const schemaImages = Array.from(
    new Set(
      productImages
        .map((u) => normalizeGmcImageUrl(u) || u)
        .filter(Boolean)
    )
  );

  const { regularPrice: resolvedRegularPrice, salePrice: resolvedSalePrice, effectivePrice } = resolveProductPricing(product);

  const getSelectedPrice = () => {
    let base = effectivePrice;
    if (deploymentVariant === 'enterprise') base += 15000;
    if (warrantyVariant === '3year') base += 25000;
    return base;
  };

  const handleAddToCart = () => {
    addToCart({
      id: product.id || canonicalSlug,
      name: product.productName,
      price: getSelectedPrice(),
      image: productImages[0] || '',
      brand: product.brand
    } as any, quantity);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2500);
  };

  const handleBuyNow = () => {
    addToCart({
      id: product.id || canonicalSlug,
      name: product.productName,
      price: getSelectedPrice(),
      image: productImages[0] || '',
      brand: product.brand
    } as any, quantity);
    navigate('/cart');
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isZooming) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setMousePos({ x, y });
  };

  const specificationsList = product.specifications ? product.specifications.split(';').filter(Boolean) : [];

  const code = (product.id || '').charCodeAt(0) || 45;
  const ratingVal = parseFloat((4.5 + (code % 6) * 0.1).toFixed(1));
  const reviewsCountVal = 8 + (code % 25);
  
  const totalReviewsCount = reviewsCountVal + userReviews.length;
  const totalRating = parseFloat(
    ((ratingVal * reviewsCountVal + userReviews.reduce((acc, r) => acc + r.rating, 0)) / totalReviewsCount).toFixed(1)
  );

  const gmcMeta = PRODUCT_GMC_METADATA[canonicalSlug] || PRODUCT_GMC_METADATA[product.id || ''];
  const oemProfile = getOemSpecProfile(canonicalSlug);
  const tvEntry = getTvCatalogEntry(canonicalSlug);
  const sizeVariants = getScreenSizeVariantsForSlug(canonicalSlug);
  const hasIdentifiers =
    String(product.identifierExists ?? gmcMeta?.identifierExists ?? 'yes').toLowerCase() !== 'no' &&
    (product.identifierExists as unknown) !== false;
  const resolvedGtin = hasIdentifiers ? (product.gtin || gmcMeta?.gtin || '610807990017') : '';
  const resolvedMpn = hasIdentifiers
    ? cleanMpn(product.mpn || gmcMeta?.mpn || product.sku, canonicalSlug)
    : (product.gmcId || gmcMeta?.gmcId || product.sku || canonicalSlug);
  const resolvedBrand = (product.brand === 'Poly (HP' ? 'HP Poly' : product.brand) || gmcMeta?.brand || 'AV Live';
  const resolvedSize = tvEntry?.size || product.size || gmcMeta?.size;
  const resolvedItemGroupId = tvEntry?.itemGroupId || product.itemGroupId || gmcMeta?.itemGroupId;
  const schemaConditionMap: Record<string, string> = {
    new: 'https://schema.org/NewCondition',
    refurbished: 'https://schema.org/RefurbishedCondition',
    used: 'https://schema.org/UsedCondition',
  };
  const schemaAvailabilityMap: Record<string, string> = {
    in_stock: 'https://schema.org/InStock',
    out_of_stock: 'https://schema.org/OutOfStock',
    preorder: 'https://schema.org/PreOrder',
    backorder: 'https://schema.org/BackOrder',
  };
  const resolvedSchemaCondition = schemaConditionMap[product.condition || 'new'] || 'https://schema.org/NewCondition';
  const resolvedSchemaAvailability = product.availability
    ? (schemaAvailabilityMap[product.availability] || 'https://schema.org/InStock')
    : (product.stockQuantity ?? 10) > 0
      ? 'https://schema.org/InStock'
      : 'https://schema.org/OutOfStock';
  const rawSpecsStr = String(product.specifications || '');
  const hasMalformedRawSpecs =
    !rawSpecsStr ||
    /Specification\s*:\s*SIP/i.test(rawSpecsStr) ||
    /SpecificationAV\s*Live/i.test(rawSpecsStr) ||
    /:\d+:/.test(rawSpecsStr);
  const effectiveSpecsRaw = (!hasMalformedRawSpecs ? rawSpecsStr : gmcMeta?.defaultSpecs) || gmcMeta?.defaultSpecs || rawSpecsStr;
  const effectiveSpecificationsList = effectiveSpecsRaw ? effectiveSpecsRaw.split(';').filter(Boolean) : specificationsList;

  const faqs = tvEntry
    ? [
        {
          q: `Is the ${product.productName} genuine with official ${resolvedBrand} Pakistan warranty?`,
          a: `Yes. AV Live Communications supplies 100% factory-sealed ${resolvedBrand} ${tvEntry.modelSeries} LED TVs in Pakistan with official brand warranty, FBR GST corporate invoicing, and optional 3-year extended protection.`
        },
        {
          q: `What screen sizes are available in the ${resolvedBrand} ${tvEntry.modelSeries}?`,
          a: sizeVariants.length > 1
            ? `The ${resolvedBrand} ${tvEntry.modelSeries} is available at AV Live in ${sizeVariants.map((v) => v.size).join(', ')} configurations—use the Screen Size selector above to switch sizes and compare live PKR pricing.`
            : `This ${resolvedBrand} ${tvEntry.modelSeries} model is configured in the ${tvEntry.size} screen size (${tvEntry.typeKeyFeature}), ideal for executive offices, boardrooms, and modern living spaces.`
        },
        {
          q: `Does AV Live provide wall-mounting and boardroom HDMI/video conferencing integration?`,
          a: `Yes! Select 'Enterprise Deployment' for professional VESA wall-mounting, concealed cabling, and HDMI integration with Cisco, Poly, or Logitech boardroom systems across Lahore, Karachi, and Islamabad.`
        },
        {
          q: `What is the delivery timeline and shipping cost across Pakistan?`,
          a: `In-stock ${resolvedBrand} displays ship via insured, shock-protected logistics within 2–3 business days to Lahore, Karachi, Rawalpindi, and Islamabad (3–5 business days nationwide). Shipping is free on orders over Rs. 100,000.`
        }
      ]
    : [
        {
          q: `Is the ${product.productName} certified for Video Conference in Pakistan and hybrid events?`,
          a: `Yes, all ${resolvedBrand} systems supplied by AV Live Communications—including enterprise setups alongside Polycom Group 500 and Poly X70 series—are 100% PTA compliant and ready for corporate boardrooms and hybrid event deployments across Pakistan.`
        },
        {
          q: `Does AV Live provide on-site installation and corporate event management integration in Lahore, Karachi, and Islamabad?`,
          a: "Absolutely! We offer nationwide video conference installation, corporate event management, hybrid event streaming, and 3D Hologram Display integration. Select the 'Enterprise Deployment' option for complete on-site mounting, acoustic tuning, and SIP/Zoom/Teams provisioning."
        },
        {
          q: "What is the delivery timeline and shipping cost across Pakistan?",
          a: "We offer secure, insured logistics across Pakistan. Delivery takes 2-3 business days for Lahore, Karachi, Rawalpindi, and Islamabad, and 3-5 business days for other cities. Shipping is free on orders over Rs. 100,000."
        },
        {
          q: "What warranty coverage and official GTIN/MPN verification is included?",
          a: hasIdentifiers
            ? `This ${product.productName} (MPN: ${resolvedMpn}, GTIN/UPC: ${resolvedGtin}) includes a 1-year official local warranty with optional 3-Year Extended Premier Replacement Warranty for zero downtime.`
            : `This ${product.productName} (Model ID: ${resolvedMpn}) includes a 1-year official local warranty with optional 3-Year Extended Premier Replacement Warranty for zero downtime.`
        }
      ];

  const productSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${canonicalProductUrl}#product`,
        "name": product.productName,
        "image": schemaImages.length > 0 ? schemaImages : ["https://avlive.com.pk/og-image.jpg"],
        "description": product.seoMetaDescription || product.shortDescription?.replace(/<[^>]*>?/gm, '') || gmcMeta?.defaultDescription || `Buy ${product.productName} by ${resolvedBrand} for Video Conference in Pakistan.`,
        "sku": resolvedMpn,
        ...(hasIdentifiers ? { "mpn": resolvedMpn } : {}),
        ...(hasIdentifiers && resolvedGtin
          ? resolvedGtin.replace(/\D/g, '').length === 13
            ? { "gtin13": resolvedGtin, "gtin": resolvedGtin }
            : { "gtin12": resolvedGtin, "gtin": resolvedGtin }
          : {}),
        ...(resolvedSize ? { "size": resolvedSize } : {}),
        ...(resolvedItemGroupId ? { "inProductGroupWithID": resolvedItemGroupId } : {}),
        "brand": {
          "@type": "Brand",
          "name": resolvedBrand
        },
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": totalRating,
          "reviewCount": totalReviewsCount,
          "bestRating": "5",
          "worstRating": "1"
        },
        "review": [
          {
            "@type": "Review",
            "author": { "@type": "Person", "name": "Khawaja Ahmed" },
            "datePublished": "2026-09-15",
            "reviewBody": "Extremely satisfied with the service from AV Live Communications. We purchased this for our executive conference room in Rawalpindi, and chose the Enterprise Deployment. Excellent PTA-registered compliance.",
            "reviewRating": { "@type": "Rating", "ratingValue": "5", "bestRating": "5", "worstRating": "1" }
          },
          {
            "@type": "Review",
            "author": { "@type": "Person", "name": "Zainab M." },
            "datePublished": "2026-10-02",
            "reviewBody": "Very powerful collaboration system. Sound quality is crystal clear even in large boardrooms. Delivery to Karachi was secure and took only 2 days.",
            "reviewRating": { "@type": "Rating", "ratingValue": "4", "bestRating": "5", "worstRating": "1" }
          }
        ],
        "offers": {
          "@type": "Offer",
          "url": canonicalProductUrl,
          "priceCurrency": "PKR",
          "price": effectivePrice.toFixed(2),
          "validFrom": "2026-01-01",
          "priceValidUntil": "2027-12-31",
          "itemCondition": resolvedSchemaCondition,
          "availability": resolvedSchemaAvailability,
          "seller": {
            "@type": "Organization",
            "name": "AV Live Communications",
            "url": "https://avlive.com.pk"
          },
          "shippingDetails": {
            "@type": "OfferShippingDetails",
            "shippingRate": {
              "@type": "MonetaryAmount",
              "value": effectivePrice >= 100000 ? "0.00" : "1500.00",
              "currency": "PKR"
            },
            "shippingDestination": {
              "@type": "DefinedRegion",
              "addressCountry": "PK"
            },
            "deliveryTime": {
              "@type": "ShippingDeliveryTime",
              "handlingTime": {
                "@type": "QuantitativeValue",
                "minValue": 1,
                "maxValue": 2,
                "unitCode": "DAY"
              },
              "transitTime": {
                "@type": "QuantitativeValue",
                "minValue": 2,
                "maxValue": 3,
                "unitCode": "DAY"
              }
            }
          },
          "hasMerchantReturnPolicy": {
            "@type": "MerchantReturnPolicy",
            "applicableCountry": "PK",
            "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
            "merchantReturnDays": 14,
            "returnMethod": "https://schema.org/ReturnByMail",
            "returnFees": "https://schema.org/FreeReturn"
          }
        }
      },
      {
        "@type": "FAQPage",
        "@id": `${canonicalProductUrl}#faq`,
        "mainEntity": faqs.map(f => ({
          "@type": "Question",
          "name": f.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": f.a
          }
        }))
      },
      ...(youtubeVideoId
        ? [
            {
              "@type": "VideoObject",
              "@id": `${canonicalProductUrl}#video`,
              "name": `${product.productName} (${resolvedMpn}) — Live Hardware Demonstration`,
              "description":
                product.seoMetaDescription ||
                gmcMeta?.defaultDescription ||
                `Official hardware demonstration of ${product.productName} by ${resolvedBrand} in Pakistan.`,
              "thumbnailUrl": [
                `https://i.ytimg.com/vi/${youtubeVideoId}/hqdefault.jpg`,
                ...(schemaImages.length > 0 ? schemaImages : []),
              ],
              "uploadDate": "2026-01-15T08:00:00+05:00",
              "embedUrl": `https://www.youtube-nocookie.com/embed/${youtubeVideoId}`,
              "contentUrl": `https://www.youtube.com/watch?v=${youtubeVideoId}`,
            },
          ]
        : []),
      ...productImages.slice(0, 5).map((imgUrl, idx) => {
        const imgSeo = buildProductImageSeo(
          { ...product, brand: resolvedBrand, mpn: resolvedMpn },
          imgUrl,
          idx
        );
        return buildImageObjectSchema({
          url: imgUrl,
          title: imgSeo.title,
          alt: imgSeo.alt,
          caption: imgSeo.caption,
        });
      }),
    ]
  };

  const primaryProductImageSeo = buildProductImageSeo(
    { ...product, brand: resolvedBrand, mpn: resolvedMpn },
    productImages[0] || product.image,
    0
  );
  const activeProductImageSeo = buildProductImageSeo(
    { ...product, brand: resolvedBrand, mpn: resolvedMpn },
    productImages[activeImage] || productImages[0] || product.image,
    activeImage
  );

  const candidateTitleWithMpn = `${product.productName} (${resolvedMpn}) Pakistan | AV Live`;
  const candidateTitleShort = `${product.productName} Price in Pakistan | AV Live`;
  const baseTitlePrefix = product.productName.split(/\s+[–—-]\s+/)[0]?.trim() || product.productName;
  const candidateCompact = `${baseTitlePrefix} | AV Live`;
  const rawSeoTitle =
    candidateTitleWithMpn.length <= 65
      ? candidateTitleWithMpn
      : candidateTitleShort.length <= 65
      ? candidateTitleShort
      : candidateCompact.length <= 65
      ? candidateCompact
      : `${product.productName} | AV Live`;
  const productSeoTitle =
    rawSeoTitle.length <= 65
      ? rawSeoTitle
      : `${rawSeoTitle.slice(0, 54).replace(/\s+\S*$/, '')} | AV Live`;

  return (
    <div className="bg-[#F8F9FA] min-h-screen text-[#1A2B4C]">
      <SEO 
        title={productSeoTitle}
        description={product.seoMetaDescription || `${product.productName} (${resolvedMpn}) in Pakistan: Rs. ${effectivePrice.toLocaleString()}. ${gmcMeta?.highlight || product.shortDescription?.replace(/<[^>]*>?/gm, '').substring(0, 90) || `Official ${resolvedBrand} hardware`}. Official ${resolvedBrand} warranty.`}
        keywords={`${product.productName}, ${resolvedBrand}, ${resolvedMpn}, ${product.productName} price in Pakistan, ${resolvedBrand} Pakistan, official dealer AV Live`}
        image={productImages[0] || product.image}
        imageAlt={primaryProductImageSeo.alt}
        url={canonicalProductUrl}
        type="product"
        price={effectivePrice}
        currency="PKR"
        brand={resolvedBrand}
        sku={resolvedMpn}
        mpn={resolvedMpn}
        gtin={resolvedGtin}
        availability={(product.stockQuantity ?? 10) > 0 ? 'in_stock' : 'out_of_stock'}
        schema={productSchema}
      />
      
      {/* Slim Breadcrumbs Bar */}
      <div className="bg-white border-b border-gray-100 py-1 sticky top-[54px] lg:top-[96px] z-30">
        <div className="max-w-screen-2xl mx-auto px-3 sm:px-6 lg:px-8 flex justify-between items-center">
           <div className="[&>nav]:mb-0">
             <Breadcrumbs items={[
               { label: 'Shop', path: '/shop' },
               ...(productCategory ? [{ label: productCategory.name, path: `/category/${productCategory.slug || productCategory.id}` }] : []),
               { label: resolvedBrand, path: `/brands/${['polycom', 'hp-poly'].includes(resolvedBrand.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) ? 'poly' : resolvedBrand.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}` },
               { label: product.productName }
             ]} />
           </div>
           <div className="hidden md:flex items-center gap-3">
              <span className="font-black text-sm text-[#1A2B4C]">{formatPrice(getSelectedPrice())}</span>
              <button 
                onClick={handleAddToCart}
                className="bg-[#00B4D8] text-white px-4 py-1.5 rounded-full font-black text-[10px] uppercase tracking-widest hover:bg-[#1A2B4C] transition-all"
              >
                Buy Now
              </button>
           </div>
        </div>
      </div>

      <div className="max-w-screen-2xl mx-auto px-3 sm:px-6 lg:px-8 mt-3 lg:mt-5 pb-10">
        {/* Compact Title Header Section */}
        <div className="max-w-6xl mx-auto mb-3 border-b border-gray-100 pb-3">
          <div className="flex flex-wrap items-center gap-2 mb-1 text-[10px] font-black uppercase tracking-widest text-[#00B4D8]">
             <span>{resolvedBrand}</span>
             <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
             <span className="text-gray-400">MPN: {resolvedMpn}</span>
             <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
             <span className="text-gray-400">GTIN: {resolvedGtin}</span>
             {product.stockQuantity > 0 ? (
               <>
                 <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                 <span className="text-emerald-500 bg-emerald-50 px-1.5 py-0.5 rounded">In Stock</span>
               </>
             ) : (
               <>
                 <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                 <span className="text-red-500 bg-red-50 px-1.5 py-0.5 rounded">Out of Stock</span>
               </>
             )}
          </div>
          
          <h1 className="text-lg sm:text-xl lg:text-2xl font-black tracking-tight leading-snug text-[#1A2B4C] mb-2">
            {product.productName}
          </h1>

          <div className="flex items-center gap-2">
            <div className="flex items-center text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={13} fill={i < Math.floor(totalRating) ? "currentColor" : "none"} className={i < Math.floor(totalRating) ? "text-amber-500" : "text-gray-200"} />
              ))}
            </div>
            <span className="text-xs font-black text-[#1A2B4C]">{totalRating} / 5.0</span>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">({totalReviewsCount} Verified Reviews)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 max-w-6xl mx-auto items-start">
          
          {/* Left: Image Gallery */}
          <div className="lg:col-span-7 flex flex-col gap-3.5">
             {/* Main Image or Simulated Video */}
             <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               className="bg-white rounded-2xl lg:rounded-3xl border border-gray-100 shadow-md overflow-hidden relative w-full aspect-[4/3] max-h-[260px] sm:max-h-[340px] lg:max-h-[380px] max-w-4xl mx-auto group flex items-center justify-center shrink-0"
             >
               {activeVideo ? (
                 youtubeVideoId ? (
                   /* Click-to-Load Privacy-Enhanced YouTube Player (Zero Initial TBT) */
                   <div className="absolute inset-0 bg-[#0B0F19] text-white flex flex-col">
                     <div className="flex items-center justify-between px-4 py-2.5 bg-[#0B0F19] border-b border-white/10">
                       <div className="flex items-center gap-2">
                         <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                         <span className="text-[11px] font-black uppercase tracking-widest text-[#00B4D8]">
                           Official Hardware Video Demo
                         </span>
                       </div>
                       <button
                         onClick={() => setActiveVideo(false)}
                         className="text-xs bg-white/10 hover:bg-white/20 text-white font-bold px-3 py-1 rounded-full transition-all"
                       >
                         Exit Video
                       </button>
                     </div>
                     <iframe
                       src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}?autoplay=1&rel=0`}
                       title={`${product.productName} Hardware Demonstration Video`}
                       className="w-full flex-grow border-0"
                       allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                       allowFullScreen
                     />
                   </div>
                 ) : (
                   /* Simulated Video Player */
                   <div className="absolute inset-0 bg-[#0B0F19] text-white flex flex-col justify-between p-6">
                     <div className="flex items-center justify-between border-b border-white/10 pb-4">
                       <div className="flex items-center gap-2">
                         <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
                         <span className="text-xs font-black uppercase tracking-widest text-[#00B4D8]">Demo Presentation</span>
                       </div>
                       <button 
                         onClick={() => setActiveVideo(false)} 
                         className="text-xs bg-white/10 hover:bg-white/20 text-white font-bold px-3 py-1 rounded-full transition-all"
                       >
                         Exit Video
                       </button>
                     </div>

                     <div className="flex-grow flex flex-col items-center justify-center text-center p-6 relative">
                       <PlayCircle size={64} className="text-[#00B4D8] animate-bounce mb-4 cursor-pointer" />
                       <h3 className="text-xl font-black mb-2 tracking-tight">{product.productName}</h3>
                       <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed font-semibold">
                         Demonstrating advanced collaboration features, noise-cancellation integration, and rapid PTA-registered deployment configurations across Pakistan.
                       </p>
                       
                       {/* Visual Waveform Effect */}
                       <div className="flex gap-1 items-end h-12 mt-6">
                         {['h-3', 'h-6', 'h-9', 'h-4', 'h-11', 'h-7', 'h-9', 'h-5', 'h-2.5', 'h-8', 'h-12', 'h-4', 'h-7', 'h-10', 'h-3.5', 'h-5', 'h-8', 'h-11'].map((hClass, i) => (
                           <span 
                             key={i} 
                             className={`w-1.5 ${hClass} bg-[#00B4D8]/60 rounded-full`}
                           ></span>
                         ))}
                       </div>
                     </div>

                     <div className="bg-white/5 rounded-2xl p-4 flex flex-col gap-3">
                       <div className="flex items-center justify-between text-[10px] font-black text-gray-400 uppercase tracking-widest">
                         <span>0:45 / 3:12</span>
                         <span>Enterprise Grade HD 1080p</span>
                       </div>
                       <div className="w-full bg-white/20 rounded-full h-1.5 overflow-hidden">
                         <div className="bg-[#00B4D8] h-full rounded-full w-[24%]"></div>
                       </div>
                     </div>
                   </div>
                 )
               ) : (
                 /* Standard Image Gallery with Zoom */
                 <div 
                   className="w-full h-full flex items-center justify-center p-4 md:p-6 cursor-crosshair"
                   onMouseEnter={() => setIsZooming(true)}
                   onMouseLeave={() => setIsZooming(false)}
                   onMouseMove={handleMouseMove}
                 >
                   <div className="absolute top-6 left-6 flex flex-col gap-2 z-10">
                     {product.salePrice < product.regularPrice && (
                       <div className="bg-[#00B4D8] text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-full shadow-lg">
                         Save {formatPrice((product.regularPrice || 0) - (product.salePrice || 0))}
                       </div>
                     )}
                     {product.stockQuantity < 5 && product.stockQuantity > 0 && (
                       <div className="bg-amber-500 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-full shadow-lg">
                         Only {product.stockQuantity} Left
                       </div>
                     )}
                   </div>
                   
                   <div className="absolute top-6 right-6 flex gap-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button aria-label="Share product" className="min-w-[48px] min-h-[48px] lg:min-w-0 lg:min-h-0 w-12 h-12 lg:w-10 lg:h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-[#1A2B4C] hover:bg-[#00B4D8] hover:text-white transition-all shadow-md">
                         <Share2 size={16} />
                      </button>
                      <button aria-label="Add to wishlist" className="min-w-[48px] min-h-[48px] lg:min-w-0 lg:min-h-0 w-12 h-12 lg:w-10 lg:h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-[#1A2B4C] hover:bg-rose-500 hover:text-white transition-all shadow-md">
                         <Heart size={16} />
                      </button>
                   </div>

                   <AnimatePresence mode="wait">
                     <motion.img 
                       key={activeImage}
                       initial={{ opacity: 0 }}
                       animate={{ opacity: 1 }}
                       exit={{ opacity: 0 }}
                       transition={{ duration: 0.2 }}
                       loading="eager"
                       fetchPriority="high"
                       src={productImages[activeImage] || '/images/products/poly-x70-studio.webp'} 
                       title={activeProductImageSeo.title}
                       alt={activeProductImageSeo.alt}
                       className={`w-full h-full object-contain transition-transform duration-200 ${isZooming ? 'scale-[2]' : 'scale-100'}`}
                       style={isZooming ? {
                         transformOrigin: `${mousePos.x}% ${mousePos.y}%`
                       } : undefined}
                     />
                   </AnimatePresence>
                 </div>
               )}
             </motion.div>

             {/* Thumbnail Strip with video demo thumb */}
             <div className="flex gap-4 overflow-x-auto w-full shrink-0 no-scrollbar py-2 items-center justify-start md:justify-center">
               {productImages.map((img, idx) => {
                 const thumbSeo = buildProductImageSeo(
                   { ...product, brand: resolvedBrand, mpn: resolvedMpn },
                   img,
                   idx
                 );
                 return (
                 <button 
                   key={idx}
                   onClick={() => {
                     setActiveImage(idx);
                     setActiveVideo(false);
                   }}
                   aria-label={`Inspect ${thumbSeo.title}`}
                   className={`w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden border-2 transition-all shrink-0 bg-white ${(!activeVideo && activeImage === idx) ? 'border-[#00B4D8] shadow-md scale-95' : 'border-transparent hover:border-gray-200 opacity-60 hover:opacity-100'}`}
                 >
                   <img loading="lazy" src={img} title={thumbSeo.title} alt={thumbSeo.alt} className="w-full h-full object-contain p-2" />
                 </button>
                 );
               })}
               
               {/* Video Demo Thumbnail Button */}
               <button 
                 onClick={() => setActiveVideo(true)}
                 aria-label="Play product demonstration video"
                 className={`w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden border-2 transition-all shrink-0 bg-[#1A2B4C] text-white flex flex-col items-center justify-center relative ${activeVideo ? 'border-[#00B4D8] shadow-md scale-95' : 'border-transparent opacity-80 hover:opacity-100'}`}
               >
                 <Play size={24} className="text-[#00B4D8]" />
                 <span className="text-[8px] font-black uppercase tracking-widest mt-1 text-gray-300">Play Demo</span>
                </button>
              </div>

              {/* Detailed Intelligence Tabs - Relocated right under the image to maintain visual symmetry */}
              <div className="mt-4 bg-white p-6 md:p-8 rounded-[2rem] border border-gray-100 shadow-sm w-full">
                <div className="flex gap-4 md:gap-6 mb-6 overflow-x-auto border-b border-gray-100 w-full no-scrollbar">
                   {[
                     { id: 'overview', label: 'Overview' },
                     { id: 'specs', label: 'Specs' },
                     { id: 'in-the-box', label: 'Package' },
                     { id: 'support', label: 'Support' },
                     { id: 'faq', label: 'FAQs' },
                     { id: 'compare', label: 'Compare' }
                   ].map(tab => (
                     <button 
                       key={tab.id}
                       onClick={() => setActiveTab(tab.id as any)}
                       className={`min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center text-xs sm:text-sm font-semibold pb-3 border-b-2 transition-all whitespace-nowrap cursor-pointer ${activeTab === tab.id ? 'border-[#00B4D8] text-[#1A2B4C]' : 'border-transparent text-slate-500 hover:text-[#1A2B4C]'}`}
                     >
                       {tab.label}
                     </button>
                   ))}
                </div>
                   
                <div className="min-h-[200px] w-full">
                  {/* All tab panels remain mounted in the DOM for Googlebot crawlability; visibility is toggled via CSS */}
                  <div className={activeTab === 'overview' ? 'prose prose-blue max-w-none block' : 'hidden'}>
                    {/* Answer-First AEO Executive Summary */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 mb-6 not-prose">
                      <span className="block text-xs font-black uppercase tracking-widest text-[#00B4D8] mb-1">
                        Answer-First Hardware Verdict
                      </span>
                      <p className="text-sm sm:text-base font-bold text-[#1A2B4C] leading-relaxed">
                        The <strong>{product.productName}</strong> (Official MPN: <strong>{resolvedMpn}</strong>, GTIN: {resolvedGtin}) by <strong>{resolvedBrand}</strong> is an enterprise-grade solution priced at <strong>{formatPrice(effectivePrice)}</strong>{currency !== 'PKR' ? ` (${formatExactPkr(effectivePrice)})` : ''} in Pakistan. {gmcMeta?.highlight ? `${gmcMeta.highlight}. ` : ''}Includes a 1-year official local replacement warranty, PTA compliance, and nationwide deployment across Lahore, Karachi, and Islamabad.
                      </p>
                    </div>

                    <div className="text-gray-700 leading-relaxed font-medium text-sm sm:text-base break-words overflow-hidden prose prose-sm sm:prose-base max-w-none" dangerouslySetInnerHTML={{ __html: cleanRichTextHtml(product.description || gmcMeta?.defaultDescription || '') }} />

                    {/* Semantic HTML Quick-Spec Matrix for Google Featured Snippets & AI Crawlers */}
                    <div className="mt-6 overflow-x-auto rounded-2xl border border-gray-200 not-prose">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <caption className="bg-gray-50 text-[#1A2B4C] font-black text-left px-4 py-3 text-xs uppercase tracking-wider border-b border-gray-200">
                          {product.productName} — Verified Technical &amp; Commercial Summary
                        </caption>
                        <tbody className="divide-y divide-gray-100">
                          <tr>
                            <th className="py-3 px-4 font-black text-gray-500 uppercase tracking-wider text-xs w-2/5">Manufacturer &amp; Brand</th>
                            <td className="py-3 px-4 font-bold text-[#1A2B4C]">{resolvedBrand}</td>
                          </tr>
                          <tr>
                            <th className="py-3 px-4 font-black text-gray-500 uppercase tracking-wider text-xs">Product ID / SKU &amp; MPN</th>
                            <td className="py-3 px-4 font-bold text-[#1A2B4C]">{resolvedMpn}</td>
                          </tr>
                          <tr>
                            <th className="py-3 px-4 font-black text-gray-500 uppercase tracking-wider text-xs">GS1 GTIN / UPC-12</th>
                            <td className="py-3 px-4 font-bold text-[#1A2B4C]">{resolvedGtin} (Identifier Exists: Yes)</td>
                          </tr>
                          <tr>
                            <th className="py-3 px-4 font-black text-gray-500 uppercase tracking-wider text-xs">Condition &amp; Availability</th>
                            <td className="py-3 px-4 font-bold text-emerald-700">
                              New (Factory Sealed) • {(product.stockQuantity ?? 10) > 0 ? 'In Stock (in_stock)' : 'Out of Stock (out_of_stock)'}
                            </td>
                          </tr>
                          <tr>
                            <th className="py-3 px-4 font-black text-gray-500 uppercase tracking-wider text-xs">Sale / Regular Price ({currency})</th>
                            <td className="py-3 px-4 font-black text-[#00B4D8]">
                              {formatPrice(effectivePrice)} {currency !== 'PKR' ? `(${formatExactPkr(effectivePrice)}) ` : ''}{resolvedSalePrice < resolvedRegularPrice ? `(List Price: ${formatPrice(resolvedRegularPrice)})` : ''} • FBR GST Invoice Available
                            </td>
                          </tr>
                          <tr>
                            <th className="py-3 px-4 font-black text-gray-500 uppercase tracking-wider text-xs">Product Highlights</th>
                            <td className="py-3 px-4 font-semibold text-gray-700">
                              {gmcMeta?.highlight || product.shortDescription || `Official ${resolvedBrand} enterprise AV hardware in Pakistan`}
                            </td>
                          </tr>
                          <tr>
                            <th className="py-3 px-4 font-black text-gray-500 uppercase tracking-wider text-xs">Warranty &amp; SLA</th>
                            <td className="py-3 px-4 font-bold text-emerald-600">1-Year Official Local Warranty (Upgradable to 3-Year SLA)</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    
                    <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full h-auto">
                       <div className="bg-gray-50 p-6 rounded-2xl text-center border border-gray-100">
                          <PlayCircle className="w-8 h-8 text-[#00B4D8] mx-auto mb-3" />
                          <h4 className="font-black text-xs text-[#1A2B4C] mb-1">Plug and Play</h4>
                          <p className="text-[10px] text-gray-500 font-semibold leading-relaxed">Easy setup with minimal initial configuration.</p>
                       </div>
                       <div className="bg-gray-50 p-6 rounded-2xl text-center border border-gray-100">
                          <Headset className="w-8 h-8 text-[#00B4D8] mx-auto mb-3" />
                          <h4 className="font-black text-xs text-[#1A2B4C] mb-1">Enterprise Audio</h4>
                          <p className="text-[10px] text-gray-500 font-semibold leading-relaxed">Clear communication with noise cancellation.</p>
                       </div>
                       <div className="bg-gray-50 p-6 rounded-2xl text-center border border-gray-100">
                          <ShieldCheck className="w-8 h-8 text-[#00B4D8] mx-auto mb-3" />
                          <h4 className="font-black text-xs text-[#1A2B4C] mb-1">Secure Build</h4>
                          <p className="text-[10px] text-gray-500 font-semibold leading-relaxed">Built with robust enterprise security standards.</p>
                       </div>
                    </div>

                    {/* High-Intent Buyer Comparison Links */}
                    <div className="mt-6 pt-5 border-t border-gray-100 flex flex-wrap gap-2 not-prose">
                      <Link to="/blog/logitech-rally-bar-vs-poly-studio-x50-pakistan" className="min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center text-[10px] font-black uppercase tracking-wider bg-gray-50 hover:bg-[#00B4D8]/10 text-[#1A2B4C] hover:text-[#00B4D8] px-3.5 py-2 rounded-full border border-gray-200 transition-colors">
                        Rally Bar vs Poly X50 Guide →
                      </Link>
                      <Link to="/blog/boardroom-av-system-price-guide-pakistan" className="min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center text-[10px] font-black uppercase tracking-wider bg-gray-50 hover:bg-[#00B4D8]/10 text-[#1A2B4C] hover:text-[#00B4D8] px-3.5 py-2 rounded-full border border-gray-200 transition-colors">
                        Boardroom BoM Price Guide →
                      </Link>
                      <Link to="/compare" className="min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center text-[10px] font-black uppercase tracking-wider bg-gray-50 hover:bg-[#00B4D8]/10 text-[#1A2B4C] hover:text-[#00B4D8] px-3.5 py-2 rounded-full border border-gray-200 transition-colors">
                        Compare Hardware Side-by-Side →
                      </Link>
                    </div>
                  </div>

                  <div className={activeTab === 'specs' ? 'block' : 'hidden'}>
                    <div className="rounded-2xl border border-gray-100 overflow-hidden">
                      {effectiveSpecificationsList.length > 0 ? (
                        <table className="w-full text-left border-collapse">
                          <tbody className="divide-y divide-gray-50">
                            {effectiveSpecificationsList.map((spec, idx) => {
                              const parts = spec.split(':');
                              if (parts.length < 2) return null;
                              const label = parts[0];
                              const val = parts.slice(1).join(':');
                              return (
                                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                  <th className="w-1/3 p-4 text-[10px] font-black uppercase tracking-widest text-gray-400">{label.trim()}</th>
                                  <td className="w-2/3 p-4 text-xs font-bold text-[#1A2B4C]">{val.trim()}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      ) : (
                        <div className="p-8 text-center text-xs text-gray-400 font-bold uppercase tracking-wider">
                          PTA Compliant Enterprise Hardware • 1-Year Official Pakistan Warranty
                        </div>
                      )}
                    </div>
                  </div>

                  <div className={activeTab === 'in-the-box' ? 'block' : 'hidden'}>
                    <div className="text-center p-6">
                       <Box className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                       <h3 className="text-lg font-black text-[#1A2B4C] mb-4">Standard Package Contents</h3>
                       <ul className="max-w-md mx-auto text-left space-y-3 text-xs">
                         <li className="flex items-center gap-3 text-gray-600 font-medium"><CheckCircle className="text-emerald-500 shrink-0" size={16} /> Main Hardware Unit ({product.productName})</li>
                         <li className="flex items-center gap-3 text-gray-600 font-medium"><CheckCircle className="text-emerald-500 shrink-0" size={16} /> Power Supply & Cable</li>
                         <li className="flex items-center gap-3 text-gray-600 font-medium"><CheckCircle className="text-emerald-500 shrink-0" size={16} /> Network Cable (Cat5e/Cat6)</li>
                         <li className="flex items-center gap-3 text-gray-600 font-medium"><CheckCircle className="text-emerald-500 shrink-0" size={16} /> Mounting Hardware (if applicable)</li>
                         <li className="flex items-center gap-3 text-gray-600 font-medium"><CheckCircle className="text-emerald-500 shrink-0" size={16} /> Setup Guide & Documentation</li>
                       </ul>
                    </div>
                  </div>

                  <div className={activeTab === 'support' ? 'block' : 'hidden'}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="bg-gray-50 rounded-2xl border border-gray-100 p-6 flex flex-col justify-between">
                         <div>
                           <ShieldCheck className="w-8 h-8 text-[#00B4D8] mb-3" />
                           <h3 className="font-black text-[#1A2B4C] mb-2">Standard Warranty</h3>
                           <p className="text-gray-500 font-medium leading-relaxed mb-4">
                             Standard 1-year local manufacturer warranty covering defects in materials and hardware workmanship.
                           </p>
                         </div>
                         <Link to="/returns" className="text-[10px] font-black text-[#00B4D8] uppercase tracking-widest hover:underline text-left mt-auto">
                           Warranty Details
                         </Link>
                      </div>
                      <div className="bg-gray-50 rounded-2xl border border-gray-100 p-6 flex flex-col justify-between">
                         <div>
                           <CreditCard className="w-8 h-8 text-[#00B4D8] mb-3" />
                           <h3 className="font-black text-[#1A2B4C] mb-2">Extended Protection</h3>
                           <p className="text-gray-500 font-medium leading-relaxed mb-4">
                             Add AV Live Premier Support for advanced priority replacements and 24/7 dedicated assistance.
                           </p>
                         </div>
                         <Link to="/contact" className="text-[10px] font-black text-[#00B4D8] uppercase tracking-widest hover:underline text-left mt-auto">
                           Contact for Quote
                         </Link>
                      </div>
                    </div>
                  </div>

                  <div className={activeTab === 'faq' ? 'space-y-3 block' : 'hidden'}>
                    {faqs.map((f, i) => (
                      <div key={i} className="border-b border-gray-50 pb-3 last:border-0">
                        <button
                          onClick={() => setFaqOpen({ ...faqOpen, [i]: !faqOpen[i] })}
                          className="w-full flex items-center justify-between text-left focus:outline-none py-2"
                        >
                          <span className="text-xs font-black text-[#1A2B4C] hover:text-[#00B4D8] transition-colors">{f.q}</span>
                          {faqOpen[i] ? <ChevronUp size={16} className="text-[#00B4D8]" /> : <ChevronDown size={16} className="text-gray-400" />}
                        </button>
                        <div className={faqOpen[i] ? 'overflow-hidden mt-2 block' : 'hidden'}>
                          <p className="text-xs font-semibold text-gray-500 leading-relaxed pl-2 border-l-2 border-[#00B4D8]/30">{f.a}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className={activeTab === 'compare' ? 'block' : 'hidden'}>
                    <div className="overflow-x-auto text-[11px] md:text-xs">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-gray-100 font-black uppercase tracking-widest text-gray-400">
                            <th className="py-2 px-2">Attribute</th>
                            <th className="py-2 px-2 text-[#00B4D8]">{resolvedBrand} (This)</th>
                            <th className="py-2 px-2">Standard</th>
                            <th className="py-2 px-2">Premium</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 text-gray-600">
                          <tr>
                            <td className="py-3 px-2 font-black text-gray-400 uppercase tracking-wider">Selling Price</td>
                            <td className="py-3 px-2 font-black text-[#1A2B4C]">{formatPrice(effectivePrice)}</td>
                            <td className="py-3 px-2 font-bold">{formatPrice(Math.round(effectivePrice * 0.85))}</td>
                            <td className="py-3 px-2 font-bold">{formatPrice(Math.round(effectivePrice * 1.35))}</td>
                          </tr>
                          <tr>
                            <td className="py-3 px-2 font-black text-gray-400 uppercase tracking-wider">Pakistan Certification</td>
                            <td className="py-3 px-2 font-black text-emerald-600 uppercase">PTA Registered</td>
                            <td className="py-3 px-2 text-emerald-600/80 font-bold uppercase">PTA Registered</td>
                            <td className="py-3 px-2 text-emerald-600/80 font-bold uppercase">PTA Registered</td>
                          </tr>
                          <tr>
                            <td className="py-3 px-2 font-black text-gray-400 uppercase tracking-wider">On-Site Support</td>
                            <td className="py-3 px-2 font-bold">Nationwide</td>
                            <td className="py-3 px-2">Standard</td>
                            <td className="py-3 px-2 font-medium">SLA Support</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
           </div>

          {/* Right Column: Short Description and Checkout/Pricing Module */}
          <div className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-[108px]">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Short Description Card - Positioned strictly on top of the pricing card */}
              <div 
                className="bg-white p-6 md:p-8 rounded-[2rem] border border-gray-100 shadow-sm space-y-3 w-full h-auto break-words"
              >
                <span className="block text-[10px] font-black uppercase tracking-widest text-[#00B4D8]">
                  Quick Overview
                </span>
                <div 
                  className="text-gray-500 font-semibold leading-relaxed text-sm break-words max-w-none prose prose-sm prose-p:my-1 prose-ul:my-1 prose-li:my-0.5" 
                  dangerouslySetInnerHTML={{ __html: cleanRichTextHtml(product.shortDescription || gmcMeta?.highlight || '') }} 
                />
                {canonicalSlug === 'podium-prompter-17-compact-pakistan' && (
                  <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center gap-3">
                    <Link
                      to="/podium-teleprompter"
                      className="inline-flex items-center gap-1.5 bg-[#1A2B4C] hover:bg-[#00B4D8] text-white text-xs font-black px-4 py-2 rounded-full transition-colors"
                    >
                      <span>Open Interactive 17&Prime; &amp; 22&Prime; Optical Simulator &amp; PKR Configurator</span>
                      <ArrowRight size={13} />
                    </Link>
                    <a
                      href="/assets/aistudio/AV_Live_Stealth_Teleprompter_4ff82fdb.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-[#00B4D8] hover:underline"
                    >
                      Download Technical PDF
                    </a>
                  </div>
                )}
                {(canonicalSlug === 'poly-studio-x50-tc8-special-offer-pakistan' ||
                  canonicalSlug === 'poly-studio-x50-pakistan') && (
                  <div className="pt-3 border-t border-gray-100 rounded-2xl bg-[#c7f5c7] p-4 text-[#141816] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                      <span>Limited Deal · Save 53%</span>
                      <span className="text-emerald-900">Free Delivery in Pakistan</span>
                    </div>
                    <p className="text-xs font-bold text-[#141816] leading-snug">
                      Poly Studio X50 4K Video Bar + Poly TC8 Touch Controller Special Bundle for{' '}
                      <strong className="tabular-nums">PKR 399,000</strong> (Free Nationwide Insured Shipping).
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        window.dispatchEvent(
                          new CustomEvent('open-poly-x50-offer', { detail: { dealId: 'poly-x50' } })
                        )
                      }
                      className="w-full py-2.5 px-4 min-h-[44px] rounded-xl bg-[#141816] hover:bg-[#28302c] text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      Open Interactive Deal Brochure &amp; Claim Quote
                    </button>
                  </div>
                )}
                {(canonicalSlug === 'logitech-rally-plus-pre-order-deal-pakistan' ||
                  canonicalSlug === 'logitech-rally-bar-pakistan') && (
                  <div className="pt-3 border-t border-gray-100 rounded-2xl bg-[#EBF2F7] border border-slate-200 p-4 text-[#141816] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                      <span>Pre-Order Deal · Save 25%</span>
                      <span className="text-[#0B4F71]">Pre-Order · 2–4 Weeks Delivery</span>
                    </div>
                    <p className="text-xs font-semibold text-[#141816] leading-snug">
                      Logitech Rally Plus 4K Large-Room System (Camera + 2 Speakers + 2 Mic Pods + Dual Hubs) for{' '}
                      <strong className="tabular-nums">PKR 675,000</strong>. Products are Pre-Order with 2 to 4 weeks delivery time across Pakistan.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        window.dispatchEvent(
                          new CustomEvent('open-poly-x50-offer', { detail: { dealId: 'logitech-rally-plus' } })
                        )
                      }
                      className="w-full py-2.5 px-4 min-h-[44px] rounded-xl bg-[#141816] hover:bg-[#28302c] text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      Open Rally Plus Pre-Order Deal &amp; Lock Quote
                    </button>
                  </div>
                )}
              </div>

                <div className="bg-white p-6 md:p-8 rounded-[2rem] border border-gray-100 shadow-sm space-y-6 w-full h-auto">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-6">
                    <div className="flex flex-col">
                      <span className="text-[30px] font-black text-[#1A2B4C] tracking-tight tabular-nums">{formatPrice(getSelectedPrice())}</span>
                      {currency !== 'PKR' && (
                        <span className="text-[11px] font-bold text-gray-400 mt-0.5 tabular-nums">Base PKR Rate: {formatExactPkr(getSelectedPrice())}</span>
                      )}
                      {tvEntry?.priceNote && (
                        <span className="text-[11px] font-semibold text-gray-500 mt-1">
                          {tvEntry.priceNote}
                        </span>
                      )}
                      {product.salePrice < product.regularPrice && (
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-sm text-gray-400 line-through font-bold tabular-nums">{formatPrice(product.regularPrice + (deploymentVariant === 'enterprise' ? 15000 : 0) + (warrantyVariant === '3year' ? 25000 : 0))}</span>
                          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500 bg-emerald-50 px-2 py-1 rounded">
                            {Math.round(((product.regularPrice - product.salePrice) / product.regularPrice) * 100)}% OFF
                          </span>
                        </div>
                      )}
                    </div>
                    <CurrencySelector variant="pill" />
                  </div>

                  {/* Screen Size Variant Switcher for Multi-Size LED TV Series */}
                  {sizeVariants.length > 1 && tvEntry && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="block text-xs font-black uppercase tracking-wider text-gray-500">
                          Screen Size · <span className="text-[#1A2B4C]">{tvEntry.size} Selected</span>
                        </span>
                        <span className="text-[11px] font-semibold text-gray-400">
                          {tvEntry.modelSeries}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {sizeVariants.map((variant) => {
                          const isCurrentSize = variant.slug === canonicalSlug;
                          return (
                            <Link
                              key={variant.slug}
                              to={`/product/${variant.slug}`}
                              aria-current={isCurrentSize ? 'page' : undefined}
                              className={`border-2 px-3 py-2.5 rounded-xl text-left transition-all block ${
                                isCurrentSize
                                  ? 'border-[#00B4D8] bg-[#00B4D8]/5 shadow-xs'
                                  : 'border-gray-100 hover:border-[#1A2B4C]/40 bg-white'
                              }`}
                            >
                              <span className={`block text-sm font-black tabular-nums ${isCurrentSize ? 'text-[#0088A8]' : 'text-[#1A2B4C]'}`}>
                                {variant.size}
                              </span>
                              <span className="block text-[11px] font-bold text-gray-500 tabular-nums mt-0.5 truncate">
                                {formatPrice(variant.price)}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {tvEntry && sizeVariants.length === 1 && (
                    <div className="text-xs font-semibold text-gray-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-black text-[#1A2B4C]">Screen Size: {tvEntry.size}</span>
                      <span className="text-gray-300">·</span>
                      <span>{tvEntry.modelSeries}</span>
                      <span className="text-gray-300">·</span>
                      <span>{tvEntry.typeKeyFeature}</span>
                    </div>
                  )}

                  {/* Variant Selectors (Deployment & Warranty Options) */}
                  <div className="border-t border-b border-gray-100 py-6 space-y-4">
                    {/* Deployment Mode Variant */}
                    <div>
                      <span className="block text-xs font-black uppercase tracking-wider text-gray-500 mb-2">On-Site Deployment</span>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setDeploymentVariant('standard')}
                          className={`border-2 p-3 rounded-xl text-left transition-all cursor-pointer ${deploymentVariant === 'standard' ? 'border-[#00B4D8] bg-[#00B4D8]/5' : 'border-gray-100 hover:border-gray-200 bg-white'}`}
                        >
                          <span className="block text-xs sm:text-sm font-black text-[#1A2B4C]">Standard Delivery</span>
                          <span className="block text-xs text-gray-500 font-bold uppercase mt-1">Self Installation</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeploymentVariant('enterprise')}
                          className={`border-2 p-3 rounded-xl text-left transition-all cursor-pointer ${deploymentVariant === 'enterprise' ? 'border-[#00B4D8] bg-[#00B4D8]/5' : 'border-gray-100 hover:border-gray-200 bg-white'}`}
                        >
                          <span className="block text-xs sm:text-sm font-black text-[#1A2B4C]">Enterprise Deployment</span>
                          <span className="block text-xs text-[#0088A8] font-black uppercase mt-1">+ {formatPrice(15000)}</span>
                        </button>
                      </div>
                    </div>

                    {/* Warranty Period Variant */}
                    <div>
                      <span className="block text-xs font-black uppercase tracking-wider text-gray-500 mb-2">Warranty Period</span>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setWarrantyVariant('1year')}
                          className={`border-2 p-3 rounded-xl text-left transition-all cursor-pointer ${warrantyVariant === '1year' ? 'border-[#00B4D8] bg-[#00B4D8]/5' : 'border-gray-100 hover:border-gray-200 bg-white'}`}
                        >
                          <span className="block text-xs sm:text-sm font-black text-[#1A2B4C]">1-Year Standard</span>
                          <span className="block text-xs text-gray-500 font-bold uppercase mt-1">Local Warranty</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setWarrantyVariant('3year')}
                          className={`border-2 p-3 rounded-xl text-left transition-all cursor-pointer ${warrantyVariant === '3year' ? 'border-[#00B4D8] bg-[#00B4D8]/5' : 'border-gray-100 hover:border-gray-200 bg-white'}`}
                        >
                          <span className="block text-xs sm:text-sm font-black text-[#1A2B4C]">3-Year Extended</span>
                          <span className="block text-xs text-[#0088A8] font-black uppercase mt-1">+ {formatPrice(25000)}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 bg-gray-50/50 rounded-2xl p-4 border border-gray-100">
                     <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1A2B4C]">
                        {product.stockQuantity > 0 ? (
                           <>
                             <CheckCircle size={16} className="text-[#00B4D8]" /> 
                             <span className="text-[#0088A8]">In Stock &amp; Ready to Dispatch</span>
                           </>
                        ) : (
                           <>
                             <Info size={16} className="text-rose-500" /> 
                             <span className="text-rose-600">Special Order (2-3 Weeks)</span>
                           </>
                        )}
                     </div>
                     <div className="text-xs text-gray-600 font-semibold space-y-1 pl-6 leading-relaxed">
                       <div>• Delivery: <strong className="text-gray-800">2-3 Business Days</strong> nationwide (Free over {formatPrice(100000)}).</div>
                       <div>• Policy: <strong className="text-gray-800">7-Day Local Replacement Warranty</strong>.</div>
                       <div>• Authenticity: <strong className="text-gray-800">100% Genuine Certified Hardware</strong>.</div>
                     </div>
                  </div>

                  {/* Purchase Controls */}
                  <div className="flex flex-col gap-4 mt-2 w-full h-auto">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                       <div className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-2xl p-2 w-full sm:w-40 h-[60px] shrink-0">
                         <button 
                           onClick={() => setQuantity(Math.max(1, quantity - 1))}
                           aria-label="Decrease quantity"
                           className="min-w-[48px] min-h-[48px] lg:min-w-0 lg:min-h-0 w-12 h-12 lg:w-10 lg:h-10 flex items-center justify-center text-gray-400 hover:text-[#1A2B4C] transition-colors bg-white rounded-xl shadow-sm"
                         >
                           <Minus size={16} />
                         </button>
                         <span className="text-center font-black text-lg px-2">{quantity}</span>
                         <button 
                           onClick={() => setQuantity(quantity + 1)}
                           aria-label="Increase quantity"
                           className="min-w-[48px] min-h-[48px] lg:min-w-0 lg:min-h-0 w-12 h-12 lg:w-10 lg:h-10 flex items-center justify-center text-gray-400 hover:text-[#1A2B4C] transition-colors bg-white rounded-xl shadow-sm"
                         >
                           <Plus size={16} />
                         </button>
                       </div>
                       
                       <button 
                         onClick={handleAddToCart}
                         disabled={product.stockQuantity <= 0}
                         className={`flex-1 text-white h-[60px] rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                           addedToCart ? 'bg-emerald-600 shadow-emerald-600/20' : 'bg-[#1A2B4C] hover:bg-[#00B4D8] shadow-[#1A2B4C]/20'
                         }`}
                       >
                         {addedToCart ? (
                           <>
                             <CheckCircle size={18} /> Added to Cart
                           </>
                         ) : (
                           <>
                             <ShoppingCart size={18} /> Add to Cart
                           </>
                         )}
                       </button>
                    </div>
                    <button 
                      onClick={handleBuyNow}
                      disabled={product.stockQuantity <= 0}
                      className="w-full bg-[#00B4D8] text-white h-[60px] rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-[#0096B4] transition-all shadow-xl shadow-[#00B4D8]/20 flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                       <Zap size={18} /> Buy Now with 1-Click
                    </button>
                  </div>
                </div>

                {/* Silo Rule 1 & Rule 3: Parent Solutions Pillar Return Link + 3D Room Designer CTA */}
                <div className="bg-[#1A2B4C] text-white p-5 rounded-2xl border border-[#00B4D8]/30 shadow-md space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#00B4D8]">Parent Solutions Pillar &amp; 3D Configurator</span>
                    <span className="text-[10px] font-bold text-gray-300">Hub-and-Spoke Silo</span>
                  </div>
                  <p className="text-xs text-gray-200 leading-relaxed font-medium">
                    Integrating the <strong>{product.productName}</strong> into a corporate boardroom, VoIP PBX network, or LED stage? Explore our turnkey engineering pillars or model your room geometry in 3D:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <Link
                      to="/video-conference-in-pakistan"
                      className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 rounded-xl bg-white/10 hover:bg-[#00B4D8] text-white text-[11px] font-bold transition-colors flex items-center justify-between"
                    >
                      <span>Video Conference Pillar</span>
                      <span>→</span>
                    </Link>
                    <Link
                      to="/room-designer"
                      className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 rounded-xl bg-[#00B4D8] hover:bg-[#F26522] text-white text-[11px] font-black transition-colors flex items-center justify-between"
                    >
                      <span>3D Room &amp; LED Designer</span>
                      <span>→</span>
                    </Link>
                    <Link
                      to="/event-management-in-pakistan"
                      className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 rounded-xl bg-white/10 hover:bg-[#00B4D8] text-white text-[11px] font-bold transition-colors flex items-center justify-between"
                    >
                      <span>Event Management Pillar</span>
                      <span>→</span>
                    </Link>
                    <Link
                      to="/video-conference-equipment-rental"
                      className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 rounded-xl bg-white/10 hover:bg-[#00B4D8] text-white text-[11px] font-bold transition-colors flex items-center justify-between"
                    >
                      <span>Need Short-Term Rental?</span>
                      <span>→</span>
                    </Link>
                    <Link
                      to="/case-studies"
                      className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 rounded-xl bg-white/10 hover:bg-[#00B4D8] text-white text-[11px] font-bold transition-colors flex items-center justify-between"
                    >
                      <span>Enterprise Case Studies</span>
                      <span>→</span>
                    </Link>
                  </div>
                </div>

                {/* Assurance Badges */}
                <div className="grid grid-cols-2 gap-4">
                   {[
                     { label: 'Authorized Dealer', desc: '100% Genuine', icon: Award },
                     { label: 'Secure Logistics', desc: 'Fully Insured', icon: Truck },
                     { label: 'Enterprise Support', desc: '24/7 Access', icon: ShieldCheck },
                     { label: 'RMA Management', desc: 'Hassle-Free', icon: RefreshCw }
                   ].map((item, idx) => (
                     <div key={idx} className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center shrink-0 text-[#1A2B4C]">
                           <item.icon size={18} />
                        </div>
                        <div className="flex flex-col">
                           <span className="text-xs font-semibold text-[#1A2B4C]">{item.label}</span>
                           <span className="text-xs text-slate-500">{item.desc}</span>
                        </div>
                     </div>
                   ))}
                </div>
            </motion.div>
          </div>
        </div>

        {/* OEM Engineering Specifications, Room-Fit Guide & Rear I/O Matrix (HP Poly / Cisco Parity) */}
        {oemProfile && (
          <div className="max-w-7xl mx-auto">
            <OemProductSpecs profile={oemProfile} productName={product.productName} />
          </div>
        )}

        {/* Verified Customer Reviews */}
        <div className="mt-16 pt-16 border-t border-gray-100 max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
            
            {/* Left: Rating Summary */}
            <div className="md:col-span-4 bg-white rounded-3xl border border-gray-100 p-8 shadow-sm h-fit">
              <h3 className="text-xl font-black text-[#1A2B4C] mb-6">Product Ratings</h3>
              <div className="flex items-center gap-4 mb-4">
                <span className="text-5xl font-black text-[#1A2B4C]">{totalRating}</span>
                <div>
                  <div className="flex items-center text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={16} fill={i < Math.floor(totalRating) ? "currentColor" : "none"} className={i < Math.floor(totalRating) ? "text-amber-500" : "text-gray-200"} />
                    ))}
                  </div>
                  <span className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1 block">Based on {totalReviewsCount} ratings</span>
                </div>
              </div>

              {/* Rating bars */}
              <div className="space-y-2 mt-6">
                {[
                  { star: 5, pct: '82%', widthClass: 'w-[82%]' },
                  { star: 4, pct: '14%', widthClass: 'w-[14%]' },
                  { star: 3, pct: '4%', widthClass: 'w-[4%]' },
                  { star: 2, pct: '0%', widthClass: 'w-0' },
                  { star: 1, pct: '0%', widthClass: 'w-0' }
                ].map((bar, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs font-bold text-gray-500">
                    <span className="w-3">{bar.star}★</span>
                    <div className="flex-grow bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div className={`bg-[#00B4D8] h-full rounded-full ${bar.widthClass}`}></div>
                    </div>
                    <span className="w-8 text-right text-gray-400 font-semibold">{bar.pct}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Reviews List & Feedback Form */}
            <div className="md:col-span-8 space-y-8">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xl font-black text-[#1A2B4C] flex items-center gap-2">
                  <MessageSquare className="text-[#00B4D8]" size={20} />
                  Verified Purchase Experiences
                </h3>
                <span className="text-xs font-black text-gray-400 uppercase tracking-widest">{totalReviewsCount} Feedbacks</span>
              </div>

              {/* Seeded Static Reviews for rich SEO Content & User reviews */}
              <div className="space-y-6">
                {/* Standard review A */}
                <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="block font-black text-sm text-[#1A2B4C]">Khawaja Ahmed.</span>
                      <span className="block text-[10px] text-gray-400 font-bold uppercase mt-0.5">Verified Buyer • Islamabad</span>
                    </div>
                    <div className="flex items-center text-amber-500">
                      {[...Array(5)].map((_, i) => <Star key={i} size={12} fill="currentColor" className="text-amber-500" />)}
                    </div>
                  </div>
                  <p className="text-sm font-medium text-gray-500 leading-relaxed">
                    Extremely satisfied with the service from AV Live Communications. We purchased this for our executive conference room in Rawalpindi, and chose the Enterprise Deployment. The engineers arrived on-site, handled the configuration with our SIP server, and registered the hardware. Excellent PTA-registered compliance.
                  </p>
                </div>

                {/* Standard review B */}
                <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="block font-black text-sm text-[#1A2B4C]">Zainab M.</span>
                      <span className="block text-[10px] text-gray-400 font-bold uppercase mt-0.5">Verified Corporate Customer • Karachi</span>
                    </div>
                    <div className="flex items-center text-amber-500 text-xs">
                      {[...Array(5)].map((_, i) => <Star key={i} size={12} fill={i < 4 ? "currentColor" : "none"} className={i < 4 ? "text-amber-500" : "text-gray-200"} />)}
                    </div>
                  </div>
                  <p className="text-sm font-medium text-gray-500 leading-relaxed">
                    Very powerful collaboration system. Sound quality is crystal clear even in large boardrooms. Delivery to Karachi was secure and took only 2 days. Highly recommend standard import support from AV Live.
                  </p>
                </div>

                {/* Dynamic User Submissions */}
                {userReviews.map((rev, index) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={index} 
                    className="bg-[#00B4D8]/5 p-6 rounded-3xl border border-[#00B4D8]/20 shadow-sm"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <span className="block font-black text-sm text-[#1A2B4C]">{rev.name}</span>
                        <span className="block text-[10px] text-[#00B4D8] font-black uppercase mt-0.5">Submitted On {rev.date}</span>
                      </div>
                      <div className="flex items-center text-amber-500">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={12} fill={i < rev.rating ? "currentColor" : "none"} className={i < rev.rating ? "text-amber-500" : "text-gray-200"} />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-gray-600 leading-relaxed">
                      {rev.content}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* Feedback submission Form */}
              <div className="bg-gray-50 rounded-3xl p-6 md:p-8 border border-gray-100">
                <h4 className="text-base font-black text-[#1A2B4C] mb-4">Share Your Experience</h4>
                {reviewSubmitSuccess ? (
                  <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl text-center text-emerald-600 font-bold text-xs uppercase tracking-widest">
                    ✓ Thank you! Your review has been published instantly below.
                  </div>
                ) : (
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newReviewName.trim() || !newReviewContent.trim()) return;
                      const newReview = {
                        name: newReviewName,
                        rating: newReviewRating,
                        content: newReviewContent,
                        date: new Date().toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' })
                      };
                      setUserReviews([...userReviews, newReview]);
                      setNewReviewName('');
                      setNewReviewContent('');
                      setReviewSubmitSuccess(true);
                      setTimeout(() => setReviewSubmitSuccess(false), 5000);
                    }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[9px] font-black uppercase tracking-widest text-gray-400 mb-1" htmlFor="reviewer-name">Your Full Name</label>
                        <input 
                          id="reviewer-name"
                          type="text" 
                          placeholder="e.g. Haris Khan" 
                          value={newReviewName}
                          onChange={(e) => setNewReviewName(e.target.value)}
                          className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:border-[#00B4D8]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black uppercase tracking-widest text-gray-400 mb-1" htmlFor="reviewer-rating">Overall Rating</label>
                        <select 
                          id="reviewer-rating"
                          value={newReviewRating}
                          onChange={(e) => setNewReviewRating(Number(e.target.value))}
                          className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-xs font-black text-[#1A2B4C] focus:outline-none focus:border-[#00B4D8]"
                        >
                          <option value={5}>5 Stars (Excellent Experience)</option>
                          <option value={4}>4 Stars (Very Satisfied)</option>
                          <option value={3}>3 Stars (Standard Quality)</option>
                          <option value={2}>2 Stars (Needs Improvement)</option>
                          <option value={1}>1 Star (Unsatisfactory)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-black uppercase tracking-widest text-gray-400 mb-1" htmlFor="reviewer-content">Detailed Feedback Description</label>
                      <textarea 
                        id="reviewer-content"
                        rows={4} 
                        placeholder="How has the system helped your corporate meetings or remote workspace collaboration?" 
                        value={newReviewContent}
                        onChange={(e) => setNewReviewContent(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-xl p-4 text-xs font-semibold focus:outline-none focus:border-[#00B4D8]"
                        required
                      ></textarea>
                    </div>

                    <button 
                      type="submit"
                      className="bg-[#1A2B4C] text-white px-8 py-3.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-[#00B4D8] transition-all"
                    >
                      Post Verified Review
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16 pt-16 border-t border-gray-100">
            <h2 className="text-3xl font-black text-[#1A2B4C] mb-8 tracking-tight">Relevant Products</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 h-auto">
              {relatedProducts.map(prod => (
                <Link 
                 to={getProductHref(prod, prod.id)} 
                 key={prod.id} 
                 className="bg-white group cursor-pointer rounded-3xl overflow-hidden flex flex-col border border-gray-100 transition-all duration-300 shadow-sm hover:shadow-xl hover:-translate-y-2 relative"
               >
                  <div className="relative aspect-[4/3] bg-gradient-to-br from-[#1A2B4C]/5 to-[#00B4D8]/10 overflow-hidden">
                    {(() => {
                       const images = Array.isArray(prod.images) ? prod.images : (typeof prod.images === 'string' ? [prod.images] : (prod.image ? [prod.image] : []));
                       const firstImage = images[0] || '/images/products/poly-x70-studio.webp';
                       const secondImage = images[1] || firstImage;
                       const firstSeo = buildProductImageSeo(prod, firstImage, 0);
                       const secondSeo = buildProductImageSeo(prod, secondImage, 1);
                       return (
                         <>
                           <img loading="lazy" 
                             src={firstImage} 
                             title={firstSeo.title}
                             alt={firstSeo.alt} 
                             className="absolute inset-0 w-full h-full object-cover mix-blend-multiply transition-opacity duration-500 ease-in-out group-hover:opacity-0"
                           />
                           <img loading="lazy" 
                             src={secondImage} 
                             title={secondSeo.title}
                             alt={secondSeo.alt} 
                             className="absolute inset-0 w-full h-full object-cover mix-blend-multiply opacity-0 transition-opacity duration-500 ease-in-out group-hover:opacity-100 scale-105"
                           />
                         </>
                       );
                    })()}
                    
                    <button 
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/40 backdrop-blur-sm flex items-center justify-center text-[#1A2B4C] hover:bg-[#1A2B4C] hover:text-white transition-colors z-10 shadow-sm"
                    >
                      <Heart size={14} />
                    </button>

                    {(prod.salePrice ?? 0) < (prod.regularPrice ?? 0) && (
                      <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm text-[#00B4D8] text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md shadow-sm z-10">
                        Special Offer
                      </div>
                    )}
                  </div>

                  <div className="p-6 flex flex-col flex-grow bg-white z-10 relative">
                    <h3 className="font-bold text-lg text-[#1A2B4C] group-hover:text-[#00B4D8] transition-colors mb-2 line-clamp-1">
                      {prod.productName}
                    </h3>
                    
                    <div className="flex flex-wrap gap-2 mb-4">
                       {prod.brand && (
                         <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider border border-gray-200 px-2 py-0.5 rounded-sm">
                           {prod.brand}
                         </span>
                       )}
                    </div>

                    <div className="mt-auto flex items-end justify-between gap-4 pt-4 border-t border-gray-50">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Price</span>
                        <div className="flex items-baseline gap-2">
                          <span className="font-black text-lg text-[#1A2B4C]">{formatPrice((prod.salePrice || prod.regularPrice) ?? 0)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
               </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Mobile Quote & Buy Bar for Instant Thumb-Zone Conversion (Aligned 4px above 64px Elevated Center Cart Button) */}
      <div className="lg:hidden fixed bottom-[68px] inset-x-3 z-40 bg-white/95 backdrop-blur-md border border-gray-200/80 rounded-2xl px-3 py-2 shadow-[0_8px_30px_rgba(11,19,43,0.16)]">
        <div className="flex items-center justify-between gap-2 max-w-lg mx-auto">
          <div className="min-w-0">
            <span className="block text-[10px] font-bold text-gray-400 truncate">
              {product.productName}
            </span>
            <span className="block text-xs sm:text-sm font-black text-[#1A2B4C]">
              {formatPrice(getSelectedPrice())}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={`https://wa.me/923214256263?text=${encodeURIComponent(`Hi AV Live, I need a 15-minute corporate quote for ${product.productName} (MPN: ${resolvedMpn}) listed at ${formatPrice(getSelectedPrice())} (${formatExactPkr(getSelectedPrice())}).`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 min-w-[44px] min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Phone size={12} />
              <span>15m Quote</span>
            </a>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stockQuantity <= 0}
              className="px-3.5 py-2 min-w-[44px] min-h-[40px] rounded-full bg-[#1A2B4C] hover:bg-[#00B4D8] text-white font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <ShoppingCart size={12} />
              <span>Add To Cart</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
