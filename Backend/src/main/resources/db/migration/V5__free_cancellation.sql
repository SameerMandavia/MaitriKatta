-- Customers cancel for free until the kitchen starts. Sentences that an admin has rewritten do not match and stay.

UPDATE policy_pages SET content = REPLACE(REPLACE(REPLACE(content,
    'You can cancel an order yourself while its status is Placed. Once we start preparing it, please call the restaurant.',
    'You can cancel an order yourself, free of charge, until we start preparing it. After that, please call the restaurant.'),
    '## Cancellation fee',
    '## Payment and refunds'),
    'Cancelling an order carries a fee, which is a percentage of the order amount. The exact amount is shown before you confirm and is paid online. The fee is non-refundable.',
    'Food is paid for in cash on delivery. When you cancel before we start preparing your order, there is nothing to pay and so nothing to refund.')
WHERE slug = 'cancellation-refund';

UPDATE policy_pages SET content = REPLACE(content,
    'send SMS messages, find delivery addresses on a map and process online cancellation fees.',
    'send SMS messages and find delivery addresses on a map.')
WHERE slug = 'privacy';
