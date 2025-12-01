import { useStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format, isToday, isTomorrow, addDays } from "date-fns";

export default function Schedule() {
  const { jobs } = useStore();
  // Group jobs by date (mocking some future dates for visual effect)
  const today = new Date();
  const tomorrow = addDays(today, 1);
  
  // Create a derived list of appointments based on jobs
  // In a real app, appointments might be separate from jobs
  const appointments = jobs.slice(0, 8).map((job, i) => {
     // Fake some times
     const baseDate = i < 3 ? today : i < 6 ? tomorrow : addDays(today, 2);
     baseDate.setHours(8 + i, 0, 0, 0);
     return {
       ...job,
       appointmentTime: baseDate,
     };
  });

  const grouped = {
    Today: appointments.filter(a => isToday(a.appointmentTime)),
    Tomorrow: appointments.filter(a => isTomorrow(a.appointmentTime)),
    Upcoming: appointments.filter(a => !isToday(a.appointmentTime) && !isTomorrow(a.appointmentTime)),
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Technician Schedule</h1>
        <Button>
          <CalendarIcon className="w-4 h-4 mr-2" />
          New Appointment
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <DayColumn title="Today" date={today} appointments={grouped.Today} />
        <DayColumn title="Tomorrow" date={tomorrow} appointments={grouped.Tomorrow} />
        <DayColumn title="Upcoming" date={addDays(today, 2)} appointments={grouped.Upcoming} />
      </div>
    </div>
  );
}

function DayColumn({ title, date, appointments }: { title: string, date: Date, appointments: any[] }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-border">
        <h2 className="font-semibold text-lg">{title}</h2>
        <span className="text-sm text-muted-foreground">{format(date, 'EEE, MMM d')}</span>
      </div>
      
      <div className="space-y-3">
        {appointments.length === 0 ? (
           <div className="text-sm text-muted-foreground italic py-8 text-center bg-muted/30 rounded-lg border border-dashed">
             No appointments
           </div>
        ) : (
          appointments.map(apt => (
            <Card key={apt.id} className="hover:border-primary/50 transition-colors cursor-pointer">
              <CardContent className="p-3 space-y-2">
                <div className="flex justify-between items-start">
                  <Badge variant="outline" className="font-mono text-xs">
                    {format(apt.appointmentTime, 'HH:mm')}
                  </Badge>
                  <Badge className={
                    apt.status === 'Booked' ? 'bg-blue-100 text-blue-700 hover:bg-blue-100' : 
                    'bg-amber-100 text-amber-700 hover:bg-amber-100'
                  } variant="secondary">
                    {apt.status}
                  </Badge>
                </div>
                
                <div>
                  <h4 className="font-bold text-sm">{apt.vehicleName}</h4>
                  <p className="text-xs text-muted-foreground truncate">{apt.customerName}</p>
                </div>
                
                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1 border-t border-border/50">
                  <Clock className="w-3 h-3" />
                  <span>2h est.</span>
                  <div className="flex-1" />
                  <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-primary text-[10px] font-bold">
                    {apt.technician.charAt(0)}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
