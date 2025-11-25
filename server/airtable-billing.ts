import Airtable from 'airtable';

const AIRTABLE_PAT = process.env.AIRTABLE_PAT as string;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID as string;
const AIRTABLE_BILLING_TABLE = 'Companies';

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
