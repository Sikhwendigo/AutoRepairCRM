import { useStore, Job, JobStatus } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Clock, User, Car } from "lucide-react";

const columns: { id: JobStatus; title: string; color: string }[] = [
  { id: 'Booked', title: 'Booked', color: 'bg-gray-100 text-gray-700 border-gray-200' },
  { id: 'In Progress', title: 'In Progress', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { id: 'Waiting Parts', title: 'Waiting Parts', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { id: 'Completed', title: 'Completed', color: 'bg-green-100 text-green-700 border-green-200' },
  { id: 'Collected', title: 'Collected', color: 'bg-slate-100 text-slate-700 border-slate-200' },
];

export default function Jobs() {
  const { jobs } = useStore();

  const getJobsByStatus = (status: JobStatus) => {
    return jobs.filter(job => job.status === status);
  };

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Job Management</h1>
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

function JobCard({ job }: { job: Job }) {
  return (
    <Card className="cursor-pointer hover:shadow-md transition-all hover:border-primary/50 group">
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
            <span>{job.date.toLocaleDateString()}</span>
          </div>
          {job.technician && (
            <div className="flex items-center gap-2 text-xs text-primary font-medium mt-1">
              <div className="w-2 h-2 rounded-full bg-primary/50" />
              <span>{job.technician}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
