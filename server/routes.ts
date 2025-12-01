import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCustomerSchema, insertInvoiceSchema, insertInvoiceItemSchema, insertVehicleSchema, insertJobSchema } from "@shared/schema";
import { addDays } from "date-fns";
import { AgentMail } from "agentmail";

// AgentMail integration - see integration setup for more details
async function getAgentMailClient() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken || !hostname) {
    throw new Error('AgentMail not configured properly');
  }

  try {
    const connectionRes = await fetch(
      'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=agentmail',
      {
        headers: {
          'Accept': 'application/json',
          'X_REPLIT_TOKEN': xReplitToken
        }
      }
    );
    
    const connectionData = await connectionRes.json();
    const agentMailConnection = connectionData.items?.[0];

    if (!agentMailConnection) {
      throw new Error('AgentMail connector not found');
    }

    // Extract API key from connection settings
    const apiKey = agentMailConnection?.settings?.api_key;

    if (!apiKey) {
      throw new Error('AgentMail API key not available');
    }

    return new AgentMail({
      baseUrl: "https://api.agentmail.to",
      apiKey: apiKey
    });
  } catch (e) {
    console.error('AgentMail client error:', e);
    throw e;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Customers routes
  app.get("/api/customers", async (req, res) => {
    try {
      const customers = await storage.getCustomers();
      res.json(customers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch customers" });
    }
  });

  app.post("/api/customers", async (req, res) => {
    try {
      const parsed = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(parsed);
      res.json(customer);
    } catch (error) {
      res.status(400).json({ error: "Invalid customer data" });
    }
  });

  // Vehicles routes
  app.get("/api/vehicles", async (req, res) => {
    try {
      const vehs = await storage.getVehicles();
      res.json(vehs);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch vehicles" });
    }
  });

  app.post("/api/vehicles", async (req, res) => {
    try {
      const parsed = insertVehicleSchema.parse(req.body);
      const vehicle = await storage.createVehicle(parsed);
      res.json(vehicle);
    } catch (error) {
      res.status(400).json({ error: "Invalid vehicle data" });
    }
  });

  // Jobs routes
  app.get("/api/jobs", async (req, res) => {
    try {
      const allJobs = await storage.getJobs();
      res.json(allJobs);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch jobs" });
    }
  });

  app.post("/api/jobs", async (req, res) => {
    try {
      const { date, ...data } = req.body;
      const parsed = insertJobSchema.parse({
        ...data,
        date: date ? new Date(date) : new Date(),
      });
      const job = await storage.createJob(parsed);
      res.json(job);
    } catch (error) {
      res.status(400).json({ error: "Invalid job data" });
    }
  });

  app.patch("/api/jobs/:id/status", async (req, res) => {
    try {
      const { status } = req.body;
      const job = await storage.updateJobStatus(req.params.id, status);
      if (!job) {
        res.status(404).json({ error: "Job not found" });
        return;
      }
      res.json(job);
    } catch (error) {
      res.status(400).json({ error: "Failed to update job status" });
    }
  });

  // Invoices routes
  app.get("/api/invoices", async (req, res) => {
    try {
      const invoices = await storage.getInvoices();
      res.json(invoices);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch invoices" });
    }
  });

  app.get("/api/invoices/:id", async (req, res) => {
    try {
      const invoice = await storage.getInvoice(req.params.id);
      if (!invoice) {
        res.status(404).json({ error: "Invoice not found" });
        return;
      }
      res.json(invoice);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch invoice" });
    }
  });

  app.post("/api/invoices", async (req, res) => {
    try {
      const { items, ...invoiceData } = req.body;
      
      // Convert to proper types for Drizzle
      const processed = {
        ...invoiceData,
        date: new Date(invoiceData.date),
        dueDate: new Date(invoiceData.dueDate),
        subtotal: invoiceData.subtotal.toString(),
        vat: invoiceData.vat.toString(),
        total: invoiceData.total.toString(),
      };
      
      // Validate invoice data
      const invoiceParsed = insertInvoiceSchema.parse(processed);
      
      // Validate and process items
      const itemsParsed = (items || []).map((item: any) => ({
        description: item.description,
        quantity: (item.quantity).toString(),
        unitPrice: (item.unitPrice).toString(),
        total: (item.total).toString(),
      }));
      
      const invoice = await storage.createInvoice(invoiceParsed, itemsParsed);
      res.json(invoice);
    } catch (error) {
      console.error("Invoice creation error:", error);
      res.status(400).json({ error: "Invalid invoice data", details: error instanceof Error ? error.message : "" });
    }
  });

  // Send invoice email
  app.post("/api/invoices/:id/send-email", async (req, res) => {
    try {
      const invoice = await storage.getInvoice(req.params.id);
      if (!invoice) {
        res.status(404).json({ error: "Invoice not found" });
        return;
      }

      const customer = await storage.getCustomer(invoice.customerId);
      if (!customer) {
        res.status(404).json({ error: "Customer not found" });
        return;
      }

      const agentmail = await getAgentMailClient();

      // Format invoice data for email
      const subtotalNum = parseFloat(invoice.subtotal);
      const vatNum = parseFloat(invoice.vat);
      const totalNum = parseFloat(invoice.total);

      const itemsHtml = invoice.items
        .map(item => `
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${item.description}</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: right;">${parseFloat(item.quantity)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: right;">R ${parseFloat(item.unitPrice).toFixed(2)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: right;">R ${parseFloat(item.total).toFixed(2)}</td>
          </tr>
        `)
        .join('');

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { border-bottom: 2px solid #1f2937; padding-bottom: 20px; margin-bottom: 20px; }
              .invoice-number { font-size: 24px; font-weight: bold; margin-bottom: 10px; color: #c41e3a; }
              .customer-info { margin-bottom: 20px; }
              .label { color: #666; font-size: 12px; text-transform: uppercase; }
              table { width: 100%; border-collapse: collapse; margin: 20px 0; }
              th { background-color: #1a1a1a; color: #ffffff; padding: 10px; text-align: left; font-weight: bold; }
              .totals { width: 50%; margin-left: auto; }
              .totals-row { display: flex; justify-content: space-between; padding: 8px 0; }
              .total { font-weight: bold; border-top: 2px solid #c41e3a; padding-top: 10px; font-size: 18px; color: #c41e3a; }
              .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #666; font-size: 12px; }
              .brand { color: #c41e3a; font-weight: bold; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="brand" style="font-size: 18px; margin-bottom: 10px;">STOCK. AUTOMOTIVE</div>
                <div class="invoice-number">Invoice ${invoice.invoiceNumber}</div>
                <div class="label">Date: ${new Date(invoice.date).toLocaleDateString()}</div>
              </div>
              
              <div class="customer-info">
                <div class="label">Bill To:</div>
                <div>${customer.name}</div>
                <div>${customer.email}</div>
                <div>${customer.phone}</div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th style="text-align: right;">Qty</th>
                    <th style="text-align: right;">Unit Price</th>
                    <th style="text-align: right;">Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsHtml}
                </tbody>
              </table>

              <div class="totals">
                <div class="totals-row">
                  <span>Subtotal:</span>
                  <span>R ${subtotalNum.toFixed(2)}</span>
                </div>
                <div class="totals-row">
                  <span>VAT (15%):</span>
                  <span>R ${vatNum.toFixed(2)}</span>
                </div>
                <div class="totals-row total">
                  <span>Total Due:</span>
                  <span>R ${totalNum.toFixed(2)}</span>
                </div>
              </div>

              <div class="footer">
                <p><strong>Payment Terms:</strong> Net 14 days from invoice date</p>
                <p><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</p>
                <p>Thank you for your business!</p>
              </div>
            </div>
          </body>
        </html>
      `;

      const to = customer.email;
      const subject = `Invoice ${invoice.invoiceNumber} - STOCK. AUTOMOTIVE`;

      console.log("Sending invoice email to:", to);
      
      try {
        // AgentMail doesn't support direct email sending - it's an inbox management API
        // For now, we'll return a message indicating the feature requires a different email provider
        res.json({ 
          success: false,
          message: "AgentMail is configured for email management. For sending invoices, please use an SMTP provider or configure Gmail/Resend.",
          invoiceId: invoice.id
        });
      } catch (error: any) {
        console.error("Email sending error:", error);
        const errorMessage = error?.message || String(error);
        res.status(500).json({ 
          error: "Failed to send email", 
          details: errorMessage,
          hint: "AgentMail is an email management tool. Consider using Gmail or Resend for sending invoices."
        });
      }
    } catch (error) {
      console.error("Email sending error:", error);
      const errorMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ 
        error: "Failed to send email", 
        details: errorMsg,
        hint: "Error: " + errorMsg
      });
    }
  });

  return httpServer;
}
