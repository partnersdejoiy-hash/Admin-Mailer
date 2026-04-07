import React from "react";
import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { ArrowLeft, Mail, Shield, AlertTriangle, Calendar, CheckCircle2 } from "lucide-react";
import { useGetUser, useListAllMessages, useSuspendUser, useActivateUser, getGetUserQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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
    return <div className="p-8 text-center text-slate-500">Loading user details...</div>;
  }

  if (!user) {
    return <div className="p-8 text-center text-red-500">User not found.</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/users">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            {user.displayName}
            <Badge variant={user.role === "super_admin" ? "default" : user.role === "admin" ? "secondary" : "outline"} className="capitalize text-xs font-normal">
              {user.role.replace("_", " ")}
            </Badge>
            <Badge variant={user.status === "active" ? "outline" : "destructive"} className={user.status === "active" ? "text-emerald-600 border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 text-xs font-normal" : "text-xs font-normal"}>
              {user.status}
            </Badge>
          </h1>
          <p className="text-slate-500 mt-1 text-sm">{user.email} • ID: {user.id}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {user.status === "active" ? (
            <Button variant="destructive" onClick={handleSuspend} disabled={suspendUser.isPending}>
              <AlertTriangle className="mr-2 h-4 w-4" /> Suspend
            </Button>
          ) : (
            <Button variant="outline" className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700" onClick={handleActivate} disabled={activateUser.isPending}>
              <CheckCircle2 className="mr-2 h-4 w-4" /> Activate
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Profile Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 text-sm">
              <Mail className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-slate-900 dark:text-slate-100 font-medium truncate">{user.email}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Shield className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-slate-900 dark:text-slate-100 font-medium capitalize">{user.role.replace("_", " ")} Level</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-slate-900 dark:text-slate-100 font-medium">Joined {format(new Date(user.createdAt), "MMMM d, yyyy")}</span>
            </div>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500 mb-1">Total Messages</div>
              <div className="text-2xl font-bold">{user.messageCount.toLocaleString()}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div className="space-y-1">
              <CardTitle>Recent Messages</CardTitle>
              <CardDescription>Messages associated with this account</CardDescription>
            </div>
            <Link href={`/messages?userId=${user.id}`}>
              <Button variant="outline" size="sm">View All</Button>
            </Link>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead>Folder</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {messagesLoading ? (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center text-slate-500">Loading messages...</TableCell>
                  </TableRow>
                ) : messagesData?.messages && messagesData.messages.length > 0 ? (
                  messagesData.messages.map((msg) => (
                    <TableRow key={msg.id}>
                      <TableCell>
                        <div className="font-medium text-slate-900 dark:text-slate-100 max-w-[200px] truncate">{msg.subject}</div>
                        <div className="text-xs text-slate-500 max-w-[200px] truncate">
                          {msg.senderId === user.id ? `To: ${msg.recipientEmail || msg.recipientName || 'Unknown'}` : `From: ${msg.senderEmail}`}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize text-xs font-normal">{msg.folder}</Badge>
                      </TableCell>
                      <TableCell className="text-right text-slate-500 text-sm">
                        {format(new Date(msg.createdAt), "MMM d")}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center text-slate-500">No messages found.</TableCell>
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