import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCustomerSchema, insertInvoiceSchema, insertInvoiceItemSchema, insertVehicleSchema, insertJobSchema } from "@shared/schema";
import { addDays } from "date-fns";
import { google } from "googleapis";

// Gmail integration - see integration setup for more details
async function getGmailClient() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken || !hostname) {
    throw new Error('Gmail not configured properly');
  }

  try {
    const connectionRes = await fetch(
      'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=google-mail',
      {
        headers: {
          'Accept': 'application/json',
          'X_REPLIT_TOKEN': xReplitToken
        }
      }
    );
    
    const connectionData = await connectionRes.json();
    const gmailConnection = connectionData.items?.[0];

    if (!gmailConnection) {
      throw new Error('Gmail connector not found');
    }

    // Extract access token from connection settings
    const accessToken = gmailConnection?.settings?.access_token 
      || gmailConnection?.settings?.oauth?.credentials?.access_token;

    if (!accessToken) {
      throw new Error('Gmail access token not available - please re-authorize Gmail connection');
    }

    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: accessToken });

    return google.gmail({ version: 'v1', auth: oauth2Client });
  } catch (e) {
    console.error('Gmail client error:', e);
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

      const gmail = await getGmailClient();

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

      // Prepare email message for Gmail API
      const to = customer.email;
      const subject = `Invoice ${invoice.invoiceNumber} - STOCK. AUTOMOTIVE`;
      
      // Get the authenticated user's email
      const profile = await gmail.users.getProfile({ userId: 'me' });
      const fromEmail = profile.data.emailAddress;

      const message = [
        `From: ${fromEmail}`,
        `To: ${to}`,
        `Subject: ${subject}`,
        'Content-Type: text/html; charset=utf-8',
        '',
        htmlContent
      ].join('\r\n');

      const encodedMessage = Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');

      console.log("Sending email from:", fromEmail, "to:", to);
      
      try {
        const response = await gmail.users.messages.send({
          userId: 'me',
          requestBody: {
            raw: encodedMessage
          }
        });

        console.log("Gmail send response:", response.data);
        
        res.json({ success: true, messageId: response.data.id });
      } catch (gmailError: any) {
        console.error("Gmail API error:", gmailError);
        const errorMessage = gmailError?.message || gmailError?.error?.message || String(gmailError);
        res.status(500).json({ 
          error: "Failed to send email", 
          details: errorMessage,
          hint: "Make sure Gmail is properly connected and authorized"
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
