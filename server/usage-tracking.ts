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
  const now = new Date();
  const usageMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  
  try {
    const companyRecord = await base('Companies').find(usage.companyId);
    const companyName = companyRecord.fields['Company Name'] || 'Unknown Company';
    
    let userEmail = 'Unknown User';
    try {
      const userRecord = await base('Users').find(usage.userId);
      userEmail = (userRecord.fields['Email'] as string) || (userRecord.fields['Name'] as string) || 'Unknown User';
    } catch (e) {
      console.warn(`Could not fetch user ${usage.userId} for usage tracking`);
    }
    
    const eventDescription = `${companyName} – ${usage.actionType}${usage.accountName ? ` – ${usage.accountName}` : ''} – ${now.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })} ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}`;
    
    await base('Usage').create({
      'Usage Event': eventDescription,
      'Companies': [usage.companyId],
      'Users': [usage.userId],
      'Action Type': usage.actionType,
      'Credits Used': usage.creditsUsed,
      'Usage Created At': now.toISOString(),
      'Usage Month': usageMonth,
    });
    
    console.log(`✅ Usage tracked: ${usage.actionType} for company ${usage.companyId}, ${usage.creditsUsed} credit(s)`);
  } catch (error: any) {
    console.error('❌ Error tracking usage:', error.message);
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
