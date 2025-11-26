import Airtable from 'airtable';
import bcrypt from 'bcryptjs';
import type { User } from '@shared/schema';
import crypto from 'crypto';

export class AirtableAuth {
  private base: Airtable.Base;

  constructor(base: Airtable.Base) {
    this.base = base;
  }

  generateSetupCode(): string {
    // Generate a random 12-character alphanumeric code (high entropy, resistant to brute force)
    return crypto.randomBytes(6).toString('hex').toUpperCase();
  }

  async loginByEmail(email: string, password: string): Promise<User | null> {
    console.log('loginByEmail: Attempting login for email:', email);
    
    // Query Users table by email (case-insensitive)
    const records = await this.base('Users')
      .select({
        filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
        maxRecords: 1,
      })
      .firstPage();

    if (records.length === 0) {
      console.log('loginByEmail: User not found for email:', email);
      return null; // User not found - expected auth failure
    }

    const record = records[0];
    const fields = record.fields;
    console.log('loginByEmail: User found, record ID:', record.id);
    console.log('loginByEmail: Available fields:', Object.keys(fields));

    // Check if user is active (Single select field with "Active" or "Suspended")
    const activeSuspendedValue = fields['Active/Suspended'];
    console.log('loginByEmail: Active/Suspended field value:', activeSuspendedValue);
    const isActive = activeSuspendedValue === 'Active';
    if (!isActive) {
      console.log('loginByEmail: User is not active, status:', activeSuspendedValue);
      throw new Error('User account is not active'); // Expected auth failure, will be caught in routes
    }

    // Verify password
    const passwordHash = fields['Password Hash'] as string;
    console.log('loginByEmail: Password Hash exists:', !!passwordHash, 'Length:', passwordHash?.length);
    if (!passwordHash) {
      console.log('loginByEmail: No password hash found');
      throw new Error('User account is not properly configured'); // Configuration error
    }

    console.log('loginByEmail: Comparing password with bcrypt...');
    const passwordMatches = await bcrypt.compare(password, passwordHash);
    console.log('loginByEmail: Password match result:', passwordMatches);
    if (!passwordMatches) {
      console.log('loginByEmail: Password does not match');
      return null; // Invalid password - expected auth failure
    }

    // Extract Company ID from linked record - try both "Company" and "Companies"
    const companyLinks = (fields['Company'] || fields['Companies']) as string[] | undefined;
    const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;
    console.log('loginByEmail: Company ID:', companyId);

    // Check "Can Access App?" checkbox field
    const canAccessApp = fields['Can Access App?'] === true;
    console.log('loginByEmail: Can Access App:', canAccessApp);

    // Return user data
    console.log('loginByEmail: Login successful for user:', fields['Email']);
    return {
      id: record.id,
      name: fields['Name'] as string,
      email: fields['Email'] as string,
      role: fields['Role'] as string,
      companyId,
      active: isActive ? 1 : 0,
      canAccessApp: canAccessApp ? 1 : 0,
    };
  }

  async getUserById(userId: string): Promise<User | null> {
    try {
      const record = await this.base('Users').find(userId);
      const fields = record.fields;

      const isActive = fields['Active/Suspended'] === 'Active';
      const companyLinks = fields['Company'] as string[] | undefined;
      const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;
      const canAccessApp = fields['Can Access App?'] === true;

      return {
        id: record.id,
        name: fields['Name'] as string,
        email: fields['Email'] as string,
        role: fields['Role'] as string,
        companyId,
        active: isActive ? 1 : 0,
        canAccessApp: canAccessApp ? 1 : 0,
      };
    } catch (error) {
      return null;
    }
  }

  async getCompanyName(companyId: string): Promise<string | null> {
    try {
      const record = await this.base('Companies').find(companyId);
      return (record.fields['Name'] as string) || null;
    } catch (error) {
      console.log('getCompanyName: Company not found for ID:', companyId);
      return null;
    }
  }

  async getUserTerritory(userId: string): Promise<string | null> {
    try {
      const record = await this.base('Users').find(userId);
      // Territory/Zone field in Airtable Users table
      return (record.fields['Territory'] || record.fields['Zone']) as string || null;
    } catch (error) {
      console.log('getUserTerritory: Failed to get territory for user:', userId);
      return null;
    }
  }

