import OpenAI from "openai";
import { getOpenAIClient } from "./ai";
import type { 
  StructuredMenuItem, 
  StructuredMenu, 
  SkuMatch, 
  PourCostResult,
  MenuDiff,
  MenuItemChange
} from "@shared/schema";

// Standard bottle sizes in oz
const BOTTLE_SIZES: Record<string, number> = {
  '50ml': 1.69,
  '100ml': 3.38,
  '200ml': 6.76,
  '375ml': 12.68,
  '500ml': 16.91,
  '700ml': 23.67,
  '750ml': 25.36,
  '1l': 33.81,
  '1L': 33.81,
  '1000ml': 33.81,
  '1.75l': 59.17,
  '1.75L': 59.17,
};

// Parsed price entry from price lists
export type PriceListEntry = {
  brandName: string;
  bottlePrice: number;
  bottleSizeOz: number;
  costPerOz: number;
};

// Parse price list text from Company Documents to extract brand pricing
// PRICING RULE: All prices in price sheets represent the wholesale/distributor price
// given to restaurants and bars. This is the restaurant's cost basis for pour cost calculations.
export function parsePriceListText(priceListText: string): PriceListEntry[] {
  const entries: PriceListEntry[] = [];
  if (!priceListText || priceListText.length < 20) {
    return entries;
  }

  const lines = priceListText.split('\n');
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length < 5) continue;
    
    // Skip header/footer lines
    if (/^(brand|product|name|price|size|case|wholesale|description)/i.test(trimmed)) continue;
    if (/^(total|subtotal|notes|terms|contact)/i.test(trimmed)) continue;
    
    // Look for price patterns: $XX.XX or XX.XX
    const priceMatch = trimmed.match(/\$?\s*(\d{1,4}(?:\.\d{2})?)/);
    if (!priceMatch) continue;
    
    const price = parseFloat(priceMatch[1]);
    if (isNaN(price) || price <= 0 || price > 5000) continue;
    
    // Look for bottle size patterns
    let sizeOz = 25.36; // Default to 750ml
    for (const [sizePattern, oz] of Object.entries(BOTTLE_SIZES)) {
      if (trimmed.toLowerCase().includes(sizePattern.toLowerCase())) {
        sizeOz = oz;
        break;
      }
    }
    
    // Also check for explicit ml patterns
    const mlMatch = trimmed.match(/(\d+)\s*ml/i);
    if (mlMatch) {
      const ml = parseInt(mlMatch[1], 10);
      sizeOz = ml * 0.033814; // Convert ml to oz
    }
    
    // Extract brand name - take text before the price, clean it up
    const priceIndex = trimmed.indexOf(priceMatch[0]);
    let brandPart = trimmed.substring(0, priceIndex).trim();
    
    // Remove common prefixes and clean up
    brandPart = brandPart
      .replace(/^\d+\s*/, '') // Remove leading numbers (SKU codes)
      .replace(/\s*-\s*$/, '') // Remove trailing dashes
      .replace(/\s*\/\s*$/, '') // Remove trailing slashes
      .replace(/\s{2,}/g, ' ') // Normalize whitespace
      .trim();
    
    // Skip if brand name is too short or too long
    if (brandPart.length < 3 || brandPart.length > 60) continue;
    
    // Skip if it looks like a generic description rather than a brand
    if (/^(case of|bottle|pack|box|each)/i.test(brandPart)) continue;
    
    const costPerOz = price / sizeOz;
    
    entries.push({
      brandName: brandPart,
      bottlePrice: price,
      bottleSizeOz: sizeOz,
      costPerOz: Math.round(costPerOz * 100) / 100 // Round to 2 decimals
    });
  }
  
  console.log(`[PriceList] Parsed ${entries.length} price entries from text`);
  
  return entries;
}

