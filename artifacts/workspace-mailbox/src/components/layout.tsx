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
  MessageSquare,
  Search,
  Menu,
  Archive,
  ShieldAlert
} from "lucide-react";
import { useGetMailboxStats, useListFolders, useGetCurrentUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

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

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside 
        className={`
          flex flex-col border-r bg-sidebar transition-all duration-300
          ${isSidebarOpen ? "w-64" : "w-0 opacity-0 overflow-hidden"}
        `}
      >
        <div className="p-4 flex items-center gap-2">
          <MessageSquare className="h-6 w-6 text-primary" />
          <span className="font-semibold text-sidebar-foreground">Dejoiy Mail</span>
        </div>

        <div className="px-4 pb-4">
          <Link href="/compose">
            <Button className="w-full gap-2 justify-start shadow-sm" size="lg">
              <Plus className="h-4 w-4" />
              Compose
            </Button>
          </Link>
        </div>

        <ScrollArea className="flex-1 px-3">
          <div className="space-y-1 pb-4">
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
                        text-xs px-2 py-0.5 rounded-full
                        ${isActive ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}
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
            <div className="py-4">
              <h4 className="px-4 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-2">
                Folders
              </h4>
              <div className="space-y-1">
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
                          <FolderIcon className="h-4 w-4 opacity-70" style={{ color: folder.color || undefined }} />
                          {folder.name}
                        </div>
                        {folder.unreadCount > 0 && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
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
          <div className="p-4 border-t border-sidebar-border mt-auto">
            <div className="flex items-center gap-3">
              <Avatar className="h-9 w-9">
                <AvatarImage src={user.avatarUrl || ""} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  {user.displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col truncate">
                <span className="text-sm font-medium truncate">{user.displayName}</span>
                <span className="text-xs text-muted-foreground truncate">{user.email}</span>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-background">
        <header className="h-14 border-b flex items-center px-4 gap-4 bg-background z-10 shrink-0">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
            <Menu className="h-5 w-5" />
          </Button>
          
          <div className="relative max-w-md w-full ml-auto">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search mail..." 
              className="h-9 w-full rounded-md border border-input bg-muted/50 pl-9 pr-4 text-sm outline-none focus:ring-1 focus:ring-ring transition-all"
            />
          </div>
        </header>
        
        <div className="flex-1 overflow-hidden relative">
          {children}
        </div>
      </main>
    </div>
  );
}
