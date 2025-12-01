import React, { createContext, useContext, useState, ReactNode } from 'react';
import { faker } from '@faker-js/faker';

// Types
export type JobStatus = 'Booked' | 'In Progress' | 'Waiting Parts' | 'Completed' | 'Collected';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehicles: Vehicle[];
}

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  vin: string;
  plate: string;
  customerId: string;
}

export interface Job {
  id: string;
  vehicleId: string;
  customerId: string;
  status: JobStatus;
  description: string;
  technician: string;
  cost: number;
  date: Date;
  customerName: string; 
  vehicleName: string; 
}

export interface Part {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  price: number;
  supplier: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  jobId?: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  status: 'Paid' | 'Unpaid' | 'Overdue';
  date: Date;
  dueDate: Date;
  items: InvoiceItem[];
  subtotal: number;
  vat: number;
  total: number;
}

interface StoreContextType {
  customers: Customer[];
  vehicles: Vehicle[];
  jobs: Job[];
  parts: Part[];
  invoices: Invoice[];
  addCustomer: (customer: Omit<Customer, 'id' | 'vehicles'>) => void;
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => void;
  addJob: (job: Omit<Job, 'id'>) => void;
  addInvoice: (invoice: Omit<Invoice, 'id'>) => void;
  addPart: (part: Omit<Part, 'id'>) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: ReactNode }) {
  // Start with empty or minimal data as requested
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const addCustomer = (customerData: Omit<Customer, 'id' | 'vehicles'>) => {
    const newCustomer: Customer = {
      ...customerData,
      id: faker.string.uuid(),
      vehicles: [],
    };
    setCustomers(prev => [...prev, newCustomer]);
  };

  const addVehicle = (vehicleData: Omit<Vehicle, 'id'>) => {
    const newVehicle: Vehicle = {
      ...vehicleData,
      id: faker.string.uuid(),
    };
    setVehicles(prev => [...prev, newVehicle]);
    
    // Also update the customer's vehicle list
    setCustomers(prev => prev.map(c => 
      c.id === vehicleData.customerId 
        ? { ...c, vehicles: [...c.vehicles, newVehicle] }
        : c
    ));
  };

  const addJob = (jobData: Omit<Job, 'id'>) => {
    const newJob: Job = {
      ...jobData,
      id: faker.string.uuid(),
    };
    setJobs(prev => [...prev, newJob]);
  };

  const addInvoice = (invoiceData: Omit<Invoice, 'id'>) => {
    const newInvoice: Invoice = {
      ...invoiceData,
      id: `INV-${2024000 + invoices.length + 1}`,
    };
    setInvoices(prev => [newInvoice, ...prev]);
  };

  const addPart = (partData: Omit<Part, 'id'>) => {
    const newPart: Part = {
      ...partData,
      id: faker.string.uuid(),
    };
    setParts(prev => [...prev, newPart]);
  };

  return (
    <StoreContext.Provider value={{ 
      customers, 
      vehicles, 
      jobs, 
      parts, 
      invoices,
      addCustomer,
      addVehicle,
      addJob,
      addInvoice,
      addPart
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
