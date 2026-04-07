import React, { useState } from "react";
import { Search, Filter, HardDrive, Power, PowerOff } from "lucide-react";
import { format } from "date-fns";
import { useListMailboxes, useUpdateMailbox, getListMailboxesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";

export default function Mailboxes() {
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListMailboxes({ search: search || undefined });
  const updateMailbox = useUpdateMailbox();

  const handleStatusChange = (userId: number, status: "active" | "suspended" | "disabled") => {
    updateMailbox.mutate({ userId, data: { status } }, {
      onSuccess: () => {
        toast({ title: `Mailbox ${status}` });
        queryClient.invalidateQueries({ queryKey: getListMailboxesQueryKey() });
      }
    });
  };

  const handleQuotaChange = (userId: number, quota: number) => {
    updateMailbox.mutate({ userId, data: { storageQuotaMb: quota } }, {
      onSuccess: () => {
        toast({ title: "Quota updated" });
        queryClient.invalidateQueries({ queryKey: getListMailboxesQueryKey() });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mailboxes</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage mailbox quotas and statuses.</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b flex items-center gap-4 bg-card/50">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search mailboxes..." 
                className="pl-9 bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="relative w-full overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[300px]">Mailbox</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[200px]">Storage Usage</TableHead>
                  <TableHead className="text-right">Messages</TableHead>
                  <TableHead className="text-right">Last Active</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">Loading mailboxes...</TableCell>
                  </TableRow>
                ) : data?.mailboxes && data.mailboxes.length > 0 ? (
                  data.mailboxes.map((mb) => {
                    const storagePercent = Math.min(100, Math.max(0, (mb.storageUsedMb / mb.storageQuotaMb) * 100));
                    const isNearQuota = storagePercent > 85;
                    
                    return (
                      <TableRow key={mb.userId} className="group">
                        <TableCell>
                          <div className="font-medium text-sm">{mb.displayName}</div>
                          <div className="text-xs text-muted-foreground">{mb.email}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={mb.status === "active" ? "outline" : "destructive"} className={mb.status === "active" ? "text-emerald-500 border-emerald-500/30 bg-emerald-500/10" : ""}>
                            {mb.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className={isNearQuota ? "text-destructive font-medium" : "text-muted-foreground"}>
                                {mb.storageUsedMb} MB
                              </span>
                              <span className="text-muted-foreground">{mb.storageQuotaMb} MB</span>
                            </div>
                            <Progress value={storagePercent} className={`h-1.5 ${isNearQuota ? "bg-destructive/20 [&>div]:bg-destructive" : ""}`} />
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {mb.messageCount.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">
                          {mb.lastActiveAt ? format(new Date(mb.lastActiveAt), "MMM d, yyyy") : "Never"}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleQuotaChange(mb.userId, 1024)}>
                                <HardDrive className="mr-2 h-4 w-4" /> Set Quota: 1GB
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleQuotaChange(mb.userId, 5120)}>
                                <HardDrive className="mr-2 h-4 w-4" /> Set Quota: 5GB
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleQuotaChange(mb.userId, 10240)}>
                                <HardDrive className="mr-2 h-4 w-4" /> Set Quota: 10GB
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {mb.status === "active" ? (
                                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleStatusChange(mb.userId, "disabled")}>
                                  <PowerOff className="mr-2 h-4 w-4" /> Disable Mailbox
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem className="text-emerald-500 focus:text-emerald-500" onClick={() => handleStatusChange(mb.userId, "active")}>
                                  <Power className="mr-2 h-4 w-4" /> Enable Mailbox
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No mailboxes found.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="p-4 border-t text-sm text-muted-foreground text-right bg-card/50">
            Showing {data?.mailboxes?.length || 0} of {data?.total || 0} mailboxes
          </div>
        </CardContent>
      </Card>
    </div>
  );
}