import express, { Request, Response } from 'express';
import { getStripeClient } from './stripe-client';
import { getBillingRecord, getBillingRecordByCompanyId, getCompanyIdByEmail, getPlanById } from './airtable-billing';

const router = express.Router();

// Simple test endpoint to verify routing
router.get('/test', (req, res) => {
  console.log('[STRIPE] Test endpoint hit');
  res.json({ success: true, message: 'Stripe routes are working' });
});

interface CheckoutBody {
  mode: 'base' | 'credits' | 'seat';
  planType?: 'standard' | 'pro' | 'enterprise';
  planInterval?: 'monthly' | 'annually';
  companyId: string;
  quantity?: number;
  seatType?: 'sales' | 'admin';
}

async function getPriceByLookupKey(stripe: any, lookupKey: string): Promise<string> {
  const prices = await stripe.prices.list({ lookup_keys: [lookupKey], limit: 1 });
  if (!prices.data.length) {
    throw new Error(`No price found for lookup key: ${lookupKey}`);
  }
  return prices.data[0].id;
}

router.post('/create-checkout-session', async (req: Request, res: Response) => {
  try {
    const {
      mode,
      planType = 'standard',
      planInterval = 'monthly',
      companyId,
      quantity = 1,
      seatType = 'sales',
    } = req.body as CheckoutBody;

    if (!companyId) {
      return res.status(400).json({ error: 'companyId (Airtable record id) is required' });
    }

    const stripe = await getStripeClient();

    if (mode === 'base') {
      const lookupKey = `${planType}_${planInterval}`;
      const priceId = await getPriceByLookupKey(stripe, lookupKey);

      const appUrl = process.env.APP_URL || 'https://app.crunchospitality.com';
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        success_url: `${appUrl}/set-password?welcome=true`,
        cancel_url: process.env.FRONTEND_CANCEL_URL,
        metadata: {
          airtable_company_id: companyId,
          type: 'base',
          plan_type: planType,
          plan_interval: planInterval,
        },
      });

      return res.json({ url: session.url });
    } else if (mode === 'seat') {
      const record = await getBillingRecord(companyId);
      const stripeCustomerId = record.fields['Stripe Customer ID'] as string | undefined;

      if (!stripeCustomerId) {
        return res.status(400).json({
          error: 'No Stripe Customer ID stored for this company. They must have an active subscription first.',
        });
      }

      const lookupKey = seatType === 'admin' ? 'admin_seat_addon' : 'salesseat_addon_monthly';
      const priceId = await getPriceByLookupKey(stripe, lookupKey);

      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer: stripeCustomerId,
        line_items: [
          {
            price: priceId,
            quantity,
          },
        ],
        success_url: `${process.env.FRONTEND_SUCCESS_URL}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: process.env.FRONTEND_CANCEL_URL,
        metadata: {
          airtable_company_id: companyId,
          type: seatType === 'admin' ? 'additional_admin_seat' : 'additional_sales_seat',
        },
      });

      return res.json({ url: session.url });
    } else {
      const record = await getBillingRecord(companyId);
      const stripeCustomerId = record.fields['Stripe Customer ID'] as string | undefined;

      if (!stripeCustomerId) {
        return res.status(400).json({
          error: 'No Stripe Customer ID stored for this company. They must have an active subscription first.',
        });
      }

      const priceId = await getPriceByLookupKey(stripe, 'credit_pack_100');

      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer: stripeCustomerId,
        line_items: [
          {
            price: priceId,
            quantity,
          },
        ],
        success_url: `${process.env.FRONTEND_SUCCESS_URL}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: process.env.FRONTEND_CANCEL_URL,
        metadata: {
          airtable_company_id: companyId,
          type: 'credit_pack',
        },
      });

      return res.json({ url: session.url });
    }
  } catch (err: any) {
    console.error('Error creating checkout session', err);
    return res.status(500).json({ error: err.message });
  }
});

router.post('/create-portal-session', async (req: Request, res: Response) => {
  try {
    const { companyId } = req.body as { companyId?: string };

    if (!companyId) {
      return res.status(400).json({ error: 'companyId is required' });
    }

    const record = await getBillingRecord(companyId);
    const stripeCustomerId = record.fields['Stripe Customer ID'] as string | undefined;

    if (!stripeCustomerId) {
      return res
        .status(400)
        .json({ error: 'No Stripe Customer ID for this company. Start a subscription first.' });
    }

    const stripe = await getStripeClient();
    const session = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: process.env.FRONTEND_SUCCESS_URL,
    });

    return res.json({ url: session.url });
  } catch (err: any) {
    console.error('Error creating portal session', err);
    return res.status(500).json({ error: err.message });
  }
});

