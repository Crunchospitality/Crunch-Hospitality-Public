/**
 * Seasonality Intelligence Module
 * 
 * Provides AI with awareness of:
 * - Current time of year and seasonal context
 * - Regional tourism and buying patterns
 * - Buyer receptiveness cycles
 * - Category-specific seasonality
 * - Strategic recommendations based on timing
 */

// Region definitions
export type Region = 
  | 'northeast'
  | 'midwest'
  | 'west_coast'
  | 'southeast'
  | 'southwest'
  | 'mountain'
  | 'tourist_market'
  | 'costa_rica';

// State to region mapping (all 50 US states)
export const stateToRegion: Record<string, Region> = {
  // Northeast
  'CT': 'northeast',
  'DE': 'northeast',
  'MA': 'northeast',
  'MD': 'northeast',
  'ME': 'northeast',
  'NH': 'northeast',
  'NJ': 'northeast',
  'NY': 'northeast',
  'PA': 'northeast',
  'RI': 'northeast',
  'VT': 'northeast',
  'DC': 'northeast',
  
  // Midwest
  'IA': 'midwest',
  'IL': 'midwest',
  'IN': 'midwest',
  'KS': 'midwest',
  'MI': 'midwest',
  'MN': 'midwest',
  'MO': 'midwest',
  'ND': 'midwest',
  'NE': 'midwest',
  'OH': 'midwest',
  'SD': 'midwest',
  'WI': 'midwest',
  
  // West Coast
  'CA': 'west_coast',
  'OR': 'west_coast',
  'WA': 'west_coast',
  'HI': 'tourist_market', // Hawaii is tourist-driven
  'AK': 'west_coast',
  
  // Southeast
  'AL': 'southeast',
  'AR': 'southeast',
  'FL': 'southeast', // Also tourist market - handled specially
  'GA': 'southeast',
  'KY': 'southeast',
  'LA': 'tourist_market', // New Orleans
  'MS': 'southeast',
  'NC': 'southeast',
  'SC': 'southeast',
  'TN': 'tourist_market', // Nashville
  'VA': 'southeast',
  'WV': 'southeast',
  
  // Southwest
  'AZ': 'southwest',
  'NM': 'southwest',
  'NV': 'tourist_market', // Las Vegas
  'OK': 'southwest',
  'TX': 'southwest',
  
  // Mountain
  'CO': 'mountain',
  'ID': 'mountain',
  'MT': 'mountain',
  'UT': 'mountain',
  'WY': 'mountain',
};

// Tourist market cities (override state region)
export const touristMarketCities: string[] = [
  'miami', 'las vegas', 'new orleans', 'nashville', 'austin',
  'orlando', 'key west', 'scottsdale', 'san diego', 'honolulu',
  'chicago', 'new york', 'los angeles', 'san francisco'
];

// Control states (less flexibility, longer lead times)
export const controlStates: string[] = [
  'PA', 'NH', 'VT', 'MI', 'UT', 'NC', 'VA', 'OH', 'ID', 'MT',
  'WY', 'OR', 'WA', 'IA', 'ME', 'WV', 'AL', 'MS'
];

// Monthly buyer behavior patterns
interface MonthlyPattern {
  name: string;
  buyerMood: string;
  receptiveness: 'high' | 'medium' | 'low';
  focus: string[];
  bestCategories: string[];
  avoid: string[];
  strategicGuidance: string;
}

