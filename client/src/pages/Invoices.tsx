import { mockData, Invoice } from "@/lib/mockData";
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
import { Search, Plus, FileText, Download, CreditCard, Mail, Printer, MoreVertical, Send, Check } from "lucide-react";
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

export default function Invoices() {
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  
  // Mock state for the create form
  const [newInvoiceCustomer, setNewInvoiceCustomer] = useState("");

  const filteredInvoices = mockData.invoices.filter(inv => 
    inv.customerName.toLowerCase().includes(search.toLowerCase()) ||
    inv.id.toLowerCase().includes(search.toLowerCase())
  );

  const handleSendEmail = (invoice: Invoice) => {
    toast({
      title: "Email Sent Successfully",
      description: `Invoice ${invoice.id} has been sent to ${invoice.customerEmail}`,
      action: <div className="h-8 w-8 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center"><Check className="w-5 h-5" /></div>,
    });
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
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create New Invoice</DialogTitle>
              <DialogDescription>
                Create a new invoice manually or from a job card.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="customer" className="text-right">
                  Customer
                </Label>
                <Input id="customer" value={newInvoiceCustomer} onChange={e => setNewInvoiceCustomer(e.target.value)} className="col-span-3" placeholder="Search customer..." />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="job" className="text-right">
                  Job Ref
                </Label>
                <Input id="job" className="col-span-3" placeholder="Select job card (Optional)" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button onClick={() => {
                setIsCreateOpen(false);
                toast({ title: "Invoice Created", description: "Draft invoice #INV-2024099 created." });
              }}>Create Draft</Button>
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
            {filteredInvoices.map((inv) => (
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
                <TableCell className="text-right font-mono">R {inv.total.toFixed(2)}</TableCell>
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
                                          <span className="text-xs text-muted-foreground">@ R {item.unitPrice.toFixed(2)}</span>
                                        </TableCell>
                                        <TableCell className="text-right py-2">{item.quantity}</TableCell>
                                        <TableCell className="text-right py-2">R {item.total.toFixed(2)}</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>

                              <Separator />

                              <div className="space-y-1.5">
                                <div className="flex justify-between text-sm">
                                  <span className="text-muted-foreground">Subtotal</span>
                                  <span>R {selectedInvoice.subtotal.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-muted-foreground">VAT (15%)</span>
                                  <span>R {selectedInvoice.vat.toFixed(2)}</span>
                                </div>
                                <Separator className="my-2" />
                                <div className="flex justify-between font-bold text-lg">
                                  <span>Total</span>
                                  <span>R {selectedInvoice.total.toFixed(2)}</span>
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
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
