import { useStore } from "@/lib/store";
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
import { Search, Plus, AlertCircle } from "lucide-react";
import { useState } from "react";

export default function Inventory() {
  const { parts, addPart } = useStore();
  const [search, setSearch] = useState("");
  
  const filteredParts = parts.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
        <Button onClick={() => addPart({ 
           sku: "TEST-123", 
           name: "New Test Part", 
           category: "General", 
           quantity: 100, 
           price: 50, 
           supplier: "Test Supplier" 
        })}>
          <Plus className="w-4 h-4 mr-2" />
          Add Part (Demo)
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search parts, SKU..." 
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
              <TableHead>SKU</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead className="text-right">Price</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {parts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  Inventory is empty.
                </TableCell>
              </TableRow>
            ) : (
              filteredParts.map((part) => (
                <TableRow key={part.id}>
                  <TableCell className="font-mono text-xs font-medium">{part.sku}</TableCell>
                  <TableCell className="font-medium">{part.name}</TableCell>
                  <TableCell>{part.category}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{part.supplier}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {part.quantity < 10 && (
                        <AlertCircle className="w-4 h-4 text-destructive" />
                      )}
                      <span className={part.quantity < 10 ? "text-destructive font-bold" : ""}>
                        {part.quantity}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">R {part.price.toFixed(2)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
