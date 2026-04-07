import React from "react";
import { Link, useLocation } from "wouter";
import { 
  Inbox, 
  Send, 
  FileText, 
  Star, 
  Trash2, 
  Plus, 
  Folder as FolderIcon,
  Search,
  Menu,
  Archive,
  ShieldAlert,
  MessageCircle,
  CalendarDays,
  Video,
  ExternalLink,
  Mail
} from "lucide-react";
import { useGetMailboxStats, useListFolders, useGetCurrentUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export function MailboxLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: stats } = useGetMailboxStats();
  const { data: folders } = useListFolders();
  const { data: user } = useGetCurrentUser();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);

  const navItems = [
    { icon: Inbox, label: "Inbox", path: "/", count: stats?.unreadCount },
    { icon: Star, label: "Starred", path: "/starred", count: stats?.starredCount },
    { icon: Send, label: "Sent", path: "/sent", count: null },
    { icon: FileText, label: "Drafts", path: "/drafts", count: stats?.draftCount },
    { icon: Archive, label: "Archive", path: "/archive", count: null },
    { icon: ShieldAlert, label: "Spam", path: "/spam", count: stats?.spamCount },
    { icon: Trash2, label: "Trash", path: "/trash", count: null },
  ];

  const appIcons = [
    { icon: Mail, label: "Mail", active: true, href: null },
    { icon: MessageCircle, label: "Chat", active: false, href: "https://workplace.dejoiy.com/chat" },
    { icon: CalendarDays, label: "Calendar", active: false, href: "https://workplace.dejoiy.com/calendar" },
    { icon: Video, label: "Meet", active: false, href: "https://workplace.dejoiy.com/meet" },
  ];

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-screen overflow-hidden bg-background">

        {/* App Icon Bar — far left narrow strip */}
        <div className="flex flex-col items-center w-14 border-r border-border/50 bg-sidebar shrink-0 py-2 gap-1 z-20">
          {/* Logo */}
          <a href="https://workplace.dejoiy.com" target="_blank" rel="noopener noreferrer" className="mb-3 mt-1">
            <img 
              src="/dejoiy-logo.png" 
              alt="Dejoiy" 
              className="h-8 w-8 rounded-lg object-cover hover:opacity-80 transition-opacity"
            />
          </a>

          {/* App icons */}
          {appIcons.map((app) => {
            const IconComp = app.icon;
            if (app.href) {
              return (
                <Tooltip key={app.label}>
                  <TooltipTrigger asChild>
                    <a
                      href={app.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`
                        flex flex-col items-center justify-center w-10 h-10 rounded-xl transition-all cursor-pointer
                        text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/60
                      `}
                    >
                      <IconComp className="h-5 w-5" />
                    </a>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <p>{app.label}</p>
                  </TooltipContent>
                </Tooltip>
              );
            }
            return (
              <Tooltip key={app.label}>
                <TooltipTrigger asChild>
                  <div
                    className={`
                      flex flex-col items-center justify-center w-10 h-10 rounded-xl transition-all cursor-default
                      ${app.active 
                        ? "bg-primary/15 text-primary" 
                        : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/60"}
                    `}
                  >
                    <IconComp className="h-5 w-5" />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p>{app.label}</p>
                </TooltipContent>
              </Tooltip>
            );
          })}

          <div className="flex-1" />

          {/* Workplace redirect button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <a
                href="https://workplace.dejoiy.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-center w-10 h-10 rounded-xl transition-all text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/60 mb-2"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Go to Workplace</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Mail Sidebar */}
        <aside 
          className={`
            flex flex-col border-r bg-sidebar transition-all duration-300 shrink-0
            ${isSidebarOpen ? "w-56" : "w-0 opacity-0 overflow-hidden"}
          `}
        >
          <div className="p-4 flex items-center gap-2 h-14 border-b border-border/30">
            <span className="font-semibold text-sidebar-foreground tracking-tight">Dejoiy Mail</span>
          </div>

          <div className="px-3 pt-3 pb-2">
            <Link href="/compose">
              <Button className="w-full gap-2 justify-start shadow-sm" size="sm">
                <Plus className="h-4 w-4" />
                Compose
              </Button>
            </Link>
          </div>

          <ScrollArea className="flex-1 px-2">
            <div className="space-y-0.5 pb-4 pt-1">
              {navItems.map((item) => {
                const isActive = location === item.path;
                return (
                  <Link key={item.path} href={item.path}>
                    <div className={`
                      flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer
                      ${isActive 
                        ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                        : "text-sidebar-foreground hover:bg-sidebar-accent/50"}
                    `}>
                      <div className="flex items-center gap-3">
                        <item.icon className="h-4 w-4 opacity-70" />
                        {item.label}
                      </div>
                      {item.count ? (
                        <span className={`
                          text-xs px-1.5 py-0.5 rounded-full font-semibold
                          ${isActive ? "bg-primary/20 text-primary" : "bg-primary/10 text-primary"}
                        `}>
                          {item.count}
                        </span>
                      ) : null}
                    </div>
                  </Link>
                );
              })}
            </div>

            {folders?.folders && folders.folders.length > 0 && (
              <div className="py-2">
                <h4 className="px-3 text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider mb-1">
                  Labels
                </h4>
                <div className="space-y-0.5">
                  {folders.folders.map((folder) => {
                    const path = `/folders/${folder.id}`;
                    const isActive = location === path;
                    return (
                      <Link key={folder.id} href={path}>
                        <div className={`
                          flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer
                          ${isActive 
                            ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                            : "text-sidebar-foreground hover:bg-sidebar-accent/50"}
                        `}>
                          <div className="flex items-center gap-3">
                            <div 
                              className="h-3 w-3 rounded-full shrink-0" 
                              style={{ backgroundColor: folder.color || "#6366f1" }} 
                            />
                            {folder.name}
                          </div>
                          {folder.unreadCount > 0 && (
                            <span className="text-xs px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                              {folder.unreadCount}
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </ScrollArea>

          {user && (
            <div className="p-3 border-t border-sidebar-border mt-auto">
              <div className="flex items-center gap-2.5">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatarUrl || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {user.displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col truncate">
                  <span className="text-xs font-medium truncate">{user.displayName}</span>
                  <span className="text-xs text-muted-foreground truncate">{user.email}</span>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 bg-background">
          <header className="h-14 border-b flex items-center px-4 gap-4 bg-background z-10 shrink-0">
            <Button variant="ghost" size="icon" className="shrink-0" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              <Menu className="h-5 w-5" />
            </Button>
            
            <div className="relative max-w-2xl w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Search mail..." 
                className="h-9 w-full rounded-lg border border-input bg-muted/40 pl-9 pr-4 text-sm outline-none focus:ring-1 focus:ring-ring transition-all"
              />
            </div>
          </header>
          
          <div className="flex-1 overflow-hidden relative">
            {children}
          </div>
        </main>
      </div>
    </TooltipProvider>
  );
}
