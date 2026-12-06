import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const objectId = Schema.Types.ObjectId;
const money = { type: Schema.Types.Decimal128, min: 0 };
const etb = { type: String, enum: ['ETB'], default: 'ETB' };
const ref = (name, required = true) => ({ type: objectId, ref: name, required });

const Role = model('Role', new Schema({
  roleId: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, unique: true, trim: true },
  description: String,
  permissions: { type: [String], default: [] },
  status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' }
}, { timestamps: true }));

const User = model('User', new Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: String,
  passwordHash: { type: String, required: true, select: false },
  roleId: ref('Role'),
  accountStatus: { type: String, enum: ['ACTIVATED', 'DEACTIVATED'], default: 'ACTIVATED' },
  mustChangePassword: { type: Boolean, default: false },
  createdBy: ref('User', false),
  lastLoginAt: Date
}, { timestamps: true }));
User.index({ roleId: 1, accountStatus: 1 });

const PotentialCustomer = model('PotentialCustomer', new Schema({
  facilityName: { type: String, required: true, trim: true }, contactPerson: String, phone: String,
  email: { type: String, lowercase: true, trim: true }, address: String, ownership: String,
  contractSigned: { type: Boolean, default: false }, onboardedBy: String,
  status: { type: String, enum: ['NEW', 'CONTACTED', 'NEGOTIATING', 'CONVERTED', 'LOST'], default: 'NEW' },
  registeredBy: ref('User'), convertedCustomerId: ref('Customer', false), convertedAt: Date, remarks: String
}, { timestamps: true }));
PotentialCustomer.index({ facilityName: 'text', phone: 1, email: 1, status: 1 });

const Customer = model('Customer', new Schema({
  customerCode: { type: String, required: true, unique: true, trim: true },
  facilityName: { type: String, required: true, trim: true }, contactPerson: String, phone: String,
  email: { type: String, lowercase: true, trim: true }, address: String, ownership: String,
  companyCategory: String, companyType: String, onlineBackupSetup: Boolean, offlineBackupSetup: Boolean,
  onboardedBy: String, registeredBy: ref('User'), sourcePotentialCustomerId: ref('PotentialCustomer', false),
  openingBalance: { ...money, default: 0 }, status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' }, remarks: String
}, { timestamps: true }));
Customer.index({ facilityName: 1, status: 1 });
Customer.index({ sourcePotentialCustomerId: 1 }, { unique: true, sparse: true });

const Service = model('Service', new Schema({
  serviceCode: { type: String, required: true, unique: true, trim: true },
  serviceName: { type: String, required: true, trim: true }, description: String,
  standardCharge: { ...money, required: true }, currency: etb,
  status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' }, createdBy: ref('User')
}, { timestamps: true }));

