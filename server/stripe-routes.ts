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
  planType?: 'standard' | 'pro';
  planInterval?: 'monthly' | 'annual';
  companyId: string;
  quantity?: number;
  seatType?: 'sales' | 'admin';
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
      let priceId: string | undefined;
      
      if (planType === 'pro') {
        priceId = planInterval === 'annual' 
          ? process.env.STRIPE_PRICE_PRO_ANNUAL 
          : process.env.STRIPE_PRICE_PRO_MONTHLY;
      } else {
        priceId = planInterval === 'annual'
          ? process.env.STRIPE_PRICE_STANDARD_ANNUAL
          : process.env.STRIPE_PRICE_STANDARD_MONTHLY;
      }

      if (!priceId) {
        throw new Error(`Missing STRIPE_PRICE_${planType.toUpperCase()}_${planInterval.toUpperCase()} env var`);
      }

      // For new subscriptions, redirect to /set-password so the admin can set up their account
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

      const priceId = seatType === 'admin'
        ? process.env.STRIPE_PRICE_ADDITIONAL_ADMIN_SEAT
        : process.env.STRIPE_PRICE_ADDITIONAL_SEAT;

      if (!priceId) {
        throw new Error(`Missing STRIPE_PRICE_ADDITIONAL_${seatType.toUpperCase()}_SEAT env var`);
      }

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

      const priceId = process.env.STRIPE_PRICE_CREDIT_PACK_1000;
      if (!priceId) {
        throw new Error('Missing STRIPE_PRICE_CREDIT_PACK_1000 env var');
      }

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
    const { companyId: rawCompanyId, email, mode = 'base', plan = 'monthly', quantity = '1' } = req.query as {
      companyId?: string;
      email?: string;
      mode?: 'base' | 'credits' | 'seat';
      plan?: 'monthly' | 'annual';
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
      const priceId =
        plan === 'annual'
          ? process.env.STRIPE_PRICE_STANDARD_ANNUAL
          : process.env.STRIPE_PRICE_STANDARD_MONTHLY;

      if (!priceId) {
        return res.status(500).send('Stripe price not configured');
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

      const priceId = process.env.STRIPE_PRICE_CREDIT_PACK_1000;
      if (!priceId) {
        return res.status(500).send('Credit pack price not configured');
      }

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

router.get('/billing-status', async (req: Request, res: Response) => {
  try {
    const { companyId } = req.query as { companyId?: string };

    if (!companyId) {
      return res.status(400).json({ error: 'companyId is required' });
    }

    const record = await getBillingRecord(companyId);
    
    // Get linked plan details if available
    const planLinks = record.fields['Plan'] as string[] | undefined;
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