export const monthlyPatterns: Record<number, MonthlyPattern> = {
  1: { // January
    name: 'January',
    buyerMood: 'Cost-conscious, post-holiday reset',
    receptiveness: 'low',
    focus: ['Cost control', 'Simplification', 'Eliminating slow-moving SKUs'],
    bestCategories: ['Low-ABV', 'Wellness beverages', 'Botanical spirits', 'Cost-efficient upgrades'],
    avoid: ['Premium new placements', 'Complex cocktail programs', 'High-cost SKUs'],
    strategicGuidance: 'Focus on cost savings and operational efficiency. Buyers are less receptive to new placements unless it lowers cost, improves speed, or refreshes their menu cheaply.'
  },
  2: { // February
    name: 'February',
    buyerMood: 'Transitioning to spring planning',
    receptiveness: 'medium',
    focus: ['Valentine\'s Day specials', 'Spring menu development starting'],
    bestCategories: ['Sparkling wine', 'Rosé', 'Gin', 'Botanical liqueurs'],
    avoid: ['Heavy brown spirits push'],
    strategicGuidance: 'Mid-February marks the start of spring menu development. Buyers become more open to seasonal cocktails and lighter spirits.'
  },
  3: { // March
    name: 'March',
    buyerMood: 'Spring menu development - HIGH receptiveness',
    receptiveness: 'high',
    focus: ['Spring cocktails', 'Menu refresh', 'Floral and citrus-driven spirits'],
    bestCategories: ['Gin', 'Botanical liqueurs', 'Spritz components', 'Tequila', 'Light wines'],
    avoid: ['Heavy whiskey push'],
    strategicGuidance: 'Prime buying window. Culinary programs actively planning spring menus. Buyers are highly open to seasonal cocktails, floral/citrus spirits, and gin.'
  },
  4: { // April
    name: 'April',
    buyerMood: 'Spring menus launching - receptive to refinements',
    receptiveness: 'high',
    focus: ['Patio season prep', 'Lighter wines', 'Cocktail refinements'],
    bestCategories: ['Gin', 'Rosé', 'Spritz', 'Agave', 'Botanical liqueurs'],
    avoid: ['Major menu overhauls (too late)'],
    strategicGuidance: 'Continue spring momentum. Wine programs rotating to lighter selections. Good time for BTG wine placements and spritz-style cocktails.'
  },
  5: { // May
    name: 'May',
    buyerMood: 'Transitioning to peak season',
    receptiveness: 'medium',
    focus: ['Patio cocktails', 'High-volume prep', 'Speed optimization'],
    bestCategories: ['Agave', 'Gin', 'Rum', 'Rosé', 'Spritz'],
    avoid: ['Complex new programs'],
    strategicGuidance: 'Tourism increasing, patios opening. Focus on high-volume drinkability and fast service cocktails. Buyers want stable supply and seasonal SKUs.'
  },
  6: { // June
    name: 'June',
    buyerMood: 'Peak season operations - focused on execution',
    receptiveness: 'low',
    focus: ['Speed', 'Consistency', 'High-margin simple cocktails'],
    bestCategories: ['Tequila', 'Vodka', 'Rum', 'Spritz', 'Frozen drinks'],
    avoid: ['New complex programs', 'Major menu changes'],
    strategicGuidance: 'Peak service month. Buyers focused on execution, not experimentation. Only pitch products that solve speed or margin issues. Emphasize supply reliability.'
  },
  7: { // July
    name: 'July',
    buyerMood: 'Peak season - maximum volume focus',
    receptiveness: 'low',
    focus: ['Volume', 'Speed', 'Tropical/refreshing drinks'],
    bestCategories: ['Agave', 'Gin', 'Rum', 'Rosé', 'Spritz', 'Frozen'],
    avoid: ['New product education', 'Complicated pitches'],
    strategicGuidance: 'Highest volume month. Buyers are not receptive to change during rush. Only present solutions to immediate operational problems.'
  },
  8: { // August
    name: 'August',
    buyerMood: 'Peak winding down, fall planning begins',
    receptiveness: 'medium',
    focus: ['Fall menu planning starting', 'Transitional cocktails'],
    bestCategories: ['Agave', 'Rum', 'Beginning whiskey conversations'],
    avoid: ['Major summer pushes (too late)'],
    strategicGuidance: 'Late summer - volume still high but buyers starting to think about fall menus. Plant seeds for September-October placements.'
  },
  9: { // September
    name: 'September',
    buyerMood: 'Fall menu overhauls - PRIME BUYING WINDOW',
    receptiveness: 'high',
    focus: ['Fall cocktail menus', 'Whiskey', 'Amaro', 'Brown spirits', 'BTG wines'],
    bestCategories: ['Whiskey', 'Bourbon', 'Amaro', 'Mezcal', 'Brown spirits', 'Full-bodied wines'],
    avoid: ['Summer-only products'],
    strategicGuidance: 'Second-most receptive buying window of the year. Cocktail lists refresh more now than any other period. Buyers actively seeking whiskey, amaro, and warming flavors.'
  },
  10: { // October
    name: 'October',
    buyerMood: 'Fall menus active, holiday planning',
    receptiveness: 'high',
    focus: ['Menu creativity', 'Chef-driven cocktails', 'Comfort flavors', 'Holiday prep'],
    bestCategories: ['Whiskey', 'Mezcal', 'Amaro', 'Cognac', 'Full-bodied wines'],
    avoid: ['Light summer spirits'],
    strategicGuidance: 'Strong buying period. Buyers receptive to premium placements and holiday planning. Emphasize whiskey, mezcal, and amaro for warming cocktails.'
  },
  11: { // November
    name: 'November',
    buyerMood: 'Holiday specials finalization',
    receptiveness: 'medium',
    focus: ['Holiday cocktail specials', 'Premium gifting SKUs', 'Upsell opportunities'],
    bestCategories: ['Premium tequila', 'Whiskey', 'Cognac', 'Champagne', 'Premium wines'],
    avoid: ['Major structural menu changes'],
    strategicGuidance: 'Early November is the last window for holiday placements. Buyers finalizing holiday specials and premium upsell opportunities. Focus on giftable luxury SKUs.'
  },
  12: { // December
    name: 'December',
    buyerMood: 'Holiday execution - too busy for major changes',
    receptiveness: 'low',
    focus: ['Luxury spirits', 'Upselling', 'Seasonal cocktails', 'High revenue optimization'],
    bestCategories: ['Champagne', 'Premium whiskey', 'Cognac', 'Premium tequila'],
    avoid: ['New product pitches', 'Menu restructuring'],
    strategicGuidance: 'High guest volume and celebratory spending. Buyers focused on execution, not change. Open to premium add-ons but NOT structural menu changes. Plant seeds for January conversations about spring.'
  }
};