  async setPasswordForUser(email: string, password: string, setupCode: string): Promise<{ success: boolean; error?: string; user?: User }> {
    // Find user by email
    const records = await this.base('Users')
      .select({
        filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
        maxRecords: 1,
      })
      .firstPage();

    if (records.length === 0) {
      console.log('setPasswordForUser: User not found for email:', email);
      return { success: false, error: 'User not found' };
    }

    const record = records[0];
    const fields = record.fields;

    console.log('setPasswordForUser: Found user, checking Active/Suspended field:', fields['Active/Suspended']);

    // Check if user is active (Single select field with "Active" or "Suspended")
    const isActive = fields['Active/Suspended'] === 'Active';
    if (!isActive) {
      console.log('setPasswordForUser: User not active, status:', fields['Active/Suspended']);
      return { success: false, error: 'User account is not active. Please contact your administrator.' };
    }

    // Validate setup code
    const storedCode = fields['Setup Code'] as string;
    console.log('setPasswordForUser: Comparing codes - stored:', storedCode, 'provided:', setupCode);
    if (!storedCode || storedCode.toUpperCase() !== setupCode.toUpperCase()) {
      console.log('setPasswordForUser: Setup code mismatch');
      return { success: false, error: 'Invalid setup code. Please check the code and try again.' };
    }

    // Check if password hash already exists
    const existingHash = fields['Password Hash'] as string;
    if (existingHash) {
      return { success: false, error: 'Password already set. Please use the login page.' };
    }

    // Generate password hash
    const passwordHash = await bcrypt.hash(password, 10);

    // Update Airtable record - set password and clear setup code
    await this.base('Users').update(record.id, {
      'Password Hash': passwordHash,
      'Setup Code': '', // Clear the setup code after use
    });

    // Return user data
    const companyLinks = fields['Company'] as string[] | undefined;
    const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;
    const canAccessApp = fields['Can Access App?'] === true;

    const user: User = {
      id: record.id,
      name: fields['Name'] as string,
      email: fields['Email'] as string,
      role: fields['Role'] as string,
      companyId,
      active: isActive ? 1 : 0,
      canAccessApp: canAccessApp ? 1 : 0,
    };

    return { success: true, user };
  }

  async generateSetupCodeForUser(email: string): Promise<{ success: boolean; error?: string; code?: string }> {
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

    // Check if user is active (Single select field with "Active" or "Suspended")
    const isActive = fields['Active/Suspended'] === 'Active';
    if (!isActive) {
      return { success: false, error: 'User account is not active' };
    }

    // Check if password already exists
    const existingHash = fields['Password Hash'] as string;
    if (existingHash) {
      return { success: false, error: 'Password already configured for this user' };
    }

    // Generate new setup code
    const setupCode = this.generateSetupCode();

    // Update Airtable record
    await this.base('Users').update(record.id, {
      'Setup Code': setupCode,
    });

    return { success: true, code: setupCode };
  }

  async resetPasswordForUser(email: string): Promise<{ success: boolean; error?: string; code?: string }> {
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
    const isActive = fields['Active/Suspended'] === 'Active';
    if (!isActive) {
      return { success: false, error: 'User account is not active' };
    }

    // Generate new setup code
    const setupCode = this.generateSetupCode();

    // Clear password hash and set new setup code
    await this.base('Users').update(record.id, {
      'Password Hash': '',
      'Setup Code': setupCode,
    });

    return { success: true, code: setupCode };
  }

  async requestPasswordReset(email: string): Promise<{ success: boolean; error?: string }> {
    // Find user by email
    const records = await this.base('Users')
      .select({
        filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
        maxRecords: 1,
      })
      .firstPage();

    if (records.length === 0) {
      // Don't reveal if user exists or not for security
      return { success: true };
    }

    const record = records[0];
    const fields = record.fields;

    // Check if user is active
    const isActive = fields['Active/Suspended'] === 'Active';
    if (!isActive) {
      // Don't reveal if user is inactive for security
      return { success: true };
    }

    // Generate new setup code
    const setupCode = this.generateSetupCode();

    // Clear password hash and set new setup code
    // This triggers the Airtable automation to send the email
    await this.base('Users').update(record.id, {
      'Password Hash': '',
      'Setup Code': setupCode,
    });

    return { success: true };
  }

  async setPasswordWithResetCode(email: string, password: string, setupCode: string): Promise<{ success: boolean; error?: string; user?: User }> {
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
    const isActive = fields['Active/Suspended'] === 'Active';
    if (!isActive) {
      return { success: false, error: 'User account is not active. Please contact your administrator.' };
    }

    // Validate setup code
    const storedCode = fields['Setup Code'] as string;
    if (!storedCode || storedCode.toUpperCase() !== setupCode.toUpperCase()) {
      return { success: false, error: 'Invalid reset code. Please check the code and try again.' };
    }

    // Generate password hash
    const passwordHash = await bcrypt.hash(password, 10);

    // Update Airtable record - set password and clear setup code
    await this.base('Users').update(record.id, {
      'Password Hash': passwordHash,
      'Setup Code': '',
    });

    // Return user data
    const companyLinks = fields['Company'] as string[] | undefined;
    const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;
    const canAccessApp = fields['Can Access App?'] === true;

    const user: User = {
      id: record.id,
      name: fields['Name'] as string,
      email: fields['Email'] as string,
      role: fields['Role'] as string,
      companyId,
      active: isActive ? 1 : 0,
      canAccessApp: canAccessApp ? 1 : 0,
    };

    return { success: true, user };
  }
}
