import React from "react";
import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { ArrowLeft, Mail, Shield, AlertTriangle, Calendar, CheckCircle2, HardDrive } from "lucide-react";
import { useGetUser, useListAllMessages, useSuspendUser, useActivateUser, getGetUserQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";

export default function UserDetail() {
  const params = useParams();
  const userId = params.userId ? parseInt(params.userId, 10) : 0;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user, isLoading: userLoading } = useGetUser(userId, { query: { enabled: !!userId } });
  const { data: messagesData, isLoading: messagesLoading } = useListAllMessages({ userId, limit: 20 }, { query: { enabled: !!userId } });

  const suspendUser = useSuspendUser();
  const activateUser = useActivateUser();

  const handleSuspend = () => {
    suspendUser.mutate({ userId }, {
      onSuccess: () => {
        toast({ title: "User suspended" });
        queryClient.invalidateQueries({ queryKey: getGetUserQueryKey(userId) });
      }
    });
  };

  const handleActivate = () => {
    activateUser.mutate({ userId }, {
      onSuccess: () => {
        toast({ title: "User activated" });
        queryClient.invalidateQueries({ queryKey: getGetUserQueryKey(userId) });
      }
    });
  };

  if (userLoading) {
    return <div className="flex h-full items-center justify-center text-muted-foreground">Loading user details...</div>;
  }

  if (!user) {
    return <div className="flex h-full items-center justify-center text-destructive">User not found.</div>;
  }

  const storagePercentage = Math.min(100, Math.max(0, (user.storageUsedMb / user.storageQuotaMb) * 100));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/users">
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10 rounded-md border">
            <AvatarImage src={user.avatarUrl || undefined} />
            <AvatarFallback className="rounded-md bg-primary/10 text-primary">
              {user.displayName.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-xl font-bold tracking-tight flex items-center gap-3">
              {user.displayName}
              <Badge variant={user.role === "super_admin" ? "default" : user.role === "admin" ? "secondary" : "outline"} className="capitalize text-xs font-normal">
                {user.role.replace("_", " ")}
              </Badge>
              <Badge variant={user.status === "active" ? "outline" : "destructive"} className={user.status === "active" ? "text-emerald-500 border-emerald-500/30 bg-emerald-500/10 text-xs font-normal" : "text-xs font-normal"}>
                {user.status}
              </Badge>
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">{user.email} • ID: {user.id}</p>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {user.status === "active" ? (
            <Button variant="destructive" onClick={handleSuspend} disabled={suspendUser.isPending}>
              <AlertTriangle className="mr-2 h-4 w-4" /> Suspend
            </Button>
          ) : (
            <Button variant="outline" className="text-emerald-500 border-emerald-500/50 hover:bg-emerald-500/10" onClick={handleActivate} disabled={activateUser.isPending}>
              <CheckCircle2 className="mr-2 h-4 w-4" /> Activate
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-6 md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Profile Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="font-medium truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Shield className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="font-medium capitalize">{user.role.replace("_", " ")} Level</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="font-medium">Joined {format(new Date(user.createdAt), "MMMM d, yyyy")}</span>
              </div>
              {user.lastActiveAt && (
                <div className="flex items-center gap-3 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="font-medium">Active {format(new Date(user.lastActiveAt), "MMM d, yyyy")}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Mailbox Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Storage Quota</span>
                  </div>
                  <span className="text-muted-foreground">{user.storageUsedMb} / {user.storageQuotaMb} MB</span>
                </div>
                <Progress value={storagePercentage} className="h-2" />
              </div>
              
              <div className="pt-2 border-t">
                <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-medium">Total Messages</div>
                <div className="text-2xl font-bold">{user.messageCount.toLocaleString()}</div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="md:col-span-2 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div className="space-y-1">
              <CardTitle>Recent Messages</CardTitle>
              <CardDescription>Messages sent and received by this user</CardDescription>
            </div>
            <Link href={`/messages?userId=${user.id}`}>
              <Button variant="outline" size="sm">View All</Button>
            </Link>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Subject</TableHead>
                  <TableHead>Folder</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {messagesLoading ? (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">Loading messages...</TableCell>
                  </TableRow>
                ) : messagesData?.messages && messagesData.messages.length > 0 ? (
                  messagesData.messages.map((msg) => (
                    <TableRow key={msg.id}>
                      <TableCell>
                        <div className="font-medium max-w-[250px] lg:max-w-[350px] truncate text-sm">{msg.subject || "(No Subject)"}</div>
                        <div className="text-xs text-muted-foreground max-w-[250px] lg:max-w-[350px] truncate mt-0.5">
                          {msg.senderId === user.id ? `To: ${msg.recipientEmail || msg.recipientName || 'Unknown'}` : `From: ${msg.senderEmail}`}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize text-[10px] font-medium px-1.5 py-0">{msg.folder}</Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">
                        {format(new Date(msg.createdAt), "MMM d")}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">No messages found.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}