// Regional patterns
interface RegionalPattern {
  name: string;
  description: string;
  peakSeasons: string;
  lowSeasons: string;
  buyingCycles: string;
  strongCategories: string[];
  characteristics: string[];
  preBuyingWindow: string;
}

export const regionalPatterns: Record<Region, RegionalPattern> = {
  northeast: {
    name: 'Northeast',
    description: 'NY, MA, CT, NJ, PA, DC and surrounding states',
    peakSeasons: 'Summer (Jun-Aug), Fall foliage (Sep-Nov)',
    lowSeasons: 'January-February',
    buyingCycles: 'Spring and Fall are main buying cycles',
    strongCategories: ['Whiskey (winter)', 'Gin (summer)', 'Amaro', 'Craft spirits'],
    characteristics: [
      'Strong winter whiskey season',
      'Summer slows unless tourist-heavy (Cape Cod, Hamptons)',
      'Aggressive fall cocktail overhauls common',
      'Sophisticated cocktail culture'
    ],
    preBuyingWindow: 'April-May for summer, August-September for fall'
  },
  midwest: {
    name: 'Midwest',
    description: 'IL, MI, MN, OH, WI and surrounding states',
    peakSeasons: 'Summer (Jun-Aug)',
    lowSeasons: 'November-March (long winter)',
    buyingCycles: 'Spring & Fall only - extreme season swings',
    strongCategories: ['Whiskey', 'Amaro', 'Brown spirits (winter)', 'Gin', 'Vodka', 'Tequila (summer)'],
    characteristics: [
      'Extreme season swings',
      'Long winter = whiskey, amaro, brown spirits',
      'Short intense summer = gin, spritz, vodka, tequila',
      'Menu changes mostly Spring & Fall'
    ],
    preBuyingWindow: 'March-April for summer, September-October for winter'
  },
  west_coast: {
    name: 'West Coast',
    description: 'CA, OR, WA',
    peakSeasons: 'Year-round with summer emphasis',
    lowSeasons: 'Minimal - stable year-round',
    buyingCycles: 'Buyers receptive to innovation anytime',
    strongCategories: ['Rosé', 'Spritz', 'Gin', 'Agave (year-round)', 'Natural wines'],
    characteristics: [
      'More stable year-round',
      'Buyers receptive to innovation anytime',
      'Strong rosé/spritz culture in California',
      'Long gin season',
      'Consistent agave sales year-round'
    ],
    preBuyingWindow: 'Anytime - more flexible than other regions'
  },
  southeast: {
    name: 'Southeast',
    description: 'FL, GA, NC, SC, AL, MS and surrounding states',
    peakSeasons: 'November-April (Florida winter), Summer (coastal)',
    lowSeasons: 'May-October for Florida (summer heat), Hurricane season',
    buyingCycles: 'Pre-season buying (Sept-Nov for winter)',
    strongCategories: ['Rum', 'Tequila', 'Tropical cocktails', 'Bourbon', 'Premium spirits'],
    characteristics: [
      'Florida: High season November-April',
      'Buyers receptive BEFORE season (Sept-Nov)',
      'Summers slow, but tropical cocktails still sell',
      'Georgia & Carolinas mirror tourism seasons',
      'Hurricane season (Jun-Nov) impacts planning'
    ],
    preBuyingWindow: 'September-November for winter high season'
  },
  southwest: {
    name: 'Southwest',
    description: 'TX, AZ, NM, OK',
    peakSeasons: 'Fall-Spring (AZ), Year-round (TX)',
    lowSeasons: 'Summer in Arizona (extreme heat)',
    buyingCycles: 'Spring and Fall primary windows',
    strongCategories: ['Tequila', 'Mezcal', 'Whiskey', 'Agave spirits'],
    characteristics: [
      'Tequila and whiskey powerhouses year-round',
      'Arizona peaks in Fall-Spring; summer slows due to heat',
      'Texas is year-round with strong Tex-Mex influence',
      'Strong agave category across entire region'
    ],
    preBuyingWindow: 'August-September for fall, February-March for spring'
  },
  mountain: {
    name: 'Mountain',
    description: 'CO, UT, ID, MT, WY',
    peakSeasons: 'Ski season (Dec-Mar), Summer (Jun-Aug)',
    lowSeasons: 'April-May (mud season), October-November',
    buyingCycles: 'Dual peak - pre-ski season and pre-summer',
    strongCategories: ['Whiskey', 'Amaro', 'Après-ski cocktails (winter)', 'Agave', 'Spritz (summer)'],
    characteristics: [
      'Ski seasons (Dec-March) = whiskey, amaro, après-ski drinks',
      'Summers = patio cocktails, agave, spritz',
      'Dual buying cycles for two distinct seasons',
      'Resort-driven timing'
    ],
    preBuyingWindow: 'October-November for ski season, April-May for summer'
  },
  tourist_market: {
    name: 'Tourist & Resort Markets',
    description: 'Miami, Las Vegas, New Orleans, Nashville, Austin, Orlando, Hawaii',
    peakSeasons: 'Event-driven, varies by market',
    lowSeasons: 'Market-dependent',
    buyingCycles: 'More frequent menu changes, event-centered',
    strongCategories: ['Premium spirits', 'High-margin cocktails', 'Speed-friendly products', 'Upsell opportunities'],
    characteristics: [
      'Tourism-driven buying is event-centered, not purely seasonal',
      'Music festivals, sports seasons, conventions, holidays, Spring Break',
      'Buyers change menus more often',
      'Higher preference for speed-friendly products',
      'Strong upsell culture'
    ],
    preBuyingWindow: 'Varies by event calendar - typically 4-8 weeks before major events'
  },
  costa_rica: {
    name: 'Costa Rica',
    description: 'Costa Rica market',
    peakSeasons: 'High/Dry season December-April',
    lowSeasons: 'Green/Rainy season May-November',
    buyingCycles: 'Pre-high-season (Sept-Nov), Mid-green-season experimentation',
    strongCategories: ['Rum', 'Tropical spirits', 'Agave', 'Local craft', 'Premium imports'],
    characteristics: [
      'High season Dec-April (dry season)',
      'Green season May-Nov - lower tourism but experimentation window',
      'Caribbean coast follows opposite pattern',
      'Eco-tourism and adventure tourism influence',
      'Mix of local and international clientele'
    ],
    preBuyingWindow: 'September-November for high season'
  }
};