router.get('/checkout', async (req: Request, res: Response) => {
  try {
    const { companyId: rawCompanyId, email, mode = 'base', plan = 'monthly', tier = 'standard', quantity = '1' } = req.query as {
      companyId?: string;
      email?: string;
      mode?: 'base' | 'credits' | 'seat';
      plan?: 'monthly' | 'annual';
      tier?: 'standard' | 'pro' | 'enterprise';
      quantity?: string;
    };

    // Resolve companyId from email if provided
    let companyId = rawCompanyId;
    if (!companyId && email) {
      try {
        companyId = await getCompanyIdByEmail(email);
      } catch (err: any) {
        console.error('Failed to find company by email:', email, err.message);
        return res.status(400).send(`User not found or not linked to a company. Email: ${email}`);
      }
    }

    if (!companyId) {
      return res.status(400).send('Missing companyId or email parameter');
    }

    const stripe = await getStripeClient();

    if (mode === 'base') {
      // Build env var name based on tier and plan
      const tierUpper = tier.toUpperCase();
      const planKey = plan === 'annual' ? 'ANNUAL' : 'MONTHLY';
      const envVarName = `STRIPE_PRICE_${tierUpper}_${planKey}`;
      const priceId = process.env[envVarName];

      if (!priceId) {
        return res.status(500).send(`Stripe price not configured for ${tier} ${plan}. Missing: ${envVarName}`);
      }

      // For new subscriptions, redirect to /set-password so the admin can set up their account
      const appUrl = process.env.APP_URL || 'https://app.crunchospitality.com';
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${appUrl}/set-password?welcome=true`,
        cancel_url: process.env.FRONTEND_CANCEL_URL || 'https://www.crunchospitality.com/billing',
        metadata: {
          airtable_company_id: companyId,
          type: 'base',
          plan_tier: tier,
          plan_interval: plan,
        },
      });

      return res.redirect(session.url!);
    } else if (mode === 'credits') {
      let record;
      try {
        record = await getBillingRecord(companyId);
      } catch (err: any) {
        console.error('Failed to find company:', companyId, err.message);
        return res.status(400).send(`Company not found. CompanyId: ${companyId}`);
      }
      
      const stripeCustomerId = record.fields['Stripe Customer ID'] as string | undefined;

      if (!stripeCustomerId) {
        return res.status(400).send('No active subscription found. Please subscribe first, then you can buy credits.');
      }

      const priceId = await getPriceByLookupKey(stripe, 'credit_pack_100');

      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer: stripeCustomerId,
        line_items: [{ price: priceId, quantity: parseInt(quantity) || 1 }],
        success_url: `${process.env.FRONTEND_SUCCESS_URL || 'https://www.crunchospitality.com/dashboard'}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: process.env.FRONTEND_CANCEL_URL || 'https://www.crunchospitality.com/billing',
        metadata: {
          airtable_company_id: companyId,
          type: 'credit_pack',
        },
      });

      return res.redirect(session.url!);
    } else if (mode === 'seat') {
      // Seat type can be 'sales' or 'admin' (default: 'sales')
      const seatType = (req.query.seatType as string) || 'sales';
      
      let record;
      try {
        record = await getBillingRecord(companyId);
      } catch (err: any) {
        console.error('Failed to find company:', companyId, err.message);
        return res.status(400).send(`Company not found. Make sure the companyId is correct. Received: ${companyId}`);
      }
      
      const stripeCustomerId = record.fields['Stripe Customer ID'] as string | undefined;

      if (!stripeCustomerId) {
        return res.status(400).send('No active subscription found. Please subscribe first, then you can buy seats.');
      }

      // Use different price IDs for Sales vs Admin seats
      const priceId = seatType === 'admin' 
        ? process.env.STRIPE_PRICE_ADDITIONAL_ADMIN_SEAT 
        : process.env.STRIPE_PRICE_ADDITIONAL_SEAT;
        
      if (!priceId) {
        return res.status(500).send(`${seatType === 'admin' ? 'Admin' : 'Sales'} seat price not configured`);
      }

      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer: stripeCustomerId,
        line_items: [{ price: priceId, quantity: parseInt(quantity) || 1 }],
        success_url: `${process.env.FRONTEND_SUCCESS_URL || 'https://www.crunchospitality.com/dashboard'}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: process.env.FRONTEND_CANCEL_URL || 'https://www.crunchospitality.com/billing',
        metadata: {
          airtable_company_id: companyId,
          type: seatType === 'admin' ? 'additional_admin_seat' : 'additional_sales_seat',
          seats_purchased: quantity,
          seat_type: seatType,
        },
      });

      return res.redirect(session.url!);
    } else {
      return res.status(400).send('Invalid mode. Use: base, credits, or seat');
    }
  } catch (err: any) {
    console.error('Error in checkout redirect', err);
    return res.status(500).send('Error creating checkout session');
  }
});

router.get('/portal', async (req: Request, res: Response) => {
  try {
    const { companyId: rawCompanyId, email } = req.query as { companyId?: string; email?: string };

    // Resolve companyId from email if provided
    let companyId = rawCompanyId;
    if (!companyId && email) {
      try {
        companyId = await getCompanyIdByEmail(email);
      } catch (err: any) {
        console.error('Failed to find company by email:', email, err.message);
        return res.status(400).send(`User not found or not linked to a company. Email: ${email}`);
      }
    }

    if (!companyId) {
      return res.status(400).send('Missing companyId or email parameter');
    }

    let record;
    try {
      record = await getBillingRecord(companyId);
    } catch (err: any) {
      console.error('Failed to find company:', companyId, err.message);
      return res.status(400).send(`Company not found. CompanyId: ${companyId}`);
    }
    
    const stripeCustomerId = record.fields['Stripe Customer ID'] as string | undefined;

    if (!stripeCustomerId) {
      return res.status(400).send('No Stripe customer found. Please subscribe first.');
    }

    const stripe = await getStripeClient();
    const session = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: process.env.FRONTEND_SUCCESS_URL || 'https://www.crunchospitality.com/dashboard',
    });

    return res.redirect(session.url);
  } catch (err: any) {
    console.error('Error in portal redirect', err);
    return res.status(500).send('Error creating portal session');
  }
});

/**
 * Self-service signup checkout - no company ID required.
 * Creates company automatically after checkout via webhook.
 * 
 * Usage: GET /api/stripe/signup?plan=standard&interval=monthly
 * Or: GET /api/stripe/signup?plan=pro&interval=annual&company_name=My%20Company
 */
router.get('/signup', async (req: Request, res: Response) => {
  try {
    const { 
      plan = 'standard', 
      interval = 'monthly',
      company_name 
    } = req.query as {
      plan?: string;
      interval?: 'monthly' | 'annual';
      company_name?: string;
    };

    const stripe = await getStripeClient();
    
    // Build lookup key from plan and interval
    const lookupKey = `${plan}_${interval === 'annual' ? 'annually' : interval}`;
    
    let priceId: string;
    try {
      priceId = await getPriceByLookupKey(stripe, lookupKey);
    } catch (err) {
      // Fallback to standard monthly if lookup fails
      console.log(`Plan ${lookupKey} not found, falling back to standard_monthly`);
      priceId = await getPriceByLookupKey(stripe, 'standard_monthly');
    }

    const appUrl = process.env.APP_URL || 'https://app.crunchospitality.com';
    
    // Create checkout session with custom field for company name
    // Note: Custom fields are collected by Stripe but may not be in webhook events
    // We use a webhook that watches for completed sessions and extracts the company name
    // from either the custom_fields (if expanded) or metadata (if pre-filled)
    const sessionConfig: any = {
      mode: 'subscription',
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${appUrl}/set-password?welcome=true`,
      cancel_url: process.env.FRONTEND_CANCEL_URL || 'https://www.crunchospitality.com/pricing',
      metadata: {
        type: 'base',
        plan_type: plan,
        plan_interval: interval,
        // Pre-fill company name if provided in URL params
        ...(company_name ? { company_name } : {}),
      },
      // Collect company name from user if not pre-filled
      // Note: The value will be available via Stripe Dashboard/API after completion
      // but webhook receives it in custom_fields only with expansion
      custom_fields: [
        {
          key: 'company_name',
          label: {
            type: 'custom',
            custom: 'Company Name',
          },
          type: 'text',
          optional: false,
        },
      ],
    };

    const session = await stripe.checkout.sessions.create(sessionConfig);

    console.log(`🆕 Self-service checkout created for plan: ${plan} (${interval})`);
    return res.redirect(session.url!);
  } catch (err: any) {
    console.error('Error creating self-service checkout', err);
    return res.status(500).send('Error creating checkout session');
  }
});

