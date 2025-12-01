import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

// Types
export type JobStatus = 'Booked' | 'In Progress' | 'Waiting Parts' | 'Completed' | 'Collected';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt?: string;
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
  quantity: number | string;
  unitPrice: number | string;
  markup?: number | string;
  total: number | string;
}

export interface Invoice {
  id: string;
  invoiceNumber?: string;
  jobId?: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  status: 'Paid' | 'Unpaid' | 'Overdue';
  date: Date | string;
  dueDate: Date | string;
  items: InvoiceItem[];
  subtotal: number | string;
  vat: number | string;
  total: number | string;
  createdAt?: string;
}

interface StoreContextType {
  customers: Customer[];
  vehicles: Vehicle[];
  jobs: Job[];
  parts: Part[];
  invoices: Invoice[];
  addCustomer: (customer: Omit<Customer, 'id'>) => Promise<void>;
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => Promise<void>;
  addJob: (job: Omit<Job, 'id'>) => void;
  addInvoice: (invoice: any) => Promise<void>;
  addPart: (part: Omit<Part, 'id'>) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  // Load customers, vehicles, and invoices from API on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [customersRes, vehiclesRes, invoicesRes] = await Promise.all([
          fetch('/api/customers'),
          fetch('/api/vehicles'),
          fetch('/api/invoices')
        ]);
        
        if (customersRes.ok) {
          const data = await customersRes.json();
          setCustomers(data);
        }
        
        if (vehiclesRes.ok) {
          const data = await vehiclesRes.json();
          setVehicles(data);
        }
        
        if (invoicesRes.ok) {
          const data = await invoicesRes.json();
          setInvoices(data);
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };
    
    loadData();
  }, []);

  const addCustomer = async (customerData: Omit<Customer, 'id'>) => {
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customerData)
      });
      
      if (res.ok) {
        const newCustomer = await res.json();
        setCustomers(prev => [...prev, newCustomer]);
      } else {
        throw new Error('Failed to create customer');
      }
    } catch (error) {
      console.error('Error creating customer:', error);
      throw error;
    }
  };

  const addVehicle = async (vehicleData: Omit<Vehicle, 'id'>) => {
    try {
      const res = await fetch('/api/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vehicleData)
      });
      
      if (res.ok) {
        const newVehicle = await res.json();
        setVehicles(prev => [...prev, newVehicle]);
      } else {
        throw new Error('Failed to create vehicle');
      }
    } catch (error) {
      console.error('Error creating vehicle:', error);
      throw error;
    }
  };

  const addJob = (jobData: Omit<Job, 'id'>) => {
    // TODO: Implement job API
    const newJob: Job = {
      ...jobData,
      id: Math.random().toString(36).substr(2, 9),
    };
    setJobs(prev => [...prev, newJob]);
  };

  const addInvoice = async (invoiceData: any) => {
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoiceData)
      });
      
      if (res.ok) {
        const newInvoice = await res.json();
        // Reload invoices to get the full data with items
        const invRes = await fetch('/api/invoices');
        if (invRes.ok) {
          const data = await invRes.json();
          setInvoices(data);
        }
      } else {
        throw new Error('Failed to create invoice');
      }
    } catch (error) {
      console.error('Error creating invoice:', error);
      throw error;
    }
  };

  const addPart = (partData: Omit<Part, 'id'>) => {
    // TODO: Implement part API
    const newPart: Part = {
      ...partData,
      id: Math.random().toString(36).substr(2, 9),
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