// Category seasonality
interface CategorySeasonality {
  peakMonths: number[];
  description: string;
  notes: string;
}

export const categorySeasonality: Record<string, CategorySeasonality> = {
  'agave': {
    peakMonths: [3, 4, 5, 6, 7, 8, 11, 12],
    description: 'Peak March-August, strong again November-December (premium gifting)',
    notes: 'Weakest in January. Mezcal stronger in fall.'
  },
  'gin': {
    peakMonths: [3, 4, 5, 6, 7, 8, 9],
    description: 'Peak March-September',
    notes: 'Sells heavily in warm climates year-round. Perfect for spring menu refreshes.'
  },
  'vodka': {
    peakMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    description: 'Stable year-round',
    notes: 'Peaks with tourism and nightlife. Always relevant.'
  },
  'whiskey': {
    peakMonths: [9, 10, 11, 12, 1, 2],
    description: 'Peak September-February',
    notes: 'Strong during cooler months and holiday season. Buyers look for allocated SKUs in Fall.'
  },
  'bourbon': {
    peakMonths: [9, 10, 11, 12, 1, 2],
    description: 'Peak September-February',
    notes: 'Strong during cooler months and holiday season.'
  },
  'amaro': {
    peakMonths: [9, 10, 11, 12, 1, 2],
    description: 'Very strong in Fall-Winter cocktails',
    notes: 'Also strong in high-end culinary venues year-round.'
  },
  'rum': {
    peakMonths: [4, 5, 6, 7, 8, 9, 10],
    description: 'Peak April-October',
    notes: 'Tropical, tiki, resort markets. Year-round in Caribbean-influenced venues.'
  },
  'cognac': {
    peakMonths: [10, 11, 12, 1, 2],
    description: 'Peak October-February',
    notes: 'Holiday gifting and warming cocktails. Strong in upscale venues.'
  },
  'wine_white': {
    peakMonths: [3, 4, 5, 6, 7, 8],
    description: 'Peak Spring-Summer',
    notes: 'BTG whites peak in warm months.'
  },
  'wine_rose': {
    peakMonths: [3, 4, 5, 6, 7, 8, 9],
    description: 'Peak Spring-Summer',
    notes: 'Rosé season aligns with patio dining.'
  },
  'wine_red': {
    peakMonths: [9, 10, 11, 12, 1, 2],
    description: 'Peak Fall-Winter',
    notes: 'Full-bodied reds for cooler months.'
  },
  'sparkling': {
    peakMonths: [2, 5, 6, 11, 12],
    description: 'Valentine\'s, Summer celebrations, Holidays',
    notes: 'Event-driven peaks throughout year.'
  }
};

