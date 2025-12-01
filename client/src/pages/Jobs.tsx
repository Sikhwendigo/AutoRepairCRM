import { useStore, Job, JobStatus } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Clock, User, Car, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const columns: { id: JobStatus; title: string; color: string }[] = [
  { id: 'Booked', title: 'Booked', color: 'bg-gray-100 text-gray-700 border-gray-200' },
  { id: 'In Progress', title: 'In Progress', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { id: 'Waiting Parts', title: 'Waiting Parts', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { id: 'Completed', title: 'Completed', color: 'bg-green-100 text-green-700 border-green-200' },
  { id: 'Collected', title: 'Collected', color: 'bg-slate-100 text-slate-700 border-slate-200' },
];

export default function Jobs() {
  const { jobs, customers, vehicles, addJob, updateJobStatus } = useStore();
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState({
    vehicleId: "",
    customerId: "",
    description: "",
    technician: "",
    cost: "",
  });

  const getJobsByStatus = (status: JobStatus) => {
    return jobs.filter(job => job.status === status);
  };

  const handleAddJob = async () => {
    if (!formData.vehicleId || !formData.customerId || !formData.description) {
      toast({ title: "Error", description: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    try {
      await addJob({
        vehicleId: formData.vehicleId,
        customerId: formData.customerId,
        status: "Booked",
        description: formData.description,
        technician: formData.technician,
        cost: formData.cost ? parseFloat(formData.cost).toString() : "0",
        date: new Date().toISOString(),
      });

      setIsCreateOpen(false);
      setFormData({
        vehicleId: "",
        customerId: "",
        description: "",
        technician: "",
        cost: "",
      });
      toast({ title: "Job Created", description: "New job has been created successfully." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to create job", variant: "destructive" });
    }
  };

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Job Management</h1>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Job
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create New Job</DialogTitle>
              <DialogDescription>
                Create a new repair job for a vehicle.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="customer">Customer</Label>
                <Select value={formData.customerId} onValueChange={(value) => setFormData({...formData, customerId: value})}>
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
              <div className="grid gap-2">
                <Label htmlFor="vehicle">Vehicle</Label>
                <Select value={formData.vehicleId} onValueChange={(value) => setFormData({...formData, vehicleId: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vehicle" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.filter(v => v.customerId === formData.customerId).map(v => (
                      <SelectItem key={v.id} value={v.id}>{v.year} {v.make} {v.model} ({v.plate})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the repair work..."
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="technician">Technician</Label>
                <Input
                  id="technician"
                  placeholder="Technician name"
                  value={formData.technician}
                  onChange={(e) => setFormData({...formData, technician: e.target.value})}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cost">Estimated Cost (R)</Label>
                <Input
                  id="cost"
                  type="number"
                  placeholder="0.00"
                  value={formData.cost}
                  onChange={(e) => setFormData({...formData, cost: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleAddJob}>Create Job</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      
      <div className="flex-1 overflow-x-auto pb-4">
        <div className="flex h-full gap-6 min-w-[1200px]">
          {columns.map((col) => (
            <div key={col.id} className="flex-1 min-w-[300px] flex flex-col bg-muted/30 rounded-xl border border-border/50">
              <div className="p-4 border-b border-border/50 bg-muted/50 rounded-t-xl flex items-center justify-between sticky top-0 backdrop-blur-sm">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <span className={cn("w-2 h-2 rounded-full", col.color.split(' ')[0].replace('bg-', 'bg-'))}></span>
                  {col.title}
                </h3>
                <Badge variant="secondary" className="ml-2">
                  {getJobsByStatus(col.id).length}
                </Badge>
              </div>
              
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-3">
                  {getJobsByStatus(col.id).length === 0 ? (
                     <div className="text-center text-sm text-muted-foreground py-8 italic">No jobs</div>
                  ) : (
                    getJobsByStatus(col.id).map((job) => (
                      <JobCard key={job.id} job={job} />
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function JobCard({ job, onStatusChange }: { job: Job; onStatusChange?: (status: JobStatus) => void }) {
  const { updateJobStatus } = useStore();
  const { toast } = useToast();
  const nextStatusMap: Record<JobStatus, JobStatus> = {
    'Booked': 'In Progress',
    'In Progress': 'Waiting Parts',
    'Waiting Parts': 'Completed',
    'Completed': 'Collected',
    'Collected': 'Collected'
  };

  const handleStatusClick = async () => {
    if (job.status === 'Collected') return;
    
    const nextStatus = nextStatusMap[job.status];
    try {
      await updateJobStatus(job.id, nextStatus);
      onStatusChange?.(nextStatus);
      toast({ title: "Status Updated", description: `Job moved to ${nextStatus}` });
    } catch (error) {
      toast({ title: "Error", description: "Failed to update job status", variant: "destructive" });
    }
  };

  const dateString = typeof job.date === 'string' ? new Date(job.date).toLocaleDateString() : job.date?.toLocaleDateString?.() || '';

  return (
    <Card 
      className="cursor-pointer hover:shadow-md transition-all hover:border-primary/50 group"
      onClick={handleStatusClick}
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-bold text-sm leading-tight group-hover:text-primary transition-colors">{job.vehicleName}</h4>
          <span className="text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded shrink-0">#{job.id.slice(0, 5)}</span>
        </div>
        
        <p className="text-xs text-muted-foreground line-clamp-2">
          {job.description}
        </p>
        
        <div className="flex flex-col gap-1.5 pt-2 border-t border-border/50">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <User className="w-3 h-3" />
            <span className="truncate">{job.customerName}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            <span>{dateString}</span>
          </div>
          {job.technician && (
            <div className="flex items-center gap-2 text-xs text-primary font-medium mt-1">
              <div className="w-2 h-2 rounded-full bg-primary/50" />
              <span>{job.technician}</span>
            </div>
          )}
          {job.cost && job.cost !== "0" && (
            <div className="text-xs font-semibold text-green-600 mt-1">
              R {parseFloat(job.cost as string).toFixed(2)}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
