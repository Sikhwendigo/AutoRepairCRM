import { mockData } from "@/lib/mockData";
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
import { Search, Plus, FileText, Download, CreditCard } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export default function Invoices() {
  const [search, setSearch] = useState("");
  
  // Generate some mock invoices based on completed jobs
  const invoices = mockData.jobs
    .filter(j => ['Completed', 'Collected'].includes(j.status))
    .map((job, i) => ({
      id: `INV-${2024000 + i}`,
      jobId: job.id,
      customer: job.customerName,
      amount: job.cost,
      status: i % 3 === 0 ? 'Unpaid' : 'Paid',
      date: job.date,
    }));

  const filteredInvoices = invoices.filter(inv => 
    inv.customer.toLowerCase().includes(search.toLowerCase()) ||
    inv.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Create Invoice
        </Button>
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
                <TableCell className="font-mono text-xs font-medium text-primary">{inv.id}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{format(inv.date, 'MMM d, yyyy')}</TableCell>
                <TableCell className="font-medium">{inv.customer}</TableCell>
                <TableCell>
                  <Badge variant={inv.status === 'Paid' ? 'default' : 'destructive'}>
                    {inv.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-mono">R {inv.amount.toFixed(2)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    {inv.status === 'Unpaid' && (
                       <Tooltip>
                         <TooltipTrigger asChild>
                           <Button variant="outline" size="icon" className="h-8 w-8 text-blue-600 border-blue-200 bg-blue-50 hover:bg-blue-100">
                             <CreditCard className="w-4 h-4" />
                           </Button>
                         </TooltipTrigger>
                         <TooltipContent>Pay with Yoco/PayFast</TooltipContent>
                       </Tooltip>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <FileText className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Download className="w-4 h-4" />
                    </Button>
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
