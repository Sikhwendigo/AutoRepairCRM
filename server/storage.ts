import { eq, desc } from "drizzle-orm";
import { db } from "./db";
import { customers, invoices, invoiceItems, vehicles, jobs, Customer, InsertCustomer, Invoice, InsertInvoice, InvoiceItem, InsertInvoiceItem, Vehicle, InsertVehicle, Job, InsertJob } from "@shared/schema";

export interface IStorage {
  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  
  // Vehicles
  getVehicles(): Promise<Vehicle[]>;
  getVehicle(id: string): Promise<Vehicle | undefined>;
  createVehicle(vehicle: InsertVehicle): Promise<Vehicle>;

  // Jobs
  getJobs(): Promise<Job[]>;
  getJob(id: string): Promise<Job | undefined>;
  createJob(job: InsertJob): Promise<Job>;
  updateJobStatus(id: string, status: string): Promise<Job | undefined>;
  
  // Invoices
  getInvoices(): Promise<(Invoice & { items: InvoiceItem[] })[]>;
  getInvoice(id: string): Promise<(Invoice & { items: InvoiceItem[] }) | undefined>;
  createInvoice(invoice: InsertInvoice, items: InsertInvoiceItem[]): Promise<Invoice>;
  
  // Invoice Items
  getInvoiceItems(invoiceId: string): Promise<InvoiceItem[]>;
}

export const storage: IStorage = {
  async getCustomers() {
    return await db.select().from(customers);
  },

  async getCustomer(id: string) {
    const result = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return result[0];
  },

  async createCustomer(customer: InsertCustomer) {
    const result = await db.insert(customers).values(customer).returning();
    return result[0];
  },

  async getVehicles() {
    return await db.select().from(vehicles).orderBy(desc(vehicles.createdAt));
  },

  async getVehicle(id: string) {
    const result = await db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
    return result[0];
  },

  async createVehicle(vehicle: InsertVehicle) {
    const result = await db.insert(vehicles).values(vehicle).returning();
    return result[0];
  },

  async getJobs() {
    return await db.select().from(jobs).orderBy(desc(jobs.createdAt));
  },

  async getJob(id: string) {
    const result = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
    return result[0];
  },

  async createJob(job: InsertJob) {
    const result = await db.insert(jobs).values(job).returning();
    return result[0];
  },

  async updateJobStatus(id: string, status: string) {
    const result = await db.update(jobs).set({ status }).where(eq(jobs.id, id)).returning();
    return result[0];
  },

  async getInvoices() {
    const invs = await db.select().from(invoices).orderBy(desc(invoices.createdAt));
    
    // Fetch items and customer for each invoice
    const withItems = await Promise.all(
      invs.map(async (inv) => {
        const customer = await db.select().from(customers).where(eq(customers.id, inv.customerId)).limit(1);
        return {
          ...inv,
          customerName: customer[0]?.name || '',
          customerEmail: customer[0]?.email || '',
          items: await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, inv.id)),
        };
      })
    );
    return withItems;
  },

  async getInvoice(id: string) {
    const result = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
    if (!result[0]) return undefined;
    
    const customer = await db.select().from(customers).where(eq(customers.id, result[0].customerId)).limit(1);
    const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id));
    return { 
      ...result[0], 
      customerName: customer[0]?.name || '',
      customerEmail: customer[0]?.email || '',
      items 
    };
  },

  async createInvoice(invoice: InsertInvoice, items: InsertInvoiceItem[]) {
    // Insert invoice
    const invResult = await db.insert(invoices).values(invoice).returning();
    const newInvoice = invResult[0];
    
    // Insert items with correct invoiceId
    if (items.length > 0) {
      const itemsWithInvoiceId = items.map(item => ({
        ...item,
        invoiceId: newInvoice.id,
      }));
      await db.insert(invoiceItems).values(itemsWithInvoiceId);
    }
    
    return newInvoice;
  },

  async getInvoiceItems(invoiceId: string) {
    return await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoiceId));
  },
};
