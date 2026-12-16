import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Product from '../models/Product.js';
import Order from '../models/Order.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MODEL_PATH = path.join(__dirname, '..', 'data', 'aazhi_model.json');

let cachedModel = null;
let cachedCatalog = null;
let catalogLoadedAt = 0;
const CATALOG_TTL_MS = 5 * 60 * 1000; // 5 minutes

function loadModel() {
  if (cachedModel) return cachedModel;
  if (!fs.existsSync(MODEL_PATH)) {
    throw new Error(`Recommendation model not found at ${MODEL_PATH}`);
  }
  const raw = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf8'));
  const cats = raw.pandas_categorical || [];
  // Map categorical feature index (11..15) -> { value: codeIndex }
  const catMaps = {
    11: new Map((cats[0] || []).map((v, i) => [v, i])), // category_clean
    12: new Map((cats[1] || []).map((v, i) => [v, i])), // material_group
    13: new Map((cats[2] || []).map((v, i) => [v, i])), // sleeve_style
    14: new Map((cats[3] || []).map((v, i) => [v, i])), // climate_zone
    15: new Map((cats[4] || []).map((v, i) => [v, i]))  // season
  };
  cachedModel = { raw, catMaps };
  return cachedModel;
}

function normalizeCategory(cat) {
  const c = String(cat || '').trim().toLowerCase();
  if (c === 'women' || c === 'womens') return 'womens';
  return c || 'unknown';
}

function normalizeMaterialGroup(mat, name) {
  const text = `${mat || ''} ${name || ''}`.toLowerCase();
  if (text.includes('fleece') || text.includes('wool')) return 'fleece_winter';
  if (text.includes('loop knit')) return 'loop_knit';
  if (text.includes('modal')) return 'modal_blend';
  if (text.includes('organic')) return 'organic_cotton';
  if (text.includes('rib')) return 'rib_hosiery_cotton';
  if (text.includes('combed')) return 'combed_cotton';
  if (text.includes('biowashed')) return 'biowashed_cotton';
  if (text.includes('fine cotton')) return 'fine_cotton';
  if (text.includes('cotton')) return 'pure_cotton';
  return 'other';
}

function extractSleeveStyle(name, subcat) {
  const t = `${name || ''} ${subcat || ''}`.toLowerCase();
  if (t.includes('sleeveless')) return 'sleeveless';
  if (t.includes('full hand') || t.includes('full sleeve')) return 'full_sleeve';
  if (t.includes('romper') || t.includes('jabla')) return 'romper_jabla';
  if (t.includes('frock') || t.includes('dress')) return 'frock_dress';
  if (t.includes('shorts')) return 'shorts_set';
  if (t.includes('capri')) return 'capri_set';
  if (t.includes('pant') || t.includes('palazzo')) return 'bottomwear';
  return 'tshirt_top_set';
}

function normalizeState(rawState, rawCity = '') {
  const s = String(rawState || '').trim().toLowerCase();
  const c = String(rawCity || '').trim().toLowerCase();
  if (!s && !c) return 'Unknown';
  if (s === 'tn' || s.includes('tamil') || s.includes('chennai') || s.includes('salem')) return 'Tamil Nadu';
  if (s === 'kl' || s.includes('kerala')) return 'Kerala';
  if (s === 'ka' || s.includes('karnataka') || s === '560070' || c.includes('bengaluru')) return 'Karnataka';
  if (s === 'ap' || s.includes('andhra')) return 'Andhra Pradesh';
  if (s === 'ts' || s.includes('telangana')) return 'Telangana';
  return rawState ? String(rawState).trim() : 'Unknown';
}

function getClimateZone(stateClean) {
  if (['Kerala', 'Goa'].includes(stateClean)) return 'Tropical_Coastal_Monsoon';
  if (['Tamil Nadu', 'Puducherry', 'Andhra Pradesh', 'Telangana'].includes(stateClean)) return 'Tropical_Warm_Humid';
  if (['Karnataka', 'Maharashtra', 'Gujarat'].includes(stateClean)) return 'Warm_Plateau_Coastal';
  return stateClean === 'Unknown' ? 'Tropical_Warm_Humid' : 'Subtropical_Seasonal';
}

