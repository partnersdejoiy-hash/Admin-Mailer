import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  Inbox, Send, FileText, Star, Trash2, Plus, Folder as FolderIcon,
  Search, Menu, Archive, ShieldAlert, MessageCircle, CalendarDays,
  Video, ExternalLink, Mail, Settings, LogOut, X
} from "lucide-react";
import { useGetMailboxStats, useListFolders, useGetCurrentUser } from "@workspace/api-client-react";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

export function MailboxLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: stats } = useGetMailboxStats();
  const { data: folders } = useListFolders();
  const { data: user } = useGetCurrentUser();
  const { logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setLocation("/login");
  };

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
    { icon: Mail, label: "Mail", href: null },
    { icon: MessageCircle, label: "Chat", href: "https://workplace.dejoiy.com/chat" },
    { icon: CalendarDays, label: "Calendar", href: "https://workplace.dejoiy.com/calendar" },
    { icon: Video, label: "Meet", href: "https://workplace.dejoiy.com/meet" },
  ];

  const SidebarContent = () => (
    <>
      <div className="p-3 flex items-center justify-between h-14 border-b border-border/30 shrink-0">
        <span className="font-semibold text-sidebar-foreground tracking-tight">Dejoiy Mail</span>
        {/* Mobile close */}
        <button
          className="sm:hidden text-muted-foreground hover:text-foreground"
          onClick={() => setSidebarOpen(false)}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-3 pt-3 pb-2 shrink-0">
        <Link href="/compose" onClick={() => setSidebarOpen(false)}>
          <Button className="w-full gap-2 justify-start" size="sm">
            <Plus className="h-4 w-4" />
            Compose
          </Button>
        </Link>
      </div>

      <ScrollArea className="flex-1 px-2">
        <div className="space-y-0.5 pb-2 pt-1">
          {navItems.map((item) => {
            const isActive = location === item.path;
            return (
              <Link key={item.path} href={item.path} onClick={() => setSidebarOpen(false)}>
                <div className={`
                  flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer
                  ${isActive 
                    ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"}
                `}>
                  <div className="flex items-center gap-3">
                    <item.icon className="h-4 w-4 opacity-70 shrink-0" />
                    {item.label}
                  </div>
                  {item.count ? (
                    <span className="text-xs px-1.5 py-0.5 rounded-full bg-primary/15 text-primary font-semibold shrink-0">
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
                  <Link key={folder.id} href={path} onClick={() => setSidebarOpen(false)}>
                    <div className={`
                      flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer
                      ${isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}
                    `}>
                      <div className="flex items-center gap-3">
                        <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: folder.color || "#7c5df9" }} />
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

      {/* User menu */}
      {user && (
        <div className="p-3 border-t border-sidebar-border mt-auto shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="w-full flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-sidebar-accent/60 transition-colors text-left">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarImage src={user.avatarUrl || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {user.displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col truncate">
                  <span className="text-xs font-medium truncate text-sidebar-foreground">{user.displayName}</span>
                  <span className="text-xs text-muted-foreground truncate">{user.email}</span>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-52">
              <DropdownMenuItem onClick={() => { setLocation("/settings"); setSidebarOpen(false); }} className="gap-2 cursor-pointer">
                <Settings className="h-4 w-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="gap-2 text-destructive cursor-pointer focus:text-destructive">
                <LogOut className="h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </>
  );

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-screen overflow-hidden bg-background">

        {/* App Icon Bar — narrow left strip, hidden on mobile */}
        <div className="hidden sm:flex flex-col items-center w-14 border-r border-border/50 bg-sidebar shrink-0 py-2 gap-1 z-20">
          <a href="https://workplace.dejoiy.com" target="_blank" rel="noopener noreferrer" className="mb-3 mt-1 shrink-0">
            <img src="/dejoiy-logo.png" alt="Dejoiy" className="h-8 w-8 rounded-lg object-cover hover:opacity-80 transition-opacity" />
          </a>

          {appIcons.map((app) => {
            const IconComp = app.icon;
            const isMail = app.label === "Mail";
            if (app.href) {
              return (
                <Tooltip key={app.label}>
                  <TooltipTrigger asChild>
                    <a href={app.href} target="_blank" rel="noopener noreferrer"
                      className="flex items-center justify-center w-10 h-10 rounded-xl transition-all text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/60"
                    >
                      <IconComp className="h-5 w-5" />
                    </a>
                  </TooltipTrigger>
                  <TooltipContent side="right"><p>{app.label}</p></TooltipContent>
                </Tooltip>
              );
            }
            return (
              <Tooltip key={app.label}>
                <TooltipTrigger asChild>
                  <div className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all ${isMail ? "bg-primary/15 text-primary" : "text-sidebar-foreground/60"}`}>
                    <IconComp className="h-5 w-5" />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="right"><p>{app.label}</p></TooltipContent>
              </Tooltip>
            );
          })}

          <div className="flex-1" />

          <Tooltip>
            <TooltipTrigger asChild>
              <Link href="/settings">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl transition-all text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/60 mb-1 cursor-pointer">
                  <Settings className="h-4 w-4" />
                </div>
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right"><p>Settings</p></TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <a href="https://workplace.dejoiy.com" target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center w-10 h-10 rounded-xl transition-all text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/60 mb-2"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </TooltipTrigger>
            <TooltipContent side="right"><p>Go to Workplace</p></TooltipContent>
          </Tooltip>
        </div>

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 sm:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Mail Sidebar */}
        <aside className={`
          flex flex-col bg-sidebar border-r shrink-0 z-40
          fixed inset-y-0 left-0 w-64 transition-transform duration-300 sm:relative sm:translate-x-0 sm:w-56
          ${sidebarOpen ? "translate-x-14" : "-translate-x-full sm:translate-x-0"}
        `}>
          <SidebarContent />
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 bg-background overflow-hidden">
          <header className="h-14 border-b flex items-center px-3 sm:px-4 gap-2 sm:gap-4 bg-background z-10 shrink-0">
            <Button variant="ghost" size="icon" className="shrink-0" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <Menu className="h-5 w-5" />
            </Button>

            {/* Mobile logo */}
            <img src="/dejoiy-logo.png" alt="Dejoiy Mail" className="h-7 w-7 sm:hidden rounded-md" />
            
            <div className="relative flex-1 max-w-2xl">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Search mail..." 
                className="h-9 w-full rounded-lg border border-input bg-muted/40 pl-9 pr-4 text-sm outline-none focus:ring-1 focus:ring-ring transition-all"
              />
            </div>

            {/* Mobile user avatar */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild className="sm:hidden">
                <button>
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.avatarUrl || ""} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">
                      {user?.displayName?.charAt(0) || "U"}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setLocation("/settings")} className="gap-2 cursor-pointer">
                  <Settings className="h-4 w-4" /> Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="gap-2 text-destructive cursor-pointer focus:text-destructive">
                  <LogOut className="h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          
          <div className="flex-1 overflow-hidden relative">
            {children}
          </div>
        </main>
      </div>
    </TooltipProvider>
  );
}
