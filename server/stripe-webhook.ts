import express, { Request, Response } from 'express';
import Stripe from 'stripe';
import Airtable from 'airtable';
import { getStripeClient } from './stripe-client';
import { getBillingRecord, updateBillingRecord, getPlanByName } from './airtable-billing';

const webhookRouter = express.Router();

/**
 * Creates a new company record in Airtable for self-service signups.
 * Returns the new company record ID.
 */
async function createCompanyInAirtable(
  companyName: string,
  adminEmail: string,
  adminName: string,
  stripeCustomerId: string
): Promise<string | null> {
  const airtableApiKey = process.env.AIRTABLE_PAT;
  const airtableBaseId = process.env.AIRTABLE_BASE_ID;
  
  if (!airtableApiKey || !airtableBaseId) {
    console.error('❌ Airtable credentials not configured');
    return null;
  }
  
  // Guard against corrupted/empty company names and sanitize special characters
  let sanitizedCompanyName = companyName;
  
  // Check if name is empty, undefined-containing, or whitespace-only
  if (!sanitizedCompanyName || sanitizedCompanyName.includes('undefined') || sanitizedCompanyName.trim() === '') {
    // Derive from email domain or use generic fallback
    if (adminEmail) {
      const emailDomain = adminEmail.split('@')[1]?.split('.')[0];
      sanitizedCompanyName = emailDomain 
        ? `${emailDomain.charAt(0).toUpperCase()}${emailDomain.slice(1)} Company`
        : 'New Company';
      console.log(`📝 Company name fallback to email domain: ${sanitizedCompanyName}`);
    } else {
      sanitizedCompanyName = 'New Company';
      console.log(`📝 Company name fallback to default: ${sanitizedCompanyName}`);
    }
  }
  
  // Sanitize special characters for clean data storage
  // Note: Airtable stores apostrophes fine - the formula lookups in this file use email, not company name
  sanitizedCompanyName = sanitizedCompanyName
    .replace(/[\u2018\u2019]/g, "'")  // Smart/curly single quotes to straight apostrophe
    .replace(/[\u201C\u201D]/g, '"')  // Smart/curly double quotes to straight double quote
    .replace(/\s+/g, ' ')             // Collapse multiple spaces
    .trim();
  
  try {
    const airtable = new Airtable({ apiKey: airtableApiKey });
    const base = airtable.base(airtableBaseId);
    
    // Check if company already exists by admin email
    const existingCompanies = await base('Companies').select({
      filterByFormula: `{Admin Email} = "${adminEmail}"`,
      maxRecords: 1
    }).firstPage();
    
    if (existingCompanies.length > 0) {
      console.log(`ℹ️ Company already exists for admin email: ${adminEmail}`);
      // Update with Stripe customer ID if not set
      const existingCompany = existingCompanies[0];
      if (!existingCompany.fields['Stripe Customer ID']) {
        await base('Companies').update(existingCompany.id, {
          'Stripe Customer ID': stripeCustomerId,
        });
      }
      return existingCompany.id;
    }
    
    // Create new company record
    const companyFields: Record<string, any> = {
      'Company Name': sanitizedCompanyName,
      'Admin Email': adminEmail,
      'Admin Name': adminName || '',
      'Stripe Customer ID': stripeCustomerId,
      'Setup Status': 'Active - Admin Pending Login',
      'Active?': true,
    };
    
    const newRecord = await base('Companies').create(companyFields);
    
    console.log(`✅ New company created: ${newRecord.id} - "${sanitizedCompanyName}" (Admin: ${adminEmail})`);
    return newRecord.id;
  } catch (err: any) {
    console.error('❌ Error creating Airtable company:', err.message);
    return null;
  }
}

