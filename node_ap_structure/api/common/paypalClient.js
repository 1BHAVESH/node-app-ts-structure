import * as paypal from '@paypal/paypal-server-sdk';
import appConstants from './appConstants.js';

export function createPayPalClient(mode = appConstants.PAYPAL.ENVIRONMENT.MODE) {
    const creds = appConstants.PAYPAL.CREDENTIALS;

    const environment = mode === 'live'
        ? new paypal.core.LiveEnvironment(creds.CLIENT_ID, creds.CLIENT_SECRET)
        : new paypal.core.SandboxEnvironment(creds.CLIENT_ID, creds.CLIENT_SECRET);

    return new paypal.core.PayPalHttpClient(environment);
}

import axios from 'axios';
import { Buffer } from 'buffer';

export async function getPayPalAccessToken(
    clientId = appConstants.PAYPAL.CREDENTIALS.CLIENT_ID,
    clientSecret = appConstants.PAYPAL.CREDENTIALS.CLIENT_SECRET,
    mode = appConstants.PAYPAL.ENVIRONMENT.MODE
) {

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const baseUrl = mode === 'live'
    ? 'https://api.paypal.com'
    : 'https://api.sandbox.paypal.com';

  const res = await axios.post(`${baseUrl}/v1/oauth2/token`, 'grant_type=client_credentials', {
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    }
  });

  return { accessToken: res.data.access_token , baseUrl };

}

export async function sendPayPalPayout(
     amount, currency, email, description, userId ) {
    try {
        const { accessToken, baseUrl } = await getPayPalAccessToken();
        if (!accessToken || !baseUrl) {
            throw new Error('Failed to obtain PayPal access token');
        }

        const response = await axios.post(`${baseUrl}/v1/payments/payouts`, {
            sender_batch_header: {
                sender_batch_id: `batch_${Date.now()}`,
                email_subject: "You have a payout!",
                email_message: "You have received a payout from OurApp!",
            },
            items: [
                {
                    recipient_type: "EMAIL",
                    receiver: email,
                    amount: {
                        value: amount,
                        currency: currency
                    },
                    note: description,
                    sender_item_id: `${userId}_${Date.now()}`
                }
            ]
        }, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        return response.data;

    } catch (error) {
        throw new Error(`PayPal Payout Error: ${error.message}`);
    }
}
  