const Contract = model('Contract', new Schema({
  contractNumber: { type: String, required: true, unique: true, trim: true }, customerId: ref('Customer'),
  previousContractId: ref('Contract', false), startDate: { type: Date, required: true }, endDate: { type: Date, required: true },
  gracePeriod: { type: Number, min: 0, default: 0 },
  status: { type: String, enum: ['ACTIVE', 'SUSPENDED', 'EXPIRED', 'CANCELLED'], default: 'ACTIVE' },
  contractedServices: [{ serviceId: ref('Service'), serviceNameSnapshot: { type: String, required: true },
    standardPriceSnapshot: money, agreedPrice: { ...money, required: true }, effectiveDate: Date, terminationDate: Date,
    billingArrangement: { billingType: { type: String, enum: ['ONE_TIME', 'RECURRING', 'INSTALLMENT'] },
      frequency: { type: String, enum: ['MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'ANNUAL', 'CUSTOM'] },
      amount: money, installments: [{ amount: money, dueDate: Date, status: String }], nextBillingDate: Date, billingStartDate: Date, billingEndDate: Date },
    funded: Boolean, fundingInfo: Schema.Types.Mixed }],
  funded: { type: Boolean, default: false }, fundingInfo: Schema.Types.Mixed,
  lifecycleHistory: [{ action: { type: String, enum: ['SUSPEND', 'REACTIVATE', 'CANCEL', 'MODIFY', 'RENEW'] }, effectiveDate: Date, reason: String, performedBy: ref('User', false), recordedAt: { type: Date, default: Date.now } }],
  contractTerms: String, remarks: String, createdBy: ref('User')
}, { timestamps: true }));
Contract.index({ customerId: 1, status: 1 });
Contract.index({ endDate: 1, status: 1 });
Contract.pre('validate', function validateDates(next) {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) this.invalidate('endDate', 'endDate must be later than startDate');
  next();
});

const Fund = model('Fund', new Schema({
  fundId: { type: String, required: true, unique: true }, name: { type: String, required: true }, source: String,
  type: { type: String, enum: ['FUND', 'SPONSORSHIP', 'POLICY_SUPPORT'], required: true },
  amount: { ...money, required: true }, availableAmount: money, currency: etb,
  eligibilityCriteria: Schema.Types.Mixed, targetedServices: [ref('Service', false)], validityStart: Date, validityEnd: Date,
  status: { type: String, enum: ['ACTIVE', 'INACTIVE', 'EXHAUSTED', 'EXPIRED'], default: 'ACTIVE' },
  assignments: [Schema.Types.Mixed], history: [Schema.Types.Mixed]
}, { timestamps: true }));

const BillingRecord = model('BillingRecord', new Schema({
  billingRecordId: { type: String, required: true, unique: true }, clientId: ref('Customer'), contractId: ref('Contract'),
  contractServiceId: { type: String, required: true }, periodStart: Date, periodEnd: Date,
  chargeOccurrences: [Schema.Types.Mixed], fundingSnapshot: Schema.Types.Mixed, eligibleCharge: money,
  fundingContribution: money, clientResponsibility: money, invoiceRefs: [ref('Invoice', false)],
  processingStatus: { type: String, enum: ['PENDING', 'PROCESSED', 'FAILED'], default: 'PENDING' }
}, { timestamps: true }));

const Invoice = model('Invoice', new Schema({
  invoiceNumber: { type: String, required: true, unique: true }, customerId: ref('Customer'), contractId: ref('Contract'),
  billingPeriod: { type: String, required: true }, lineItems: [{ serviceId: ref('Service', false), serviceName: String,
    description: String, quantity: { type: Number, min: 0 }, unitPrice: money, originalAmount: money, fundingAmount: money, amountPayable: money }],
  originalCharge: { ...money, required: true }, fundingAmount: { ...money, default: 0 }, amountPayable: { ...money, required: true },
  amountPaid: { ...money, default: 0 }, remainingBalance: { ...money, required: true }, currency: etb,
  issueDate: { type: Date, required: true }, dueDate: { type: Date, required: true },
  status: { type: String, enum: ['UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED'], default: 'UNPAID' }
}, { timestamps: true }));
Invoice.index({ customerId: 1, issueDate: -1 });
Invoice.index({ contractId: 1, status: 1, dueDate: 1 });

const Payment = model('Payment', new Schema({
  paymentReference: { type: String, required: true, unique: true }, invoiceId: ref('Invoice'), customerId: ref('Customer'),
  amount: { ...money, required: true }, currency: etb,
  paymentMethod: { type: String, enum: ['CASH', 'BANK_TRANSFER', 'MOBILE_MONEY', 'OTHER'], required: true },
  transactionReference: String, supportingEvidence: String,
  status: { type: String, enum: ['PENDING', 'VERIFIED', 'FAILED', 'REJECTED'], default: 'PENDING' },
  paymentDate: { type: Date, required: true }, recordedBy: ref('User'), verifiedBy: ref('User', false), remarks: String
}, { timestamps: true }));
Payment.index({ invoiceId: 1, status: 1 });
Payment.index({ customerId: 1, paymentDate: -1 });
Payment.index({ transactionReference: 1 }, { unique: true, sparse: true });

const FinancialRecord = model('FinancialRecord', new Schema({
  customerId: ref('Customer'), contractId: ref('Contract', false), reportingPeriod: { type: String, required: true },
  ownership: String, onboardedBy: String, monthlySupportFee: money, softwareLicensePayment: money,
  paymentsBeforeAug2026: money, paymentsFromAug2026: money, nextPaymentForecast: money, nextPaymentDate: Date,
  currentTotal: money, otherPayments: money, grandTotal: money, paidAmountPercentage: money, currency: etb,
  sourceSummary: Schema.Types.Mixed, calculationVersion: { type: String, required: true },
  generatedAt: { type: Date, default: Date.now }, generatedBy: ref('User')
}, { timestamps: true }));
FinancialRecord.index({ customerId: 1, reportingPeriod: 1, generatedAt: -1 });

const Notification = model('Notification', new Schema({
  userId: ref('User'), title: { type: String, required: true }, message: { type: String, required: true },
  notificationType: { type: String, required: true }, relatedCollection: String, relatedDocumentId: objectId,
  isRead: { type: Boolean, default: false }, readAt: Date
}, { timestamps: { createdAt: true, updatedAt: false } }));
Notification.index({ userId: 1, isRead: 1, createdAt: -1 });

const AuditLog = model('AuditLog', new Schema({
  userId: ref('User', false), action: { type: String, required: true }, collectionName: { type: String, required: true },
  documentId: objectId, beforeData: Schema.Types.Mixed, afterData: Schema.Types.Mixed,
  description: String, ipAddress: String
}, { timestamps: { createdAt: true, updatedAt: false } }));
AuditLog.index({ userId: 1, createdAt: -1 });
AuditLog.index({ collectionName: 1, documentId: 1, createdAt: -1 });

const RefreshToken = model('RefreshToken', new Schema({
  userId: ref('User'), tokenHash: { type: String, required: true, unique: true, select: false },
  expiresAt: { type: Date, required: true }, revokedAt: Date
}, { timestamps: { createdAt: true, updatedAt: false } }));

const SystemSetting = model('SystemSetting', new Schema({
  key: { type: String, required: true, unique: true }, value: { type: Schema.Types.Mixed, required: true },
  updatedBy: ref('User', false)
}, { timestamps: true }));

export { Role, User, PotentialCustomer, Customer, Service, Contract, Fund, BillingRecord, Invoice, Payment, FinancialRecord, Notification, AuditLog, RefreshToken, SystemSetting };