// Main function to get seasonal context
export interface SeasonalContext {
  currentDate: string;
  currentMonth: number;
  currentMonthName: string;
  season: string;
  region: Region;
  regionName: string;
  
  // Buyer behavior
  buyerReceptiveness: 'high' | 'medium' | 'low';
  buyerMood: string;
  buyerFocus: string[];
  
  // Category guidance
  bestCategoriesToPitch: string[];
  categoriesToAvoid: string[];
  
  // Strategic context
  strategicGuidance: string;
  regionalCharacteristics: string[];
  preBuyingWindow: string;
  
  // State-specific
  isControlState: boolean;
  isTouristMarket: boolean;
  
  // Full context for AI
  fullContext: string;
}

function getSeason(month: number): string {
  if (month >= 3 && month <= 5) return 'Spring';
  if (month >= 6 && month <= 8) return 'Summer';
  if (month >= 9 && month <= 11) return 'Fall';
  return 'Winter';
}

function detectTouristMarket(city?: string): boolean {
  if (!city) return false;
  const normalized = city.toLowerCase().trim();
  return touristMarketCities.some(tc => normalized.includes(tc));
}

export function getSeasonalContext(
  stateCode?: string | null,
  city?: string | null,
  country?: string | null
): SeasonalContext | null {
  const now = new Date();
  const month = now.getMonth() + 1; // 1-12
  const monthPattern = monthlyPatterns[month];
  
  // Normalize inputs
  const normalizedState = stateCode?.toUpperCase()?.trim() || '';
  const normalizedCity = city?.trim() || '';
  const normalizedCountry = country?.trim() || '';
  
  // Determine region - with graceful fallback
  let region: Region;
  if (normalizedCountry.toLowerCase() === 'costa rica' || normalizedCountry.toLowerCase() === 'cr') {
    region = 'costa_rica';
  } else if (detectTouristMarket(normalizedCity || undefined)) {
    region = 'tourist_market';
  } else if (normalizedState && stateToRegion[normalizedState]) {
    region = stateToRegion[normalizedState];
  } else {
    // Unknown state, non-US country, or missing location data - return null to skip seasonal context
    // This prevents incorrect guidance for international accounts or malformed addresses
    console.log(`[SEASONAL] Skipping seasonal context: state=${normalizedState || 'empty'}, country=${normalizedCountry || 'empty'}`);
    return null;
  }
  
  const regionalPattern = regionalPatterns[region];
  const isControlState = normalizedState ? controlStates.includes(normalizedState) : false;
  const isTouristMarket = region === 'tourist_market' || detectTouristMarket(normalizedCity || undefined);
  
  // Build full context for AI
  const fullContext = `
SEASONAL INTELLIGENCE CONTEXT
=============================
Current Date: ${now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
Season: ${getSeason(month)}
Location: ${normalizedCity || 'Unknown City'}${normalizedState ? `, ${normalizedState}` : ''}${normalizedCountry ? `, ${normalizedCountry}` : ''}

MONTHLY BUYER BEHAVIOR (${monthPattern.name}):
- Mood: ${monthPattern.buyerMood}
- Receptiveness Level: ${monthPattern.receptiveness.toUpperCase()}
- Current Focus: ${monthPattern.focus.join(', ')}
- Strategic Guidance: ${monthPattern.strategicGuidance}

BEST CATEGORIES TO PITCH NOW:
${monthPattern.bestCategories.map(c => `• ${c}`).join('\n')}

CATEGORIES TO AVOID:
${monthPattern.avoid.map(c => `• ${c}`).join('\n')}

REGIONAL CONTEXT (${regionalPattern.name}):
- Peak Seasons: ${regionalPattern.peakSeasons}
- Low Seasons: ${regionalPattern.lowSeasons}
- Buying Cycles: ${regionalPattern.buyingCycles}
- Strong Categories: ${regionalPattern.strongCategories.join(', ')}
- Pre-Buying Window: ${regionalPattern.preBuyingWindow}

Regional Characteristics:
${regionalPattern.characteristics.map(c => `• ${c}`).join('\n')}

${isControlState ? `
CONTROL STATE NOTICE:
This is a control state with less distributor flexibility and longer lead times.
Emphasize planning and menu development over rapid changes.
` : ''}

${isTouristMarket ? `
TOURIST MARKET NOTICE:
This is a high-tourism market with event-driven buying patterns.
Menus change more frequently. Focus on speed-friendly products and premium upsells.
` : ''}

HOW TO USE THIS CONTEXT:
1. Align product recommendations with current seasonal preferences
2. Adjust pitch urgency based on buyer receptiveness level
3. Recommend spirits that match regional climate and demand patterns
4. Propose cocktail styles matching seasonal preferences
5. Emphasize SKUs solving seasonal operational challenges (speed, consistency, supply)
`.trim();

  return {
    currentDate: now.toISOString().split('T')[0],
    currentMonth: month,
    currentMonthName: monthPattern.name,
    season: getSeason(month),
    region,
    regionName: regionalPattern.name,
    buyerReceptiveness: monthPattern.receptiveness,
    buyerMood: monthPattern.buyerMood,
    buyerFocus: monthPattern.focus,
    bestCategoriesToPitch: monthPattern.bestCategories,
    categoriesToAvoid: monthPattern.avoid,
    strategicGuidance: monthPattern.strategicGuidance,
    regionalCharacteristics: regionalPattern.characteristics,
    preBuyingWindow: regionalPattern.preBuyingWindow,
    isControlState,
    isTouristMarket,
    fullContext
  };
}

