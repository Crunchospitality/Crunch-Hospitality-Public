import Airtable from 'airtable';

const AIRTABLE_PAT = process.env.AIRTABLE_PAT as string;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID as string;

const airtable = new Airtable({ apiKey: AIRTABLE_PAT });
const base = airtable.base(AIRTABLE_BASE_ID);

export interface UsageRecord {
  companyId: string;
  userId: string;
  actionType: 'Report Generated' | 'Action Report' | 'Credit Pack Purchased';
  creditsUsed: number;
  accountName?: string;
  reportId?: string;
}

export async function trackUsage(usage: UsageRecord): Promise<void> {
  console.log(`📊 Attempting to track usage: companyId=${usage.companyId}, userId=${usage.userId}, action=${usage.actionType}`);
  
  try {
    // Only set non-computed fields:
    // - Companies (link)
    // - Users (link)
    // - Action Type (text)
    // - Credits Used (number)
    // Note: Usage Event, Usage Date, Usage Month, Is Current Month? are all formulas/auto-generated
    
    const fields: Record<string, any> = {
      'Companies': [usage.companyId],
      'Users': [usage.userId],
      'Action Type': usage.actionType,
      'Credits Used': usage.creditsUsed,
    };
    
    console.log(`📊 Creating Usage record with fields:`, JSON.stringify(fields));
    
    const record = await base('Usage').create(fields);
    
    console.log(`✅ Usage record created: ${record.id} - ${usage.actionType} for company ${usage.companyId}, ${usage.creditsUsed} credit(s)`);
  } catch (error: any) {
    console.error('❌ Error tracking usage:', error.message);
    console.error('❌ Full error:', JSON.stringify(error, null, 2));
    throw error;
  }
}

export async function deductCredits(companyId: string, credits: number = 1): Promise<{ success: boolean; remainingCredits: number; error?: string }> {
  try {
    const record = await base('Companies').find(companyId);
    const currentCredits = Number(record.fields['Credits Remaining'] || 0);
    
    if (currentCredits < credits) {
      return {
        success: false,
        remainingCredits: currentCredits,
        error: `Insufficient credits. You have ${currentCredits} credit(s) remaining but need ${credits}.`
      };
    }
    
    const newCredits = currentCredits - credits;
    
    await base('Companies').update(companyId, {
      'Credits Remaining': newCredits,
    });
    
    console.log(`✅ Deducted ${credits} credit(s) from company ${companyId}. Remaining: ${newCredits}`);
    
    return {
      success: true,
      remainingCredits: newCredits,
    };
  } catch (error: any) {
    console.error('❌ Error deducting credits:', error.message);
    return {
      success: false,
      remainingCredits: 0,
      error: `Failed to deduct credits: ${error.message}`
    };
  }
}

export async function checkCredits(companyId: string): Promise<{ hasCredits: boolean; remainingCredits: number }> {
  try {
    const record = await base('Companies').find(companyId);
    const currentCredits = Number(record.fields['Credits Remaining'] || 0);
    
    return {
      hasCredits: currentCredits > 0,
      remainingCredits: currentCredits,
    };
  } catch (error: any) {
    console.error('❌ Error checking credits:', error.message);
    return {
      hasCredits: false,
      remainingCredits: 0,
    };
  }
}

export async function trackReportGenerated(
  companyId: string,
  userId: string,
  accountName: string,
  reportId?: string
): Promise<{ success: boolean; remainingCredits: number; error?: string }> {
  const creditResult = await deductCredits(companyId, 1);
  
  if (!creditResult.success) {
    return creditResult;
  }
  
  try {
    await trackUsage({
      companyId,
      userId,
      actionType: 'Report Generated',
      creditsUsed: 1,
      accountName,
      reportId,
    });
    
    return creditResult;
  } catch (error: any) {
    console.error('Usage tracking failed but credit was deducted:', error.message);
    return creditResult;
  }
}
