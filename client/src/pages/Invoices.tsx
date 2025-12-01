import { useStore, Invoice, InvoiceItem } from "@/lib/store";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, FileText, Download, CreditCard, Mail, Printer, MoreVertical, Send, Check, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";

type ItemFormState = {
  description: string;
  quantity: number | string;
  unitPrice: number | string;
  markup: number | string;
};

export default function Invoices() {
  const { invoices, customers, addInvoice } = useStore();
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEmailOpen, setIsEmailOpen] = useState(false);
  const [invoiceToEmail, setInvoiceToEmail] = useState<Invoice | null>(null);
  
  // Form State
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<ItemFormState[]>([
    { description: "", quantity: 1, unitPrice: 0, markup: 0 }
  ]);

  const filteredInvoices = invoices.filter(inv => {
    const custName = inv.customerName || '';
    return custName.toLowerCase().includes(search.toLowerCase()) ||
      inv.id.toLowerCase().includes(search.toLowerCase());
  });

  const handleAddItem = () => {
    setItems([...items, { description: "", quantity: 1, unitPrice: 0, markup: 0 }]);
  };

  const handleItemChange = (index: number, field: keyof typeof items[0], value: string | number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleCreateInvoice = async () => {
    if (!customerId) {
      toast({ title: "Error", description: "Please select a customer", variant: "destructive" });
      return;
    }

    const customer = customers.find(c => c.id === customerId);
    if (!customer) return;

    const invoiceItems = items.map(item => {
      const basePrice = parseFloat(item.unitPrice as any);
      const markupPercent = parseFloat(item.markup as any) || 0;
      const priceWithMarkup = basePrice * (1 + markupPercent / 100);
      return {
        description: item.description,
        quantity: parseFloat(item.quantity as any),
        unitPrice: priceWithMarkup.toString(),
        markup: markupPercent,
        total: (parseFloat(item.quantity as any) * priceWithMarkup).toString(),
      };
    });

    const subtotal = invoiceItems.reduce((sum, item) => sum + parseFloat(item.total as any), 0);
    const vat = subtotal * 0.15;
    const total = subtotal + vat;
    const date = new Date();
    const dueDate = new Date();
    dueDate.setDate(date.getDate() + 14);

    try {
      await addInvoice({
        customerId: customer.id,
        invoiceNumber: `INV-${Date.now()}`,
        status: "Unpaid",
        date: date.toISOString(),
        dueDate: dueDate.toISOString(),
        items: invoiceItems,
        subtotal: subtotal.toString(),
        vat: vat.toString(),
        total: total.toString(),
      });

      setIsCreateOpen(false);
      setCustomerId("");
      setItems([{ description: "", quantity: 1, unitPrice: 0, markup: 0 }]);
      toast({ title: "Invoice Created", description: "New invoice generated successfully." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to create invoice", variant: "destructive" });
    }
  };

  const handleSendEmail = (invoice: Invoice) => {
    setInvoiceToEmail(invoice);
    setIsEmailOpen(true);
  };

  const confirmSendEmail = async () => {
    if (!invoiceToEmail) return;
    
    try {
      const res = await fetch(`/api/invoices/${invoiceToEmail.id}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (res.ok) {
        toast({
          title: "Email Sent Successfully",
          description: `Invoice ${invoiceToEmail.invoiceNumber || invoiceToEmail.id} has been emailed to ${invoiceToEmail.customerEmail}`,
          action: <div className="h-8 w-8 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center"><Check className="w-5 h-5" /></div>,
        });
      } else {
        const errorData = await res.json();
        toast({
          title: "Email Setup Required",
          description: "Gmail permission needs to be refreshed. Please re-authorize the Gmail connection in your Replit settings.",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Email Setup Required",
        description: "Gmail permission needs to be refreshed. Please re-authorize the Gmail connection in your Replit settings.",
        variant: "destructive"
      });
    }
    setIsEmailOpen(false);
    setInvoiceToEmail(null);
  };

  const handleDownload = (id: string) => {
    toast({
      title: "Download Started",
      description: `Downloading ${id}.pdf...`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Invoice
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create New Invoice</DialogTitle>
              <DialogDescription>
                Select a customer and add items to create an invoice.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="customer">Customer</Label>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Items</Label>
                  <Button type="button" variant="ghost" size="sm" onClick={handleAddItem}>
                    <Plus className="w-4 h-4 mr-2" /> Add Item
                  </Button>
                </div>
                {items.map((item, index) => (
                  <div key={index} className="space-y-3 p-3 border rounded-md bg-muted/30">
                    <div className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-6">
                        <Input 
                          placeholder="Description" 
                          value={item.description} 
                          onChange={e => handleItemChange(index, 'description', e.target.value)} 
                        />
                      </div>
                      <div className="col-span-2">
                        <Input 
                          type="number" 
                          placeholder="Qty" 
                          value={item.quantity} 
                          onChange={e => handleItemChange(index, 'quantity', parseFloat(e.target.value))} 
                        />
                      </div>
                      <div className="col-span-3">
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-sm font-semibold text-muted-foreground">R</span>
                          <Input 
                            type="number" 
                            placeholder="0.00" 
                            value={item.unitPrice} 
                            onChange={e => handleItemChange(index, 'unitPrice', parseFloat(e.target.value))}
                            className="pl-7"
                          />
                        </div>
                      </div>
                      <div className="col-span-1">
                        <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveItem(index)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Markup: {item.markup}%</Label>
                      </div>
                      <Slider 
                        value={[item.markup || 0]}
                        onValueChange={(value) => handleItemChange(index, 'markup', value[0])}
                        min={0}
                        max={100}
                        step={1}
                        className="w-full"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateInvoice}>Generate Invoice</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isEmailOpen} onOpenChange={setIsEmailOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Send Invoice via Email</DialogTitle>
              <DialogDescription>
                Preview the email message before sending to the customer.
              </DialogDescription>
            </DialogHeader>
            {invoiceToEmail && (
              <div className="grid gap-4 py-4">
                 <div className="grid gap-2">
                   <Label>To</Label>
                   <Input value={invoiceToEmail.customerEmail} readOnly />
                 </div>
                 <div className="grid gap-2">
                   <Label>Subject</Label>
                   <Input value={`Invoice ${invoiceToEmail.id} from AutoFlow`} readOnly />
                 </div>
                 <div className="grid gap-2">
                   <Label>Message Preview</Label>
                   <div className="text-sm p-3 bg-muted rounded-md whitespace-pre-wrap font-mono h-[200px] overflow-y-auto border">
                     {`Dear ${invoiceToEmail.customerName || 'Customer'},\n\nPlease find attached your invoice ${invoiceToEmail.id} for R ${parseFloat(invoiceToEmail.total as any).toFixed(2)}.\n\nDue Date: ${format(invoiceToEmail.dueDate, 'dd MMM yyyy')}\n\nBreakdown:\n${invoiceToEmail.items.map(item => `- ${item.description}: R ${parseFloat(item.total as any).toFixed(2)}`).join('\n')}\n\nThank you for your business.\nAutoFlow Workshop`}
                   </div>
                 </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEmailOpen(false)}>Cancel</Button>
              <Button onClick={confirmSendEmail}>
                <Send className="w-4 h-4 mr-2" /> Send Email
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search invoices..." 
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice #</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount (ZAR)</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No invoices found. Create your first invoice.
                </TableCell>
              </TableRow>
            ) : (
              filteredInvoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="font-mono text-xs font-medium text-primary cursor-pointer hover:underline" onClick={() => setSelectedInvoice(inv)}>
                    {inv.id}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{format(inv.date, 'MMM d, yyyy')}</TableCell>
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>{inv.customerName}</span>
                      <span className="text-xs text-muted-foreground">{inv.customerEmail}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={inv.status === 'Paid' ? 'default' : inv.status === 'Overdue' ? 'destructive' : 'outline'} className={inv.status === 'Unpaid' ? 'text-amber-600 border-amber-200 bg-amber-50' : ''}>
                      {inv.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">R {parseFloat(inv.total as any).toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleSendEmail(inv)}>
                            <Mail className="w-4 h-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Email Invoice</TooltipContent>
                      </Tooltip>
                      
                      <Sheet>
                        <SheetTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedInvoice(inv)}>
                            <FileText className="w-4 h-4" />
                          </Button>
                        </SheetTrigger>
                        <SheetContent className="w-[400px] sm:w-[540px] overflow-y-auto">
                          {selectedInvoice && (
                            <div className="space-y-6">
                              <SheetHeader className="pb-4 border-b">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <SheetTitle className="text-2xl font-bold text-primary">{selectedInvoice.id}</SheetTitle>
                                    <SheetDescription>
                                      Issued on {format(selectedInvoice.date, 'dd MMM yyyy')}
                                    </SheetDescription>
                                  </div>
                                  <Badge variant={selectedInvoice.status === 'Paid' ? 'default' : 'outline'}>
                                    {selectedInvoice.status}
                                  </Badge>
                                </div>
                              </SheetHeader>

                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <h4 className="text-sm font-medium text-muted-foreground mb-1">Bill To</h4>
                                    <p className="font-medium">{selectedInvoice.customerName}</p>
                                    <p className="text-sm text-muted-foreground">{selectedInvoice.customerEmail}</p>
                                  </div>
                                  <div className="text-right">
                                    <h4 className="text-sm font-medium text-muted-foreground mb-1">Due Date</h4>
                                    <p className="font-medium">{format(selectedInvoice.dueDate, 'dd MMM yyyy')}</p>
                                  </div>
                                </div>

                                <Separator />

                                <div>
                                  <h4 className="font-medium mb-3">Items</h4>
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead className="pl-0">Description</TableHead>
                                        <TableHead className="text-right">Qty</TableHead>
                                        <TableHead className="text-right">Total</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {selectedInvoice.items.map((item) => (
                                        <TableRow key={item.id}>
                                          <TableCell className="pl-0 py-2">
                                            <span className="font-medium block">{item.description}</span>
                                            <span className="text-xs text-muted-foreground">@ R {parseFloat(item.unitPrice as any).toFixed(2)}</span>
                                          </TableCell>
                                          <TableCell className="text-right py-2">{item.quantity}</TableCell>
                                          <TableCell className="text-right py-2">R {parseFloat(item.total as any).toFixed(2)}</TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </div>

                                <Separator />

                                <div className="space-y-1.5">
                                  <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span>R {parseFloat(selectedInvoice.subtotal as any).toFixed(2)}</span>
                                  </div>
                                  <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">VAT (15%)</span>
                                    <span>R {parseFloat(selectedInvoice.vat as any).toFixed(2)}</span>
                                  </div>
                                  <Separator className="my-2" />
                                  <div className="flex justify-between font-bold text-lg">
                                    <span>Total</span>
                                    <span>R {parseFloat(selectedInvoice.total as any).toFixed(2)}</span>
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 pt-6">
                                  <Button variant="outline" className="w-full" onClick={() => handleDownload(selectedInvoice.id)}>
                                    <Download className="w-4 h-4 mr-2" />
                                    PDF
                                  </Button>
                                  <Button className="w-full" onClick={() => handleSendEmail(selectedInvoice)}>
                                    <Send className="w-4 h-4 mr-2" />
                                    Send Email
                                  </Button>
                                </div>
                                
                                <div className="pt-4">
                                  <Button variant="secondary" className="w-full bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200">
                                     <CreditCard className="w-4 h-4 mr-2" />
                                     Pay with Yoco / PayFast
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </SheetContent>
                      </Sheet>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleSendEmail(inv)}>
                            <Mail className="w-4 h-4 mr-2" />
                            Email Customer
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDownload(inv.id)}>
                            <Printer className="w-4 h-4 mr-2" />
                            Print Invoice
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive">
                            Delete Invoice
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