// Helper to extract state from account address
export function extractStateFromAddress(address: string): string {
  // Try to find 2-letter state code
  const stateMatch = address.match(/\b([A-Z]{2})\b(?:\s+\d{5})?/);
  if (stateMatch) {
    return stateMatch[1];
  }
  
  // Try common state name patterns
  const stateNames: Record<string, string> = {
    'florida': 'FL', 'california': 'CA', 'new york': 'NY', 'texas': 'TX',
    'illinois': 'IL', 'pennsylvania': 'PA', 'ohio': 'OH', 'georgia': 'GA',
    'north carolina': 'NC', 'michigan': 'MI', 'new jersey': 'NJ', 'virginia': 'VA',
    'washington': 'WA', 'arizona': 'AZ', 'massachusetts': 'MA', 'tennessee': 'TN',
    'indiana': 'IN', 'missouri': 'MO', 'maryland': 'MD', 'wisconsin': 'WI',
    'colorado': 'CO', 'minnesota': 'MN', 'south carolina': 'SC', 'alabama': 'AL',
    'louisiana': 'LA', 'kentucky': 'KY', 'oregon': 'OR', 'oklahoma': 'OK',
    'connecticut': 'CT', 'utah': 'UT', 'iowa': 'IA', 'nevada': 'NV',
    'arkansas': 'AR', 'mississippi': 'MS', 'kansas': 'KS', 'new mexico': 'NM',
    'nebraska': 'NE', 'west virginia': 'WV', 'idaho': 'ID', 'hawaii': 'HI',
    'new hampshire': 'NH', 'maine': 'ME', 'montana': 'MT', 'rhode island': 'RI',
    'delaware': 'DE', 'south dakota': 'SD', 'north dakota': 'ND', 'alaska': 'AK',
    'vermont': 'VT', 'wyoming': 'WY'
  };
  
  const lowerAddress = address.toLowerCase();
  for (const [name, code] of Object.entries(stateNames)) {
    if (lowerAddress.includes(name)) {
      return code;
    }
  }
  
  return ''; // Return empty string if state cannot be determined
}

// Extract city from address
export function extractCityFromAddress(address: string): string {
  // Common pattern: City, State ZIP
  const cityMatch = address.match(/([A-Za-z\s]+),\s*[A-Z]{2}/);
  if (cityMatch) {
    return cityMatch[1].trim();
  }
  return '';
}
