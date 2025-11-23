import Airtable from 'airtable';
import bcrypt from 'bcryptjs';
import type { User } from '@shared/schema';

export class AirtableAuth {
  private base: Airtable.Base;

  constructor(base: Airtable.Base) {
    this.base = base;
  }

  async loginByEmail(email: string, password: string): Promise<User | null> {
    // Query Users table by email (case-insensitive)
    const records = await this.base('Users')
      .select({
        filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
        maxRecords: 1,
      })
      .firstPage();

    if (records.length === 0) {
      return null; // User not found - expected auth failure
    }

    const record = records[0];
    const fields = record.fields;

    // Check if user is active
    const isActive = fields['Active'] === true;
    if (!isActive) {
      throw new Error('User account is not active'); // Expected auth failure, will be caught in routes
    }

    // Verify password
    const passwordHash = fields['Password Hash'] as string;
    if (!passwordHash) {
      throw new Error('User account is not properly configured'); // Configuration error
    }

    const passwordMatches = await bcrypt.compare(password, passwordHash);
    if (!passwordMatches) {
      return null; // Invalid password - expected auth failure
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

  async setPasswordForUser(email: string, password: string): Promise<{ success: boolean; error?: string; user?: User }> {
    // Find user by email
    const records = await this.base('Users')
      .select({
        filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
        maxRecords: 1,
      })
      .firstPage();

    if (records.length === 0) {
      return { success: false, error: 'User not found' };
    }

    const record = records[0];
    const fields = record.fields;

    // Check if user is active
    const isActive = fields['Active'] === true;
    if (!isActive) {
      return { success: false, error: 'User account is not active. Please contact your administrator.' };
    }

    // Check if password hash already exists
    const existingHash = fields['Password Hash'] as string;
    if (existingHash) {
      return { success: false, error: 'Password already set. Please use the login page.' };
    }

    // Generate password hash
    const passwordHash = await bcrypt.hash(password, 10);

    // Update Airtable record
    await this.base('Users').update(record.id, {
      'Password Hash': passwordHash,
    });

    // Return user data
    const companyLinks = fields['Company'] as string[] | undefined;
    const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;

    const user: User = {
      id: record.id,
      name: fields['Name'] as string,
      email: fields['Email'] as string,
      role: fields['Role'] as string,
      companyId,
      active: isActive ? 1 : 0,
    };

    return { success: true, user };
  }
}
