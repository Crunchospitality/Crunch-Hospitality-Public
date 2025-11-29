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

function escapeHtml(text: string | undefined | null): string {
  if (!text) return '';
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
  const reportDate = formatDate(analysis.metadata?.createdAt);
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
          ${profile.beverageProgramStrengths.map(s => `<div class="list-item">${escapeHtml(s)}</div>`).join('')}
        </div>
      ` : ''}
      ${profile.keyOpportunities && profile.keyOpportunities.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Key Opportunities:</strong>
          ${profile.keyOpportunities.map(o => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
  }

  if (analysis.recommendedProducts && analysis.recommendedProducts.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Recommended Products</h2>
      ${analysis.recommendedProducts.map(product => `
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
          ${pour.recommendations.map(r => `<div class="list-item">${escapeHtml(r)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
  }

  if (analysis.customCocktails && analysis.customCocktails.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Custom Cocktail Suggestions</h2>
      ${analysis.customCocktails.map(cocktail => `
        <div class="cocktail-card">
          <h4>${escapeHtml(cocktail.name)}</h4>
          <div class="cocktail-details">
            ${cocktail.ingredients && cocktail.ingredients.length > 0 ? `<p><strong>Ingredients:</strong> ${cocktail.ingredients.map(i => escapeHtml(i)).join(', ')}</p>` : ''}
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
                ${item.productCatalog.map((p: any) => `<li>${escapeHtml(p.name || p)}${p.price ? ` - ${escapeHtml(p.price)}` : ''}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
          ${item.menuPairings && item.menuPairings.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Menu Pairings:</strong>
              <p style="margin: 4px 0;">${item.menuPairings.map((p: any) => escapeHtml(typeof p === 'string' ? p : p.menuItem || '')).join(', ')}</p>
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
        ${analysis.incentives.map(inc => `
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
  const reportDate = formatDate(actionReport.metadata?.createdAt);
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
      ${actionReport.keyOutcomes.map(outcome => `<div class="list-item">${escapeHtml(outcome)}</div>`).join('')}
    </div>
`;
  }

  if (actionReport.actionItems && actionReport.actionItems.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Action Items</h2>
      ${actionReport.actionItems.map(item => `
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
        <p><strong>Products Presented:</strong> ${plan.productsPresented.map(p => escapeHtml(p)).join(', ')}</p>
      ` : ''}
      ${plan.reactionSummary ? `<p style="margin-top: 8px;"><strong>Buyer Reaction:</strong> ${escapeHtml(plan.reactionSummary)}</p>` : ''}
      ${plan.objectionsHandled && plan.objectionsHandled.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Objections Handled:</strong>
          ${plan.objectionsHandled.map(o => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
      ${plan.unexpectedOpportunities && plan.unexpectedOpportunities.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Unexpected Opportunities:</strong>
          ${plan.unexpectedOpportunities.map(o => `<div class="list-item">${escapeHtml(o)}</div>`).join('')}
        </div>
      ` : ''}
    </div>
`;
  }

  if (actionReport.followUpRecommendations && actionReport.followUpRecommendations.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Follow-Up Recommendations</h2>
      ${actionReport.followUpRecommendations.map(rec => `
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
      ${actionReport.nextMeetingFocus.map(focus => `<div class="list-item">${escapeHtml(focus)}</div>`).join('')}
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

// Intelligence Report HTML Generator
interface IntelligenceReportData {
  scanId: string;
  accountName: string;
  changeType: string;
  changeSummary: string;
  oldValue: string | null;
  newValue: string | null;
  confidence: number;
  timestamp: string;
}

export function generateIntelligenceReportHTML(data: IntelligenceReportData): string {
  const reportDate = formatDate(data.timestamp);
  
  const changeTypeColors: Record<string, string> = {
    menu: '#3b82f6',
    staff: '#8b5cf6',
    hours: '#f59e0b',
    closure: '#ef4444',
    reopening: '#10b981',
    general: '#6b7280',
  };
  
  const headerColor = changeTypeColors[data.changeType] || changeTypeColors.general;

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Intelligence Report - ${escapeHtml(data.accountName)}</title>
  ${baseStyles}
  <style>
    .change-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      background: ${headerColor}20;
      color: ${headerColor};
      margin-bottom: 16px;
    }
    .confidence-meter {
      height: 8px;
      background: #e5e7eb;
      border-radius: 4px;
      overflow: hidden;
      margin-top: 8px;
    }
    .confidence-fill {
      height: 100%;
      background: ${headerColor};
      border-radius: 4px;
    }
    .value-comparison {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      gap: 16px;
      align-items: center;
      margin: 16px 0;
    }
    .value-box {
      padding: 16px;
      border-radius: 8px;
      background: #f9fafb;
    }
    .value-box.old { border-left: 4px solid #ef4444; }
    .value-box.new { border-left: 4px solid #10b981; }
    .arrow { font-size: 24px; color: #9ca3af; }
  </style>
</head>
<body>
  <div class="report-container">
    <div class="report-header" style="background: linear-gradient(135deg, ${headerColor} 0%, ${headerColor}dd 100%);">
      <h1>Intelligence Report</h1>
      <div class="subtitle">${escapeHtml(data.accountName)}</div>
      <div class="date">Scan ID: ${escapeHtml(data.scanId)} | ${reportDate}</div>
    </div>
    
    <div class="section">
      <span class="change-badge">${escapeHtml(data.changeType)} Change</span>
      
      <h2 class="section-title">Change Summary</h2>
      <div class="snapshot-box">${escapeHtml(data.changeSummary)}</div>
      
      <div style="margin-top: 16px;">
        <small style="color: #6b7280;">Confidence Level: ${Math.round(data.confidence * 100)}%</small>
        <div class="confidence-meter">
          <div class="confidence-fill" style="width: ${data.confidence * 100}%;"></div>
        </div>
      </div>
    </div>
`;

  if (data.oldValue || data.newValue) {
    html += `
    <div class="section">
      <h2 class="section-title">Value Comparison</h2>
      <div class="value-comparison">
        <div class="value-box old">
          <small style="color: #ef4444; font-weight: 600;">PREVIOUS</small>
          <p style="margin-top: 8px;">${data.oldValue ? escapeHtml(data.oldValue) : '<em style="color: #9ca3af;">No previous value</em>'}</p>
        </div>
        <span class="arrow">→</span>
        <div class="value-box new">
          <small style="color: #10b981; font-weight: 600;">CURRENT</small>
          <p style="margin-top: 8px;">${data.newValue ? escapeHtml(data.newValue) : '<em style="color: #9ca3af;">Value removed</em>'}</p>
        </div>
      </div>
    </div>
`;
  }

  html += `
    <div class="footer">
      <p>Generated by Crunch Hospitality Intelligence System</p>
      <p>${reportDate}</p>
    </div>
  </div>
</body>
</html>`;

  return html;
}