/**
 * POST version of self-service signup for programmatic use
 */
router.post('/signup', async (req: Request, res: Response) => {
  try {
    const { 
      plan = 'standard', 
      interval = 'monthly',
      company_name,
      success_url,
      cancel_url,
    } = req.body as {
      plan?: string;
      interval?: 'monthly' | 'annual';
      company_name?: string;
      success_url?: string;
      cancel_url?: string;
    };

    const stripe = await getStripeClient();
    
    // Build lookup key from plan and interval
    const lookupKey = `${plan}_${interval === 'annual' ? 'annually' : interval}`;
    
    let priceId: string;
    try {
      priceId = await getPriceByLookupKey(stripe, lookupKey);
    } catch (err) {
      console.log(`Plan ${lookupKey} not found, falling back to standard_monthly`);
      priceId = await getPriceByLookupKey(stripe, 'standard_monthly');
    }

    const appUrl = process.env.APP_URL || 'https://app.crunchospitality.com';
    
    // Create checkout session - same config as GET but returns JSON
    const sessionConfig: any = {
      mode: 'subscription',
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: success_url || `${appUrl}/set-password?welcome=true`,
      cancel_url: cancel_url || process.env.FRONTEND_CANCEL_URL || 'https://www.crunchospitality.com/pricing',
      metadata: {
        type: 'base',
        plan_type: plan,
        plan_interval: interval,
        // Pre-fill company name if provided
        ...(company_name ? { company_name } : {}),
      },
      // Collect company name from user during checkout
      custom_fields: [
        {
          key: 'company_name',
          label: {
            type: 'custom',
            custom: 'Company Name',
          },
          type: 'text',
          optional: false,
        },
      ],
    };

    const session = await stripe.checkout.sessions.create(sessionConfig);

    console.log(`🆕 Self-service checkout created (API) for plan: ${plan} (${interval})`);
    return res.json({ url: session.url });
  } catch (err: any) {
    console.error('Error creating self-service checkout', err);
    return res.status(500).json({ error: err.message });
  }
});

