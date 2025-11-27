import Airtable from 'airtable';

const AIRTABLE_PAT = process.env.AIRTABLE_PAT as string;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID as string;
const AIRTABLE_BILLING_TABLE = 'Companies';
const AIRTABLE_PLANS_TABLE = 'Plans & Pricing';

if (!AIRTABLE_PAT || !AIRTABLE_BASE_ID) {
  console.warn('⚠️ Missing Airtable env vars (AIRTABLE_PAT / AIRTABLE_BASE_ID)');
}

const airtable = new Airtable({ apiKey: AIRTABLE_PAT });
const base = airtable.base(AIRTABLE_BASE_ID);

export interface BillingFields {
  [key: string]: any;
}

export interface BillingRecord {
  id: string;
  fields: BillingFields;
}

export interface PlanRecord {
  id: string;
  planName: string;
  planTier: string;
  planColor: string | null;
  salesSeatsIncluded: number;
  adminSeatsIncluded: number;
  creditsIncluded: number;
  monthlyPrice: number | null;
  annualPrice: number | null;
  hasProTools: boolean;
  hasEnterpriseTools: boolean;
  hasTitanTools: boolean;
  featuresList: string | null;
}

export async function getBillingRecord(recordId: string): Promise<BillingRecord> {
  try {
    const record = await base(AIRTABLE_BILLING_TABLE).find(recordId);
    return {
      id: record.id,
      fields: record.fields as BillingFields,
    };
  } catch (error: any) {
    throw new Error(`Airtable getBillingRecord failed: ${error.message}`);
  }
}

export async function getBillingRecordByCompanyId(companyId: string): Promise<BillingRecord | null> {
  try {
    // Since billing is now on Companies table, companyId IS the record ID
    const record = await base(AIRTABLE_BILLING_TABLE).find(companyId);
    return {
      id: record.id,
      fields: record.fields as BillingFields,
    };
  } catch (error: any) {
    // Return null if record not found
    if (error.statusCode === 404 || error.message?.includes('not found')) {
      return null;
    }
    throw new Error(`Airtable getBillingRecordByCompanyId failed: ${error.message}`);
  }
}

export async function updateBillingRecord(recordId: string, fields: BillingFields): Promise<BillingRecord> {
  try {
    const record = await base(AIRTABLE_BILLING_TABLE).update(recordId, fields);
    return {
      id: record.id,
      fields: record.fields as BillingFields,
    };
  } catch (error: any) {
    throw new Error(`Airtable updateBillingRecord failed: ${error.message}`);
  }
}

export async function createBillingRecord(fields: BillingFields): Promise<BillingRecord> {
  try {
    const record = await base(AIRTABLE_BILLING_TABLE).create(fields);
    return {
      id: record.id,
      fields: record.fields as BillingFields,
    };
  } catch (error: any) {
    throw new Error(`Airtable createBillingRecord failed: ${error.message}`);
  }
}

export async function getCompanyIdByEmail(email: string): Promise<string> {
  try {
    const records = await base('Users')
      .select({
        filterByFormula: `{Email} = '${email.replace(/'/g, "\\'")}'`,
        maxRecords: 1,
      })
      .firstPage();

    if (records.length === 0) {
      throw new Error(`No user found with email: ${email}`);
    }

    const user = records[0];
    const companyLink = user.fields['Company'] as string[] | undefined;

    if (!companyLink || companyLink.length === 0) {
      throw new Error(`User ${email} is not linked to any company`);
    }

    return companyLink[0];
  } catch (error: any) {
    throw new Error(`getCompanyIdByEmail failed: ${error.message}`);
  }
}

function mapAirtableToPlanRecord(record: any): PlanRecord {
  return {
    id: record.id,
    planName: record.fields['Plan Name'] || '',
    planTier: record.fields['Plan Tier'] || '',
    planColor: record.fields['Plan Color'] || null,
    salesSeatsIncluded: record.fields['Sales Seats Included'] || 0,
    adminSeatsIncluded: record.fields['Admin Seats Included'] || 0,
    creditsIncluded: record.fields['Credits Included'] || 0,
    monthlyPrice: record.fields['Monthly Price'] || null,
    annualPrice: record.fields['Annual Price'] || null,
    hasProTools: record.fields['Has Pro Tools'] === true,
    hasEnterpriseTools: record.fields['Has Enterprise Tools'] === true,
    hasTitanTools: record.fields['Has Titan Tools'] === true,
    featuresList: record.fields['Features List'] || null,
  };
}

export async function getPlanById(planId: string): Promise<PlanRecord | null> {
  try {
    const record = await base(AIRTABLE_PLANS_TABLE).find(planId);
    return mapAirtableToPlanRecord(record);
  } catch (error: any) {
    if (error.statusCode === 404 || error.message?.includes('not found')) {
      return null;
    }
    console.error(`getPlanById failed for ${planId}:`, error.message);
    return null;
  }
}

export async function getPlanByName(planName: string): Promise<PlanRecord | null> {
  try {
    // Use case-insensitive lookup to handle variations like "Standard" vs "standard"
    const records = await base(AIRTABLE_PLANS_TABLE)
      .select({
        filterByFormula: `LOWER({Plan Name}) = LOWER('${planName.replace(/'/g, "\\'")}')`,
        maxRecords: 1,
      })
      .firstPage();

    if (records.length === 0) {
      // Fallback: try matching by Plan Tier if name lookup fails
      console.log(`Plan name '${planName}' not found, trying tier lookup...`);
      return getPlanByTier(planName);
    }

    return mapAirtableToPlanRecord(records[0]);
  } catch (error: any) {
    console.error(`getPlanByName failed for ${planName}:`, error.message);
    return null;
  }
}

export async function getPlanByTier(planTier: string): Promise<PlanRecord | null> {
  try {
    // Use case-insensitive lookup to handle variations
    const records = await base(AIRTABLE_PLANS_TABLE)
      .select({
        filterByFormula: `LOWER({Plan Tier}) = LOWER('${planTier.replace(/'/g, "\\'")}')`,
        maxRecords: 1,
      })
      .firstPage();

    if (records.length === 0) {
      return null;
    }

    return mapAirtableToPlanRecord(records[0]);
  } catch (error: any) {
    console.error(`getPlanByTier failed for ${planTier}:`, error.message);
    return null;
  }
}

export async function getAllPlans(): Promise<PlanRecord[]> {
  try {
    const records = await base(AIRTABLE_PLANS_TABLE)
      .select({})
      .all();

    return records.map(mapAirtableToPlanRecord);
  } catch (error: any) {
    console.error('getAllPlans failed:', error.message);
    return [];
  }
}
