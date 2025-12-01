import { 
  LayoutDashboard, 
  Wrench, 
  Users, 
  Car, 
  Package, 
  FileText, 
  Calendar as CalendarIcon, 
  Settings,
  LogOut,
  Search,
  Bell,
  ShieldCheck
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import logo from "@assets/generated_images/modern_minimalist_automotive_gear_logo.png";

interface SidebarProps {
  className?: string;
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Jobs", href: "/jobs", icon: Wrench },
    { name: "Customers", href: "/customers", icon: Users },
    { name: "Vehicles", href: "/vehicles", icon: Car },
    { name: "Inventory", href: "/inventory", icon: Package },
    { name: "Invoices", href: "/invoices", icon: FileText },
    { name: "Schedule", href: "/schedule", icon: CalendarIcon },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <div className="w-64 bg-sidebar border-r border-sidebar-border flex-shrink-0 flex flex-col text-sidebar-foreground">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center overflow-hidden">
            <img src={logo} alt="STOCK. Logo" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-display font-black text-lg tracking-tight">STOCK.</span>
            <span className="text-xs tracking-wide font-medium text-sidebar-foreground/80">AUTOMOTIVE</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.name} href={item.href}>
                <a
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  )}
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </a>
              </Link>
            );
          })}
        </nav>

        <div className="p-4">
           <div className="flex items-center gap-2 text-[10px] text-sidebar-foreground/40 mb-4 justify-center">
              <ShieldCheck className="w-3 h-3" />
              POPIA Compliant System
           </div>

          <div className="border-t border-sidebar-border pt-4">
            <div className="flex items-center gap-3 mb-4 px-2">
              <Avatar className="w-8 h-8 border border-sidebar-border">
                <AvatarImage src="https://github.com/shadcn.png" />
                <AvatarFallback>JD</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">John Doe</p>
                <p className="text-xs text-sidebar-foreground/60 truncate">Head Technician</p>
              </div>
            </div>
            <Button variant="outline" className="w-full justify-start gap-2 bg-transparent border-sidebar-border hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-sidebar-foreground/70">
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b bg-card flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="flex items-center gap-4 w-1/3">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search jobs, customers, VIN..." 
                className="pl-9 bg-muted/50 border-none focus-visible:ring-1"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5 text-muted-foreground" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full" />
            </Button>
            <Button>
              + New Job
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