// Match parsed price list entries to approved brands and return enriched brand data
export function enrichBrandsWithPricing(
  brands: ApprovedBrand[],
  priceEntries: PriceListEntry[]
): ApprovedBrand[] {
  if (priceEntries.length === 0) {
    console.log('[PriceList] No price entries to match, returning original brands');
    return brands;
  }
  
  // Build a lookup map for price entries
  const priceMap = new Map<string, PriceListEntry>();
  for (const entry of priceEntries) {
    priceMap.set(entry.brandName.toLowerCase(), entry);
  }
  
  let matchCount = 0;
  const enrichedBrands = brands.map(brand => {
    const normalizedName = brand.name.toLowerCase();
    
    // Try exact match first
    let priceEntry = priceMap.get(normalizedName);
    
    // Try fuzzy matching if no exact match
    if (!priceEntry) {
      const priceMapEntries = Array.from(priceMap.entries());
      for (const [priceBrand, entry] of priceMapEntries) {
        // Check if price list brand contains our brand name or vice versa
        if (priceBrand.includes(normalizedName) || normalizedName.includes(priceBrand)) {
          priceEntry = entry;
          break;
        }
        // Check individual words (for brand names like "Tito's Vodka")
        const brandWords = normalizedName.split(/\s+/).filter(w => w.length > 3);
        for (const word of brandWords) {
          if (priceBrand.includes(word)) {
            priceEntry = entry;
            break;
          }
        }
        if (priceEntry) break;
      }
    }
    
    // Also try matching brand aliases if available
    if (!priceEntry && brand.aliases) {
      for (const alias of brand.aliases) {
        priceEntry = priceMap.get(alias.toLowerCase());
        if (priceEntry) break;
      }
    }
    
    if (priceEntry) {
      matchCount++;
      return {
        ...brand,
        costPerOz: priceEntry.costPerOz
      };
    }
    
    return brand;
  });
  
  console.log(`[PriceList] Matched pricing for ${matchCount}/${brands.length} brands`);
  
  return enrichedBrands;
}

// GPT-5 function calling schema for menu item extraction
const menuExtractionFunction = {
  name: "extract_menu_items",
  description: "Extract and categorize all menu items from raw menu text",
  parameters: {
    type: "object",
    properties: {
      items: {
        type: "array",
        description: "Array of all menu items found",
        items: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Name of the menu item exactly as written"
            },
            description: {
              type: "string",
              description: "Description or ingredients listed for the item"
            },
            price: {
              type: "number",
              description: "Price as a number (e.g., 14.00). For wines with glass/bottle pricing like '16|60' or '16/60' or 'Glass 16 Bottle 60', use the BY-THE-GLASS price (16). Null if not listed."
            },
            bottlePrice: {
              type: "number",
              description: "For wines/champagne with both glass and bottle pricing, the bottle price. Null if not listed or single-price item."
            },
            category: {
              type: "string",
              enum: ["cocktail", "wine", "beer", "spirits", "rtd", "non-alcoholic", "food", "other"],
              description: "Primary category of the item"
            },
            subcategory: {
              type: "string",
              description: "Subcategory like 'whiskey cocktails', 'red wine', 'appetizers'"
            },
            spiritIngredients: {
              type: "array",
              items: { type: "string" },
              description: "List of spirit/liquor ingredients (e.g., ['Tito\\'s Vodka', 'St. Germain'])"
            },
            allIngredients: {
              type: "array",
              items: { type: "string" },
              description: "All ingredients including mixers, garnishes (e.g., ['vodka', 'lime juice', 'simple syrup'])"
            }
          },
          required: ["name", "category"]
        }
      }
    },
    required: ["items"]
  }
};

// Approved brand catalog type for SKU matching
export type ApprovedBrand = {
  id: string;
  name: string;
  category: string;
  costPerOz?: number;
  aliases?: string[];
};

