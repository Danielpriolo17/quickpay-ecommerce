"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const globals_1 = require("@jest/globals");
const customer_entity_1 = require("./customer.entity");
const delivery_entity_1 = require("./delivery.entity");
const product_entity_1 = require("./product.entity");
const transaction_entity_1 = require("./transaction.entity");
(0, globals_1.describe)('Domain Entities', () => {
    const now = new Date('2026-01-01T00:00:00Z');
    (0, globals_1.it)('Product should expose getters, check stock and compute subtotal', () => {
        const product = new product_entity_1.Product({
            id: 'prod-1',
            name: 'Headphones',
            description: 'ANC',
            priceInCents: 100000,
            stock: 5,
            imageUrl: 'https://img.test/1.jpg',
            createdAt: now,
            updatedAt: now,
        });
        (0, globals_1.expect)(product.id).toBe('prod-1');
        (0, globals_1.expect)(product.name).toBe('Headphones');
        (0, globals_1.expect)(product.description).toBe('ANC');
        (0, globals_1.expect)(product.priceInCents).toBe(100000);
        (0, globals_1.expect)(product.stock).toBe(5);
        (0, globals_1.expect)(product.imageUrl).toBe('https://img.test/1.jpg');
        (0, globals_1.expect)(product.createdAt).toBe(now);
        (0, globals_1.expect)(product.updatedAt).toBe(now);
        (0, globals_1.expect)(product.hasSufficientStock(3)).toBe(true);
        (0, globals_1.expect)(product.hasSufficientStock(6)).toBe(false);
        (0, globals_1.expect)(product.hasSufficientStock(0)).toBe(false);
        (0, globals_1.expect)(product.calculateSubtotalInCents(2)).toBe(200000);
        (0, globals_1.expect)(product.toJSON().id).toBe('prod-1');
    });
    (0, globals_1.it)('Customer should expose getters and serialize cleanly', () => {
        const customer = new customer_entity_1.Customer({
            id: 'cust-1',
            fullName: 'Juan Pérez',
            email: 'juan@test.com',
            phone: '+573001234567',
            createdAt: now,
            updatedAt: now,
        });
        (0, globals_1.expect)(customer.id).toBe('cust-1');
        (0, globals_1.expect)(customer.fullName).toBe('Juan Pérez');
        (0, globals_1.expect)(customer.email).toBe('juan@test.com');
        (0, globals_1.expect)(customer.phone).toBe('+573001234567');
        (0, globals_1.expect)(customer.toJSON().email).toBe('juan@test.com');
    });
    (0, globals_1.it)('Transaction should evaluate PENDING and APPROVED states', () => {
        const pendingTx = new transaction_entity_1.Transaction({
            id: 'tx-1',
            reference: 'TXN-1',
            productId: 'prod-1',
            customerId: 'cust-1',
            quantity: 1,
            productAmountInCents: 100000,
            ivaInCents: 190000,
            baseFeeInCents: 30000,
            deliveryFeeInCents: 50000,
            totalInCents: 180000,
            status: 'PENDING',
            externalTransactionId: null,
            paymentMethodType: 'CARD',
            createdAt: now,
            updatedAt: now,
        });
        (0, globals_1.expect)(pendingTx.id).toBe('tx-1');
        (0, globals_1.expect)(pendingTx.reference).toBe('TXN-1');
        (0, globals_1.expect)(pendingTx.productId).toBe('prod-1');
        (0, globals_1.expect)(pendingTx.customerId).toBe('cust-1');
        (0, globals_1.expect)(pendingTx.quantity).toBe(1);
        (0, globals_1.expect)(pendingTx.totalInCents).toBe(180000);
        (0, globals_1.expect)(pendingTx.status).toBe('PENDING');
        (0, globals_1.expect)(pendingTx.externalTransactionId).toBeNull();
        (0, globals_1.expect)(pendingTx.isPending()).toBe(true);
        (0, globals_1.expect)(pendingTx.isApproved()).toBe(false);
        (0, globals_1.expect)(pendingTx.toJSON().reference).toBe('TXN-1');
        const approvedTx = new transaction_entity_1.Transaction({
            ...pendingTx.toJSON(),
            status: 'APPROVED',
            externalTransactionId: 'ext-123',
        });
        (0, globals_1.expect)(approvedTx.isPending()).toBe(false);
        (0, globals_1.expect)(approvedTx.isApproved()).toBe(true);
        (0, globals_1.expect)(approvedTx.externalTransactionId).toBe('ext-123');
    });
    (0, globals_1.it)('Delivery should expose getters and serialize cleanly', () => {
        const delivery = new delivery_entity_1.Delivery({
            id: 'del-1',
            transactionId: 'tx-1',
            customerId: 'cust-1',
            address: 'Calle 10 # 5-20',
            city: 'Montería',
            department: 'Córdoba',
            postalCode: '230001',
            status: 'ASSIGNED',
            createdAt: now,
            updatedAt: now,
        });
        (0, globals_1.expect)(delivery.id).toBe('del-1');
        (0, globals_1.expect)(delivery.transactionId).toBe('tx-1');
        (0, globals_1.expect)(delivery.customerId).toBe('cust-1');
        (0, globals_1.expect)(delivery.status).toBe('ASSIGNED');
        (0, globals_1.expect)(delivery.toJSON().city).toBe('Montería');
    });
});
//# sourceMappingURL=entities.spec.js.map