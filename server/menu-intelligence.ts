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
              description: "Price as a number (e.g., 14.00). Null if not listed."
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
      model: "gpt-5",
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