async function createAdminUserInAirtable(email: string, name: string, companyId?: string): Promise<void> {
  const airtableApiKey = process.env.AIRTABLE_PAT;
  const airtableBaseId = process.env.AIRTABLE_BASE_ID;
  
  if (!airtableApiKey || !airtableBaseId) {
    console.error('❌ Airtable credentials not configured');
    return;
  }
  
  try {
    const airtable = new Airtable({ apiKey: airtableApiKey });
    const base = airtable.base(airtableBaseId);
    
    const existingUsers = await base('Users').select({
      filterByFormula: `{Email} = "${email}"`,
      maxRecords: 1
    }).firstPage();
    
    if (existingUsers.length > 0) {
      console.log(`ℹ️ Admin user already exists for email: ${email}`);
      // Update existing user to be active and have app access
      const existingUser = existingUsers[0];
      await base('Users').update(existingUser.id, {
        'Active/Suspended': 'Active',
        'Can Access App?': true,
        ...(companyId ? { 'Company': [companyId] } : {}),
      });
      console.log(`✅ Updated existing user ${email} with app access`);
      return;
    }
    
    // Create new admin user with full access
    const userFields: Record<string, any> = {
      'Name': name || '',
      'Email': email,
      'Role': 'Org Admin',
      'Active/Suspended': 'Active',
      'Can Access App?': true,
      'Invite Sent?': false,
    };
    
    // Link to company if provided
    if (companyId) {
      userFields['Company'] = [companyId];
    }
    
    const newRecord = await base('Users').create(userFields);
    
    console.log(`✅ Airtable Admin User created: ${newRecord.id} for ${email} (Company: ${companyId || 'none'})`);
  } catch (err: any) {
    console.error('❌ Error creating Airtable user:', err.message);
  }
}

