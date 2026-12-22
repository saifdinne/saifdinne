import { randomUUID } from 'node:crypto';
import { ALL_PERMISSIONS, EMPLOYEE_PERMISSIONS } from '../shared/permissions.ts';
import { saveProduct, type ProductInput } from '../server/catalog.ts';
import { Db, type Ctx } from '../server/db.ts';
import { openCash, saveCustomer } from '../server/money.ts';
import { receive, saveSupplier } from '../server/purchases.ts';
import type { SaleInput } from '../server/sales.ts';
import { totalStock } from '../server/stock.ts';

export const uid = randomUUID;
export const DT = 1000; // one dinar in millimes, also one unit in thousandths

export function world() {
  const db = new Db(':memory:');
  const add = (name: string, role: number) => db.insert('INSERT INTO users (name, username, password_hash, role_id, created_at) VALUES (?,?,?,?,?)', name, name, 'x:x', role, '2026-01-01');
  const admin: Ctx = { db, user: { id: add('admin', 1), name: 'admin', permissions: new Set(ALL_PERMISSIONS) } };
  const employee: Ctx = { db, user: { id: add('employe', 2), name: 'employe', permissions: new Set(EMPLOYEE_PERMISSIONS) } };
  openCash(admin, 100 * DT);
  openCash(employee, 100 * DT);
  const supplierId = saveSupplier(admin, { name: 'Fournisseur', phone: '', address: '', taxId: '', note: '', active: true }).id;

  const product = (over: Partial<ProductInput> = {}) => saveProduct(admin, {
    name: `Article ${uid().slice(0, 6)}`, category: 'Divers', brand: '', specs: '', synonyms: '', baseUnit: 'pièce', price: 2 * DT, proPrice: null, vatRate: 19,
    minStock: 0, maxStock: 0, defaultLocationId: null, active: true, units: [], barcodes: [], ...over,
  }).id;
  const stockUp = (productId: number, qty: number, unitCost = 1 * DT, locationId = 1) =>
    receive(admin, { id: uid(), supplierId, orderId: null, docNumber: '', extraCost: 0, lines: [{ productId, unitId: null, qty, unitCost, locationId }] });
  const customer = (creditLimit = 0, kind = 'individual') => saveCustomer(admin, { name: 'Client', phone: '', address: '', taxId: '', kind, creditLimit, note: '', active: true }).id;
  const sale = (productId: number, qty: number, unitPrice: number, over: Partial<SaleInput> = {}): SaleInput => ({
    id: uid(), docType: 'ticket', customerId: null, project: '', offline: false, lines: [{ productId, unitId: null, qty, unitPrice }],
    payments: [{ method: 'cash', amount: Math.round((qty * unitPrice) / 1000), reference: '', dueDate: null }], ...over,
  });
  /** The stored stock must always equal the sum of its movements. */
  const consistent = () => !db.get(`SELECT 1 FROM stock s WHERE s.qty <> (SELECT COALESCE(SUM(qty),0) FROM stock_movements m WHERE m.product_id = s.product_id AND m.location_id = s.location_id)`);
  return { db, admin, employee, supplierId, product, stockUp, customer, sale, consistent, qty: (id: number) => totalStock(admin, id) };
}