// Parse raw menu text into structured items using GPT-5 function calling
export async function parseMenuToStructured(
  rawMenuText: string,
  menuType: 'cocktail' | 'wine' | 'food' | 'combined'
): Promise<StructuredMenuItem[]> {
  if (!rawMenuText || rawMenuText.trim().length < 10) {
    console.log('[MenuIntel] Raw text too short, returning empty items');
    return [];
  }

  const openai = getOpenAIClient();
  
  const systemPrompt = `You are a menu parser that extracts structured data from restaurant/bar menus.
Your task is to identify and categorize every single item on the menu.

RULES:
- Extract EVERY item, don't skip any
- Parse prices as numbers (12.00, not "$12")
- CRITICAL WINE PRICING: Menus show glass/bottle prices in various formats:
  * "$16 / $60" or "16|60" or "16/60" means glass=$16, bottle=$60
  * "$13  $50" or "$13 $50" (two prices side-by-side) means glass=$13, bottle=$50
  * "Glass 16 Bottle 60" means glass=$16, bottle=$60
  * Stacked format (prices on separate lines like "$10" then "$40") - smaller price is GLASS, larger is BOTTLE
  * Single price like "$220" with no glass option = bottle-only (set price=null, bottlePrice=220)
  * CONTEXT MATTERS: If wine is in a "BY THE GLASS" or "WINES BY THE GLASS" section, single prices ARE glass prices (set price=16, bottlePrice=null)
  * If wine is in main sections (CHAMPAGNE, WHITE WINE, RED WINE, BY THE BOTTLE, etc) without dual pricing, single prices are BOTTLE prices (set price=null, bottlePrice=100)
  * IGNORE BIN NUMBERS: Numbers like "50", "58", "63" before wine names are BIN/SKU numbers, NOT prices. Prices always have $ or are clearly positioned as prices.
  For wines with dual pricing, set "price" to the BY-THE-GLASS price and "bottlePrice" to the BOTTLE price
  RULE: When two prices exist, the SMALLER one is always the glass price, the LARGER is always the bottle price
- For cocktails, identify ALL spirit ingredients by their specific brand names if mentioned
- Categorize accurately: cocktails include mixed drinks, wines include by-the-glass and bottles
- If an item's category is unclear, use "other"
- Confidence in extraction should be high - only include items you're confident about
- Don't fabricate items that aren't in the text

CATEGORY DEFINITIONS:
- cocktail: Mixed drinks, martinis, margaritas, mojitos, old fashioneds, etc.
- wine: All wines including by-glass, bottles, champagne, sparkling
- beer: All beers, ales, lagers, ciders, seltzers
- spirits: Neat pours, shots, spirit-forward drinks without mixers
- rtd: Ready-to-drink canned cocktails
- non-alcoholic: Mocktails, sodas, juices, coffee, tea
- food: Appetizers, entrees, desserts, sides
- other: Items that don't fit other categories`;

  const userPrompt = `Extract all menu items from this ${menuType} menu text:

${rawMenuText.slice(0, 25000)}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2-pro",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      tools: [{
        type: "function",
        function: menuExtractionFunction
      }],
      tool_choice: { type: "function", function: { name: "extract_menu_items" } }
    });

    const toolCall = response.choices[0]?.message?.tool_calls?.[0] as any;
    if (!toolCall || !toolCall.function || toolCall.function.name !== "extract_menu_items") {
      console.error('[MenuIntel] No function call in response');
      return [];
    }

    const parsed = JSON.parse(toolCall.function.arguments);
    const items = parsed.items || [];

    // Transform to StructuredMenuItem with IDs and confidence
    const structuredItems: StructuredMenuItem[] = items.map((item: any, index: number) => ({
      id: `item-${Date.now()}-${index}`,
      name: item.name || 'Unknown Item',
      description: item.description || null,
      price: typeof item.price === 'number' ? item.price : null,
      priceFormatted: typeof item.price === 'number' ? `$${item.price.toFixed(2)}` : null,
      category: item.category || 'other',
      subcategory: item.subcategory || null,
      spiritIngredients: Array.isArray(item.spiritIngredients) ? item.spiritIngredients : [],
      allIngredients: Array.isArray(item.allIngredients) ? item.allIngredients : [],
      confidence: 0.9 // High confidence from function calling
    }));

    console.log(`[MenuIntel] Extracted ${structuredItems.length} items from ${menuType} menu`);
    return structuredItems;

  } catch (error: any) {
    console.error('[MenuIntel] Parse error:', error.message);
    return [];
  }
}

// Match extracted spirit ingredients against approved SKU catalog
export function matchSpiritsToSkuCatalog(
  items: StructuredMenuItem[],
  approvedBrands: ApprovedBrand[]
): SkuMatch[] {
  const matches: SkuMatch[] = [];
  const processedIngredients = new Set<string>();

  // Build a lookup map for faster matching
  const brandMap = new Map<string, ApprovedBrand>();
  for (const brand of approvedBrands) {
    // Add main name
    brandMap.set(brand.name.toLowerCase(), brand);
    // Add aliases
    if (brand.aliases) {
      for (const alias of brand.aliases) {
        brandMap.set(alias.toLowerCase(), brand);
      }
    }
  }

  // Extract all unique spirit ingredients across all items
  for (const item of items) {
    for (const ingredient of item.spiritIngredients) {
      const normalized = ingredient.toLowerCase().trim();
      if (processedIngredients.has(normalized)) continue;
      processedIngredients.add(normalized);

      // Try exact match first
      let matchedBrand = brandMap.get(normalized);
      let matchType: 'exact' | 'fuzzy' | 'no_match' = 'no_match';
      let confidence = 0;

      if (matchedBrand) {
        matchType = 'exact';
        confidence = 1.0;
      } else {
        // Try fuzzy matching - check if ingredient contains brand name or vice versa
        const brandEntries = Array.from(brandMap.entries());
        for (const [brandKey, brand] of brandEntries) {
          if (normalized.includes(brandKey) || brandKey.includes(normalized)) {
            matchedBrand = brand;
            matchType = 'fuzzy';
            confidence = 0.75;
            break;
          }
        }

        // Partial word matching for common patterns
        if (!matchedBrand) {
          const ingredientWords = normalized.split(/\s+/);
          for (const word of ingredientWords) {
            if (word.length < 3) continue;
            const found = brandMap.get(word);
            if (found) {
              matchedBrand = found;
              matchType = 'fuzzy';
              confidence = 0.6;
              break;
            }
          }
        }
      }

      matches.push({
        ingredientName: ingredient,
        matchedSku: matchedBrand?.name || null,
        matchedBrandId: matchedBrand?.id || null,
        matchedBrandName: matchedBrand?.name || null,
        matchType,
        confidence,
        costPerOz: matchedBrand?.costPerOz || null
      });
    }
  }

  const matchedCount = matches.filter(m => m.matchType !== 'no_match').length;
  console.log(`[MenuIntel] SKU matching: ${matchedCount}/${matches.length} ingredients matched`);

  return matches;
}

// Standard pour sizes for cost calculations
const STANDARD_POURS: Record<string, number> = {
  'base_spirit': 1.5, // oz
  'modifier': 0.75,
  'liqueur': 0.5,
  'bitters': 0.05,
  'vermouth': 1.0,
  'wine': 5.0,
  'beer': 12.0,
  'champagne': 4.0
};

// Default costs when no SKU match (industry averages)
const DEFAULT_COSTS: Record<string, number> = {
  'vodka': 0.50,
  'gin': 0.55,
  'rum': 0.45,
  'tequila': 0.60,
  'whiskey': 0.70,
  'bourbon': 0.65,
  'scotch': 0.85,
  'liqueur': 0.40,
  'vermouth': 0.25,
  'juice': 0.10,
  'syrup': 0.08,
  'soda': 0.05,
  'garnish': 0.15,
  'default': 0.30
};

// Calculate pour costs for cocktails
export function calculatePourCosts(
  items: StructuredMenuItem[],
  skuMatches: SkuMatch[]
): PourCostResult[] {
  const results: PourCostResult[] = [];
  const skuMatchMap = new Map(skuMatches.map(m => [m.ingredientName.toLowerCase(), m]));

  // Only calculate for cocktails with prices
  const cocktails = items.filter(i => 
    i.category === 'cocktail' && 
    i.price && 
    i.price > 0 &&
    i.allIngredients.length > 0
  );

  for (const cocktail of cocktails) {
    const ingredientCosts: PourCostResult['ingredientCosts'] = [];
    let totalIngredientCost = 0;

    for (const ingredient of cocktail.allIngredients) {
      const normalized = ingredient.toLowerCase();
      const match = skuMatchMap.get(normalized);
      
      // Determine pour size based on ingredient type
      let ozUsed = STANDARD_POURS.modifier;
      if (cocktail.spiritIngredients.some(s => s.toLowerCase() === normalized)) {
        ozUsed = cocktail.spiritIngredients.indexOf(ingredient) === 0 
          ? STANDARD_POURS.base_spirit 
          : STANDARD_POURS.modifier;
      }

      // Determine cost per oz
      let costPerOz = match?.costPerOz || DEFAULT_COSTS.default;
      for (const [key, cost] of Object.entries(DEFAULT_COSTS)) {
        if (normalized.includes(key)) {
          costPerOz = match?.costPerOz || cost;
          break;
        }
      }

      const totalCost = ozUsed * costPerOz;
      totalIngredientCost += totalCost;

      ingredientCosts.push({
        ingredient,
        sku: match?.matchedSku || null,
        ozUsed,
        costPerOz,
        totalCost
      });
    }

    const menuPrice = cocktail.price!;
    const pourCostPercent = (totalIngredientCost / menuPrice) * 100;
    const profitMargin = menuPrice - totalIngredientCost;

    // Tag profitability
    let profitabilityTag: PourCostResult['profitabilityTag'] = 'unknown';
    if (pourCostPercent < 18) {
      profitabilityTag = 'very-profitable';
    } else if (pourCostPercent <= 22) {
      profitabilityTag = 'on-target';
    } else if (pourCostPercent > 22) {
      profitabilityTag = 'high-cost';
    }

    results.push({
      cocktailName: cocktail.name,
      menuPrice,
      ingredientCosts,
      totalIngredientCost,
      pourCostPercent,
      profitMargin,
      profitabilityTag
    });
  }

  console.log(`[MenuIntel] Calculated pour costs for ${results.length} cocktails`);
  return results;
}

// Build complete structured menu from raw text
export async function buildStructuredMenu(
  visitId: string,
  accountId: string,
  rawMenuText: string,
  approvedBrands: ApprovedBrand[]
): Promise<StructuredMenu> {
  const extractedAt = new Date();
  
  // Parse the raw text into structured items
  const items = await parseMenuToStructured(rawMenuText, 'combined');
  
  // Categorize items
  const itemsByCategory = {
    cocktails: items.filter(i => i.category === 'cocktail'),
    wines: items.filter(i => i.category === 'wine'),
    beers: items.filter(i => i.category === 'beer'),
    spirits: items.filter(i => i.category === 'spirits'),
    rtd: items.filter(i => i.category === 'rtd'),
    nonAlcoholic: items.filter(i => i.category === 'non-alcoholic'),
    food: items.filter(i => i.category === 'food'),
    other: items.filter(i => i.category === 'other')
  };

  // Match spirits to SKU catalog
  const skuMatches = matchSpiritsToSkuCatalog(items, approvedBrands);
  
  // Calculate pour costs
  const pourCostAnalysis = calculatePourCosts(items, skuMatches);

  // Calculate stats
  const itemsWithPrices = items.filter(i => i.price !== null);
  const cocktailPrices = itemsByCategory.cocktails.filter(i => i.price).map(i => i.price!);
  const winePrices = itemsByCategory.wines.filter(i => i.price).map(i => i.price!);
  const beerPrices = itemsByCategory.beers.filter(i => i.price).map(i => i.price!);
  
  const allSpirits = new Set<string>();
  items.forEach(i => i.spiritIngredients.forEach(s => allSpirits.add(s.toLowerCase())));

  const matchedSkus = skuMatches.filter(m => m.matchType !== 'no_match');
  const avgConfidence = matchedSkus.length > 0
    ? matchedSkus.reduce((sum, m) => sum + m.confidence, 0) / matchedSkus.length
    : 0;

  const stats = {
    totalItems: items.length,
    itemsWithPrices: itemsWithPrices.length,
    avgCocktailPrice: cocktailPrices.length > 0 
      ? cocktailPrices.reduce((a, b) => a + b, 0) / cocktailPrices.length 
      : null,
    avgWinePrice: winePrices.length > 0 
      ? winePrices.reduce((a, b) => a + b, 0) / winePrices.length 
      : null,
    avgBeerPrice: beerPrices.length > 0 
      ? beerPrices.reduce((a, b) => a + b, 0) / beerPrices.length 
      : null,
    uniqueSpiritsDetected: allSpirits.size,
    matchedToSkuCatalog: matchedSkus.length,
    matchConfidenceAvg: Math.round(avgConfidence * 100) / 100
  };

  console.log(`[MenuIntel] Built structured menu: ${items.length} items, ${matchedSkus.length} SKU matches`);

  return {
    visitId,
    accountId,
    extractedAt,
    rawTextLength: rawMenuText.length,
    items,
    itemsByCategory,
    skuMatches,
    pourCostAnalysis,
    stats
  };
}

// Normalize item name for consistent comparison across parses
function normalizeItemName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/[''`]/g, "'") // Normalize quotes
    .replace(/[""]/g, '"')
    .replace(/\s+/g, ' ') // Collapse whitespace
    .replace(/[^\w\s'"-]/g, ''); // Remove special chars except common ones
}

// Compare two structured menus and generate diff
export function generateMenuDiff(
  current: StructuredMenu,
  previous: StructuredMenu
): MenuDiff {
  const changes: MenuItemChange[] = [];
  
  // Build lookup maps with normalized names
  const currentItems = new Map(current.items.map(i => [normalizeItemName(i.name), i]));
  const previousItems = new Map(previous.items.map(i => [normalizeItemName(i.name), i]));
  
  // Find added items
  const currentEntries = Array.from(currentItems.entries());
  for (const [name, item] of currentEntries) {
    if (!previousItems.has(name)) {
      changes.push({
        itemName: item.name,
        changeType: 'added',
        previousValue: null,
        newValue: item.priceFormatted || 'No price',
        priceDelta: null,
        significance: item.category === 'cocktail' ? 'high' : 'medium'
      });
    }
  }

  // Find removed items
  const previousEntries = Array.from(previousItems.entries());
  for (const [name, item] of previousEntries) {
    if (!currentItems.has(name)) {
      changes.push({
        itemName: item.name,
        changeType: 'removed',
        previousValue: item.priceFormatted || 'No price',
        newValue: null,
        priceDelta: null,
        significance: item.category === 'cocktail' ? 'high' : 'medium'
      });
    }
  }

  // Find price changes
  for (const [name, currentItem] of currentEntries) {
    const previousItem = previousItems.get(name);
    if (previousItem && currentItem.price !== null && previousItem.price !== null) {
      if (currentItem.price !== previousItem.price) {
        const delta = currentItem.price - previousItem.price;
        changes.push({
          itemName: currentItem.name,
          changeType: 'price_change',
          previousValue: previousItem.price,
          newValue: currentItem.price,
          priceDelta: delta,
          significance: Math.abs(delta) >= 2 ? 'high' : 'low'
        });
      }
    }
  }

  // Calculate summary stats
  const priceChanges = changes.filter(c => c.changeType === 'price_change');
  const priceIncreases = priceChanges.filter(c => (c.priceDelta || 0) > 0).length;
  const priceDecreases = priceChanges.filter(c => (c.priceDelta || 0) < 0).length;
  
  const avgPriceChange = priceChanges.length > 0
    ? priceChanges.reduce((sum, c) => sum + (c.priceDelta || 0), 0) / priceChanges.length
    : null;

  // Track spirit changes
  const currentSpirits = new Set<string>();
  const previousSpirits = new Set<string>();
  current.items.forEach(i => i.spiritIngredients.forEach(s => currentSpirits.add(s.toLowerCase())));
  previous.items.forEach(i => i.spiritIngredients.forEach(s => previousSpirits.add(s.toLowerCase())));

  const newSpiritsDetected = Array.from(currentSpirits).filter(s => !previousSpirits.has(s));
  const removedSpirits = Array.from(previousSpirits).filter(s => !currentSpirits.has(s));

  return {
    accountId: current.accountId,
    currentVisitId: current.visitId,
    previousVisitId: previous.visitId,
    previousVisitDate: previous.extractedAt,
    changes,
    summary: {
      itemsAdded: changes.filter(c => c.changeType === 'added').length,
      itemsRemoved: changes.filter(c => c.changeType === 'removed').length,
      priceIncreases,
      priceDecreases,
      avgPriceChange,
      newSpiritsDetected,
      removedSpirits
    },
    aiInsight: null // Will be populated by AI analysis
  };
}
