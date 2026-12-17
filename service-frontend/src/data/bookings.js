export const MOCK_BOOKINGS = [
  {
    id: 'BK-1042',
    customer_name: 'Sample Customer',
    phone: '9894916420',
    appliance: 'AC',
    brand: 'Voltas',
    problem: 'General service',
    address: 'Geethalay Theatre Road, Lakshmiyapuram, Sankarankoil',
    pincode: '627756',
    status: 'assigned',
    createdAt: '2026-12-16',
  },
];

export const MOCK_ORDERS = [
  {
    id: 'ORD-5512',
    customer_name: 'Sample Customer',
    phone: '9894916420',
    address: 'Geethalay Theatre Road, Lakshmiyapuram, Sankarankoil',
    pincode: '627756',
    state: 'Tamil Nadu',
    subtotal: 769,
    shipping_charge: 80,
    total: 849,
    status: 'confirmed',
    items: [
      { product_id: 'prod-ac-cap-36', name: 'Heavy-Duty Dual Run Capacitor (36+5 µF, 440V)', quantity: 1, price: 420 },
      { product_id: 'prod-ac-remote-univ', name: 'Universal Backlit Split AC Remote (1000-in-1)', quantity: 1, price: 349 },
    ],
    createdAt: '2026-12-15',
  },
];
