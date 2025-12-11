// Using 'any' types to handle dynamic AI response structures
// The HTML generator gracefully handles missing fields

interface BrandSpotlightItem {
  brandName?: string;
  overview?: string;
  skus?: Array<{
    name?: string;
    size?: string;
    price?: string;
  }>;
  accountFit?: string;
  menuPairings?: string[];
  pitchStrategy?: string;
}

interface ActionReportData {
  metadata?: {
    reportId?: string;
    accountName?: string;
    createdAt?: string;
    meetingDate?: string;
  };
  meetingSummary?: string;
  keyOutcomes?: string[];
  actionItems?: Array<{
    description?: string;
    dueDate?: string;
    priority?: string;
  }>;
  comparedToPlan?: {
    productsPresented?: string[];
    reactionSummary?: string;
    objectionsHandled?: string[];
    unexpectedOpportunities?: string[];
  };
  followUpRecommendations?: Array<{
    action?: string;
    rationale?: string;
    timeline?: string;
  }>;
  relationshipNotes?: string;
  overallMeetingScore?: number;
  nextMeetingFocus?: string[];
}

function escapeHtml(text: string | undefined | null | object): string {
  if (!text) return '';
  // Handle objects by converting to string
  if (typeof text === 'object') {
    try {
      return escapeHtml(JSON.stringify(text));
    } catch {
      return '';
    }
  }
  if (typeof text !== 'string') {
    return escapeHtml(String(text));
  }
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDate(dateString?: string): string {
  if (!dateString) return new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
  try {
    return new Date(dateString).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  } catch {
    return dateString;
  }
}

const baseStyles = `
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #1a1a2e;
      background: #f8f9fa;
      padding: 20px;
    }
    .report-container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    .report-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
    }
    .report-header h1 {
      font-size: 28px;
      margin-bottom: 8px;
    }
    .report-header .subtitle {
      opacity: 0.9;
      font-size: 16px;
    }
    .report-header .date {
      margin-top: 12px;
      font-size: 14px;
      opacity: 0.8;
    }
    .section {
      padding: 24px 30px;
      border-bottom: 1px solid #eee;
    }
    .section:last-child {
      border-bottom: none;
    }
    .section-title {
      font-size: 18px;
      font-weight: 600;
      color: #667eea;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .section-title::before {
      content: '';
      width: 4px;
      height: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 2px;
    }
    .snapshot-box {
      background: #f0f4ff;
      border-left: 4px solid #667eea;
      padding: 16px;
      border-radius: 0 8px 8px 0;
      font-style: italic;
      color: #444;
    }
    .profile-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
    }
    .profile-item {
      background: #fafafa;
      padding: 12px;
      border-radius: 8px;
    }
    .profile-item label {
      font-size: 12px;
      color: #666;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      display: block;
      margin-bottom: 4px;
    }
    .profile-item value {
      font-weight: 500;
      color: #333;
    }
    .product-card {
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 12px;
    }
    .product-card h4 {
      color: #667eea;
      margin-bottom: 8px;
    }
    .product-card .category {
      display: inline-block;
      background: #667eea;
      color: white;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 12px;
      margin-bottom: 8px;
    }
    .product-card p {
      color: #555;
      font-size: 14px;
      margin-bottom: 6px;
    }
    .cocktail-card {
      background: linear-gradient(135deg, #fff5f5 0%, #fff 100%);
      border: 1px solid #fed7d7;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 12px;
    }
    .cocktail-card h4 {
      color: #c53030;
      margin-bottom: 12px;
    }
    .cocktail-details {
      font-size: 14px;
      color: #555;
    }
    .cocktail-details strong {
      color: #333;
    }
    .brand-spotlight-item {
      background: #fffbeb;
      border: 1px solid #fbbf24;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 12px;
    }
    .brand-spotlight-item h4 {
      color: #b45309;
      margin-bottom: 8px;
    }
    .incentive-badge {
      display: inline-block;
      background: #10b981;
      color: white;
      padding: 4px 12px;
      border-radius: 16px;
      font-size: 13px;
      margin: 4px 4px 4px 0;
    }
    .list-item {
      padding: 8px 0;
      border-bottom: 1px dashed #eee;
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }
    .list-item:last-child {
      border-bottom: none;
    }
    .list-item::before {
      content: '•';
      color: #667eea;
      font-weight: bold;
    }
    .score-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      font-size: 24px;
      font-weight: bold;
    }
    .priority-high {
      color: #dc2626;
      font-weight: 600;
    }
    .priority-medium {
      color: #f59e0b;
      font-weight: 600;
    }
    .priority-low {
      color: #10b981;
      font-weight: 600;
    }
    .action-item {
      background: #f8fafc;
      border-left: 4px solid #667eea;
      padding: 12px;
      margin-bottom: 8px;
      border-radius: 0 8px 8px 0;
    }
    .action-item.high {
      border-left-color: #dc2626;
    }
    .action-item.medium {
      border-left-color: #f59e0b;
    }
    .action-item.low {
      border-left-color: #10b981;
    }
    .footer {
      background: #f8f9fa;
      padding: 20px 30px;
      text-align: center;
      font-size: 12px;
      color: #666;
    }
    .footer img {
      height: 24px;
      margin-bottom: 8px;
    }
    @media print {
      body {
        background: white;
        padding: 0;
      }
      .report-container {
        box-shadow: none;
      }
    }
  </style>
`;

export function generateInitialReportHTML(analysis: any, accountName: string): string {
  // Always use current date for "Generated" timestamp
  const reportDate = formatDate(new Date().toISOString());
  const reportId = analysis.metadata?.reportId || `RPT-${Date.now()}`;

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>BARSCAN Report - ${escapeHtml(accountName)}</title>
  ${baseStyles}
</head>
<body>
  <div class="report-container">
    <div class="report-header">
      <h1>BARSCAN Initial Report</h1>
      <div class="subtitle">${escapeHtml(accountName)}</div>
      <div class="date">Generated: ${reportDate} | Report ID: ${escapeHtml(reportId)}</div>
    </div>
`;

  if (analysis.accountSnapshot) {
    html += `
    <div class="section">
      <h2 class="section-title">Account Snapshot</h2>
      <div class="snapshot-box">${escapeHtml(analysis.accountSnapshot)}</div>
    </div>
`;
  }

  if (analysis.accountProfile) {
    const profile = analysis.accountProfile;
    html += `
    <div class="section">
      <h2 class="section-title">Account Profile</h2>
      <div class="profile-grid">
        ${profile.conceptClassification ? `<div class="profile-item"><label>Concept</label><value>${escapeHtml(profile.conceptClassification)}</value></div>` : ''}
        ${profile.priceLevel ? `<div class="profile-item"><label>Price Level</label><value>${escapeHtml(profile.priceLevel)}</value></div>` : ''}
        ${profile.decisionMakers ? `<div class="profile-item"><label>Decision Makers</label><value>${escapeHtml(profile.decisionMakers)}</value></div>` : ''}
        ${profile.bestTimeToVisit ? `<div class="profile-item"><label>Best Time to Visit</label><value>${escapeHtml(profile.bestTimeToVisit)}</value></div>` : ''}
      </div>
      ${profile.beverageProgramStrengths && profile.beverageProgramStrengths.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Beverage Program Strengths:</strong>
          ${profile.beverageProgramStrengths.map((s: any) => `<div class="list-item">${escapeHtml(s)}</div>`).join('')}
        </div>
      ` : ''}
      ${profile.keyOpportunities && profile.keyOpportunities.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Key Opportunities:</strong>
          ${profile.keyOpportunities.map((o: any) => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
  }

  if (analysis.recommendedProducts && analysis.recommendedProducts.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Recommended Products</h2>
      ${analysis.recommendedProducts.map((product: any) => `
        <div class="product-card">
          <span class="category">${escapeHtml(product.category)}</span>
          <h4>${escapeHtml(product.productName)}</h4>
          ${product.whyRecommend ? `<p><strong>Why:</strong> ${escapeHtml(product.whyRecommend)}</p>` : ''}
          ${product.suggestedPosition ? `<p><strong>Position:</strong> ${escapeHtml(product.suggestedPosition)}</p>` : ''}
          ${product.pricingGuidance ? `<p><strong>Pricing:</strong> ${escapeHtml(product.pricingGuidance)}</p>` : ''}
        </div>
      `).join('')}
    </div>
`;
  }

  if (analysis.pourCostAnalysis) {
    const pour = analysis.pourCostAnalysis;
    html += `
    <div class="section">
      <h2 class="section-title">Pour Cost Analysis</h2>
      <div class="profile-grid">
        ${pour.spiritCategory ? `<div class="profile-item"><label>Category</label><value>${escapeHtml(pour.spiritCategory)}</value></div>` : ''}
        ${pour.currentBrand ? `<div class="profile-item"><label>Current Brand</label><value>${escapeHtml(pour.currentBrand)}</value></div>` : ''}
        ${pour.suggestedBrand ? `<div class="profile-item"><label>Suggested Brand</label><value>${escapeHtml(pour.suggestedBrand)}</value></div>` : ''}
        ${pour.pourCostPercentage ? `<div class="profile-item"><label>Pour Cost %</label><value>${pour.pourCostPercentage}%</value></div>` : ''}
      </div>
      ${pour.potentialSavings ? `<p style="margin-top: 12px;"><strong>Potential Savings:</strong> ${escapeHtml(pour.potentialSavings)}</p>` : ''}
      ${pour.recommendations && pour.recommendations.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Recommendations:</strong>
          ${pour.recommendations.map((r: any) => `<div class="list-item">${escapeHtml(r)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
  }

  if (analysis.customCocktails && analysis.customCocktails.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Custom Cocktail Suggestions</h2>
      ${analysis.customCocktails.map((cocktail: any) => `
        <div class="cocktail-card">
          <h4>${escapeHtml(cocktail.name)}</h4>
          <div class="cocktail-details">
            ${cocktail.ingredients && cocktail.ingredients.length > 0 ? `<p><strong>Ingredients:</strong> ${cocktail.ingredients.map((i: any) => escapeHtml(i)).join(', ')}</p>` : ''}
            ${cocktail.method ? `<p><strong>Method:</strong> ${escapeHtml(cocktail.method)}</p>` : ''}
            ${cocktail.glassware ? `<p><strong>Glassware:</strong> ${escapeHtml(cocktail.glassware)}</p>` : ''}
            ${cocktail.garnish ? `<p><strong>Garnish:</strong> ${escapeHtml(cocktail.garnish)}</p>` : ''}
            ${cocktail.suggestedPrice ? `<p><strong>Suggested Price:</strong> ${escapeHtml(cocktail.suggestedPrice)}</p>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
`;
  }

  if (analysis.brandSpotlightByCategory || analysis.brandSpotlight) {
    const spotlight = analysis.brandSpotlightByCategory || analysis.brandSpotlight;
    const categories = ['spirits', 'wine', 'beer', 'rtd', 'na'] as const;
    const categoryLabels: Record<string, string> = {
      spirits: 'Spirits',
      wine: 'Wine',
      beer: 'Beer',
      rtd: 'Ready-to-Drink',
      na: 'Non-Alcoholic'
    };

    // Check if we have a blank message (no paid brands)
    const blankMessage = (spotlight as any)?.blankMessage;
    const allEmpty = categories.every(cat => {
      const items = (spotlight as any)?.[cat];
      return !items || items === "NO BRAND SPONSORED" || (Array.isArray(items) && items.length === 0);
    });

    if (blankMessage || allEmpty) {
      // NON-NEGOTIABLE: Show blank message when no paid brands
      html += `
    <div class="section">
      <h2 class="section-title">Brand Spotlight</h2>
      <div class="snapshot-box" style="text-align: center; padding: 30px; background: #f8f9fa; border-radius: 8px;">
        <p style="font-size: 16px; color: #666; margin: 0;">
          ${escapeHtml(blankMessage || "We're currently working with your company to bring incentives and promotions here. We'll keep you updated!")}
        </p>
      </div>
    </div>
`;
    } else {
      // Render paid brand spotlight entries
      for (const cat of categories) {
        const items = (spotlight as any)?.[cat];
        if (items && items !== "NO BRAND SPONSORED" && Array.isArray(items) && items.length > 0) {
          html += `
    <div class="section">
      <h2 class="section-title">Brand Spotlight: ${categoryLabels[cat]}</h2>
      ${items.map((item: any) => `
        <div class="brand-spotlight-item" style="background: #fff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 16px; margin-bottom: 12px;">
          <h4 style="margin: 0 0 12px 0; color: #333;">${escapeHtml(item.brandName || '')}</h4>
          ${item.overview ? `<p style="margin: 8px 0;">${escapeHtml(item.overview)}</p>` : ''}
          ${item.venueFit || item.accountFit ? `
            <div style="background: #f0f7ff; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #1a73e8;">Why This Brand Fits:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.venueFit || item.accountFit)}</p>
            </div>
          ` : ''}
          ${item.menuImprovement ? `
            <div style="background: #f0fff4; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #0d8a4a;">How It Improves the Menu:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.menuImprovement)}</p>
            </div>
          ` : ''}
          ${item.productCatalog && item.productCatalog.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Recommended Products:</strong>
              <ul style="margin: 4px 0; padding-left: 20px;">
                ${item.productCatalog.map((p: any) => {
                  const productName = typeof p === 'string' ? p : (p.sku || p.name || p.productName || 'Product');
                  const description = p.description ? ` - ${escapeHtml(p.description)}` : '';
                  const price = p.price ? ` (${escapeHtml(p.price)})` : '';
                  return `<li><strong>${escapeHtml(productName)}</strong>${description}${price}</li>`;
                }).join('')}
              </ul>
            </div>
          ` : ''}
          ${item.menuPairings && item.menuPairings.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Menu Pairings:</strong>
              <p style="margin: 4px 0;">${item.menuPairings.map((p: any) => escapeHtml(typeof p === 'string' ? p : p.menuItem || p.name || '')).join(', ')}</p>
            </div>
          ` : ''}
          ${item.talkingPoints && item.talkingPoints.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Talking Points:</strong>
              <ul style="margin: 4px 0; padding-left: 20px;">
                ${item.talkingPoints.map((tp: any) => `<li>${escapeHtml(typeof tp === 'string' ? tp : tp.point || '')}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
          ${item.pitchStrategy ? `
            <div style="background: #fff8e6; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #b8860b;">Pitch Strategy:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.pitchStrategy)}</p>
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
`;
        }
      }
    }
  }

  if (analysis.incentives && analysis.incentives.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Active Incentives</h2>
      <div>
        ${analysis.incentives.map((inc: any) => `
          <span class="incentive-badge">${escapeHtml(inc.brandName || '')} - ${escapeHtml(inc.name)}</span>
        `).join('')}
      </div>
    </div>
`;
  }

  if (analysis.shareableSummary) {
    html += `
    <div class="section">
      <h2 class="section-title">Shareable Summary</h2>
      <div class="snapshot-box">${escapeHtml(analysis.shareableSummary)}</div>
    </div>
`;
  }

  html += `
    <div class="footer">
      <p>Generated by Crunch Hospitality App</p>
      <p>${reportDate}</p>
    </div>
  </div>
</body>
</html>`;

  return html;
}

export function generateActionReportHTML(actionReport: any, accountName: string): string {
  // Always use current date for "Generated" timestamp
  const reportDate = formatDate(new Date().toISOString());
  const meetingDate = formatDate(actionReport.metadata?.meetingDate);
  const reportId = actionReport.metadata?.reportId || `ACT-${Date.now()}`;

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Action Report - ${escapeHtml(accountName)}</title>
  ${baseStyles}
</head>
<body>
  <div class="report-container">
    <div class="report-header" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%);">
      <h1>Action Report</h1>
      <div class="subtitle">${escapeHtml(accountName)}</div>
      <div class="date">Meeting: ${meetingDate} | Report ID: ${escapeHtml(reportId)}</div>
    </div>
`;

  if (actionReport.overallMeetingScore !== undefined) {
    html += `
    <div class="section" style="text-align: center;">
      <div class="score-badge">${actionReport.overallMeetingScore}/10</div>
      <p style="margin-top: 8px; color: #666;">Meeting Score</p>
    </div>
`;
  }

  if (actionReport.meetingSummary) {
    html += `
    <div class="section">
      <h2 class="section-title">Meeting Summary</h2>
      <div class="snapshot-box">${escapeHtml(actionReport.meetingSummary)}</div>
    </div>
`;
  }

  if (actionReport.keyOutcomes && actionReport.keyOutcomes.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Key Outcomes</h2>
      ${actionReport.keyOutcomes.map((outcome: any) => `<div class="list-item">${escapeHtml(outcome)}</div>`).join('')}
    </div>
`;
  }

  if (actionReport.actionItems && actionReport.actionItems.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Action Items</h2>
      ${actionReport.actionItems.map((item: any) => `
        <div class="action-item ${item.priority?.toLowerCase() || ''}">
          <p><strong>${escapeHtml(item.description)}</strong></p>
          <p style="font-size: 13px; color: #666;">
            ${item.priority ? `<span class="priority-${item.priority.toLowerCase()}">${item.priority.toUpperCase()}</span>` : ''}
            ${item.dueDate ? ` | Due: ${formatDate(item.dueDate)}` : ''}
          </p>
        </div>
      `).join('')}
    </div>
`;
  }

  if (actionReport.comparedToPlan) {
    const plan = actionReport.comparedToPlan;
    html += `
    <div class="section">
      <h2 class="section-title">Compared to Plan</h2>
      ${plan.productsPresented && plan.productsPresented.length > 0 ? `
        <p><strong>Products Presented:</strong> ${plan.productsPresented.map((p: any) => escapeHtml(p)).join(', ')}</p>
      ` : ''}
      ${plan.reactionSummary ? `<p style="margin-top: 8px;"><strong>Buyer Reaction:</strong> ${escapeHtml(plan.reactionSummary)}</p>` : ''}
      ${plan.objectionsHandled && plan.objectionsHandled.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Objections Handled:</strong>
          ${plan.objectionsHandled.map((o: any) => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
      ${plan.unexpectedOpportunities && plan.unexpectedOpportunities.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Unexpected Opportunities:</strong>
          ${plan.unexpectedOpportunities.map((o: any) => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
  }

  if (actionReport.followUpRecommendations && actionReport.followUpRecommendations.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Follow-Up Recommendations</h2>
      ${actionReport.followUpRecommendations.map((rec: any) => `
        <div class="product-card">
          <h4>${escapeHtml(rec.action)}</h4>
          ${rec.rationale ? `<p><strong>Rationale:</strong> ${escapeHtml(rec.rationale)}</p>` : ''}
          ${rec.timeline ? `<p><strong>Timeline:</strong> ${escapeHtml(rec.timeline)}</p>` : ''}
        </div>
      `).join('')}
    </div>
`;
  }

  if (actionReport.relationshipNotes) {
    html += `
    <div class="section">
      <h2 class="section-title">Relationship Notes</h2>
      <div class="snapshot-box">${escapeHtml(actionReport.relationshipNotes)}</div>
    </div>
`;
  }

  if (actionReport.nextMeetingFocus && actionReport.nextMeetingFocus.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Next Meeting Focus</h2>
      ${actionReport.nextMeetingFocus.map((focus: any) => `<div class="list-item">${escapeHtml(focus)}</div>`).join('')}
    </div>
`;
  }

  html += `
    <div class="footer">
      <p>Generated by Crunch Hospitality App</p>
      <p>${reportDate}</p>
    </div>
  </div>
</body>
</html>`;

  return html;
}

// Generate plain text content for Action Report (for "Action Report Content" field in Airtable)
export function generateActionReportTextContent(actionReport: any, accountName: string): string {
  const reportDate = actionReport.metadata?.createdAt ? new Date(actionReport.metadata.createdAt).toLocaleDateString() : new Date().toLocaleDateString();
  const meetingDate = actionReport.metadata?.meetingDate ? new Date(actionReport.metadata.meetingDate).toLocaleDateString() : 'N/A';
  const reportId = actionReport.metadata?.reportId || `ACT-${Date.now()}`;
  
  let content = `ACTION REPORT - ${accountName}\n`;
  content += `${'='.repeat(50)}\n`;
  content += `Meeting Date: ${meetingDate} | Report ID: ${reportId}\n`;
  content += `Generated: ${reportDate}\n\n`;
  
  if (actionReport.overallMeetingScore !== undefined) {
    content += `MEETING SCORE: ${actionReport.overallMeetingScore}/10\n\n`;
  }
  
  if (actionReport.meetingSummary) {
    content += `MEETING SUMMARY\n${'-'.repeat(30)}\n${actionReport.meetingSummary}\n\n`;
  }
  
  if (actionReport.keyOutcomes && actionReport.keyOutcomes.length > 0) {
    content += `KEY OUTCOMES\n${'-'.repeat(30)}\n`;
    actionReport.keyOutcomes.forEach((outcome: string, i: number) => {
      content += `${i + 1}. ${outcome}\n`;
    });
    content += '\n';
  }
  
  if (actionReport.actionItems && actionReport.actionItems.length > 0) {
    content += `ACTION ITEMS\n${'-'.repeat(30)}\n`;
    actionReport.actionItems.forEach((item: any, i: number) => {
      content += `${i + 1}. ${item.name || item.description}\n`;
      if (item.description && item.name) {
        content += `   Description: ${item.description}\n`;
      }
      if (item.priority) {
        content += `   Priority: ${item.priority}\n`;
      }
      if (item.dueDate) {
        content += `   Due: ${new Date(item.dueDate).toLocaleDateString()}\n`;
      }
      content += '\n';
    });
  }
  
  if (actionReport.comparedToPlan) {
    const plan = actionReport.comparedToPlan;
    content += `COMPARED TO PLAN\n${'-'.repeat(30)}\n`;
    if (plan.productsPresented && plan.productsPresented.length > 0) {
      content += `Products Presented: ${plan.productsPresented.join(', ')}\n`;
    }
    if (plan.reactionSummary) {
      content += `Buyer Reaction: ${plan.reactionSummary}\n`;
    }
    if (plan.objectionsHandled && plan.objectionsHandled.length > 0) {
      content += `Objections Handled:\n`;
      plan.objectionsHandled.forEach((o: string) => {
        content += `  - ${o}\n`;
      });
    }
    if (plan.unexpectedOpportunities && plan.unexpectedOpportunities.length > 0) {
      content += `Unexpected Opportunities:\n`;
      plan.unexpectedOpportunities.forEach((o: string) => {
        content += `  - ${o}\n`;
      });
    }
    content += '\n';
  }
  
  if (actionReport.followUpRecommendations && actionReport.followUpRecommendations.length > 0) {
    content += `FOLLOW-UP RECOMMENDATIONS\n${'-'.repeat(30)}\n`;
    actionReport.followUpRecommendations.forEach((rec: any, i: number) => {
      content += `${i + 1}. ${rec.action}\n`;
      if (rec.rationale) {
        content += `   Rationale: ${rec.rationale}\n`;
      }
      if (rec.timeline) {
        content += `   Timeline: ${rec.timeline}\n`;
      }
      content += '\n';
    });
  }
  
  if (actionReport.relationshipNotes) {
    content += `RELATIONSHIP NOTES\n${'-'.repeat(30)}\n${actionReport.relationshipNotes}\n\n`;
  }
  
  if (actionReport.nextMeetingFocus && actionReport.nextMeetingFocus.length > 0) {
    content += `NEXT MEETING FOCUS\n${'-'.repeat(30)}\n`;
    actionReport.nextMeetingFocus.forEach((focus: string, i: number) => {
      content += `${i + 1}. ${focus}\n`;
    });
    content += '\n';
  }
  
  content += `\n${'='.repeat(50)}\n`;
  content += `Generated by Crunch Hospitality App\n`;
  
  return content;
}

// Generate Intelligence Report HTML - Progress assessment for multiple accounts
export function generateIntelligenceReportHTML(
  reportData: {
    metadata: {
      reportId: string;
      reportName: string;
      companyName: string;
      generatedAt: string;
      accountCount: number;
      userCount: number;
    };
    executiveSummary: string;
    accountProgress: Array<{
      accountId: string;
      accountName: string;
      accountType: string;
      zone: string | null;
      visitCount: number;
      lastVisitDate: string | null;
      visitingReps: string[];
      keyFindings: string[];
      performanceTrend: 'improving' | 'stable' | 'declining' | 'new';
    }>;
    brandPerformance: {
      topBrands: Array<{
        brandName: string;
        category: string;
        mentionCount: number;
        accountsPresent: number;
        insights: string;
      }>;
      placementWins: string[];
      opportunities: string[];
    };
    cocktailPricingInsights: {
      averagePrice: number | null;
      medianPrice: number | null;
      priceRange: { min: number; max: number } | null;
      priceTrends: string;
      highPerformers: Array<{
        name: string;
        price: number;
        accountName: string;
      }>;
    };
    distributorInsights: string[];
    risksAndGaps: string[];
    recommendations: string[];
  }
): string {
  // Always use current date for "Generated" timestamp
  const reportDate = formatDate(new Date().toISOString());

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return '<span style="color: #10b981;">&#8593;</span>';
      case 'declining': return '<span style="color: #ef4444;">&#8595;</span>';
      case 'new': return '<span style="color: #6366f1;">&#9733;</span>';
      default: return '<span style="color: #6b7280;">&#8594;</span>';
    }
  };

  const getTrendLabel = (trend: string) => {
    switch (trend) {
      case 'improving': return 'Improving';
      case 'declining': return 'Declining';
      case 'new': return 'New Account';
      default: return 'Stable';
    }
  };

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Intelligence Report - ${escapeHtml(reportData.metadata.reportName)}</title>
  ${baseStyles}
  <style>
    .intel-header { background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); }
    .stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; margin: 16px 0; }
    .stat-box { background: #f8fafc; border-radius: 8px; padding: 12px; text-align: center; }
    .stat-value { font-size: 24px; font-weight: 700; color: #1e293b; }
    .stat-label { font-size: 12px; color: #64748b; margin-top: 4px; }
    .trend-badge { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 16px; font-size: 12px; font-weight: 500; }
    .trend-improving { background: #d1fae5; color: #065f46; }
    .trend-declining { background: #fee2e2; color: #991b1b; }
    .trend-stable { background: #e5e7eb; color: #374151; }
    .trend-new { background: #e0e7ff; color: #3730a3; }
    .account-card { background: #f8fafc; border-left: 4px solid #6366f1; padding: 16px; margin: 12px 0; border-radius: 0 8px 8px 0; }
    .brand-row { display: flex; justify-content: space-between; align-items: center; padding: 10px; border-bottom: 1px solid #e5e7eb; }
    .brand-row:last-child { border-bottom: none; }
    .insight-card { background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); padding: 16px; border-radius: 8px; margin: 8px 0; }
    .risk-card { background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%); padding: 16px; border-radius: 8px; margin: 8px 0; }
    .rec-card { background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); padding: 16px; border-radius: 8px; margin: 8px 0; }
    .price-table { width: 100%; border-collapse: collapse; margin: 12px 0; }
    .price-table th, .price-table td { padding: 10px; text-align: left; border-bottom: 1px solid #e5e7eb; }
    .price-table th { background: #f1f5f9; font-weight: 600; }
  </style>
</head>
<body>
  <div class="report-container">
    <div class="report-header intel-header">
      <h1>Intelligence Report</h1>
      <div class="subtitle">${escapeHtml(reportData.metadata.reportName)}</div>
      <div class="date">${escapeHtml(reportData.metadata.companyName)} | Generated: ${reportDate}</div>
    </div>

    <div class="stat-grid">
      <div class="stat-box">
        <div class="stat-value">${reportData.metadata.accountCount}</div>
        <div class="stat-label">Accounts Analyzed</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${reportData.metadata.userCount}</div>
        <div class="stat-label">Sales Reps</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${reportData.brandPerformance.topBrands.length}</div>
        <div class="stat-label">Top Brands</div>
      </div>
      ${reportData.cocktailPricingInsights.averagePrice ? `
      <div class="stat-box">
        <div class="stat-value">$${reportData.cocktailPricingInsights.averagePrice.toFixed(2)}</div>
        <div class="stat-label">Avg Cocktail Price</div>
      </div>` : ''}
    </div>

    <div class="section">
      <h2 class="section-title">Executive Summary</h2>
      <div class="snapshot-box">${escapeHtml(reportData.executiveSummary)}</div>
    </div>
`;

  // Account Progress Section
  if (reportData.accountProgress && reportData.accountProgress.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Account Progress</h2>
      ${reportData.accountProgress.map((account: any) => `
        <div class="account-card">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 12px;">
            <div>
              <h3 style="margin: 0; font-size: 16px;">${escapeHtml(account.accountName)}</h3>
              <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">${escapeHtml(account.accountType)}${account.zone ? ` | Zone: ${escapeHtml(account.zone)}` : ''}</p>
            </div>
            <div class="trend-badge trend-${account.performanceTrend}">
              ${getTrendIcon(account.performanceTrend)} ${getTrendLabel(account.performanceTrend)}
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px;">
            <div><strong>Visits:</strong> ${account.visitCount}</div>
            <div><strong>Last Visit:</strong> ${account.lastVisitDate ? formatDate(account.lastVisitDate) : 'N/A'}</div>
          </div>
          ${account.visitingReps && account.visitingReps.length > 0 ? `<div style="margin-bottom: 8px;"><strong>Reps:</strong> ${account.visitingReps.map((r: string) => escapeHtml(r)).join(', ')}</div>` : ''}
          ${account.keyFindings && account.keyFindings.length > 0 ? `
            <div style="margin-top: 8px;">
              <strong>Key Findings:</strong>
              <ul style="margin: 4px 0 0; padding-left: 20px;">
                ${account.keyFindings.map((f: string) => `<li style="margin: 4px 0;">${escapeHtml(f)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
`;
  }

  // Brand Performance Section
  if (reportData.brandPerformance) {
    html += `
    <div class="section">
      <h2 class="section-title">Brand Performance</h2>
      ${reportData.brandPerformance.topBrands && reportData.brandPerformance.topBrands.length > 0 ? `
        <h3 style="font-size: 14px; margin-bottom: 8px;">Top Performing Brands</h3>
        <div style="background: #f8fafc; border-radius: 8px; overflow: hidden;">
          ${reportData.brandPerformance.topBrands.map((brand: any) => `
            <div class="brand-row">
              <div>
                <strong>${escapeHtml(brand.brandName)}</strong>
                <span style="font-size: 12px; color: #64748b; margin-left: 8px;">${escapeHtml(brand.category)}</span>
              </div>
              <div style="text-align: right;">
                <span style="font-size: 14px;">${brand.mentionCount} mentions</span>
                <span style="font-size: 12px; color: #64748b; margin-left: 8px;">${brand.accountsPresent} accounts</span>
              </div>
            </div>
          `).join('')}
        </div>
      ` : '<p style="color: #64748b;">No brand performance data available.</p>'}
      
      ${reportData.brandPerformance.placementWins && reportData.brandPerformance.placementWins.length > 0 ? `
        <h3 style="font-size: 14px; margin: 16px 0 8px;">Placement Wins</h3>
        ${reportData.brandPerformance.placementWins.map((win: string) => `<div class="list-item">${escapeHtml(win)}</div>`).join('')}
      ` : ''}
      
      ${reportData.brandPerformance.opportunities && reportData.brandPerformance.opportunities.length > 0 ? `
        <h3 style="font-size: 14px; margin: 16px 0 8px;">Opportunities</h3>
        ${reportData.brandPerformance.opportunities.map((opp: string) => `<div class="list-item">${escapeHtml(opp)}</div>`).join('')}
      ` : ''}
    </div>
`;
  }

  // Cocktail Pricing Insights Section
  if (reportData.cocktailPricingInsights) {
    const pricing = reportData.cocktailPricingInsights;
    html += `
    <div class="section">
      <h2 class="section-title">Cocktail Pricing Insights</h2>
      <div class="stat-grid">
        ${pricing.averagePrice ? `
        <div class="stat-box">
          <div class="stat-value">$${pricing.averagePrice.toFixed(2)}</div>
          <div class="stat-label">Average Price</div>
        </div>` : ''}
        ${pricing.medianPrice ? `
        <div class="stat-box">
          <div class="stat-value">$${pricing.medianPrice.toFixed(2)}</div>
          <div class="stat-label">Median Price</div>
        </div>` : ''}
        ${pricing.priceRange ? `
        <div class="stat-box">
          <div class="stat-value">$${pricing.priceRange.min.toFixed(0)} - $${pricing.priceRange.max.toFixed(0)}</div>
          <div class="stat-label">Price Range</div>
        </div>` : ''}
      </div>
      ${pricing.priceTrends ? `
        <div class="snapshot-box" style="margin-top: 12px;">${escapeHtml(pricing.priceTrends)}</div>
      ` : ''}
      ${pricing.highPerformers && pricing.highPerformers.length > 0 ? `
        <h3 style="font-size: 14px; margin: 16px 0 8px;">High Performing Cocktails</h3>
        <table class="price-table">
          <thead><tr><th>Cocktail</th><th>Price</th><th>Account</th></tr></thead>
          <tbody>
            ${pricing.highPerformers.slice(0, 10).map((c: any) => `
              <tr><td>${escapeHtml(c.name)}</td><td>$${c.price.toFixed(2)}</td><td>${escapeHtml(c.accountName)}</td></tr>
            `).join('')}
          </tbody>
        </table>
      ` : ''}
    </div>
`;
  }

  // Distributor Insights Section
  if (reportData.distributorInsights && reportData.distributorInsights.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Distributor Insights</h2>
      ${reportData.distributorInsights.map((insight: string) => `
        <div class="insight-card">${escapeHtml(insight)}</div>
      `).join('')}
    </div>
`;
  }

  // Risks and Gaps Section
  if (reportData.risksAndGaps && reportData.risksAndGaps.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Risks & Gaps</h2>
      ${reportData.risksAndGaps.map((risk: string) => `
        <div class="risk-card">${escapeHtml(risk)}</div>
      `).join('')}
    </div>
`;
  }

  // Recommendations Section
  if (reportData.recommendations && reportData.recommendations.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Recommendations</h2>
      ${reportData.recommendations.map((rec: string, index: number) => `
        <div class="rec-card">
          <strong>${index + 1}.</strong> ${escapeHtml(rec)}
        </div>
      `).join('')}
    </div>
`;
  }

  html += `
    <div class="footer">
      <p>Generated by Crunch Hospitality App</p>
      <p>Report ID: ${escapeHtml(reportData.metadata.reportId)} | ${reportDate}</p>
    </div>
  </div>
</body>
</html>`;

  return html;
}

/**
 * Generate a combined BARSCAN report HTML with all 5 report sections:
 * 1. Overview (Stage 1) - Account Snapshot, Profile, Venue Details, Menu Analysis
 * 2. Tactics (Stage 2) - Sales Tactics, Pitch Focus, Opening Lines, Strategic Questions
 * 3. Analysis (Stage 3) - Opportunity Map, Recommended Products, Pour Cost Analysis
 * 4. Wine Deep Dive (Stage 4) - Wine Program Analysis, Gaps, Pricing, Recommendations
 * 5. Preparation (Stage 5) - Pre-meeting Checklist, Custom Cocktails, Deal Structure
 * 6. Brand Spotlight (Stage 6) - Paid brand spotlights by category
 */
export function generateCombinedBarscanReportHTML(analysis: any, accountName: string): string {
  // Normalize Stage 3 data structures with sensible defaults
  // This ensures sections always render even with partial data
  // Stage 3 AI returns: opportunityMapDetailed, competitiveLandscape
  // PDF generator expects: opportunityMap, competitionAnalysis
  const normalized = {
    ...analysis,
    // Normalize opportunityMap - handles Stage 3 "opportunityMapDetailed" and legacy "opportunityMap"
    opportunityMap: Array.isArray(analysis.opportunityMapDetailed) && analysis.opportunityMapDetailed.length > 0
      ? analysis.opportunityMapDetailed
      : Array.isArray(analysis.opportunityMap) 
        ? analysis.opportunityMap 
        : analysis.opportunityMap || { immediateOpportunities: [], shortTermOpportunities: [], longTermOpportunities: [] },
    // Normalize recommendedProducts - ensure it's always an array
    recommendedProducts: Array.isArray(analysis.recommendedProducts) ? analysis.recommendedProducts : [],
    // Normalize competitionAnalysis - handles Stage 3 "competitiveLandscape" and legacy "competitionAnalysis"
    competitionAnalysis: analysis.competitiveLandscape 
      ? {
          topCompetitors: analysis.competitiveLandscape.frequentCompetitors || [],
          costComparison: analysis.competitiveLandscape.vulnerableSpots?.join('; ') || '',
          newAdditions: analysis.competitiveLandscape.newAdditions || [],
          lostPlacements: analysis.competitiveLandscape.lostPlacements || [],
        }
      : analysis.competitionAnalysis || { topCompetitors: [], costComparison: '' },
    // Normalize pourCostAnalysis - handles both Stage 3 format with top5 arrays and legacy format
    pourCostAnalysis: analysis.pourCostAnalysis 
      ? {
          ...analysis.pourCostAnalysis,
          // If we have top5 arrays but no cocktails array, build cocktails from top5
          cocktails: analysis.pourCostAnalysis.cocktails?.length > 0 
            ? analysis.pourCostAnalysis.cocktails
            : [
                ...(analysis.pourCostAnalysis.top5MostProfitable || []),
                ...(analysis.pourCostAnalysis.top5LeastProfitable || [])
              ]
        }
      : { targetBenchmark: '', cocktails: [], overallNotes: '' },
    // Normalize strategicQuestions - ensure it's always an array
    strategicQuestions: Array.isArray(analysis.strategicQuestions) ? analysis.strategicQuestions : [],
    // Normalize preMeetingChecklist - ensure it's always an array
    preMeetingChecklist: Array.isArray(analysis.preMeetingChecklist) ? analysis.preMeetingChecklist : [],
    // Normalize customCocktails - check both customCocktails and signatureCocktails (Stage 5 uses signatureCocktails)
    customCocktails: Array.isArray(analysis.customCocktails) 
      ? analysis.customCocktails 
      : Array.isArray(analysis.signatureCocktails) 
        ? analysis.signatureCocktails 
        : [],
  };
  
  // Debug: Log normalized data for PDF debugging
  console.log(`[BARSCAN PDF] Generating HTML for ${accountName}`);
  console.log(`[BARSCAN PDF] currentBeverageAnalysis keys: ${analysis.currentBeverageAnalysis ? Object.keys(analysis.currentBeverageAnalysis).join(', ') : 'null'}`);
  console.log(`[BARSCAN PDF] Stage 3 field check - opportunityMapDetailed: ${analysis.opportunityMapDetailed?.length || 0}, opportunityMap: ${Array.isArray(analysis.opportunityMap) ? analysis.opportunityMap.length : 'object/null'}`);
  console.log(`[BARSCAN PDF] Stage 3 field check - competitiveLandscape: ${analysis.competitiveLandscape ? 'present' : 'null'}, competitionAnalysis: ${analysis.competitionAnalysis ? 'present' : 'null'}`);
  console.log(`[BARSCAN PDF] Stage 3 field check - pourCostAnalysis: ${analysis.pourCostAnalysis ? 'present' : 'null'}, top5Most: ${analysis.pourCostAnalysis?.top5MostProfitable?.length || 0}, top5Least: ${analysis.pourCostAnalysis?.top5LeastProfitable?.length || 0}`);
  console.log(`[BARSCAN PDF] normalized opportunityMap: ${Array.isArray(normalized.opportunityMap) ? normalized.opportunityMap.length + ' items' : 'object'}`);
  if (Array.isArray(normalized.opportunityMap) && normalized.opportunityMap.length > 0) {
    console.log(`[BARSCAN PDF] First opportunity item keys: ${Object.keys(normalized.opportunityMap[0]).join(', ')}`);
  }
  console.log(`[BARSCAN PDF] recommendedProducts: ${normalized.recommendedProducts.length} items`);
  if (normalized.recommendedProducts.length > 0) {
    console.log(`[BARSCAN PDF] First product item keys: ${Object.keys(normalized.recommendedProducts[0]).join(', ')}`);
  }
  console.log(`[BARSCAN PDF] strategicQuestions: ${normalized.strategicQuestions.length} items`);
  console.log(`[BARSCAN PDF] preMeetingChecklist: ${normalized.preMeetingChecklist.length} items`);
  console.log(`[BARSCAN PDF] competitionAnalysis.topCompetitors: ${normalized.competitionAnalysis.topCompetitors?.length || 0} items`);
  console.log(`[BARSCAN PDF] pourCostAnalysis.cocktails: ${normalized.pourCostAnalysis.cocktails?.length || 0} items`);
  console.log(`[BARSCAN PDF] customCocktails: ${normalized.customCocktails.length} items (from signatureCocktails: ${Array.isArray(analysis.signatureCocktails) ? analysis.signatureCocktails.length : 0})`);

  // Always use current date for "Generated" timestamp - this is when the PDF is created
  const reportDate = formatDate(new Date().toISOString());
  const reportId = normalized.metadata?.reportId || `BARSCAN-${Date.now()}`;

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Complete BARSCAN Report - ${escapeHtml(accountName)}</title>
  ${baseStyles}
  <style>
    .report-section-header {
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
      color: white;
      padding: 16px 30px;
      margin-top: 24px;
      font-size: 20px;
      font-weight: 600;
      border-radius: 8px 8px 0 0;
    }
    .report-section-header:first-of-type {
      margin-top: 0;
    }
    .stage-badge {
      display: inline-block;
      background: rgba(255,255,255,0.2);
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      margin-left: 12px;
      vertical-align: middle;
    }
    .page-break {
      page-break-before: always;
    }
    @media print {
      .report-section-header {
        page-break-before: always;
      }
      .report-section-header:first-of-type {
        page-break-before: avoid;
      }
    }
  </style>
</head>
<body>
  <div class="report-container">
    <div class="report-header">
      <h1>BARSCAN Complete Report</h1>
      <div class="subtitle">${escapeHtml(accountName)}</div>
      <div class="date">Generated: ${reportDate} | Report ID: ${escapeHtml(reportId)}</div>
    </div>

    <!-- SECTION 1: OVERVIEW -->
    <div class="report-section-header">
      1. Overview <span class="stage-badge">Account Analysis</span>
    </div>
`;

  // Account Snapshot
  if (analysis.accountSnapshot) {
    html += `
    <div class="section">
      <h2 class="section-title">Account Snapshot</h2>
      <div class="snapshot-box">${escapeHtml(analysis.accountSnapshot)}</div>
    </div>
`;
  }

  // Prior Visit History (if available from account history context)
  const stageContext = analysis._stageContext;
  const historyContext = stageContext?.stageOptions?.accountHistoryContext || stageContext?.accountHistoryContext;
  const hasMeaningfulHistory = historyContext && 
    historyContext.length > 100 && 
    historyContext.includes('Prior Visits:') && 
    !historyContext.toLowerCase().includes('this is the first visit');
  if (hasMeaningfulHistory) {
    html += `
    <div class="section">
      <h2 class="section-title">Prior Visit History</h2>
      <div class="snapshot-box" style="background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); border-left: 4px solid #0ea5e9;">
        <div style="white-space: pre-wrap; font-size: 13px; line-height: 1.6; color: #334155;">
${escapeHtml(historyContext)}
        </div>
      </div>
    </div>
`;
  }

  // Account Profile / About Account (Stage 1 returns "aboutAccount")
  const profile = analysis.accountProfile || analysis.aboutAccount;
  if (profile) {
    html += `
    <div class="section">
      <h2 class="section-title">Account Profile</h2>
      <div class="profile-grid">
        ${profile.conceptClassification || profile.conceptCuisine ? `<div class="profile-item"><label>Concept</label><value>${escapeHtml(profile.conceptClassification || profile.conceptCuisine)}</value></div>` : ''}
        ${profile.priceLevel || profile.priceTier ? `<div class="profile-item"><label>Price Level</label><value>${escapeHtml(profile.priceLevel || profile.priceTier)}</value></div>` : ''}
        ${profile.venueType ? `<div class="profile-item"><label>Venue Type</label><value>${escapeHtml(profile.venueType)}</value></div>` : ''}
        ${profile.clienteleType ? `<div class="profile-item"><label>Clientele</label><value>${escapeHtml(profile.clienteleType)}</value></div>` : ''}
        ${profile.decisionMakers ? `<div class="profile-item"><label>Decision Makers</label><value>${escapeHtml(profile.decisionMakers)}</value></div>` : ''}
        ${profile.bestTimeToVisit ? `<div class="profile-item"><label>Best Time to Visit</label><value>${escapeHtml(profile.bestTimeToVisit)}</value></div>` : ''}
      </div>
      ${profile.beverageProgramStrengths && profile.beverageProgramStrengths.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Beverage Program Strengths:</strong>
          ${profile.beverageProgramStrengths.map((s: string) => `<div class="list-item">${escapeHtml(s)}</div>`).join('')}
        </div>
      ` : ''}
      ${profile.keyOpportunities && profile.keyOpportunities.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Key Opportunities:</strong>
          ${profile.keyOpportunities.map((o: string) => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
  }

  // Venue Details (also extracted from aboutAccount if available)
  const venue = analysis.venueDetails || analysis.aboutAccount;
  if (venue && (venue.cuisineType || venue.serviceStyle || venue.atmosphereVibe || venue.targetDemographic || venue.atmosphere || venue.demographic || venue.seatingCapacity)) {
    html += `
    <div class="section">
      <h2 class="section-title">Venue Details</h2>
      <div class="profile-grid">
        ${venue.cuisineType ? `<div class="profile-item"><label>Cuisine Type</label><value>${escapeHtml(venue.cuisineType)}</value></div>` : ''}
        ${venue.serviceStyle ? `<div class="profile-item"><label>Service Style</label><value>${escapeHtml(venue.serviceStyle)}</value></div>` : ''}
        ${venue.atmosphereVibe || venue.atmosphere ? `<div class="profile-item"><label>Atmosphere</label><value>${escapeHtml(venue.atmosphereVibe || venue.atmosphere)}</value></div>` : ''}
        ${venue.targetDemographic || venue.demographic ? `<div class="profile-item"><label>Target Demographic</label><value>${escapeHtml(venue.targetDemographic || venue.demographic)}</value></div>` : ''}
        ${venue.seatingCapacity ? `<div class="profile-item"><label>Seating Capacity</label><value>${escapeHtml(venue.seatingCapacity)}</value></div>` : ''}
      </div>
    </div>
`;
  }

  // Menu Analysis (Stage 1 returns "menuStyle")
  const menuStyleData = analysis.menuStyleAnalysis || analysis.menuStyle || analysis.menuAnalysis;
  if (menuStyleData) {
    html += `
    <div class="section">
      <h2 class="section-title">Menu Analysis</h2>`;
    
    if (typeof menuStyleData === 'string' && menuStyleData.trim()) {
      html += `<div class="snapshot-box">${escapeHtml(menuStyleData)}</div>`;
    } else if (typeof menuStyleData === 'object') {
      // Handle various legacy and current field names
      const classification = menuStyleData.classification || menuStyleData.classificationText || menuStyleData.menuType || '';
      const justification = menuStyleData.justification || menuStyleData.menuSummary || menuStyleData.analysis || menuStyleData.description || '';
      
      // Only use structured layout if we have meaningful content
      if (classification.trim() && justification.trim()) {
        html += `
        <div class="profile-grid">
          <div class="profile-item"><label>Classification</label><value>${escapeHtml(classification)}</value></div>
        </div>
        <div style="margin-top: 12px;"><strong>Analysis:</strong><p style="margin-top: 8px; color: #555;">${escapeHtml(justification)}</p></div>`;
      } else if (classification.trim()) {
        html += `<div class="snapshot-box"><strong>Classification:</strong> ${escapeHtml(classification)}</div>`;
      } else if (justification.trim()) {
        html += `<div class="snapshot-box">${escapeHtml(justification)}</div>`;
      } else {
        // Fallback to full JSON for unrecognized structures
        const jsonStr = JSON.stringify(menuStyleData);
        if (jsonStr !== '{}') {
          html += `<div class="snapshot-box">${escapeHtml(jsonStr)}</div>`;
        }
      }
    }
    
    html += `</div>`;
  }

  // Guest Feedback / Reviews (Stage 1 returns "reviewsAndFeedback")
  const feedback = analysis.reviewsAndFeedback || analysis.guestFeedback;
  if (feedback && (feedback.guestPraise || feedback.relevantComplaints || feedback.howToUse)) {
    html += `
    <div class="section">
      <h2 class="section-title">Guest Feedback</h2>
      ${feedback.guestPraise ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #10b981;">What Guests Love:</strong>
          <p style="margin-top: 8px; color: #555;">${escapeHtml(feedback.guestPraise)}</p>
        </div>
      ` : ''}
      ${feedback.relevantComplaints ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #f59e0b;">Areas for Improvement:</strong>
          <p style="margin-top: 8px; color: #555;">${escapeHtml(feedback.relevantComplaints)}</p>
        </div>
      ` : ''}
      ${feedback.howToUse ? `
        <div>
          <strong style="color: #667eea;">How to Leverage:</strong>
          <p style="margin-top: 8px; color: #555;">${escapeHtml(feedback.howToUse)}</p>
        </div>
      ` : ''}
    </div>
`;
  }

  // Beverage Program Analysis (Stage 1 returns "currentBeverageAnalysis")
  const bev = analysis.beverageAnalysis || analysis.currentBeverageAnalysis;
  if (bev) {
    html += `
    <div class="section">
      <h2 class="section-title">Current Beverage Program</h2>
      <div class="profile-grid">
        ${bev.categories ? `<div class="profile-item"><label>Categories</label><value>${escapeHtml(bev.categories)}</value></div>` : ''}
        ${bev.cocktailStyle ? `<div class="profile-item"><label>Cocktail Style</label><value>${escapeHtml(bev.cocktailStyle)}</value></div>` : ''}
        ${bev.averagePricing ? `<div class="profile-item"><label>Pricing</label><value>${escapeHtml(bev.averagePricing)}</value></div>` : ''}
      </div>
      ${bev.gaps ? `
        <div style="margin-top: 16px;">
          <strong style="color: #f59e0b;">Gaps & Opportunities:</strong>
          <p style="margin-top: 8px; color: #555;">${escapeHtml(bev.gaps)}</p>
        </div>
      ` : ''}
      ${bev.spiritsAssessment || bev.spiritCategories ? `<p style="margin-top: 12px;"><strong>Spirits:</strong> ${escapeHtml(bev.spiritsAssessment || (Array.isArray(bev.spiritCategories) ? bev.spiritCategories.join(', ') : bev.spiritCategories))}</p>` : ''}
      ${bev.wineProgram ? `<p><strong>Wine:</strong> ${escapeHtml(bev.wineProgram)}</p>` : ''}
      ${bev.beerSelection ? `<p><strong>Beer:</strong> ${escapeHtml(bev.beerSelection)}</p>` : ''}
      ${bev.cocktailProgram ? `<p><strong>Cocktail Program:</strong> ${escapeHtml(bev.cocktailProgram)}</p>` : ''}
      ${bev.naOptions ? `<p><strong>Non-Alcoholic:</strong> ${escapeHtml(bev.naOptions)}</p>` : ''}
      ${bev.pricingTier ? `<p><strong>Pricing Tier:</strong> ${escapeHtml(bev.pricingTier)}</p>` : ''}
      ${bev.programStrength ? `<p><strong>Program Strength:</strong> ${escapeHtml(bev.programStrength)}</p>` : ''}
    </div>
`;
  }

  // SECTION 2: TACTICS (9 sections per whitepaper)
  html += `
    <!-- SECTION 2: TACTICS -->
    <div class="report-section-header page-break">
      2. Tactics <span class="stage-badge">Sales Strategy</span>
    </div>
`;

  // Section 2.1: Primary Sales Objectives
  if (analysis.primaryObjectives && Array.isArray(analysis.primaryObjectives) && analysis.primaryObjectives.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Primary Sales Objectives</h2>
      ${analysis.primaryObjectives.map((obj: string, i: number) => `
        <div class="list-item"><strong>${i + 1}.</strong> ${escapeHtml(obj)}</div>
      `).join('')}
    </div>
`;
  }

  // Section 2.2: Tactical Entry Points
  if (analysis.tacticalEntryPoints && Array.isArray(analysis.tacticalEntryPoints) && analysis.tacticalEntryPoints.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Tactical Entry Points</h2>
      ${analysis.tacticalEntryPoints.map((entry: string) => `
        <div style="background: #f0f7ff; padding: 12px; border-radius: 6px; margin: 8px 0; font-style: italic;">
          "${escapeHtml(entry)}"
        </div>
      `).join('')}
    </div>
`;
  }

  // Section 2.3: Category-Level Tactics
  if (analysis.categoryTactics && typeof analysis.categoryTactics === 'object') {
    const cats = analysis.categoryTactics;
    const categoryLabels: Record<string, string> = {
      agave: 'Agave/Tequila/Mezcal',
      whiskey: 'Whiskey/Bourbon',
      gin: 'Gin',
      rum: 'Rum',
      vodka: 'Vodka',
      aperitifs: 'Aperitifs/Amari',
      liqueurs: 'Liqueurs',
      rtds: 'RTDs',
      wine: 'Wine'
    };
    const hasCategories = Object.entries(cats).some(([_, v]) => v && String(v).trim());
    if (hasCategories) {
      html += `
    <div class="section">
      <h2 class="section-title">Category-Level Tactics</h2>
      <div class="profile-grid">
        ${Object.entries(cats).filter(([_, v]) => v && String(v).trim()).map(([key, value]) => `
          <div class="profile-item">
            <label>${categoryLabels[key] || key}</label>
            <value>${escapeHtml(String(value))}</value>
          </div>
        `).join('')}
      </div>
    </div>
`;
    }
  }

  // Section 2.4: Cocktail Program Tactics
  if (analysis.cocktailProgramTactics && Array.isArray(analysis.cocktailProgramTactics) && analysis.cocktailProgramTactics.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Cocktail Program Tactics</h2>
      ${analysis.cocktailProgramTactics.map((t: string) => `<div class="list-item">${escapeHtml(t)}</div>`).join('')}
    </div>
`;
  }

  // Section 2.5: Back-Bar Tactics
  if (analysis.backBarTactics && Array.isArray(analysis.backBarTactics) && analysis.backBarTactics.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Back-Bar Tactics</h2>
      ${analysis.backBarTactics.map((t: string) => `<div class="list-item">${escapeHtml(t)}</div>`).join('')}
    </div>
`;
  }

  // Section 2.6: Wine Program Tactics
  if (analysis.wineProgramTactics && Array.isArray(analysis.wineProgramTactics) && analysis.wineProgramTactics.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Wine Program Tactics</h2>
      ${analysis.wineProgramTactics.map((t: string) => `<div class="list-item">${escapeHtml(t)}</div>`).join('')}
    </div>
`;
  }

  // Section 2.7: Buyer Psychology & Relationship Tactics
  if (analysis.buyerPsychology && Array.isArray(analysis.buyerPsychology) && analysis.buyerPsychology.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Buyer Psychology & Relationship Tactics</h2>
      ${analysis.buyerPsychology.map((t: string) => `
        <div style="background: #fef3c7; padding: 12px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #f59e0b;">
          ${escapeHtml(t)}
        </div>
      `).join('')}
    </div>
`;
  }

  // Section 2.8: Company Incentive Tactics
  if (analysis.companyIncentiveTactics && Array.isArray(analysis.companyIncentiveTactics) && analysis.companyIncentiveTactics.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Company Incentive & Trade Program Tactics</h2>
      ${analysis.companyIncentiveTactics.map((t: string) => `
        <div style="background: #d1fae5; padding: 12px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #10b981;">
          ${escapeHtml(t)}
        </div>
      `).join('')}
    </div>
`;
  }

  // Section 2.9: 30/60/90 Day Tactical Roadmap
  if (analysis.followUpRoadmap && typeof analysis.followUpRoadmap === 'object') {
    const roadmap = analysis.followUpRoadmap;
    const hasRoadmap = (roadmap.thirtyDays && roadmap.thirtyDays.length > 0) || 
                       (roadmap.sixtyDays && roadmap.sixtyDays.length > 0) || 
                       (roadmap.ninetyDays && roadmap.ninetyDays.length > 0);
    if (hasRoadmap) {
      html += `
    <div class="section">
      <h2 class="section-title">30/60/90 Day Tactical Roadmap</h2>
      ${roadmap.thirtyDays && roadmap.thirtyDays.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #10b981;">30 Days - Immediate Actions:</strong>
          ${roadmap.thirtyDays.map((t: string) => `<div class="list-item">${escapeHtml(t)}</div>`).join('')}
        </div>
      ` : ''}
      ${roadmap.sixtyDays && roadmap.sixtyDays.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #f59e0b;">60 Days - Development & Engagement:</strong>
          ${roadmap.sixtyDays.map((t: string) => `<div class="list-item">${escapeHtml(t)}</div>`).join('')}
        </div>
      ` : ''}
      ${roadmap.ninetyDays && roadmap.ninetyDays.length > 0 ? `
        <div>
          <strong style="color: #3b82f6;">90 Days - Expansion & Penetration:</strong>
          ${roadmap.ninetyDays.map((t: string) => `<div class="list-item">${escapeHtml(t)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
    }
  }

  // Legacy: Sales Tactics (opening line, pitch focus, sample lines) - kept for backwards compatibility
  if (analysis.salesTactics) {
    const tactics = analysis.salesTactics;
    const hasSalesTactics = tactics.openingLine || 
                            (tactics.pitchFocus && tactics.pitchFocus.length > 0) || 
                            (tactics.sampleLines && tactics.sampleLines.length > 0);
    if (hasSalesTactics) {
      html += `
    <div class="section">
      <h2 class="section-title">Opening & Pitch Strategy</h2>
      ${tactics.openingLine ? `
        <div style="margin-bottom: 16px;">
          <strong>Opening Line:</strong>
          <div style="background: #f0f7ff; padding: 12px; border-radius: 6px; margin: 8px 0; font-style: italic;">
            "${escapeHtml(tactics.openingLine)}"
          </div>
        </div>
      ` : ''}
      ${tactics.positioningAngle ? `
        <div style="margin-bottom: 16px;">
          <strong>Positioning Angle:</strong>
          <p style="color: #555;">${escapeHtml(tactics.positioningAngle)}</p>
        </div>
      ` : ''}
      ${tactics.pitchFocus && tactics.pitchFocus.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong>Pitch Focus Areas:</strong>
          ${tactics.pitchFocus.map((p: string) => `<div class="list-item">${escapeHtml(p)}</div>`).join('')}
        </div>
      ` : ''}
      ${tactics.sampleLines && tactics.sampleLines.length > 0 ? `
        <div>
          <strong>Sample Lines:</strong>
          ${tactics.sampleLines.map((l: string) => `
            <div style="background: #f0f7ff; padding: 12px; border-radius: 6px; margin: 8px 0; font-style: italic;">
              "${escapeHtml(l)}"
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
`;
    }
  }

  // Strategic Questions (kept at end as discovery questions)
  if (normalized.strategicQuestions.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Discovery Questions</h2>
      ${normalized.strategicQuestions.map((q: string, i: number) => `
        <div class="list-item"><strong>${i + 1}.</strong> ${escapeHtml(q)}</div>
      `).join('')}
    </div>
`;
  }

  // SECTION 3: ANALYSIS
  html += `
    <!-- SECTION 3: ANALYSIS -->
    <div class="report-section-header page-break">
      3. Analysis <span class="stage-badge">Opportunities & Products</span>
    </div>
`;

  // Menu Structure & Category Breakdown (Stage 3)
  if (analysis.menuStructureBreakdown) {
    const menu = analysis.menuStructureBreakdown;
    html += `
    <div class="section">
      <h2 class="section-title">Menu Structure & Category Breakdown</h2>
      <div class="profile-grid">
        <div class="profile-item"><label>Total Cocktails</label><value>${menu.totalCocktails || 'N/A'}</value></div>
        <div class="profile-item"><label>Menu Style</label><value>${escapeHtml(menu.menuStyle || 'N/A')}</value></div>
      </div>
      ${menu.dominantCategories && menu.dominantCategories.length > 0 ? `
        <p style="margin: 12px 0;"><strong>Dominant Categories:</strong> ${menu.dominantCategories.map((c: string) => escapeHtml(c)).join(', ')}</p>
      ` : ''}
      ${menu.classicsVsSignatures ? `
        <p style="margin: 8px 0;"><strong>Classics vs Signatures:</strong> ${escapeHtml(menu.classicsVsSignatures)}</p>
      ` : ''}
      ${menu.seasonalDirection ? `
        <p style="margin: 8px 0;"><strong>Seasonal Direction:</strong> ${escapeHtml(menu.seasonalDirection)}</p>
      ` : ''}
      ${menu.consistencyNotes ? `
        <p style="margin: 8px 0; color: #666;">${escapeHtml(menu.consistencyNotes)}</p>
      ` : ''}
    </div>
`;
  }

  // Category Gaps & Opportunities (Stage 3)
  if (analysis.categoryGapsOpportunities) {
    const gaps = analysis.categoryGapsOpportunities;
    html += `
    <div class="section">
      <h2 class="section-title">Category Gaps & Opportunities</h2>`;
    
    if (gaps.completelyMissing && gaps.completelyMissing.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          <strong style="color: #ef4444;">Completely Missing:</strong>
          ${gaps.completelyMissing.map((item: any) => `
            <div class="product-card" style="border-left: 3px solid #ef4444;">
              <h4>${escapeHtml(typeof item === 'string' ? item : item.category || 'Category')}</h4>
              ${item.whyItMatters ? `<p>${escapeHtml(item.whyItMatters)}</p>` : ''}
            </div>
          `).join('')}
        </div>`;
    }
    
    if (gaps.underrepresented && gaps.underrepresented.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          <strong style="color: #f59e0b;">Underrepresented:</strong>
          ${gaps.underrepresented.map((item: any) => `
            <div class="product-card" style="border-left: 3px solid #f59e0b;">
              <h4>${escapeHtml(typeof item === 'string' ? item : item.category || 'Category')}</h4>
              ${item.whyItMatters ? `<p>${escapeHtml(item.whyItMatters)}</p>` : ''}
            </div>
          `).join('')}
        </div>`;
    }
    
    if (gaps.competitorDominated && gaps.competitorDominated.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          <strong style="color: #8b5cf6;">Competitor Dominated:</strong>
          ${gaps.competitorDominated.map((item: any) => `
            <div class="product-card" style="border-left: 3px solid #8b5cf6;">
              <h4>${escapeHtml(typeof item === 'string' ? item : item.category || 'Category')}</h4>
              ${item.whyItMatters ? `<p>${escapeHtml(item.whyItMatters)}</p>` : ''}
            </div>
          `).join('')}
        </div>`;
    }
    
    if (gaps.priceTierImbalance) {
      html += `
        <div style="background: #fef3c7; padding: 12px; border-radius: 6px; margin-top: 12px;">
          <strong>Price Tier Imbalance:</strong>
          <p style="margin: 4px 0 0 0;">${escapeHtml(gaps.priceTierImbalance)}</p>
        </div>`;
    }
    
    html += `
    </div>
`;
  }

  // Competitive Landscape (Stage 3 - more detailed than competitionAnalysis)
  if (analysis.competitiveLandscape) {
    const landscape = analysis.competitiveLandscape;
    html += `
    <div class="section">
      <h2 class="section-title">Competitive Landscape</h2>`;
    
    if (landscape.frequentCompetitors && landscape.frequentCompetitors.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          <strong>Frequent Competitors:</strong>
          ${landscape.frequentCompetitors.map((c: any) => `
            <div class="product-card">
              <h4>${escapeHtml(c.brand || c.brandName || c)}</h4>
              ${c.category ? `<p><strong>Category:</strong> ${escapeHtml(c.category)}</p>` : ''}
              ${c.presence ? `<p>${escapeHtml(c.presence)}</p>` : ''}
            </div>
          `).join('')}
        </div>`;
    }
    
    if (landscape.vulnerableSpots && landscape.vulnerableSpots.length > 0) {
      html += `
        <div style="background: #d1fae5; padding: 12px; border-radius: 6px; margin-bottom: 16px;">
          <strong style="color: #059669;">Vulnerable Spots (Our Opportunity):</strong>
          <ul style="margin: 8px 0; padding-left: 20px;">
            ${landscape.vulnerableSpots.map((spot: string) => `<li>${escapeHtml(spot)}</li>`).join('')}
          </ul>
        </div>`;
    }
    
    if (landscape.newAdditions && landscape.newAdditions.length > 0) {
      html += `
        <p><strong>New Additions:</strong> ${landscape.newAdditions.map((a: string) => escapeHtml(a)).join(', ')}</p>`;
    }
    
    if (landscape.growingCategories && landscape.growingCategories.length > 0) {
      html += `
        <p><strong>Growing Categories:</strong> ${landscape.growingCategories.map((c: string) => escapeHtml(c)).join(', ')}</p>`;
    }
    
    if (landscape.shrinkingCategories && landscape.shrinkingCategories.length > 0) {
      html += `
        <p><strong>Shrinking Categories:</strong> ${landscape.shrinkingCategories.map((c: string) => escapeHtml(c)).join(', ')}</p>`;
    }
    
    html += `
    </div>
`;
  }

  // Price Positioning (Stage 3)
  if (analysis.pricePositioning) {
    const pricing = analysis.pricePositioning;
    html += `
    <div class="section">
      <h2 class="section-title">Price Positioning & Pour Cost</h2>`;
    
    if (pricing.priceBands && pricing.priceBands.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          <strong>Price Tiers:</strong>
          ${pricing.priceBands.map((band: any) => `
            <div class="product-card">
              <h4>${escapeHtml(band.tier || 'Tier')}: ${escapeHtml(band.range || '')}</h4>
              ${band.examples ? `<p>${escapeHtml(band.examples)}</p>` : ''}
            </div>
          `).join('')}
        </div>`;
    }
    
    if (pricing.marginDriverCategories && pricing.marginDriverCategories.length > 0) {
      html += `
        <p><strong>Margin Drivers:</strong> ${pricing.marginDriverCategories.map((c: string) => escapeHtml(c)).join(', ')}</p>`;
    }
    
    if (pricing.unusualPricing && pricing.unusualPricing.length > 0) {
      html += `
        <p><strong>Notable Pricing:</strong> ${pricing.unusualPricing.map((p: string) => escapeHtml(p)).join('; ')}</p>`;
    }
    
    if (pricing.higherMarginOpportunities && pricing.higherMarginOpportunities.length > 0) {
      html += `
        <div style="background: #d1fae5; padding: 12px; border-radius: 6px; margin-top: 12px;">
          <strong style="color: #059669;">Higher Margin Opportunities:</strong>
          <ul style="margin: 8px 0; padding-left: 20px;">
            ${pricing.higherMarginOpportunities.map((opp: string) => `<li>${escapeHtml(opp)}</li>`).join('')}
          </ul>
        </div>`;
    }
    
    html += `
    </div>
`;
  }

  // Wine List Analysis (Stage 3)
  if (analysis.wineListAnalysis) {
    const wine = analysis.wineListAnalysis;
    html += `
    <div class="section">
      <h2 class="section-title">Wine List Analysis</h2>
      <div class="profile-grid">
        ${wine.btgStructure ? `<div class="profile-item"><label>BTG Structure</label><value>${escapeHtml(wine.btgStructure)}</value></div>` : ''}
        ${wine.varietalBalance ? `<div class="profile-item"><label>Varietal Balance</label><value>${escapeHtml(wine.varietalBalance)}</value></div>` : ''}
      </div>
      ${wine.regionFocus ? `
        <p style="margin: 12px 0;"><strong>Region Focus:</strong> ${escapeHtml(wine.regionFocus)}</p>
      ` : ''}
      ${wine.bottlePricingTiers ? `
        <p style="margin: 8px 0;"><strong>Bottle Pricing:</strong> ${escapeHtml(wine.bottlePricingTiers)}</p>
      ` : ''}
      ${wine.seasonalAlignment ? `
        <p style="margin: 8px 0;"><strong>Seasonal Alignment:</strong> ${escapeHtml(wine.seasonalAlignment)}</p>
      ` : ''}
      ${wine.placementOpportunities && wine.placementOpportunities.length > 0 ? `
        <div style="background: #fdf2f8; padding: 12px; border-radius: 6px; margin-top: 12px;">
          <strong style="color: #be185d;">Placement Opportunities:</strong>
          <ul style="margin: 8px 0; padding-left: 20px;">
            ${wine.placementOpportunities.map((opp: string) => `<li>${escapeHtml(opp)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
    </div>
`;
  }

  // Back-Bar Analysis (Stage 3)
  if (analysis.backBarAnalysis) {
    const bar = analysis.backBarAnalysis;
    html += `
    <div class="section">
      <h2 class="section-title">Back-Bar Analysis</h2>
      <div class="profile-grid">
        ${bar.categoryStrength ? `<div class="profile-item"><label>Category Strength</label><value>${escapeHtml(bar.categoryStrength)}</value></div>` : ''}
        ${bar.priceTierEmphasis ? `<div class="profile-item"><label>Price Tier Focus</label><value>${escapeHtml(bar.priceTierEmphasis)}</value></div>` : ''}
      </div>
      ${bar.spaceAvailable ? `
        <p style="margin: 12px 0;"><strong>Space Available:</strong> ${escapeHtml(bar.spaceAvailable)}</p>
      ` : ''}
      ${bar.brandDominance && bar.brandDominance.length > 0 ? `
        <p style="margin: 8px 0;"><strong>Dominant Brands:</strong> ${bar.brandDominance.map((b: string) => escapeHtml(b)).join(', ')}</p>
      ` : ''}
      ${bar.missingFoundationalSpirits && bar.missingFoundationalSpirits.length > 0 ? `
        <div style="background: #fef3c7; padding: 12px; border-radius: 6px; margin: 12px 0;">
          <strong style="color: #b45309;">Missing Foundational Spirits:</strong>
          <ul style="margin: 8px 0; padding-left: 20px;">
            ${bar.missingFoundationalSpirits.map((s: string) => `<li>${escapeHtml(s)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
      ${bar.replacementOpportunities && bar.replacementOpportunities.length > 0 ? `
        <div style="background: #d1fae5; padding: 12px; border-radius: 6px; margin: 12px 0;">
          <strong style="color: #059669;">Replacement Opportunities:</strong>
          <ul style="margin: 8px 0; padding-left: 20px;">
            ${bar.replacementOpportunities.map((r: string) => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
      ${bar.connectionToMenuConcept ? `
        <p style="margin: 8px 0; color: #666; font-style: italic;">${escapeHtml(bar.connectionToMenuConcept)}</p>
      ` : ''}
    </div>
`;
  }

  // Historical Evolution (Stage 3)
  if (analysis.historicalEvolution) {
    const history = analysis.historicalEvolution;
    html += `
    <div class="section">
      <h2 class="section-title">Historical Evolution</h2>`;
    
    if (history.addedSkus && history.addedSkus.length > 0) {
      html += `<p><strong>Added SKUs:</strong> ${history.addedSkus.map((s: string) => escapeHtml(s)).join(', ')}</p>`;
    }
    if (history.removedSkus && history.removedSkus.length > 0) {
      html += `<p><strong>Removed SKUs:</strong> ${history.removedSkus.map((s: string) => escapeHtml(s)).join(', ')}</p>`;
    }
    if (history.priceChanges && history.priceChanges.length > 0) {
      html += `<p><strong>Price Changes:</strong> ${history.priceChanges.map((p: string) => escapeHtml(p)).join('; ')}</p>`;
    }
    if (history.categoryExpansions && history.categoryExpansions.length > 0) {
      html += `<p><strong>Category Expansions:</strong> ${history.categoryExpansions.map((c: string) => escapeHtml(c)).join(', ')}</p>`;
    }
    if (history.priorRecommendationsActedOn && history.priorRecommendationsActedOn.length > 0) {
      html += `
        <div style="background: #dbeafe; padding: 12px; border-radius: 6px; margin: 12px 0;">
          <strong style="color: #1d4ed8;">Prior Recommendations Acted On:</strong>
          <ul style="margin: 8px 0; padding-left: 20px;">
            ${history.priorRecommendationsActedOn.map((r: string) => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
        </div>`;
    }
    if (history.trajectoryAnalysis) {
      html += `
        <p style="margin-top: 12px;"><strong>Trajectory:</strong> ${escapeHtml(history.trajectoryAnalysis)}</p>`;
    }
    
    html += `
    </div>
`;
  }

  // Opportunity Map (use normalized - handles both array format from Stage 3 and object format)
  if (normalized.opportunityMap) {
    const opp = normalized.opportunityMap;
    html += `
    <div class="section">
      <h2 class="section-title">Opportunity Map</h2>`;
    
    // Check if opportunityMap is an array (Stage 3 format - supports both opportunityMap and opportunityMapDetailed field names)
    if (Array.isArray(opp)) {
      html += opp.map((item: any) => `
        <div class="product-card">
          <h4>${escapeHtml(item.cocktailName || item.category || item.name || 'Opportunity')}</h4>
          ${item.gapIdentified ? `<p><strong>Gap:</strong> ${escapeHtml(item.gapIdentified)}</p>` : ''}
          ${item.currentSpirit ? `<p><strong>Current:</strong> ${escapeHtml(item.currentSpirit)}</p>` : ''}
          ${item.suggestedProduct ? `<p><strong>Suggested:</strong> ${escapeHtml(item.suggestedProduct)}</p>` : ''}
          ${item.portfolioBrands && item.portfolioBrands.length > 0 ? `<p><strong>Portfolio Brands:</strong> ${item.portfolioBrands.join(', ')}</p>` : ''}
          ${item.reasonItFits ? `<p><strong>Why It Fits:</strong> ${escapeHtml(item.reasonItFits)}</p>` : ''}
          ${item.positioningTobuyer ? `<p><strong>Pitch:</strong> ${escapeHtml(item.positioningTobuyer)}</p>` : ''}
          ${item.rationale ? `<p>${escapeHtml(item.rationale)}</p>` : ''}
          ${item.opportunityType ? `<p style="font-size: 11px; color: #6b7280;"><em>Type: ${escapeHtml(item.opportunityType)}</em></p>` : ''}
        </div>
      `).join('');
    } else {
      // Object format with immediateOpportunities, shortTermOpportunities, longTermOpportunities
      html += `
      ${opp.immediateOpportunities && opp.immediateOpportunities.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #10b981;">Immediate Opportunities:</strong>
          ${opp.immediateOpportunities.map((o: string) => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
      ${opp.shortTermOpportunities && opp.shortTermOpportunities.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #f59e0b;">Short-Term Opportunities:</strong>
          ${opp.shortTermOpportunities.map((o: string) => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
      ${opp.longTermOpportunities && opp.longTermOpportunities.length > 0 ? `
        <div>
          <strong style="color: #3b82f6;">Long-Term Opportunities:</strong>
          ${opp.longTermOpportunities.map((o: string) => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}`;
    }
    
    html += `
    </div>
`;
  }

  // Recommended Products / Priority Product Focus (use normalized - handles Stage 3 ProductFocus format and legacy format)
  if (normalized.recommendedProducts.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Priority Product Focus</h2>
      ${normalized.recommendedProducts.map((product: any) => `
        <div class="product-card">
          ${product.category ? `<span class="category">${escapeHtml(product.category)}</span>` : ''}
          <h4>${escapeHtml(product.skuName || product.productName || product.name || 'Product')}</h4>
          ${product.description ? `<p>${escapeHtml(product.description)}</p>` : ''}
          ${product.bestUseCase || product.whyRecommend ? `<p><strong>Best Use Case:</strong> ${escapeHtml(product.bestUseCase || product.whyRecommend)}</p>` : ''}
          ${product.talkingAngle ? `<p><strong>Talking Angle:</strong> ${escapeHtml(product.talkingAngle)}</p>` : ''}
          ${product.suggestedPosition ? `<p><strong>Position:</strong> ${escapeHtml(product.suggestedPosition)}</p>` : ''}
          ${product.pricingGuidance ? `<p><strong>Pricing:</strong> ${escapeHtml(product.pricingGuidance)}</p>` : ''}
          ${product.whyItFits ? `<p><strong>Why It Fits:</strong> ${escapeHtml(product.whyItFits)}</p>` : ''}
          ${product.menuPitch || product.pitch ? `<p><strong>Pitch:</strong> ${escapeHtml(product.menuPitch || product.pitch)}</p>` : ''}
          ${product.relevantCocktails && product.relevantCocktails.length > 0 ? `<p><strong>Relevant Cocktails:</strong> ${product.relevantCocktails.join(', ')}</p>` : ''}
          ${product.substitutionTarget ? `<p><strong>Substitution Target:</strong> ${escapeHtml(product.substitutionTarget)}</p>` : ''}
        </div>
      `).join('')}
    </div>
`;
  }

  // Competition Analysis (use normalized - handles Stage 3 topCompetitors format and legacy format)
  if (normalized.competitionAnalysis) {
    const comp = normalized.competitionAnalysis;
    html += `
    <div class="section">
      <h2 class="section-title">Competition Analysis</h2>`;
    
    // Handle topCompetitors array (Stage 3 format)
    if (comp.topCompetitors && comp.topCompetitors.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          <strong>Competitor Brands on Menu:</strong>
          ${comp.topCompetitors.map((c: any) => `
            <div class="product-card">
              <h4>${escapeHtml(c.brandName || c.brand || c)}</h4>
              ${c.category ? `<p><strong>Category:</strong> ${escapeHtml(c.category)}</p>` : ''}
              ${c.mentions ? `<p><strong>Menu Mentions:</strong> ${c.mentions}</p>` : ''}
              ${c.ourSubstitute ? `<p><strong>Our Substitute:</strong> ${escapeHtml(c.ourSubstitute)}</p>` : ''}
              ${c.substitutionRationale ? `<p>${escapeHtml(c.substitutionRationale)}</p>` : ''}
              ${c.targetCocktails && c.targetCocktails.length > 0 ? `<p><strong>Target Cocktails:</strong> ${c.targetCocktails.join(', ')}</p>` : ''}
            </div>
          `).join('')}
        </div>`;
    }
    
    // Handle legacy currentBrands format
    if (comp.currentBrands && comp.currentBrands.length > 0 && !comp.topCompetitors) {
      html += `
        <p><strong>Current Brands on Menu:</strong> ${comp.currentBrands.map((b: string) => escapeHtml(b)).join(', ')}</p>`;
    }
    
    // Handle costComparison (Stage 3 format)
    if (comp.costComparison) {
      html += `
        <p style="margin-top: 12px;"><strong>Cost Comparison:</strong> ${escapeHtml(comp.costComparison)}</p>`;
    }
    
    // Handle legacy displacementTargets format
    if (comp.displacementTargets && comp.displacementTargets.length > 0) {
      html += `
        <div style="margin-top: 12px;">
          <strong>Displacement Targets:</strong>
          ${comp.displacementTargets.map((t: any) => `
            <div class="product-card">
              <h4>${escapeHtml(t.brand || t)}</h4>
              ${t.reason ? `<p>${escapeHtml(t.reason)}</p>` : ''}
              ${t.replacementSuggestion ? `<p><strong>Replace with:</strong> ${escapeHtml(t.replacementSuggestion)}</p>` : ''}
            </div>
          `).join('')}
        </div>`;
    }
    
    html += `
    </div>
`;
  }

  // Pour Cost Analysis (use normalized - handles Stage 3 format and legacy format)
  if (normalized.pourCostAnalysis) {
    const pour = normalized.pourCostAnalysis;
    html += `
    <div class="section">
      <h2 class="section-title">Pour Cost Analysis</h2>`;
    
    // Handle Stage 3 format with targetBenchmark and cocktails array
    if (pour.targetBenchmark) {
      html += `
        <p><strong>Target Benchmark:</strong> ${escapeHtml(pour.targetBenchmark)}</p>`;
    }
    
    if (pour.cocktails && pour.cocktails.length > 0) {
      html += `
        <div style="margin-top: 16px;">
          <strong>Cocktail Pour Costs:</strong>
          ${pour.cocktails.map((c: any) => `
            <div class="product-card">
              <h4>${escapeHtml(c.cocktailName || c.name)}</h4>
              ${c.menuPrice ? `<p><strong>Menu Price:</strong> ${escapeHtml(c.menuPrice)}</p>` : ''}
              ${c.estimatedCost ? `<p><strong>Est. Cost:</strong> ${escapeHtml(c.estimatedCost)}</p>` : ''}
              ${c.estimatedPourCost || c.pourCost ? `<p><strong>Pour Cost:</strong> ${escapeHtml(c.estimatedPourCost || c.pourCost)}</p>` : ''}
              ${c.profitabilityTag ? `<p><strong>Status:</strong> ${escapeHtml(c.profitabilityTag)}</p>` : ''}
            </div>
          `).join('')}
        </div>`;
    }
    
    if (pour.overallNotes) {
      html += `
        <p style="margin-top: 12px;"><strong>Notes:</strong> ${escapeHtml(pour.overallNotes)}</p>`;
    }
    
    // Handle legacy format
    if (!pour.cocktails && !pour.targetBenchmark) {
      html += `
      <div class="profile-grid">
        ${pour.spiritCategory ? `<div class="profile-item"><label>Category</label><value>${escapeHtml(pour.spiritCategory)}</value></div>` : ''}
        ${pour.currentBrand ? `<div class="profile-item"><label>Current Brand</label><value>${escapeHtml(pour.currentBrand)}</value></div>` : ''}
        ${pour.suggestedBrand ? `<div class="profile-item"><label>Suggested Brand</label><value>${escapeHtml(pour.suggestedBrand)}</value></div>` : ''}
        ${pour.pourCostPercentage ? `<div class="profile-item"><label>Pour Cost %</label><value>${pour.pourCostPercentage}%</value></div>` : ''}
      </div>
      ${pour.potentialSavings ? `<p style="margin-top: 12px;"><strong>Potential Savings:</strong> ${escapeHtml(pour.potentialSavings)}</p>` : ''}
      ${pour.recommendations && pour.recommendations.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Recommendations:</strong>
          ${pour.recommendations.map((r: string) => `<div class="list-item">${escapeHtml(r)}</div>`).join('')}
        </div>
      ` : ''}`;
    }
    
    html += `
    </div>
`;
  }

  // Considerations & Constraints (Stage 3)
  if (analysis.considerationsConstraints) {
    const constraints = analysis.considerationsConstraints;
    html += `
    <div class="section">
      <h2 class="section-title">Considerations & Constraints</h2>
      ${constraints.licensing ? `<p><strong>Licensing:</strong> ${escapeHtml(constraints.licensing)}</p>` : ''}
      ${constraints.space ? `<p><strong>Space:</strong> ${escapeHtml(constraints.space)}</p>` : ''}
      ${constraints.priceSensitivity ? `<p><strong>Price Sensitivity:</strong> ${escapeHtml(constraints.priceSensitivity)}</p>` : ''}
      ${constraints.operationalFit ? `<p><strong>Operations:</strong> ${escapeHtml(constraints.operationalFit)}</p>` : ''}
      ${constraints.menuDirectionMismatches && constraints.menuDirectionMismatches.length > 0 ? `
        <div style="background: #fef3c7; padding: 12px; border-radius: 6px; margin-top: 12px;">
          <strong style="color: #b45309;">Menu Direction Mismatches:</strong>
          <ul style="margin: 8px 0; padding-left: 20px;">
            ${constraints.menuDirectionMismatches.map((m: string) => `<li>${escapeHtml(m)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
    </div>
`;
  }

  // NEW Stage 3 Enhanced Sections: Threat Analysis
  if (analysis.threatAnalysis) {
    const threat = analysis.threatAnalysis;
    html += `
    <div class="section">
      <h2 class="section-title">Threat Analysis</h2>
      ${threat.primaryThreats && threat.primaryThreats.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #dc2626;">Primary Threats:</strong>
          ${threat.primaryThreats.map((t: any) => `
            <div class="product-card" style="border-left: 3px solid #dc2626;">
              <h4>${escapeHtml(t.threat)}</h4>
              ${t.impactLevel ? `<span class="category" style="background: ${t.impactLevel === 'HIGH' ? '#dc2626' : t.impactLevel === 'MEDIUM' ? '#f59e0b' : '#22c55e'};">${t.impactLevel}</span>` : ''}
              ${t.mitigation ? `<p style="margin-top: 8px;"><strong>Mitigation:</strong> ${escapeHtml(t.mitigation)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${threat.competitorMoves && threat.competitorMoves.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Competitor Moves to Watch:</strong>
          ${threat.competitorMoves.map((m: string) => `<div class="list-item">${escapeHtml(m)}</div>`).join('')}
        </div>
      ` : ''}
      ${threat.marketShifts ? `<p style="margin-top: 12px;"><strong>Market Shifts:</strong> ${escapeHtml(threat.marketShifts)}</p>` : ''}
    </div>
`;
  }

  // NEW Stage 3: Flavor Architecture Mapping
  if (analysis.flavorArchitectureMapping) {
    const flavor = analysis.flavorArchitectureMapping;
    html += `
    <div class="section">
      <h2 class="section-title">Flavor Architecture Mapping</h2>
      ${flavor.dominantProfiles && flavor.dominantProfiles.length > 0 ? `
        <p><strong>Dominant Flavor Profiles:</strong> ${flavor.dominantProfiles.map((p: string) => escapeHtml(p)).join(', ')}</p>
      ` : ''}
      ${flavor.missingProfiles && flavor.missingProfiles.length > 0 ? `
        <p style="color: #dc2626;"><strong>Missing Profiles:</strong> ${flavor.missingProfiles.map((p: string) => escapeHtml(p)).join(', ')}</p>
      ` : ''}
      ${flavor.recommendations && flavor.recommendations.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Recommendations:</strong>
          ${flavor.recommendations.map((r: any) => `
            <div class="product-card" style="border-left: 3px solid #667eea;">
              <h4>${escapeHtml(r.profile || r.recommendation || '')}</h4>
              ${r.suggestedProducts ? `<p><strong>Products:</strong> ${escapeHtml(r.suggestedProducts)}</p>` : ''}
              ${r.rationale ? `<p>${escapeHtml(r.rationale)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${flavor.cuisineAlignment ? `<p style="margin-top: 12px;"><strong>Cuisine Alignment:</strong> ${escapeHtml(flavor.cuisineAlignment)}</p>` : ''}
    </div>
`;
  }

  // NEW Stage 3: Category Opportunity Heatmap
  if (analysis.categoryOpportunityHeatmap) {
    const heatmap = analysis.categoryOpportunityHeatmap;
    const categories = Object.entries(heatmap);
    if (categories.length > 0) {
      html += `
    <div class="section">
      <h2 class="section-title">Category Opportunity Heatmap</h2>
      <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
        ${categories.map(([category, data]: [string, any]) => `
          <div class="profile-item" style="border-left: 4px solid ${data.score === 'HIGH' ? '#22c55e' : data.score === 'MEDIUM' ? '#f59e0b' : '#dc2626'};">
            <label>${escapeHtml(category)}</label>
            <value style="color: ${data.score === 'HIGH' ? '#22c55e' : data.score === 'MEDIUM' ? '#f59e0b' : '#dc2626'}; font-weight: 600;">${data.score || 'N/A'}</value>
            ${data.rationale ? `<p style="font-size: 12px; color: #666; margin-top: 4px;">${escapeHtml(data.rationale)}</p>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
`;
    }
  }

  // NEW Stage 3: Trend & Seasonality Integration
  if (analysis.trendSeasonalityIntegration) {
    const trend = analysis.trendSeasonalityIntegration;
    html += `
    <div class="section">
      <h2 class="section-title">Trend & Seasonality Insights</h2>
      ${trend.currentTrends && trend.currentTrends.length > 0 ? `
        <div style="margin-bottom: 12px;">
          <strong>Current Industry Trends:</strong>
          ${trend.currentTrends.map((t: string) => `<div class="list-item">${escapeHtml(t)}</div>`).join('')}
        </div>
      ` : ''}
      ${trend.seasonalConsiderations ? `<p><strong>Seasonal Considerations:</strong> ${escapeHtml(trend.seasonalConsiderations)}</p>` : ''}
      ${trend.upcomingOpportunities && trend.upcomingOpportunities.length > 0 ? `
        <div style="margin-top: 12px; background: #f0fff4; padding: 12px; border-radius: 6px;">
          <strong style="color: #0d8a4a;">Upcoming Opportunities:</strong>
          ${trend.upcomingOpportunities.map((o: string) => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
      ${trend.menuEvolutionSuggestions ? `<p style="margin-top: 12px;"><strong>Menu Evolution:</strong> ${escapeHtml(trend.menuEvolutionSuggestions)}</p>` : ''}
    </div>
`;
  }

  // SECTION 4: WINE DEEP DIVE (Stage 4)
  if (analysis.wineDeepDive) {
    const wine = analysis.wineDeepDive;
    html += `
    <!-- SECTION 4: WINE DEEP DIVE -->
    <div class="report-section-header page-break">
      4. Wine Deep Dive <span class="stage-badge">Wine Intelligence</span>
    </div>
`;

    // Wine Program Summary
    if (wine.wineProgramSummary) {
      const summary = wine.wineProgramSummary;
      html += `
    <div class="section">
      <h2 class="section-title">Wine Program Overview</h2>
      <div class="profile-grid">
        <div class="profile-item"><label>Total Wines Listed</label><value>${summary.totalWinesListed || 'N/A'}</value></div>
        <div class="profile-item"><label>BTG vs Bottle Ratio</label><value>${escapeHtml(summary.btgVsBottleRatio || 'N/A')}</value></div>
      </div>
      ${summary.categoryBreakdown ? `
        <div style="margin-top: 16px;">
          <strong>Category Breakdown:</strong>
          <div class="profile-grid" style="margin-top: 8px;">
            <div class="profile-item"><label>Red</label><value>${summary.categoryBreakdown.red || 0}</value></div>
            <div class="profile-item"><label>White</label><value>${summary.categoryBreakdown.white || 0}</value></div>
            <div class="profile-item"><label>Rosé</label><value>${summary.categoryBreakdown.rose || 0}</value></div>
            <div class="profile-item"><label>Sparkling</label><value>${summary.categoryBreakdown.sparkling || 0}</value></div>
          </div>
        </div>
      ` : ''}
      ${summary.topRegions && summary.topRegions.length > 0 ? `
        <p style="margin-top: 12px;"><strong>Top Regions:</strong> ${summary.topRegions.map((r: string) => escapeHtml(r)).join(', ')}</p>
      ` : ''}
      ${summary.topVarietals && summary.topVarietals.length > 0 ? `
        <p><strong>Top Varietals:</strong> ${summary.topVarietals.map((v: string) => escapeHtml(v)).join(', ')}</p>
      ` : ''}
      ${summary.topOpportunities && summary.topOpportunities.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Top Opportunities:</strong>
          ${summary.topOpportunities.map((o: string) => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // Gap Analysis
    if (wine.gapAnalysis) {
      const gaps = wine.gapAnalysis;
      html += `
    <div class="section">
      <h2 class="section-title">Wine Gap Analysis</h2>
      ${gaps.missingVarietals && gaps.missingVarietals.length > 0 ? `
        <p><strong>Missing Varietals:</strong> ${gaps.missingVarietals.map((v: string) => escapeHtml(v)).join(', ')}</p>
      ` : ''}
      ${gaps.missingRegions && gaps.missingRegions.length > 0 ? `
        <p><strong>Missing Regions:</strong> ${gaps.missingRegions.map((r: string) => escapeHtml(r)).join(', ')}</p>
      ` : ''}
      ${gaps.missingPricePoints && gaps.missingPricePoints.length > 0 ? `
        <p><strong>Missing Price Points:</strong> ${gaps.missingPricePoints.map((p: string) => escapeHtml(p)).join(', ')}</p>
      ` : ''}
      ${gaps.btgGaps && gaps.btgGaps.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>BTG Gaps:</strong>
          ${gaps.btgGaps.map((g: string) => `<div class="list-item">${escapeHtml(g)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // List Architecture & Pricing
    if (wine.listArchitecture) {
      const arch = wine.listArchitecture;
      html += `
    <div class="section">
      <h2 class="section-title">Pricing & List Architecture</h2>
      <div class="profile-grid">
        ${arch.averageGlassPrice ? `<div class="profile-item"><label>Avg Glass Price</label><value>${escapeHtml(arch.averageGlassPrice)}</value></div>` : ''}
        ${arch.averageBottleMarkup ? `<div class="profile-item"><label>Avg Bottle Markup</label><value>${escapeHtml(arch.averageBottleMarkup)}</value></div>` : ''}
        ${arch.priceLadderClarity ? `<div class="profile-item"><label>Price Ladder</label><value>${escapeHtml(arch.priceLadderClarity)}</value></div>` : ''}
      </div>
      ${arch.underpricedSkus && arch.underpricedSkus.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Underpriced SKUs (Opportunities):</strong>
          ${arch.underpricedSkus.map((s: any) => `
            <div class="product-card">
              <h4>${escapeHtml(s.sku)}</h4>
              ${s.issue ? `<p><strong>Issue:</strong> ${escapeHtml(s.issue)}</p>` : ''}
              ${s.suggestion ? `<p><strong>Suggestion:</strong> ${escapeHtml(s.suggestion)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // Tactical Sales Recommendations
    if (wine.tacticalRecommendations) {
      const tactics = wine.tacticalRecommendations;
      html += `
    <div class="section">
      <h2 class="section-title">Tactical Sales Recommendations</h2>
      ${tactics.fillTheGapPlays && tactics.fillTheGapPlays.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #dc2626;">Fill-the-Gap Plays</strong>
          ${tactics.fillTheGapPlays.map((play: any) => `
            <div class="product-card">
              <h4>${escapeHtml(play.opportunity)}</h4>
              <p><strong>SKU:</strong> ${escapeHtml(play.suggestedSku)} • ${escapeHtml(play.placement)}</p>
              <p style="font-style: italic; color: #666;">${escapeHtml(play.pitch)}</p>
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${tactics.tradeUpOpportunities && tactics.tradeUpOpportunities.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #059669;">Trade-Up Opportunities</strong>
          ${tactics.tradeUpOpportunities.map((trade: any) => `
            <div class="product-card">
              <h4>${escapeHtml(trade.currentSku)} → ${escapeHtml(trade.upgradeSku)}</h4>
              <p><strong>Benefit:</strong> ${escapeHtml(trade.benefit)}</p>
              ${trade.marginImprovement ? `<p><strong>Margin Improvement:</strong> ${escapeHtml(trade.marginImprovement)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${tactics.portfolioFitSuggestions && tactics.portfolioFitSuggestions.length > 0 ? `
        <div>
          <strong style="color: #7c3aed;">Portfolio Fit Suggestions</strong>
          ${tactics.portfolioFitSuggestions.map((fit: any) => `
            <div class="product-card">
              <h4>${escapeHtml(fit.sku)}</h4>
              ${fit.fit ? `<p>${escapeHtml(fit.fit)}</p>` : ''}
              ${fit.opportunity ? `<p>${escapeHtml(fit.opportunity)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // Competitor Presence
    if (wine.competitorPresence) {
      const comp = wine.competitorPresence;
      html += `
    <div class="section">
      <h2 class="section-title">Wine Competitor Analysis</h2>
      ${comp.dominantDistributors && comp.dominantDistributors.length > 0 ? `
        <p><strong>Dominant Distributors:</strong> ${comp.dominantDistributors.map((d: string) => escapeHtml(d)).join(', ')}</p>
      ` : ''}
      ${comp.crunchAdvantages && comp.crunchAdvantages.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Our Advantages:</strong>
          ${comp.crunchAdvantages.map((a: string) => `<div class="list-item">${escapeHtml(a)}</div>`).join('')}
        </div>
      ` : ''}
      ${comp.replacementOpportunities && comp.replacementOpportunities.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Replacement Opportunities:</strong>
          ${comp.replacementOpportunities.map((r: any) => `
            <div class="product-card">
              <h4>${escapeHtml(r.currentSku)} → ${escapeHtml(r.suggestedSku)}</h4>
              <p>${escapeHtml(r.reason)}</p>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // NEW Stage 4: Revenue Modeling
    if (wine.revenueModeling) {
      const revenue = wine.revenueModeling;
      html += `
    <div class="section">
      <h2 class="section-title">Revenue Modeling</h2>
      ${revenue.examples && revenue.examples.length > 0 ? `
        <div style="margin-bottom: 16px;">
          ${revenue.examples.map((ex: any) => `
            <div class="product-card" style="background: #f0fff4; border-left: 3px solid #22c55e;">
              <h4 style="color: #0d8a4a;">${escapeHtml(ex.scenario)}</h4>
              <div class="profile-grid">
                ${ex.profitPerGlass ? `<div class="profile-item"><label>Profit/Glass</label><value style="color: #22c55e;">${escapeHtml(ex.profitPerGlass)}</value></div>` : ''}
                ${ex.estimatedDailySales ? `<div class="profile-item"><label>Est. Daily Sales</label><value>${escapeHtml(ex.estimatedDailySales)}</value></div>` : ''}
                ${ex.weeklyRevenue ? `<div class="profile-item"><label>Weekly Revenue</label><value style="color: #22c55e; font-weight: 600;">${escapeHtml(ex.weeklyRevenue)}</value></div>` : ''}
                ${ex.marginImprovement ? `<div class="profile-item"><label>Margin Improvement</label><value>${escapeHtml(ex.marginImprovement)}</value></div>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${revenue.tradeUpRoi ? `
        <div style="background: #fffbeb; padding: 12px; border-radius: 6px; margin-top: 12px;">
          <strong style="color: #b8860b;">Trade-Up ROI:</strong>
          <p style="margin: 4px 0 0 0;">${escapeHtml(revenue.tradeUpRoi)}</p>
        </div>
      ` : ''}
      ${revenue.overallImpact ? `<p style="margin-top: 12px;"><strong>Overall Impact:</strong> ${escapeHtml(revenue.overallImpact)}</p>` : ''}
    </div>
`;
    }

    // NEW Stage 4: Seasonal Wine Opportunities
    if (wine.seasonalOpportunities) {
      const seasonal = wine.seasonalOpportunities;
      html += `
    <div class="section">
      <h2 class="section-title">Seasonal Wine Opportunities</h2>
      ${seasonal.currentSeason ? `<p><strong>Current Season Focus:</strong> ${escapeHtml(seasonal.currentSeason)}</p>` : ''}
      ${seasonal.upcomingShifts ? `<p><strong>Upcoming Shifts:</strong> ${escapeHtml(seasonal.upcomingShifts)}</p>` : ''}
      ${seasonal.holidayOpportunities && seasonal.holidayOpportunities.length > 0 ? `
        <div style="margin-top: 12px; background: #fff5f5; padding: 12px; border-radius: 6px;">
          <strong style="color: #dc2626;">Holiday Opportunities:</strong>
          ${seasonal.holidayOpportunities.map((o: string) => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
      ${seasonal.culinaryAlignment ? `<p style="margin-top: 12px;"><strong>Culinary Alignment:</strong> ${escapeHtml(seasonal.culinaryAlignment)}</p>` : ''}
      ${seasonal.timingRecommendations && seasonal.timingRecommendations.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Timing Recommendations:</strong>
          ${seasonal.timingRecommendations.map((t: string) => `<div class="list-item">${escapeHtml(t)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // NEW: Food & Wine Pairing Analysis
    if (wine.foodWinePairing) {
      const pairing = wine.foodWinePairing;
      html += `
    <div class="section">
      <h2 class="section-title">Food & Wine Pairing Analysis</h2>
      ${pairing.alignmentQuality ? `<p><strong>Current Alignment:</strong> ${escapeHtml(pairing.alignmentQuality)}</p>` : ''}
      ${pairing.topPairings && pairing.topPairings.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong style="color: #22c55e;">Top Dish-Wine Pairings:</strong>
          ${pairing.topPairings.map((p: any) => `
            <div class="product-card" style="border-left: 3px solid #22c55e;">
              <h4>${escapeHtml(p.dish || '')} + ${escapeHtml(p.wine || '')}</h4>
              ${p.why ? `<p>${escapeHtml(p.why)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${pairing.missingPairings && pairing.missingPairings.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong style="color: #f59e0b;">Missing Pairings (Opportunity):</strong>
          ${pairing.missingPairings.map((p: any) => `
            <div class="product-card" style="border-left: 3px solid #f59e0b;">
              <h4>${escapeHtml(p.dish || '')}</h4>
              <p><strong>Add:</strong> ${escapeHtml(p.suggestedWine || '')}</p>
              ${p.rationale ? `<p>${escapeHtml(p.rationale)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${pairing.staffTrainingNotes && pairing.staffTrainingNotes.length > 0 ? `
        <div style="margin-top: 12px; background: #f0f7ff; padding: 12px; border-radius: 6px;">
          <strong>Staff Training Notes:</strong>
          ${pairing.staffTrainingNotes.map((n: string) => `<div class="list-item">${escapeHtml(n)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // NEW: Guest Behavior Insights
    if (wine.guestBehaviorInsights) {
      const guest = wine.guestBehaviorInsights;
      html += `
    <div class="section">
      <h2 class="section-title">Guest Behavior Insights</h2>
      ${guest.likelyPreferences ? `<p><strong>Guest Preferences:</strong> ${escapeHtml(guest.likelyPreferences)}</p>` : ''}
      ${guest.cuisineInfluence ? `<p><strong>Cuisine Influence:</strong> ${escapeHtml(guest.cuisineInfluence)}</p>` : ''}
      ${guest.priceTierBehavior ? `<p><strong>Price Behavior:</strong> ${escapeHtml(guest.priceTierBehavior)}</p>` : ''}
      ${guest.regionalTrends ? `<p><strong>Regional Trends:</strong> ${escapeHtml(guest.regionalTrends)}</p>` : ''}
      ${guest.dishSpecificPredictions && guest.dishSpecificPredictions.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Dish-Specific Wine Predictions:</strong>
          ${guest.dishSpecificPredictions.map((p: any) => `
            <div class="product-card">
              <h4>When guests order: ${escapeHtml(p.dish || '')}</h4>
              <p>They'll likely want: ${escapeHtml(p.likelyWineChoice || '')}</p>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // NEW: Flavor Architecture Mapping
    if (wine.flavorArchitectureMapping) {
      const flavor = wine.flavorArchitectureMapping;
      html += `
    <div class="section">
      <h2 class="section-title">Flavor Architecture Mapping</h2>
      ${flavor.cuisineFlavorProfile ? `
        <div style="background: linear-gradient(135deg, #f0f7ff 0%, #fff 100%); padding: 12px; border-radius: 6px; margin-bottom: 12px;">
          <strong style="color: #667eea;">Cuisine Flavor Profile:</strong>
          <p style="margin: 4px 0 0 0;">${escapeHtml(flavor.cuisineFlavorProfile)}</p>
        </div>
      ` : ''}
      <div class="profile-grid">
        ${flavor.acidityNeeds ? `<div class="profile-item"><label>Acidity Needs</label><value>${escapeHtml(flavor.acidityNeeds)}</value></div>` : ''}
        ${flavor.salinityNeeds ? `<div class="profile-item"><label>Salinity/Mineral</label><value>${escapeHtml(flavor.salinityNeeds)}</value></div>` : ''}
        ${flavor.herbalNeeds ? `<div class="profile-item"><label>Herbal Notes</label><value>${escapeHtml(flavor.herbalNeeds)}</value></div>` : ''}
        ${flavor.textureMatching ? `<div class="profile-item"><label>Texture/Weight</label><value>${escapeHtml(flavor.textureMatching)}</value></div>` : ''}
      </div>
      ${flavor.recommendedVarietals && flavor.recommendedVarietals.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Recommended Varietals by Cuisine Match:</strong>
          ${flavor.recommendedVarietals.map((v: any) => `
            <div class="product-card" style="border-left: 3px solid #667eea;">
              <h4>${escapeHtml(v.varietal || '')}</h4>
              <p><strong>Why:</strong> ${escapeHtml(v.cuisineMatch || '')}</p>
              ${v.specificDishes && v.specificDishes.length > 0 ? `<p><strong>Pairs with:</strong> ${v.specificDishes.map((d: string) => escapeHtml(d)).join(', ')}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // NEW: Competitive Positioning
    if (wine.competitivePositioning) {
      const comp = wine.competitivePositioning;
      html += `
    <div class="section">
      <h2 class="section-title">Competitive Positioning</h2>
      ${comp.segmentComparison ? `<p><strong>Segment Comparison:</strong> ${escapeHtml(comp.segmentComparison)}</p>` : ''}
      ${comp.neighborhoodContext ? `<p><strong>Neighborhood Context:</strong> ${escapeHtml(comp.neighborhoodContext)}</p>` : ''}
      ${comp.trendAlignment ? `<p><strong>Trend Alignment:</strong> ${escapeHtml(comp.trendAlignment)}</p>` : ''}
      ${comp.differentiationOpportunities && comp.differentiationOpportunities.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong style="color: #22c55e;">Differentiation Opportunities:</strong>
          ${comp.differentiationOpportunities.map((o: string) => `<div class="list-item" style="color: #22c55e;">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // NEW: Risk Assessment
    if (wine.riskAssessment) {
      const risk = wine.riskAssessment;
      html += `
    <div class="section">
      <h2 class="section-title">Wine Program Risk Assessment</h2>
      ${risk.risks && risk.risks.length > 0 ? `
        ${risk.risks.map((r: any) => `
          <div class="product-card" style="border-left: 3px solid ${r.severity === 'high' ? '#dc2626' : r.severity === 'medium' ? '#f59e0b' : '#22c55e'};">
            <h4 style="color: ${r.severity === 'high' ? '#dc2626' : r.severity === 'medium' ? '#f59e0b' : '#22c55e'};">${escapeHtml(r.risk || '')}</h4>
            <span class="category" style="background: ${r.severity === 'high' ? '#dc2626' : r.severity === 'medium' ? '#f59e0b' : '#22c55e'};">${(r.severity || 'medium').toUpperCase()}</span>
            ${r.solution ? `<p style="margin-top: 8px;"><strong>Solution:</strong> ${escapeHtml(r.solution)}</p>` : ''}
          </div>
        `).join('')}
      ` : ''}
      ${risk.quickWins && risk.quickWins.length > 0 ? `
        <div style="margin-top: 16px; background: #f0fff4; padding: 12px; border-radius: 6px;">
          <strong style="color: #22c55e;">Quick Wins:</strong>
          ${risk.quickWins.map((w: string) => `<div class="list-item">${escapeHtml(w)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // NEW: BTG vs Bottle Strategy
    if (wine.btgVsBottleStrategy) {
      const btg = wine.btgVsBottleStrategy;
      html += `
    <div class="section">
      <h2 class="section-title">BTG vs Bottle Strategy</h2>
      ${btg.btgAdditions && btg.btgAdditions.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #3b82f6;">By-the-Glass Additions (Volume Drivers):</strong>
          ${btg.btgAdditions.map((b: any) => `
            <div class="product-card" style="border-left: 3px solid #3b82f6;">
              <h4>${escapeHtml(b.wine || '')}</h4>
              <p>${escapeHtml(b.rationale || '')}</p>
              ${b.pairingNote ? `<p><strong>Pairs with:</strong> ${escapeHtml(b.pairingNote)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${btg.bottleOnlyAdditions && btg.bottleOnlyAdditions.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #8b5cf6;">Bottle-Only Additions (Prestige):</strong>
          ${btg.bottleOnlyAdditions.map((b: any) => `
            <div class="product-card" style="border-left: 3px solid #8b5cf6;">
              <h4>${escapeHtml(b.wine || '')}</h4>
              <p>${escapeHtml(b.rationale || '')}</p>
              ${b.occasionNote ? `<p><strong>Occasion:</strong> ${escapeHtml(b.occasionNote)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${btg.seasonalLto && btg.seasonalLto.length > 0 ? `
        <div>
          <strong style="color: #f59e0b;">Seasonal/LTO Recommendations:</strong>
          ${btg.seasonalLto.map((s: any) => `
            <div class="product-card" style="border-left: 3px solid #f59e0b;">
              <h4>${escapeHtml(s.wine || '')}</h4>
              <p><strong>Timing:</strong> ${escapeHtml(s.timing || '')}</p>
              ${s.rationale ? `<p>${escapeHtml(s.rationale)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
`;
    }

    // NEW: First 3 Moves Action Plan
    if (wine.firstThreeMoves && wine.firstThreeMoves.length > 0) {
      html += `
    <div class="section">
      <h2 class="section-title">First 3 Moves - Action Plan</h2>
      <div style="background: linear-gradient(135deg, #f0f7ff 0%, #fff5f5 100%); padding: 16px; border-radius: 8px;">
        ${wine.firstThreeMoves.map((move: any) => `
          <div class="action-item" style="margin-bottom: 12px; padding: 12px; background: white; border-radius: 6px; border-left: 4px solid ${move.priority === 1 ? '#22c55e' : move.priority === 2 ? '#3b82f6' : '#8b5cf6'};">
            <h4 style="color: ${move.priority === 1 ? '#22c55e' : move.priority === 2 ? '#3b82f6' : '#8b5cf6'};">Move #${move.priority}: ${escapeHtml(move.action || '')}</h4>
            ${move.rationale ? `<p><strong>Why:</strong> ${escapeHtml(move.rationale)}</p>` : ''}
            ${move.foodPairing ? `<p><strong>Food Pairing:</strong> ${escapeHtml(move.foodPairing)}</p>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
`;
    }

    // NEW: Storytelling Hooks
    if (wine.storytellingHooks && wine.storytellingHooks.length > 0) {
      html += `
    <div class="section">
      <h2 class="section-title">Somm-Level Storytelling Hooks</h2>
      ${wine.storytellingHooks.map((hook: any) => `
        <div class="product-card" style="background: #fefce8; border-left: 3px solid #b8860b;">
          <h4 style="color: #b8860b;">${escapeHtml(hook.wine || '')}</h4>
          <p style="font-style: italic;">"${escapeHtml(hook.story || '')}"</p>
          ${hook.guestAppeal ? `<p><strong>Guest Appeal:</strong> ${escapeHtml(hook.guestAppeal)}</p>` : ''}
        </div>
      `).join('')}
    </div>
`;
    }

    // NEW: Guest Experience Outcome
    if (wine.guestExperienceOutcome) {
      const exp = wine.guestExperienceOutcome;
      html += `
    <div class="section">
      <h2 class="section-title">Guest Experience Outcome</h2>
      ${exp.overall ? `
        <div style="background: linear-gradient(135deg, #f0fff4 0%, #fff 100%); padding: 16px; border-radius: 8px; margin-bottom: 16px;">
          <p style="font-size: 15px; font-weight: 500; color: #22c55e; margin: 0;">${escapeHtml(exp.overall)}</p>
        </div>
      ` : ''}
      ${exp.specificImprovements && exp.specificImprovements.length > 0 ? `
        ${exp.specificImprovements.map((imp: any) => `
          <div class="product-card">
            <h4>${escapeHtml(imp.recommendation || '')}</h4>
            <p style="color: #22c55e;"><strong>Guest Experience:</strong> ${escapeHtml(imp.guestExperience || '')}</p>
          </div>
        `).join('')}
      ` : ''}
    </div>
`;
    }
  }

  // SECTION 5: PREPARATION (was Section 4)
  html += `
    <!-- SECTION 5: PREPARATION -->
    <div class="report-section-header page-break">
      5. Preparation <span class="stage-badge">Meeting Prep</span>
    </div>
`;

  // Quick Account Snapshot (Stage 5)
  if (analysis.quickAccountSnapshot) {
    const snap = analysis.quickAccountSnapshot;
    html += `
    <div class="section">
      <h2 class="section-title">Quick Account Snapshot</h2>
      ${snap.venue ? `<p><strong>Venue:</strong> ${escapeHtml(snap.venue)}</p>` : ''}
      ${snap.menuDirection ? `<p><strong>Menu Direction:</strong> ${escapeHtml(snap.menuDirection)}</p>` : ''}
      ${snap.backBar ? `<p><strong>Back-Bar:</strong> ${escapeHtml(snap.backBar)}</p>` : ''}
      ${snap.license ? `<p><strong>License:</strong> ${escapeHtml(snap.license)}</p>` : ''}
      ${snap.neighborhood ? `<p><strong>Neighborhood:</strong> ${escapeHtml(snap.neighborhood)}</p>` : ''}
      ${snap.publicPerception ? `<p><strong>Public Perception:</strong> ${escapeHtml(snap.publicPerception)}</p>` : ''}
    </div>
`;
  }

  // Today's Top 3 Sales Objectives (Stage 5)
  if (analysis.todaysTop3Objectives && analysis.todaysTop3Objectives.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Today's Top 3 Sales Objectives</h2>
      ${analysis.todaysTop3Objectives.map((obj: string, i: number) => `
        <div class="action-item">
          <p><strong>${i + 1}.</strong> ${escapeHtml(obj)}</p>
        </div>
      `).join('')}
    </div>
`;
  }

  // Primary Opportunity Highlights (Stage 5)
  if (analysis.primaryOpportunityHighlights && analysis.primaryOpportunityHighlights.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Primary Opportunity Highlights</h2>
      ${analysis.primaryOpportunityHighlights.map((opp: any) => `
        <div class="product-card" style="border-left: 3px solid #be185d;">
          <h4>${escapeHtml(opp.headline || opp.opportunity || '')}</h4>
          ${opp.brand ? `<p style="color: #be185d; font-weight: 500;">${escapeHtml(opp.brand)}</p>` : ''}
          ${opp.rationale ? `<p>${escapeHtml(opp.rationale)}</p>` : ''}
          ${opp.benefit ? `<p><strong>Benefit:</strong> ${escapeHtml(opp.benefit)}</p>` : ''}
        </div>
      `).join('')}
    </div>
`;
  }

  // Competitor Check (Stage 5)
  if (analysis.competitorCheck) {
    const check = analysis.competitorCheck;
    html += `
    <div class="section">
      <h2 class="section-title">Competitor Check</h2>
      ${check.dominant ? `<p><strong>Dominant:</strong> ${escapeHtml(check.dominant)}</p>` : ''}
      ${check.gaps ? `<p><strong>Gaps:</strong> ${escapeHtml(check.gaps)}</p>` : ''}
      ${check.weakPoints ? `<p><strong>Weak Points:</strong> ${escapeHtml(check.weakPoints)}</p>` : ''}
    </div>
`;
  }

  // Buyer Profile & Meeting Approach (Stage 5)
  if (analysis.buyerProfileMeetingApproach) {
    const buyer = analysis.buyerProfileMeetingApproach;
    html += `
    <div class="section">
      <h2 class="section-title">Buyer Profile & Meeting Approach</h2>
      ${buyer.howTheyThink ? `<p><strong>How They Think:</strong> ${escapeHtml(buyer.howTheyThink)}</p>` : ''}
      ${buyer.whatTheyValue ? `<p><strong>What They Value:</strong> ${escapeHtml(buyer.whatTheyValue)}</p>` : ''}
      ${buyer.messaging ? `<p><strong>Messaging:</strong> ${escapeHtml(buyer.messaging)}</p>` : ''}
      ${buyer.avoid ? `<p style="color: #dc2626;"><strong>Avoid:</strong> ${escapeHtml(buyer.avoid)}</p>` : ''}
      ${buyer.approach ? `<p><strong>Approach:</strong> ${escapeHtml(buyer.approach)}</p>` : ''}
    </div>
`;
  }

  // Prior Report Follow-Up (Stage 5)
  if (analysis.priorReportFollowUp) {
    const prior = analysis.priorReportFollowUp;
    html += `
    <div class="section">
      <h2 class="section-title">Prior Report Follow-Up</h2>
      ${typeof prior === 'string' ? `<p>${escapeHtml(prior)}</p>` : ''}
      ${prior.summary ? `<p>${escapeHtml(prior.summary)}</p>` : ''}
      ${prior.itemsToFollowUp && prior.itemsToFollowUp.length > 0 ? `
        <ul style="margin: 8px 0; padding-left: 20px;">
          ${prior.itemsToFollowUp.map((item: string) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      ` : ''}
    </div>
`;
  }

  // Quick Pitches (Stage 5)
  if (analysis.quickPitches && analysis.quickPitches.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Quick Pitches</h2>
      ${analysis.quickPitches.map((pitch: any) => `
        <div class="product-card">
          <h4 style="color: #1a73e8;">${escapeHtml(pitch.productName || pitch.sku || '')}</h4>
          ${pitch.pitch ? `<p>${escapeHtml(pitch.pitch)}</p>` : ''}
        </div>
      `).join('')}
    </div>
`;
  }

  // Suggested Meeting Flow (Stage 5)
  if (analysis.suggestedMeetingFlow) {
    const flow = analysis.suggestedMeetingFlow;
    html += `
    <div class="section">
      <h2 class="section-title">Suggested Meeting Flow</h2>
      ${flow.open ? `<p><strong>1. Open:</strong> ${escapeHtml(flow.open)}</p>` : ''}
      ${flow.validate ? `<p><strong>2. Validate:</strong> ${escapeHtml(flow.validate)}</p>` : ''}
      ${flow.opportunity ? `<p><strong>3. Opportunity:</strong> ${escapeHtml(flow.opportunity)}</p>` : ''}
      ${flow.presentSku ? `<p><strong>4. Present SKU:</strong> ${escapeHtml(flow.presentSku)}</p>` : ''}
      ${flow.close ? `<p><strong>5. Close:</strong> ${escapeHtml(flow.close)}</p>` : ''}
    </div>
`;
  }

  // Activation Ideas (Stage 5)
  if (analysis.activationIdeas && analysis.activationIdeas.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Activation Ideas</h2>
      ${analysis.activationIdeas.map((idea: any) => `
        <div class="product-card" style="background: #f0f7ff;">
          <h4 style="color: #1a73e8;">${escapeHtml(idea.title || idea.name || '')}</h4>
          ${idea.description ? `<p>${escapeHtml(idea.description)}</p>` : ''}
          ${idea.featuredBrands && idea.featuredBrands.length > 0 ? `
            <p><strong>Featured Brands:</strong> ${idea.featuredBrands.map((b: string) => escapeHtml(b)).join(', ')}</p>
          ` : ''}
          ${idea.targetAudience ? `<p><strong>Target Audience:</strong> ${escapeHtml(idea.targetAudience)}</p>` : ''}
          ${idea.timing ? `<p><strong>Timing:</strong> ${escapeHtml(idea.timing)}</p>` : ''}
          ${idea.expectedOutcome ? `<p><strong>Expected Outcome:</strong> ${escapeHtml(idea.expectedOutcome)}</p>` : ''}
        </div>
      `).join('')}
    </div>
`;
  }

  // Pre-Meeting Checklist (use normalized array)
  if (normalized.preMeetingChecklist.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Pre-Meeting Checklist</h2>
      ${normalized.preMeetingChecklist.map((item: string, i: number) => `
        <div class="action-item">
          <p><strong>${i + 1}.</strong> ${escapeHtml(item)}</p>
        </div>
      `).join('')}
    </div>
`;
  }

  // Custom Cocktail Suggestions (use normalized array)
  if (normalized.customCocktails.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Custom Cocktail Suggestions</h2>
      ${normalized.customCocktails.map((cocktail: any) => `
        <div class="cocktail-card">
          <h4>${escapeHtml(cocktail.name)}</h4>
          <div class="cocktail-details">
            ${cocktail.ingredients && cocktail.ingredients.length > 0 ? `<p><strong>Ingredients:</strong> ${cocktail.ingredients.map((i: string) => escapeHtml(i)).join(', ')}</p>` : ''}
            ${cocktail.method ? `<p><strong>Method:</strong> ${escapeHtml(cocktail.method)}</p>` : ''}
            ${cocktail.glassware ? `<p><strong>Glassware:</strong> ${escapeHtml(cocktail.glassware)}</p>` : ''}
            ${cocktail.garnish ? `<p><strong>Garnish:</strong> ${escapeHtml(cocktail.garnish)}</p>` : ''}
            ${cocktail.suggestedPrice ? `<p><strong>Suggested Price:</strong> ${escapeHtml(cocktail.suggestedPrice)}</p>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
`;
  }

  // Deal Structure
  if (analysis.dealStructure) {
    const deal = analysis.dealStructure;
    html += `
    <div class="section">
      <h2 class="section-title">Deal Structure</h2>
      ${deal.proposedTerms ? `<p><strong>Proposed Terms:</strong> ${escapeHtml(deal.proposedTerms)}</p>` : ''}
      ${deal.pricingStrategy ? `<p><strong>Pricing Strategy:</strong> ${escapeHtml(deal.pricingStrategy)}</p>` : ''}
      ${deal.volumeCommitments ? `<p><strong>Volume Commitments:</strong> ${escapeHtml(deal.volumeCommitments)}</p>` : ''}
      ${deal.incentivesToOffer && deal.incentivesToOffer.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Incentives to Offer:</strong>
          ${deal.incentivesToOffer.map((i: string) => `<div class="list-item">${escapeHtml(i)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
  }

  // Follow-Up Plan - handle both string and array formats
  if (analysis.followUpPlan) {
    let followUpContent = '';
    
    if (typeof analysis.followUpPlan === 'string') {
      // If it's a string, display it as formatted text
      followUpContent = `<div class="snapshot-box" style="white-space: pre-line;">${escapeHtml(analysis.followUpPlan)}</div>`;
    } else if (Array.isArray(analysis.followUpPlan) && analysis.followUpPlan.length > 0) {
      // If it's an array, map through the steps
      followUpContent = analysis.followUpPlan.map((step: any, i: number) => `
        <div class="action-item">
          <p><strong>Step ${i + 1}:</strong> ${escapeHtml(typeof step === 'string' ? step : step.action || step.description || '')}</p>
          ${step.timeline ? `<p style="font-size: 13px; color: #666;">Timeline: ${escapeHtml(step.timeline)}</p>` : ''}
        </div>
      `).join('');
    }
    
    if (followUpContent) {
      html += `
    <div class="section">
      <h2 class="section-title">Follow-Up Plan</h2>
      ${followUpContent}
    </div>
`;
    }
  }

  // NEW Stage 5: Implementation Sequence
  if (analysis.implementationSequence) {
    const impl = analysis.implementationSequence;
    html += `
    <div class="section">
      <h2 class="section-title">Implementation Sequence</h2>
      ${impl.week1 ? `
        <div class="product-card" style="border-left: 3px solid #22c55e;">
          <h4 style="color: #22c55e;">Week 1: ${escapeHtml(impl.week1.focus || 'Initial Phase')}</h4>
          ${impl.week1.actions && impl.week1.actions.length > 0 ? `
            <ul style="margin: 8px 0; padding-left: 20px;">
              ${impl.week1.actions.map((a: string) => `<li>${escapeHtml(a)}</li>`).join('')}
            </ul>
          ` : ''}
        </div>
      ` : ''}
      ${impl.week2 ? `
        <div class="product-card" style="border-left: 3px solid #3b82f6;">
          <h4 style="color: #3b82f6;">Week 2: ${escapeHtml(impl.week2.focus || 'Build Phase')}</h4>
          ${impl.week2.actions && impl.week2.actions.length > 0 ? `
            <ul style="margin: 8px 0; padding-left: 20px;">
              ${impl.week2.actions.map((a: string) => `<li>${escapeHtml(a)}</li>`).join('')}
            </ul>
          ` : ''}
        </div>
      ` : ''}
      ${impl.week3to4 ? `
        <div class="product-card" style="border-left: 3px solid #8b5cf6;">
          <h4 style="color: #8b5cf6;">Weeks 3-4: ${escapeHtml(impl.week3to4.focus || 'Expansion Phase')}</h4>
          ${impl.week3to4.actions && impl.week3to4.actions.length > 0 ? `
            <ul style="margin: 8px 0; padding-left: 20px;">
              ${impl.week3to4.actions.map((a: string) => `<li>${escapeHtml(a)}</li>`).join('')}
            </ul>
          ` : ''}
        </div>
      ` : ''}
      ${impl.successMetrics && impl.successMetrics.length > 0 ? `
        <div style="margin-top: 16px; background: #f0f7ff; padding: 12px; border-radius: 6px;">
          <strong style="color: #1a73e8;">Success Metrics:</strong>
          ${impl.successMetrics.map((m: string) => `<div class="list-item">${escapeHtml(m)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
  }

  // NEW Stage 5: Staff Training Micro-Scripts
  if (analysis.staffTrainingMicroScripts && analysis.staffTrainingMicroScripts.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Staff Training Micro-Scripts</h2>
      ${analysis.staffTrainingMicroScripts.map((script: any) => `
        <div class="product-card" style="background: #fefce8;">
          <h4 style="color: #b8860b;">${escapeHtml(script.product || script.sku || 'Product')}</h4>
          ${script.situation ? `<p><strong>Situation:</strong> ${escapeHtml(script.situation)}</p>` : ''}
          ${script.script ? `
            <div style="background: white; padding: 12px; border-radius: 6px; margin-top: 8px; border-left: 3px solid #f59e0b;">
              <p style="font-style: italic; margin: 0;">"${escapeHtml(script.script)}"</p>
            </div>
          ` : ''}
          ${script.followUp ? `<p style="margin-top: 8px; font-size: 13px; color: #666;"><strong>Follow-up:</strong> ${escapeHtml(script.followUp)}</p>` : ''}
        </div>
      `).join('')}
    </div>
`;
  }

  // NEW Stage 5: Backbar Efficiency Intelligence
  if (analysis.backbarEfficiencyIntelligence) {
    const backbar = analysis.backbarEfficiencyIntelligence;
    html += `
    <div class="section">
      <h2 class="section-title">Backbar Efficiency Intelligence</h2>
      ${backbar.underperformingSkus && backbar.underperformingSkus.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #dc2626;">Underperforming SKUs:</strong>
          ${backbar.underperformingSkus.map((sku: any) => `
            <div class="product-card" style="border-left: 3px solid #dc2626;">
              <h4>${escapeHtml(sku.name || sku.sku || '')}</h4>
              ${sku.issue ? `<p>${escapeHtml(sku.issue)}</p>` : ''}
              ${sku.recommendation ? `<p style="color: #22c55e;"><strong>Recommendation:</strong> ${escapeHtml(sku.recommendation)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${backbar.consolidationOpportunities && backbar.consolidationOpportunities.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Consolidation Opportunities:</strong>
          ${backbar.consolidationOpportunities.map((c: string) => `<div class="list-item">${escapeHtml(c)}</div>`).join('')}
        </div>
      ` : ''}
      ${backbar.shelfSpaceOptimization ? `<p style="margin-top: 12px;"><strong>Shelf Space Optimization:</strong> ${escapeHtml(backbar.shelfSpaceOptimization)}</p>` : ''}
    </div>
`;
  }

  // NEW Stage 5: Menu Integration Roadmap
  if (analysis.menuIntegrationRoadmap) {
    const roadmap = analysis.menuIntegrationRoadmap;
    html += `
    <div class="section">
      <h2 class="section-title">Menu Integration Roadmap</h2>
      ${roadmap.immediateAdditions && roadmap.immediateAdditions.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #22c55e;">Immediate Additions:</strong>
          ${roadmap.immediateAdditions.map((a: any) => `
            <div class="product-card" style="border-left: 3px solid #22c55e;">
              <h4>${escapeHtml(a.item || a.sku || '')}</h4>
              ${a.placement ? `<p><strong>Placement:</strong> ${escapeHtml(a.placement)}</p>` : ''}
              ${a.price ? `<p><strong>Suggested Price:</strong> ${escapeHtml(a.price)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${roadmap.seasonalRotations && roadmap.seasonalRotations.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Seasonal Rotations:</strong>
          ${roadmap.seasonalRotations.map((r: string) => `<div class="list-item">${escapeHtml(r)}</div>`).join('')}
        </div>
      ` : ''}
      ${roadmap.menuDesignNotes ? `<p style="margin-top: 12px;"><strong>Menu Design Notes:</strong> ${escapeHtml(roadmap.menuDesignNotes)}</p>` : ''}
    </div>
`;
  }

  // NEW Stage 5: Upgraded Cocktail Variations
  if (analysis.upgradedCocktailVariations && analysis.upgradedCocktailVariations.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Upgraded Cocktail Variations</h2>
      ${analysis.upgradedCocktailVariations.map((cocktail: any) => `
        <div class="cocktail-card">
          <h4>${escapeHtml(cocktail.name || cocktail.cocktailName || '')}</h4>
          ${cocktail.originalVersion ? `<p><strong>Original:</strong> ${escapeHtml(cocktail.originalVersion)}</p>` : ''}
          ${cocktail.upgradedVersion ? `
            <div style="background: #f0fff4; padding: 12px; border-radius: 6px; margin-top: 8px;">
              <strong style="color: #22c55e;">Upgraded Version:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(cocktail.upgradedVersion)}</p>
            </div>
          ` : ''}
          ${cocktail.marginImprovement ? `<p style="margin-top: 8px;"><strong>Margin Improvement:</strong> <span style="color: #22c55e; font-weight: 600;">${escapeHtml(cocktail.marginImprovement)}</span></p>` : ''}
          ${cocktail.suggestedPrice ? `<p><strong>Suggested Price:</strong> ${escapeHtml(cocktail.suggestedPrice)}</p>` : ''}
        </div>
      `).join('')}
    </div>
`;
  }

  // Active Incentives
  if (analysis.incentives && analysis.incentives.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Active Incentives</h2>
      <div>
        ${analysis.incentives.map((inc: any) => `
          <span class="incentive-badge">${escapeHtml(inc.brandName || '')} - ${escapeHtml(inc.name)}</span>
        `).join('')}
      </div>
    </div>
`;
  }

  // SECTION 5: BRAND SPOTLIGHT
  html += `
    <!-- SECTION 6: BRAND SPOTLIGHT -->
    <div class="report-section-header page-break">
      6. Brand Spotlight <span class="stage-badge">Featured Brands</span>
    </div>
`;

  if (analysis.brandSpotlightByCategory || analysis.brandSpotlight) {
    const spotlight = analysis.brandSpotlightByCategory || analysis.brandSpotlight;
    const categories = ['spirits', 'wine', 'beer', 'rtd', 'na'] as const;
    const categoryLabels: Record<string, string> = {
      spirits: 'Spirits',
      wine: 'Wine',
      beer: 'Beer',
      rtd: 'Ready-to-Drink',
      na: 'Non-Alcoholic'
    };

    const blankMessage = (spotlight as any)?.blankMessage;
    const allEmpty = categories.every(cat => {
      const items = (spotlight as any)?.[cat];
      return !items || items === "NO BRAND SPONSORED" || (Array.isArray(items) && items.length === 0);
    });

    if (blankMessage || allEmpty) {
      html += `
    <div class="section">
      <div class="snapshot-box" style="text-align: center; padding: 30px; background: #f8f9fa; border-radius: 8px;">
        <p style="font-size: 16px; color: #666; margin: 0;">
          ${escapeHtml(blankMessage || "We're currently working with your company to bring incentives and promotions here. We'll keep you updated!")}
        </p>
      </div>
    </div>
`;
    } else {
      for (const cat of categories) {
        const items = (spotlight as any)?.[cat];
        if (items && items !== "NO BRAND SPONSORED" && Array.isArray(items) && items.length > 0) {
          html += `
    <div class="section">
      <h2 class="section-title">${categoryLabels[cat]}</h2>
      ${items.map((item: any) => `
        <div class="brand-spotlight-item" style="background: #fff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 16px; margin-bottom: 12px;">
          <h4 style="margin: 0 0 12px 0; color: #333;">${escapeHtml(item.brandName || '')}</h4>
          ${item.overview ? `<p style="margin: 8px 0;">${escapeHtml(item.overview)}</p>` : ''}
          ${item.venueFit || item.accountFit ? `
            <div style="background: #f0f7ff; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #1a73e8;">Why This Brand Fits:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.venueFit || item.accountFit)}</p>
            </div>
          ` : ''}
          ${item.menuImprovement ? `
            <div style="background: #f0fff4; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #0d8a4a;">How It Improves the Menu:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.menuImprovement)}</p>
            </div>
          ` : ''}
          ${item.productCatalog && item.productCatalog.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Recommended Products:</strong>
              <ul style="margin: 4px 0; padding-left: 20px;">
                ${item.productCatalog.map((p: any) => {
                  const productName = typeof p === 'string' ? p : (p.sku || p.name || p.productName || 'Product');
                  const description = p.description ? ` - ${escapeHtml(p.description)}` : '';
                  const price = p.price ? ` (${escapeHtml(p.price)})` : '';
                  return `<li><strong>${escapeHtml(productName)}</strong>${description}${price}</li>`;
                }).join('')}
              </ul>
            </div>
          ` : ''}
          ${item.menuPairings && item.menuPairings.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Menu Pairings:</strong>
              <p style="margin: 4px 0;">${item.menuPairings.map((p: any) => escapeHtml(typeof p === 'string' ? p : p.menuItem || p.name || '')).join(', ')}</p>
            </div>
          ` : ''}
          ${item.talkingPoints && item.talkingPoints.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Talking Points:</strong>
              <ul style="margin: 4px 0; padding-left: 20px;">
                ${item.talkingPoints.map((tp: any) => `<li>${escapeHtml(typeof tp === 'string' ? tp : tp.point || '')}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
          ${item.pitchStrategy ? `
            <div style="background: #fff8e6; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #b8860b;">Pitch Strategy:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.pitchStrategy)}</p>
            </div>
          ` : ''}
          ${item.businessCaseSummary ? `
            <div style="background: #f8f9fa; padding: 12px; border-radius: 6px; margin: 8px 0; border-left: 3px solid #667eea;">
              <strong style="color: #667eea;">Business Case Summary</strong>
              <div class="profile-grid" style="margin-top: 8px;">
                ${item.businessCaseSummary.margin ? `<div class="profile-item"><label>Margin</label><value>${escapeHtml(item.businessCaseSummary.margin)}</value></div>` : ''}
                ${item.businessCaseSummary.speed ? `<div class="profile-item"><label>Speed to Implement</label><value>${escapeHtml(item.businessCaseSummary.speed)}</value></div>` : ''}
                ${item.businessCaseSummary.storytelling ? `<div class="profile-item"><label>Storytelling</label><value>${escapeHtml(item.businessCaseSummary.storytelling)}</value></div>` : ''}
                ${item.businessCaseSummary.experience ? `<div class="profile-item"><label>Guest Experience</label><value>${escapeHtml(item.businessCaseSummary.experience)}</value></div>` : ''}
                ${item.businessCaseSummary.differentiation ? `<div class="profile-item"><label>Differentiation</label><value>${escapeHtml(item.businessCaseSummary.differentiation)}</value></div>` : ''}
              </div>
            </div>
          ` : ''}
          ${item.placementScenarios && item.placementScenarios.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Placement Scenarios:</strong>
              ${item.placementScenarios.map((ps: any) => `
                <div class="product-card" style="margin-top: 8px; border-left: 3px solid #3b82f6;">
                  <h4 style="color: #3b82f6;">${escapeHtml(ps.scenario || ps.name || '')}</h4>
                  ${ps.placement ? `<p><strong>Placement:</strong> ${escapeHtml(ps.placement)}</p>` : ''}
                  ${ps.expectedOutcome ? `<p style="color: #22c55e;"><strong>Expected Outcome:</strong> ${escapeHtml(ps.expectedOutcome)}</p>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}
          ${item.riskAssessment ? `
            <div style="background: #fef3c7; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #b45309;">Risk Assessment</strong>
              ${item.riskAssessment.risks && item.riskAssessment.risks.length > 0 ? `
                <ul style="margin: 8px 0; padding-left: 20px;">
                  ${item.riskAssessment.risks.map((r: any) => `<li>${escapeHtml(typeof r === 'string' ? r : r.risk || '')}</li>`).join('')}
                </ul>
              ` : ''}
              ${item.riskAssessment.mitigations && item.riskAssessment.mitigations.length > 0 ? `
                <div style="margin-top: 8px;">
                  <strong style="color: #22c55e;">Mitigations:</strong>
                  <ul style="margin: 4px 0; padding-left: 20px;">
                    ${item.riskAssessment.mitigations.map((m: string) => `<li>${escapeHtml(m)}</li>`).join('')}
                  </ul>
                </div>
              ` : ''}
            </div>
          ` : ''}
          ${item.fitScorecard ? `
            <div style="background: linear-gradient(135deg, #f0f7ff 0%, #fff 100%); padding: 12px; border-radius: 6px; margin: 8px 0; border: 1px solid #667eea;">
              <strong style="color: #667eea;">Fit Scorecard</strong>
              <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px;">
                ${item.fitScorecard.conceptFit !== undefined ? `
                  <div style="text-align: center; padding: 8px; background: white; border-radius: 4px;">
                    <div style="font-size: 20px; font-weight: 600; color: ${item.fitScorecard.conceptFit >= 7 ? '#22c55e' : item.fitScorecard.conceptFit >= 4 ? '#f59e0b' : '#dc2626'};">${item.fitScorecard.conceptFit}/10</div>
                    <div style="font-size: 11px; color: #666;">Concept Fit</div>
                  </div>
                ` : ''}
                ${item.fitScorecard.flavorFit !== undefined ? `
                  <div style="text-align: center; padding: 8px; background: white; border-radius: 4px;">
                    <div style="font-size: 20px; font-weight: 600; color: ${item.fitScorecard.flavorFit >= 7 ? '#22c55e' : item.fitScorecard.flavorFit >= 4 ? '#f59e0b' : '#dc2626'};">${item.fitScorecard.flavorFit}/10</div>
                    <div style="font-size: 11px; color: #666;">Flavor Fit</div>
                  </div>
                ` : ''}
                ${item.fitScorecard.versatility !== undefined ? `
                  <div style="text-align: center; padding: 8px; background: white; border-radius: 4px;">
                    <div style="font-size: 20px; font-weight: 600; color: ${item.fitScorecard.versatility >= 7 ? '#22c55e' : item.fitScorecard.versatility >= 4 ? '#f59e0b' : '#dc2626'};">${item.fitScorecard.versatility}/10</div>
                    <div style="font-size: 11px; color: #666;">Versatility</div>
                  </div>
                ` : ''}
                ${item.fitScorecard.operationalBenefit !== undefined ? `
                  <div style="text-align: center; padding: 8px; background: white; border-radius: 4px;">
                    <div style="font-size: 20px; font-weight: 600; color: ${item.fitScorecard.operationalBenefit >= 7 ? '#22c55e' : item.fitScorecard.operationalBenefit >= 4 ? '#f59e0b' : '#dc2626'};">${item.fitScorecard.operationalBenefit}/10</div>
                    <div style="font-size: 11px; color: #666;">Operational</div>
                  </div>
                ` : ''}
                ${item.fitScorecard.marginOpportunity !== undefined ? `
                  <div style="text-align: center; padding: 8px; background: white; border-radius: 4px;">
                    <div style="font-size: 20px; font-weight: 600; color: ${item.fitScorecard.marginOpportunity >= 7 ? '#22c55e' : item.fitScorecard.marginOpportunity >= 4 ? '#f59e0b' : '#dc2626'};">${item.fitScorecard.marginOpportunity}/10</div>
                    <div style="font-size: 11px; color: #666;">Margin</div>
                  </div>
                ` : ''}
                ${item.fitScorecard.guestAppeal !== undefined ? `
                  <div style="text-align: center; padding: 8px; background: white; border-radius: 4px;">
                    <div style="font-size: 20px; font-weight: 600; color: ${item.fitScorecard.guestAppeal >= 7 ? '#22c55e' : item.fitScorecard.guestAppeal >= 4 ? '#f59e0b' : '#dc2626'};">${item.fitScorecard.guestAppeal}/10</div>
                    <div style="font-size: 11px; color: #666;">Guest Appeal</div>
                  </div>
                ` : ''}
              </div>
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
`;
        }
      }
    }
  } else {
    html += `
    <div class="section">
      <div class="snapshot-box" style="text-align: center; padding: 30px; background: #f8f9fa; border-radius: 8px;">
        <p style="font-size: 16px; color: #666; margin: 0;">
          No brand spotlight data available for this report.
        </p>
      </div>
    </div>
`;
  }

  // Shareable Summary
  if (analysis.shareableSummary) {
    html += `
    <div class="section">
      <h2 class="section-title">Shareable Summary</h2>
      <div class="snapshot-box">${escapeHtml(analysis.shareableSummary)}</div>
    </div>
`;
  }

  html += `
    <div class="footer">
      <p>Generated by Crunch Hospitality App</p>
      <p>Complete BARSCAN Report | ${reportDate}</p>
    </div>
  </div>
</body>
</html>`;

  return html;
}
