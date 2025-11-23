import Airtable from 'airtable';
import bcrypt from 'bcryptjs';
import type { User } from '@shared/schema';

export class AirtableAuth {
  private base: Airtable.Base;

  constructor(base: Airtable.Base) {
    this.base = base;
  }

  async loginByEmail(email: string, password: string): Promise<User | null> {
    try {
      // Query Users table by email (case-insensitive)
      const records = await this.base('Users')
        .select({
          filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
          maxRecords: 1,
        })
        .firstPage();

      if (records.length === 0) {
        return null;
      }

      const record = records[0];
      const fields = record.fields;

      // Check if user is active
      const isActive = fields['Active'] === true;
      if (!isActive) {
        throw new Error('User account is not active');
      }

      // Verify password
      const passwordHash = fields['Password Hash'] as string;
      if (!passwordHash) {
        throw new Error('User account is not properly configured');
      }

      const passwordMatches = await bcrypt.compare(password, passwordHash);
      if (!passwordMatches) {
        return null;
      }

      // Extract Company ID from linked record
      const companyLinks = fields['Company'] as string[] | undefined;
      const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;

      // Return user data
      return {
        id: record.id,
        name: fields['Name'] as string,
        email: fields['Email'] as string,
        role: fields['Role'] as string,
        companyId,
        active: isActive ? 1 : 0,
      };
    } catch (error) {
      console.error('Airtable auth error:', error);
      throw error;
    }
  }

  async getUserById(userId: string): Promise<User | null> {
    try {
      const record = await this.base('Users').find(userId);
      const fields = record.fields;

      const isActive = fields['Active'] === true;
      const companyLinks = fields['Company'] as string[] | undefined;
      const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;

      return {
        id: record.id,
        name: fields['Name'] as string,
        email: fields['Email'] as string,
        role: fields['Role'] as string,
        companyId,
        active: isActive ? 1 : 0,
      };
    } catch (error) {
      return null;
    }
  }
}
