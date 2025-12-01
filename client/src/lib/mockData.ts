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
  customerName: string; // Denormalized for ease
  vehicleName: string; // Denormalized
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

// Helper for car parts since faker.vehicle.part might be missing
const carParts = [
  "Brake Pad Set", "Oil Filter", "Air Filter", "Spark Plug", "Alternator", 
  "Starter Motor", "Clutch Kit", "Radiator", "Water Pump", "Timing Belt",
  "Shock Absorber", "Battery", "Headlight Bulb", "Wiper Blade", "Fuel Pump"
];

const getRandomPartName = () => faker.helpers.arrayElement(carParts);

// Mock Data Generation
const generateCustomers = (count: number): Customer[] => {
  return Array.from({ length: count }).map(() => ({
    id: faker.string.uuid(),
    name: faker.person.fullName(),
    email: faker.internet.email(),
    phone: faker.phone.number(),
    vehicles: [],
  }));
};

const generateVehicles = (customers: Customer[]): Vehicle[] => {
  const vehicles: Vehicle[] = [];
  customers.forEach(customer => {
    const numVehicles = faker.number.int({ min: 1, max: 2 });
    for (let i = 0; i < numVehicles; i++) {
      const vehicle = {
        id: faker.string.uuid(),
        make: faker.vehicle.manufacturer(),
        model: faker.vehicle.model(),
        year: faker.date.past({ years: 15 }).getFullYear(),
        vin: faker.vehicle.vin(),
        plate: faker.vehicle.vrm(),
        customerId: customer.id,
      };
      vehicles.push(vehicle);
      customer.vehicles.push(vehicle);
    }
  });
  return vehicles;
};

const generateJobs = (count: number, vehicles: Vehicle[], customers: Customer[]): Job[] => {
  return Array.from({ length: count }).map(() => {
    const vehicle = faker.helpers.arrayElement(vehicles);
    const customer = customers.find(c => c.id === vehicle.customerId)!;
    
    return {
      id: faker.string.uuid(),
      vehicleId: vehicle.id,
      customerId: customer.id,
      status: faker.helpers.arrayElement(['Booked', 'In Progress', 'Waiting Parts', 'Completed', 'Collected']),
      description: faker.hacker.verb() + ' ' + getRandomPartName(),
      technician: faker.person.fullName(),
      cost: parseFloat(faker.commerce.price({ min: 100, max: 2000 })),
      date: faker.date.recent({ days: 30 }),
      customerName: customer.name,
      vehicleName: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
    };
  });
};

const generateParts = (count: number): Part[] => {
  return Array.from({ length: count }).map(() => ({
    id: faker.string.uuid(),
    sku: faker.string.alphanumeric(6).toUpperCase(),
    name: getRandomPartName() + " " + faker.string.alpha(3).toUpperCase(),
    category: faker.commerce.department(),
    quantity: faker.number.int({ min: 0, max: 100 }),
    price: parseFloat(faker.commerce.price({ min: 10, max: 500 })),
    supplier: faker.company.name(),
  }));
};

// Initialize Mock Store
const customers = generateCustomers(20);
const vehicles = generateVehicles(customers);
const jobs = generateJobs(30, vehicles, customers);
const parts = generateParts(50);

export const mockData = {
  customers,
  vehicles,
  jobs,
  parts,
};