function getSeason(dateVal) {
  const m = new Date(dateVal).getUTCMonth() + 1;
  if (m === 12 || m <= 2) return 'Winter';
  if (m >= 3 && m <= 5) return 'Summer';
  if (m >= 6 && m <= 9) return 'Monsoon';
  return 'Post_Monsoon';
}

function computeClimateFit(matGroup, sleeve, climateZone, season) {
  const warmClimate = ['Tropical_Warm_Humid', 'Tropical_Coastal_Monsoon'].includes(climateZone);
  const lightFabrics = new Set(['pure_cotton', 'fine_cotton', 'organic_cotton', 'biowashed_cotton', 'combed_cotton', 'modal_blend']);
  if (season === 'Winter' && !warmClimate) {
    return (matGroup === 'loop_knit' || matGroup === 'fleece_winter' || sleeve === 'full_sleeve') ? 1.0 : 0.4;
  }
  if (warmClimate || season === 'Summer') {
    if (matGroup === 'fleece_winter') return 0.15;
    if (lightFabrics.has(matGroup) && ['sleeveless', 'shorts_set', 'frock_dress', 'capri_set'].includes(sleeve)) return 1.0;
    return lightFabrics.has(matGroup) ? 0.8 : 0.55;
  }
  return 0.7;
}

async function getLiveCatalog() {
  const now = Date.now();
  if (cachedCatalog && now - catalogLoadedAt < CATALOG_TTL_MS) {
    return cachedCatalog;
  }

  const cutoff14 = new Date(now - 14 * 24 * 60 * 60 * 1000);
  const [rawProducts, recentOrders] = await Promise.all([
    Product.find({ inStock: true, isDeleted: { $ne: true } }).lean(),
    Order.find({ paymentStatus: 'paid', createdAt: { $gte: cutoff14 } })
      .select('items.productId items.quantity')
      .lean()
  ]);

  const sold14Map = new Map();
  for (const o of recentOrders) {
    for (const it of (o.items || [])) {
      const pid = String(it.productId);
      sold14Map.set(pid, (sold14Map.get(pid) || 0) + (Number(it.quantity) || 1));
    }
  }

  const products = [];
  const byId = new Map();

  for (let i = 0; i < rawProducts.length; i++) {
    const p = rawProducts[i];
    const pid = String(p.productId || p._id);
    const availableSizes = new Set(
      (p.sizes || []).filter(s => (s.stock ?? 0) > 0).map(s => String(s.name).trim())
    );
    const clean = {
      _idx: i,
      productId: pid,
      slug: p.slug || '',
      name: p.name || '',
      image: p.image || (Array.isArray(p.images) ? p.images[0] : '') || '',
      category: p.category || '',
      subcategory: p.subcategory || '',
      material: p.material || '',
      sizes: [...availableSizes],
      category_clean: normalizeCategory(p.category),
      subcategory_clean: String(p.subcategory || '').trim() || 'other',
      material_group: normalizeMaterialGroup(p.material, p.name),
      sleeve_style: extractSleeveStyle(p.name, p.subcategory),
      price: Number(p.price) || 0,
      originalPrice: Number(p.originalPrice) || Number(p.price) || 0,
      sold14: sold14Map.get(pid) || sold14Map.get(String(p._id)) || 0,
      availableSizes
    };
    products.push(clean);
    byId.set(pid, i);
    byId.set(String(p._id), i);
  }

  cachedCatalog = { products, byId };
  catalogLoadedAt = now;
  return cachedCatalog;
}

function evalLightGBMTree(node, featVec) {
  while (node.split_feature !== undefined) {
    const val = featVec[node.split_feature];
    let goLeft;
    if (node.decision_type === '==') {
      goLeft = String(node.threshold).split('||').includes(String(val));
    } else {
      goLeft = val <= node.threshold;
    }
    node = goLeft ? node.left_child : node.right_child;
  }
  return node.leaf_value;
}

function scoreLightGBM(modelJson, featVec) {
  let total = 0;
  const trees = modelJson.tree_info || [];
  for (let i = 0; i < trees.length; i++) {
    total += evalLightGBMTree(trees[i].tree_structure, featVec);
  }
  return total;
}

function pickReason(featVec, hasCart) {
  // 0: same_subcategory_as_last, 4: same_material_as_last, 6: climate_material_fit, 7: size_available
  if (hasCart && featVec[0] === 1) return 'Matches your style';
  if (hasCart && featVec[4] === 1 && featVec[6] >= 0.8) return 'Same breathable fabric';
  if (featVec[6] >= 0.9) return 'Great for current climate';
  if (hasCart && featVec[7] === 1) return 'Available in your size';
  return 'Popular pick';
}