webhookRouter.post('/', async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error('❌ STRIPE_WEBHOOK_SECRET not configured');
    return res.status(500).send('Webhook secret not configured');
  }

  let event: Stripe.Event;
  const stripe = await getStripeClient();

  try {
    event = stripe.webhooks.constructEvent(
      req.body as Buffer,
      sig,
      webhookSecret
    );
  } catch (err: any) {
    console.error('❌ Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        let companyId = session.metadata?.airtable_company_id;
        const type = session.metadata?.type;
        
        const customerEmail = session.customer_details?.email;
        const customerName = session.customer_details?.name;
        const stripeCustomerId = session.customer as string;
        
        // Self-service signup: No company ID provided, create company automatically
        if (!companyId && customerEmail && session.mode === 'subscription') {
          console.log(`🆕 Self-service signup detected for: ${customerEmail}`);
          
          // Get company name - try multiple sources:
          // 1. Session metadata (if pre-filled in checkout URL)
          // 2. Custom fields from Stripe (need to fetch session with expansion)
          // 3. Fallback to customer name
          let companyName = session.metadata?.company_name;
          
          if (!companyName) {
            // Custom fields aren't included in webhook events by default - fetch session with expansion
            try {
              const expandedSession = await stripe.checkout.sessions.retrieve(session.id, {
                expand: ['custom_fields']
              });
              const customFieldValue = expandedSession.custom_fields?.find(f => f.key === 'company_name')?.text?.value;
              if (customFieldValue) {
                companyName = customFieldValue;
                console.log(`📝 Retrieved company name from Stripe custom_fields: ${companyName}`);
              } else {
                console.log(`⚠️ No company_name found in Stripe custom_fields`);
              }
            } catch (e: any) {
              console.log(`⚠️ Could not retrieve custom_fields from Stripe: ${e.message}`);
            }
          } else {
            console.log(`📝 Using company name from metadata: ${companyName}`);
          }
          
          // Final fallback - use customer name, email domain, or generic name
          if (!companyName) {
            if (customerName) {
              companyName = `${customerName}'s Company`;
              console.log(`📝 Company name fallback to customer name: ${companyName}`);
            } else if (customerEmail) {
              // Use email domain as company name hint (e.g., "john@acme.com" -> "Acme")
              const emailDomain = customerEmail.split('@')[1]?.split('.')[0];
              companyName = emailDomain 
                ? `${emailDomain.charAt(0).toUpperCase()}${emailDomain.slice(1)} Company`
                : 'New Company';
              console.log(`📝 Company name fallback to email domain: ${companyName}`);
            } else {
              companyName = 'New Company';
              console.log(`📝 Company name fallback to default: ${companyName}`);
            }
          }
          
          // Create company record first
          const newCompanyId = await createCompanyInAirtable(
            companyName,
            customerEmail,
            customerName || '',
            stripeCustomerId
          );
          
          if (!newCompanyId) {
            console.error('❌ Failed to create company for self-service signup');
            break;
          }
          
          companyId = newCompanyId;
          console.log(`✅ Self-service company created: ${companyId}`);
          
          // Update the Stripe subscription with the new company ID for future webhooks
          if (session.subscription) {
            try {
              await stripe.subscriptions.update(session.subscription as string, {
                metadata: { airtable_company_id: companyId }
              });
              console.log(`📝 Updated subscription metadata with company ID: ${companyId}`);
            } catch (e: any) {
              console.error('Failed to update subscription metadata:', e.message);
            }
          }
        }
        
        // Create admin user (for both manual and self-service signups)
        if (customerEmail && session.mode === 'subscription') {
          await createAdminUserInAirtable(customerEmail, customerName || '', companyId);
        }

        if (!companyId) break;

        if (type === 'base' && session.mode === 'subscription') {
          const subscriptionResponse = await stripe.subscriptions.retrieve(
            session.subscription as string
          );
          const subscription = subscriptionResponse as unknown as Stripe.Subscription;

          const item = subscription.items.data[0];
          const price = item.price;
          const md = price.metadata || {};

          const interval = price.recurring?.interval === 'year' ? 'Annual' : 'Monthly';
          
          const periodStart = (subscription as any).current_period_start;
          const periodEnd = (subscription as any).current_period_end;

          // Look up the plan in Plans & Pricing table by name (e.g., "Standard", "Pro")
          const planKey = md.plan_key || 'Standard';
          const planRecord = await getPlanByName(planKey);
          
          // Get credits from the plan record, fallback to price metadata
          // Note: Seats are now calculated via rollup from Plan + Add-Ons (Sales/Admin separated)
          const includedCredits = planRecord?.creditsIncluded ?? Number(md.included_credits || 5000);

          const updateFields: Record<string, any> = {
            'Stripe Customer ID': subscription.customer as string,
            'Stripe Subscription ID': subscription.id,
            'Stripe Price ID': price.id,
            'Billing Interval': interval,
            'License Start': new Date(periodStart * 1000).toISOString(),
            'License End': new Date(periodEnd * 1000).toISOString(),
            'Usage Credit Allowed': includedCredits,
            'Credits Remaining': includedCredits,
            'Active?': true,
            'Billing Status': 'Active',
          };

          // Link to the plan record if found
          // Note: Airtable field is named "Plan (from Plan)" - the linked record field
          if (planRecord) {
            updateFields['Plan (from Plan)'] = [planRecord.id];
            console.log(`📋 Linking company ${companyId} to plan: ${planRecord.planName} (${planRecord.id})`);
          } else {
            console.warn(`⚠️ Plan '${planKey}' not found in Plans & Pricing table`);
          }

          await updateBillingRecord(companyId, updateFields);

          console.log(`✅ Subscription created for company ${companyId}`);
        }

        if (type === 'credit_pack') {
          const record = await getBillingRecord(companyId);
          const currentRemaining = Number(record.fields['Credits Remaining'] || 0);
          const quantity = session.metadata?.quantity ? Number(session.metadata.quantity) : 1;
          
          // Get credits from the line item's price/product metadata
          // Note: checkout.session.completed doesn't include line_items, so we need to fetch them
          let creditsPerPack = 100; // Default fallback
          try {
            const lineItems = await stripe.checkout.sessions.listLineItems(session.id, {
              expand: ['data.price.product']
            });
            
            if (lineItems.data.length > 0) {
              const lineItem = lineItems.data[0];
              const price = lineItem.price;
              const product = price?.product as Stripe.Product;
              
              if (product?.metadata?.credits) {
                creditsPerPack = Number(product.metadata.credits);
                console.log(`📦 Found credits in product metadata: ${creditsPerPack}`);
              } else if (price?.metadata?.credits) {
                creditsPerPack = Number(price.metadata.credits);
                console.log(`📦 Found credits in price metadata: ${creditsPerPack}`);
              }
            }
          } catch (e: any) {
            console.log('Could not retrieve line items:', e.message);
          }
          
          // Check session metadata for credits as fallback
          if (session.metadata?.credits) {
            creditsPerPack = Number(session.metadata.credits);
          }
          
          const totalCreditsAdded = creditsPerPack * quantity;
          
          await updateBillingRecord(companyId, {
            'Credits Remaining': currentRemaining + totalCreditsAdded,
          });

          // Log to Usage table
          try {
            const airtableApiKey = process.env.AIRTABLE_PAT;
            const airtableBaseId = process.env.AIRTABLE_BASE_ID;
            
            if (airtableApiKey && airtableBaseId) {
              const airtable = new Airtable({ apiKey: airtableApiKey });
              const base = airtable.base(airtableBaseId);
              
              await base('Usage').create({
                'Companies': [companyId],
                'Action Type': 'Credit Pack Purchased',
                'Credits Added': totalCreditsAdded,
                'Credits Used': 0,
              });
              
              console.log(`📊 Usage record created for credit pack purchase: +${totalCreditsAdded} credits`);
            }
          } catch (usageErr: any) {
            console.error('Failed to create Usage record:', usageErr.message);
          }

          console.log(`✅ Credit pack purchased for company ${companyId}: +${totalCreditsAdded} credits`);
        }

        // Handle Sales seat add-on purchases
        if (type === 'additional_sales_seat') {
          const record = await getBillingRecord(companyId);
          const currentAddOnSeats = Number(record.fields['Sales Seats from Add-Ons'] || 0);
          const quantity = session.metadata?.seats_purchased ? Number(session.metadata.seats_purchased) : 1;
          
          await updateBillingRecord(companyId, {
            'Sales Seats from Add-Ons': currentAddOnSeats + quantity,
          });

          console.log(`✅ Sales seat(s) purchased for company ${companyId}: +${quantity} seats`);
        }

        // Handle Admin seat add-on purchases
        if (type === 'additional_admin_seat') {
          const record = await getBillingRecord(companyId);
          const currentAddOnSeats = Number(record.fields['Admin Seats from Add-Ons'] || 0);
          const quantity = session.metadata?.seats_purchased ? Number(session.metadata.seats_purchased) : 1;
          
          await updateBillingRecord(companyId, {
            'Admin Seats from Add-Ons': currentAddOnSeats + quantity,
          });

          console.log(`✅ Admin seat(s) purchased for company ${companyId}: +${quantity} seats`);
        }

        break;
      }

      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = (invoice as any).subscription as string | null;
        if (!subscriptionId) break;

        const subscriptionResponse = await stripe.subscriptions.retrieve(subscriptionId);
        const subscription = subscriptionResponse as unknown as Stripe.Subscription;
        const companyId = subscription.metadata.airtable_company_id as string | undefined;

        if (!companyId) {
          console.log('No airtable_company_id in subscription metadata');
          break;
        }

        const periodEnd = (subscription as any).current_period_end;

        await updateBillingRecord(companyId, {
          'License End': new Date(periodEnd * 1000).toISOString(),
          'Billing Status': 'Active',
        });

        let extraCredits = 0;
        for (const line of invoice.lines.data) {
          const lineItem = line as any;
          if (!lineItem.price?.product) continue;

          const product = await stripe.products.retrieve(lineItem.price.product as string);
          const productData = product as unknown as Stripe.Product;
          const itemType = productData.metadata?.type;
          if (itemType === 'credit_pack') {
            const perPack = Number(productData.metadata.credits || 0);
            extraCredits += perPack * (lineItem.quantity || 1);
          }
        }

        if (extraCredits > 0) {
          const record = await getBillingRecord(companyId);
          const currentRemaining = Number(record.fields['Credits Remaining'] || 0);
          await updateBillingRecord(companyId, {
            'Credits Remaining': currentRemaining + extraCredits,
          });
          console.log(`✅ Added ${extraCredits} credits for company ${companyId}`);
        }

        console.log(`✅ Invoice paid for company ${companyId}`);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = (invoice as any).subscription as string | null;
        if (!subscriptionId) break;

        const subscriptionResponse = await stripe.subscriptions.retrieve(subscriptionId);
        const subscription = subscriptionResponse as unknown as Stripe.Subscription;
        const companyId = subscription.metadata.airtable_company_id as string | undefined;
        if (!companyId) break;

        await updateBillingRecord(companyId, {
          'Billing Status': 'Past Due',
        });
        
        console.log(`⚠️ Payment failed for company ${companyId}`);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const companyId = subscription.metadata.airtable_company_id as string | undefined;
        if (!companyId) break;

        await updateBillingRecord(companyId, {
          'Active?': false,
          'Billing Status': 'Cancelled',
        });

        console.log(`❌ Subscription cancelled for company ${companyId}`);
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const companyId = subscription.metadata.airtable_company_id as string | undefined;
        if (!companyId) break;

        const status = subscription.status;
        let billingStatus = 'Active';
        
        if (status === 'past_due') billingStatus = 'Past Due';
        else if (status === 'canceled') billingStatus = 'Cancelled';
        else if (status === 'unpaid') billingStatus = 'Unpaid';
        else if (status === 'trialing') billingStatus = 'Trial';

        const periodEnd = (subscription as any).current_period_end;

        await updateBillingRecord(companyId, {
          'License End': new Date(periodEnd * 1000).toISOString(),
          'Billing Status': billingStatus,
          'Active?': status === 'active' || status === 'trialing',
        });

        console.log(`📝 Subscription updated for company ${companyId}: ${billingStatus}`);
        break;
      }

      default:
        break;
    }

    res.json({ received: true });
  } catch (err: any) {
    console.error('❌ Error handling webhook', err);
    res.status(500).send('Webhook handler failed');
  }
});

export default webhookRouter;
