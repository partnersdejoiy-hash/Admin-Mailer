import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Users,
  Inbox,
  Globe,
  FileText,
  BarChart3,
  List,
  Shield,
  Menu,
  Search,
  Settings
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useGetCurrentUser } from "@workspace/api-client-react";

interface AppLayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { title: "Overview", href: "/", icon: LayoutDashboard },
  { title: "Users", href: "/users", icon: Users },
  { title: "Mailboxes", href: "/mailboxes", icon: Inbox },
  { title: "Domains", href: "/domains", icon: Globe },
  { title: "Templates", href: "/templates", icon: FileText },
  { title: "Analytics", href: "/analytics", icon: BarChart3 },
  { title: "Logs", href: "/logs", icon: List },
  { title: "Security", href: "/security", icon: Shield },
];

export function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();
  const { data: user } = useGetCurrentUser();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const breadcrumbTitle =
    navItems.find((item) =>
      item.href === "/" ? location === "/" : location.startsWith(item.href)
    )?.title || "Admin";

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground selection:bg-primary/30">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-card">
        <div className="h-14 flex items-center px-6 border-b border-border shrink-0">
          <div className="flex items-center gap-2 font-bold text-lg tracking-tight text-foreground">
            <Shield className="w-5 h-5 text-primary" />
            <span>Dejoiy Admin</span>
          </div>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? location === "/"
                : location.startsWith(item.href);

            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <item.icon className={`w-4 h-4 ${isActive ? "" : "opacity-70"}`} />
                  {item.title}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border mt-auto">
          <div className="flex items-center gap-3 px-2 py-2">
            <Avatar className="w-8 h-8 rounded-md border border-border">
              <AvatarImage src={user?.avatarUrl || undefined} />
              <AvatarFallback className="rounded-md bg-primary/20 text-primary text-xs font-semibold">
                {user?.displayName?.charAt(0).toUpperCase() || "AD"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-sm font-medium truncate">
                {user?.displayName || "Admin User"}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {user?.email || "admin@dejoiy.com"}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background">
        <header className="h-14 flex items-center justify-between px-4 lg:px-6 border-b border-border bg-card z-10 shrink-0">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden text-muted-foreground"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Admin</span>
              <span className="text-muted-foreground">/</span>
              <span className="font-medium">{breadcrumbTitle}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Search resources..." 
                className="w-full bg-secondary border border-transparent rounded-md pl-9 pr-4 py-1.5 text-sm focus:outline-none focus:border-border focus:ring-1 focus:ring-primary/50 transition-all placeholder:text-muted-foreground/70"
              />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-8">
          <div className="max-w-6xl mx-auto space-y-6">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}