router.get('/billing-status', async (req: Request, res: Response) => {
  try {
    const { companyId } = req.query as { companyId?: string };

    if (!companyId) {
      return res.status(400).json({ error: 'companyId is required' });
    }

    const record = await getBillingRecord(companyId);
    
    // Get linked plan details if available
    // Note: Airtable field is named "Plan (from Plan)" - the linked record field
    const planLinks = record.fields['Plan (from Plan)'] as string[] | undefined;
    let planDetails = null;
    
    if (planLinks && planLinks.length > 0) {
      planDetails = await getPlanById(planLinks[0]);
    }
    
    return res.json({
      billingStatus: record.fields['Billing Status'],
      planId: planLinks?.[0] || null,
      planName: planDetails?.planName || null,
      planTier: planDetails?.planTier || null,
      planColor: planDetails?.planColor || null,
      hasProTools: planDetails?.hasProTools || false,
      hasEnterpriseTools: planDetails?.hasEnterpriseTools || false,
      hasTitanTools: planDetails?.hasTitanTools || false,
      featuresList: planDetails?.featuresList || null,
      billingInterval: record.fields['Billing Interval'],
      licenseStart: record.fields['License Start'],
      licenseEnd: record.fields['License End'],
      // Seat counts - separate Sales and Admin
      salesSeats: {
        included: planDetails?.salesSeatsIncluded ?? 0,
        fromAddOns: record.fields['Sales Seats from Add-Ons'] ?? 0,
        total: record.fields['Total Sales Seats Allowed'] ?? 0,
        used: record.fields['Sales Seats Used'] ?? 0,
        left: record.fields['Sales Seats Left'] ?? 0,
      },
      adminSeats: {
        included: planDetails?.adminSeatsIncluded ?? 0,
        fromAddOns: record.fields['Admin Seats from Add-Ons'] ?? 0,
        total: record.fields['Total Admin Seats Allowed'] ?? 0,
        used: record.fields['Admin Seats Used'] ?? 0,
        left: record.fields['Admin Seats Left'] ?? 0,
      },
      creditsAllowed: record.fields['Usage Credit Allowed'] ?? planDetails?.creditsIncluded ?? 0,
      creditsRemaining: record.fields['Credits Remaining'],
      active: record.fields['Active?'],
    });
  } catch (err: any) {
    console.error('Error fetching billing status', err);
    return res.status(500).json({ error: err.message });
  }
});

export default router;
