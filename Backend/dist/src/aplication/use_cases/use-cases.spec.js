"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const globals_1 = require("@jest/globals");
const customer_entity_1 = require("../../domain/entities/customer.entity");
const delivery_entity_1 = require("../../domain/entities/delivery.entity");
const product_entity_1 = require("../../domain/entities/product.entity");
const transaction_entity_1 = require("../../domain/entities/transaction.entity");
const domain_error_1 = require("../../shared/errors/domain.error");
const result_1 = require("../../shared/rop/result");
const create_transaction_use_case_1 = require("./create-transaction.use-case");
const get_products_use_case_1 = require("./get-products.use-case");
const get_transaction_use_case_1 = require("./get-transaction.use-case");
const process_payment_use_case_1 = require("./process-payment.use-case");
(0, globals_1.describe)('Application Use Cases (ROP)', () => {
    const now = new Date();
    const sampleProduct = new product_entity_1.Product({
        id: 'prod-1',
        name: 'Keyboard',
        description: 'Mechanical',
        priceInCents: 20000000,
        stock: 10,
        imageUrl: 'https://img.test/k.jpg',
        createdAt: now,
        updatedAt: now,
    });
    const sampleCustomer = new customer_entity_1.Customer({
        id: 'cust-1',
        fullName: 'Ana Gómez',
        email: 'ana@test.com',
        phone: '+573001112233',
        createdAt: now,
        updatedAt: now,
    });
    const samplePendingTx = new transaction_entity_1.Transaction({
        id: 'tx-1',
        reference: 'TXN-123',
        productId: 'prod-1',
        customerId: 'cust-1',
        quantity: 2,
        productAmountInCents: 40000000,
        ivaInCents: 1900000,
        baseFeeInCents: 300000,
        deliveryFeeInCents: 1000000,
        totalInCents: 41300000,
        status: 'PENDING',
        paymentMethodType: 'CARD',
        createdAt: now,
        updatedAt: now,
    });
    const sampleDelivery = new delivery_entity_1.Delivery({
        id: 'del-1',
        transactionId: 'tx-1',
        customerId: 'cust-1',
        address: 'Cra 1 # 2-3',
        city: 'Montería',
        department: 'Córdoba',
        status: 'PENDING',
        createdAt: now,
        updatedAt: now,
    });
    let productRepo;
    let customerRepo;
    let transactionRepo;
    let deliveryRepo;
    let paymentGateway;
    (0, globals_1.beforeEach)(() => {
        productRepo = {
            findAll: globals_1.jest.fn(),
            findById: globals_1.jest.fn(),
            decrementStock: globals_1.jest.fn(),
        };
        customerRepo = {
            upsertByEmail: globals_1.jest.fn(),
            findById: globals_1.jest.fn(),
        };
        transactionRepo = {
            create: globals_1.jest.fn(),
            findById: globals_1.jest.fn(),
            findByReference: globals_1.jest.fn(),
            updateResult: globals_1.jest.fn(),
        };
        deliveryRepo = {
            create: globals_1.jest.fn(),
            findByTransactionId: globals_1.jest.fn(),
            updateStatus: globals_1.jest.fn(),
        };
        paymentGateway = {
            processCardPayment: globals_1.jest.fn(),
        };
    });
    (0, globals_1.describe)('GetProductsUseCase', () => {
        (0, globals_1.it)('should return all products', async () => {
            productRepo.findAll.mockResolvedValue([sampleProduct]);
            const useCase = new get_products_use_case_1.GetProductsUseCase(productRepo);
            const result = await useCase.executeAll();
            (0, globals_1.expect)(result.isOk).toBe(true);
            if (result.isOk)
                (0, globals_1.expect)(result.value).toHaveLength(1);
        });
        (0, globals_1.it)('should return persistence error if findAll throws', async () => {
            productRepo.findAll.mockRejectedValue(new Error('DB down'));
            const useCase = new get_products_use_case_1.GetProductsUseCase(productRepo);
            const result = await useCase.executeAll();
            (0, globals_1.expect)(result.isFail).toBe(true);
            if (result.isFail)
                (0, globals_1.expect)(result.error.code).toBe('PERSISTENCE_ERROR');
        });
        (0, globals_1.it)('should return product by id or PRODUCT_NOT_FOUND', async () => {
            productRepo.findById.mockResolvedValueOnce(sampleProduct);
            productRepo.findById.mockResolvedValueOnce(null);
            const useCase = new get_products_use_case_1.GetProductsUseCase(productRepo);
            const found = await useCase.executeById('prod-1');
            (0, globals_1.expect)(found.isOk).toBe(true);
            const notFound = await useCase.executeById('missing');
            (0, globals_1.expect)(notFound.isFail).toBe(true);
            if (notFound.isFail)
                (0, globals_1.expect)(notFound.error.code).toBe('PRODUCT_NOT_FOUND');
        });
    });
    (0, globals_1.describe)('CreateTransactionUseCase', () => {
        const validInput = {
            productId: 'prod-1',
            quantity: 2,
            customer: {
                fullName: ' Ana Gómez ',
                email: 'ANA@TEST.COM ',
                phone: '+573001112233',
            },
            delivery: {
                address: 'Cra 1 # 2-3',
                city: 'Montería',
                department: 'Córdoba',
            },
        };
        (0, globals_1.it)('should create PENDING transaction with server-calculated fees', async () => {
            productRepo.findById.mockResolvedValue(sampleProduct);
            customerRepo.upsertByEmail.mockResolvedValue(sampleCustomer);
            transactionRepo.create.mockResolvedValue(samplePendingTx);
            deliveryRepo.create.mockResolvedValue(sampleDelivery);
            const useCase = new create_transaction_use_case_1.CreateTransactionUseCase(productRepo, customerRepo, transactionRepo, deliveryRepo, { baseFeeInCents: 300000, deliveryFeeInCents: 1000000 });
            const result = await useCase.execute(validInput);
            (0, globals_1.expect)(result.isOk).toBe(true);
            (0, globals_1.expect)(transactionRepo.create).toHaveBeenCalledWith(globals_1.expect.objectContaining({
                productAmountInCents: 40000000,
                ivaInCents: 1900000,
                baseFeeInCents: 300000,
                deliveryFeeInCents: 1000000,
                totalInCents: 41300000,
            }));
        });
        (0, globals_1.it)('should fail with INVALID_QUANTITY when quantity <= 0', async () => {
            const useCase = new create_transaction_use_case_1.CreateTransactionUseCase(productRepo, customerRepo, transactionRepo, deliveryRepo, { baseFeeInCents: 300000, deliveryFeeInCents: 1000000 });
            const result = await useCase.execute({ ...validInput, quantity: 0 });
            (0, globals_1.expect)(result.isFail).toBe(true);
            if (result.isFail)
                (0, globals_1.expect)(result.error.code).toBe('INVALID_QUANTITY');
        });
        (0, globals_1.it)('should fail with INSUFFICIENT_STOCK when requested exceeds stock', async () => {
            productRepo.findById.mockResolvedValue(sampleProduct);
            const useCase = new create_transaction_use_case_1.CreateTransactionUseCase(productRepo, customerRepo, transactionRepo, deliveryRepo, { baseFeeInCents: 300000, deliveryFeeInCents: 1000000 });
            const result = await useCase.execute({ ...validInput, quantity: 99 });
            (0, globals_1.expect)(result.isFail).toBe(true);
            if (result.isFail)
                (0, globals_1.expect)(result.error.code).toBe('INSUFFICIENT_STOCK');
        });
        (0, globals_1.it)('should fail with PRODUCT_NOT_FOUND when product does not exist', async () => {
            productRepo.findById.mockResolvedValue(null);
            const useCase = new create_transaction_use_case_1.CreateTransactionUseCase(productRepo, customerRepo, transactionRepo, deliveryRepo, { baseFeeInCents: 300000, deliveryFeeInCents: 1000000 });
            const result = await useCase.execute(validInput);
            (0, globals_1.expect)(result.isFail).toBe(true);
            if (result.isFail)
                (0, globals_1.expect)(result.error.code).toBe('PRODUCT_NOT_FOUND');
        });
    });
    (0, globals_1.describe)('ProcessPaymentUseCase', () => {
        const paymentInput = {
            transactionId: 'tx-1',
            installments: 1,
            card: {
                number: '4242424242424242',
                cvc: '123',
                expMonth: '08',
                expYear: '29',
                cardHolder: 'ANA GOMEZ',
            },
        };
        (0, globals_1.it)('should approve transaction, decrement stock and assign delivery', async () => {
            const approvedTx = new transaction_entity_1.Transaction({
                ...samplePendingTx.toJSON(),
                status: 'APPROVED',
                externalTransactionId: 'ext-1',
            });
            const updatedProduct = new product_entity_1.Product({
                ...sampleProduct.toJSON(),
                stock: 8,
            });
            const assignedDelivery = new delivery_entity_1.Delivery({
                ...sampleDelivery.toJSON(),
                status: 'ASSIGNED',
            });
            transactionRepo.findById.mockResolvedValue(samplePendingTx);
            productRepo.findById.mockResolvedValue(sampleProduct);
            customerRepo.findById.mockResolvedValue(sampleCustomer);
            paymentGateway.processCardPayment.mockResolvedValue((0, result_1.ok)({
                externalTransactionId: 'ext-1',
                status: 'APPROVED',
                cardBrand: 'VISA',
                cardLastFour: '4242',
            }));
            transactionRepo.updateResult.mockResolvedValue(approvedTx);
            productRepo.decrementStock.mockResolvedValue(updatedProduct);
            deliveryRepo.updateStatus.mockResolvedValue(assignedDelivery);
            const useCase = new process_payment_use_case_1.ProcessPaymentUseCase(transactionRepo, productRepo, customerRepo, deliveryRepo, paymentGateway);
            const result = await useCase.execute(paymentInput);
            (0, globals_1.expect)(result.isOk).toBe(true);
            (0, globals_1.expect)(productRepo.decrementStock).toHaveBeenCalledWith('prod-1', 2);
            (0, globals_1.expect)(deliveryRepo.updateStatus).toHaveBeenCalledWith('tx-1', 'ASSIGNED');
        });
        (0, globals_1.it)('should cancel delivery and keep stock untouched when DECLINED', async () => {
            const declinedTx = new transaction_entity_1.Transaction({
                ...samplePendingTx.toJSON(),
                status: 'DECLINED',
            });
            const cancelledDelivery = new delivery_entity_1.Delivery({
                ...sampleDelivery.toJSON(),
                status: 'CANCELLED',
            });
            transactionRepo.findById.mockResolvedValue(samplePendingTx);
            productRepo.findById.mockResolvedValue(sampleProduct);
            customerRepo.findById.mockResolvedValue(sampleCustomer);
            paymentGateway.processCardPayment.mockResolvedValue((0, result_1.ok)({
                externalTransactionId: 'ext-2',
                status: 'DECLINED',
                statusMessage: 'Insufficient funds',
            }));
            transactionRepo.updateResult.mockResolvedValue(declinedTx);
            deliveryRepo.updateStatus.mockResolvedValue(cancelledDelivery);
            const useCase = new process_payment_use_case_1.ProcessPaymentUseCase(transactionRepo, productRepo, customerRepo, deliveryRepo, paymentGateway);
            const result = await useCase.execute(paymentInput);
            (0, globals_1.expect)(result.isOk).toBe(true);
            (0, globals_1.expect)(productRepo.decrementStock).not.toHaveBeenCalled();
            (0, globals_1.expect)(deliveryRepo.updateStatus).toHaveBeenCalledWith('tx-1', 'CANCELLED');
        });
        (0, globals_1.it)('should mark transaction as ERROR when payment gateway fails', async () => {
            transactionRepo.findById.mockResolvedValue(samplePendingTx);
            productRepo.findById.mockResolvedValue(sampleProduct);
            customerRepo.findById.mockResolvedValue(sampleCustomer);
            paymentGateway.processCardPayment.mockResolvedValue((0, result_1.fail)(domain_error_1.DomainError.paymentGatewayError('Gateway timeout')));
            transactionRepo.updateResult.mockResolvedValue(samplePendingTx);
            deliveryRepo.updateStatus.mockResolvedValue(sampleDelivery);
            const useCase = new process_payment_use_case_1.ProcessPaymentUseCase(transactionRepo, productRepo, customerRepo, deliveryRepo, paymentGateway);
            const result = await useCase.execute(paymentInput);
            (0, globals_1.expect)(result.isFail).toBe(true);
            (0, globals_1.expect)(transactionRepo.updateResult).toHaveBeenCalledWith('tx-1', globals_1.expect.objectContaining({ status: 'ERROR' }));
        });
        (0, globals_1.it)('should reject if transaction is not PENDING', async () => {
            transactionRepo.findById.mockResolvedValue(new transaction_entity_1.Transaction({ ...samplePendingTx.toJSON(), status: 'APPROVED' }));
            const useCase = new process_payment_use_case_1.ProcessPaymentUseCase(transactionRepo, productRepo, customerRepo, deliveryRepo, paymentGateway);
            const result = await useCase.execute(paymentInput);
            (0, globals_1.expect)(result.isFail).toBe(true);
            if (result.isFail) {
                (0, globals_1.expect)(result.error.code).toBe('TRANSACTION_ALREADY_PROCESSED');
            }
        });
        (0, globals_1.it)('should reject if transaction is not found', async () => {
            transactionRepo.findById.mockResolvedValue(null);
            const useCase = new process_payment_use_case_1.ProcessPaymentUseCase(transactionRepo, productRepo, customerRepo, deliveryRepo, paymentGateway);
            const result = await useCase.execute(paymentInput);
            (0, globals_1.expect)(result.isFail).toBe(true);
            if (result.isFail) {
                (0, globals_1.expect)(result.error.code).toBe('TRANSACTION_NOT_FOUND');
            }
        });
    });
    (0, globals_1.describe)('GetTransactionUseCase', () => {
        (0, globals_1.it)('should return transaction and delivery', async () => {
            transactionRepo.findById.mockResolvedValue(samplePendingTx);
            deliveryRepo.findByTransactionId.mockResolvedValue(sampleDelivery);
            const useCase = new get_transaction_use_case_1.GetTransactionUseCase(transactionRepo, deliveryRepo);
            const result = await useCase.execute('tx-1');
            (0, globals_1.expect)(result.isOk).toBe(true);
        });
        (0, globals_1.it)('should return TRANSACTION_NOT_FOUND when missing', async () => {
            transactionRepo.findById.mockResolvedValue(null);
            const useCase = new get_transaction_use_case_1.GetTransactionUseCase(transactionRepo, deliveryRepo);
            const result = await useCase.execute('missing');
            (0, globals_1.expect)(result.isFail).toBe(true);
            if (result.isFail) {
                (0, globals_1.expect)(result.error.code).toBe('TRANSACTION_NOT_FOUND');
            }
        });
    });
});
//# sourceMappingURL=use-cases.spec.js.map