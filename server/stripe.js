import Stripe from 'stripe';

export function createStripe(secretKey, webhookSecret) {
    const client = new Stripe(secretKey);

    return {
        createSession: ({ event, guestId, baseUrl }) =>
            client.checkout.sessions.create({
                mode: 'payment',
                success_url: `${baseUrl}/?session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${baseUrl}/?cancelled=1`,
                client_reference_id: guestId,
                metadata: { guestId },
                line_items: [
                    {
                        quantity: 1,
                        price_data: {
                            currency: event.currency,
                            unit_amount: event.pricePence,
                            product_data: {
                                name: `${event.name} ticket`,
                            },
                        },
                    },
                ],
            }),

        getSession: (id) =>
            client.checkout.sessions.retrieve(id),
        expireSession: (id) => 
            client.checkout.sessions.expire(id),
        verifyWebhook: (rawBody, signature) => {
            if (!webhookSecret) throw new Error('Stripe webhook secret is missing.');
            return client.webhooks.constructEvent(
                rawBody,
                signature,
                webhookSecret
            );
        },
    };
}