export async function getRecommendations({ cart = [], state = '', city = '', k = 10 } = {}) {
  const { raw: modelJson, catMaps } = loadModel();
  const { products, byId } = await getLiveCatalog();

  const cartIndices = [];
  const cartSet = new Set();
  const wantSizes = new Set();

  for (const item of cart) {
    const idx = byId.get(String(item.productId));
    if (idx !== undefined && !cartSet.has(idx)) {
      cartIndices.push(idx);
      cartSet.add(idx);
    }
    if (item.size && String(item.size).trim()) {
      wantSizes.add(String(item.size).trim());
    }
  }

  const hasCart = cartIndices.length > 0;
  const lastProd = hasCart ? products[cartIndices[cartIndices.length - 1]] : null;

  const stateClean = normalizeState(state, city);
  const climateZone = getClimateZone(stateClean);
  const season = getSeason(new Date());

  const climCode = catMaps[14].has(climateZone) ? catMaps[14].get(climateZone) : -1;
  const seasCode = catMaps[15].has(season) ? catMaps[15].get(season) : -1;

  const scored = [];
  for (let i = 0; i < products.length; i++) {
    if (cartSet.has(i)) continue;
    const p = products[i];

    const sameSubLast = hasCart && lastProd.subcategory_clean === p.subcategory_clean ? 1 : 0;
    const subInCart = hasCart && cartIndices.some(ci => products[ci].subcategory_clean === p.subcategory_clean) ? 1 : 0;
    const sameCatLast = hasCart && lastProd.category_clean === p.category_clean ? 1 : 0;
    const catInCart = hasCart && cartIndices.some(ci => products[ci].category_clean === p.category_clean) ? 1 : 0;
    const sameMatLast = hasCart && lastProd.material_group === p.material_group ? 1 : 0;
    const matInCart = hasCart && cartIndices.some(ci => products[ci].material_group === p.material_group) ? 1 : 0;

    const climFit = computeClimateFit(p.material_group, p.sleeve_style, climateZone, season);
    let sizeAvail = 1;
    if (wantSizes.size > 0) {
      sizeAvail = [...p.availableSizes].some(s => wantSizes.has(s)) ? 1 : 0;
    }
    const priceGap = hasCart ? Math.abs(p.price - lastProd.price) : 0;

    const catCode = catMaps[11].has(p.category_clean) ? catMaps[11].get(p.category_clean) : -1;
    const matCode = catMaps[12].has(p.material_group) ? catMaps[12].get(p.material_group) : -1;
    const slvCode = catMaps[13].has(p.sleeve_style) ? catMaps[13].get(p.sleeve_style) : -1;

    // Exact 16-feature order from aazhi_model.json
    const featVec = [
      sameSubLast, subInCart,
      sameCatLast, catInCart,
      sameMatLast, matInCart,
      climFit, sizeAvail,
      priceGap, p.price, p.sold14,
      catCode, matCode, slvCode, climCode, seasCode
    ];

    const score = scoreLightGBM(modelJson, featVec);
    scored.push({
      product: p,
      score,
      reason: pickReason(featVec, hasCart)
    });
  }

  scored.sort((a, b) => b.score - a.score);

  // Diversity cap: max 3 per subcategory
  const subCounts = new Map();
  const results = [];
  for (const entry of scored) {
    const subKey = entry.product.subcategory_clean || 'other';
    const cnt = subCounts.get(subKey) || 0;
    if (cnt >= 3) continue;
    subCounts.set(subKey, cnt + 1);

    results.push({
      productId: entry.product.productId,
      name: entry.product.name,
      slug: entry.product.slug,
      category: entry.product.category,
      subcategory: entry.product.subcategory,
      material: entry.product.material,
      price: entry.product.price,
      originalPrice: entry.product.originalPrice,
      image: entry.product.image,
      sizes: entry.product.sizes,
      score: Number(entry.score.toFixed(4)),
      reason: entry.reason
    });
    if (results.length >= k) break;
  }

  return {
    recommendations: results,
    context: {
      state: stateClean,
      climateZone,
      season,
      cartCount: cartIndices.length
    }
  };
}
