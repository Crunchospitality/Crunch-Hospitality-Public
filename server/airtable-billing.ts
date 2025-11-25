import Airtable from 'airtable';

const AIRTABLE_PAT = process.env.AIRTABLE_PAT as string;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID as string;
const AIRTABLE_BILLING_TABLE = 'Billing & Licenses';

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
    const records = await base(AIRTABLE_BILLING_TABLE)
      .select({
        filterByFormula: `FIND("${companyId}", ARRAYJOIN({Company}))`,
        maxRecords: 1,
      })
      .firstPage();

    if (records.length === 0) {
      return null;
    }

    return {
      id: records[0].id,
      fields: records[0].fields as BillingFields,
    };
  } catch (error: any) {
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
