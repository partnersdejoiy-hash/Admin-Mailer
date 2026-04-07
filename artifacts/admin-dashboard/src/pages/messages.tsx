import React, { useState } from "react";
import { Search, Filter, Trash2, Mail, MailOpen } from "lucide-react";
import { format } from "date-fns";
import { useListAllMessages, useAdminDeleteMessage, getListAllMessagesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function Messages() {
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListAllMessages({ search: search || undefined });
  const deleteMessage = useAdminDeleteMessage();

  const handleDelete = (id: number) => {
    deleteMessage.mutate({ messageId: id }, {
      onSuccess: () => {
        toast({ title: "Message deleted" });
        queryClient.invalidateQueries({ queryKey: getListAllMessagesQueryKey() });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">All Messages</h1>
          <p className="text-sm text-muted-foreground mt-1">System-wide message browser for administrative audit.</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b flex items-center gap-4 bg-card/50">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search subject or body..." 
                className="pl-9 bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button variant="outline" className="bg-background">
              <Filter className="mr-2 h-4 w-4" /> Filters
            </Button>
          </div>

          <div className="relative w-full overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[30px]"></TableHead>
                  <TableHead>Sender</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead className="w-[400px]">Subject</TableHead>
                  <TableHead>Folder</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">Loading messages...</TableCell>
                  </TableRow>
                ) : data?.messages && data.messages.length > 0 ? (
                  data.messages.map((msg) => (
                    <TableRow key={msg.id} className="group">
                      <TableCell>
                        {msg.isRead ? (
                          <MailOpen className="h-4 w-4 text-muted-foreground/50" />
                        ) : (
                          <Mail className="h-4 w-4 text-primary" />
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-sm">{msg.senderName}</div>
                        <div className="text-xs text-muted-foreground">{msg.senderEmail}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-sm">{msg.recipientName || 'System'}</div>
                        <div className="text-xs text-muted-foreground">{msg.recipientEmail || '-'}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-sm truncate max-w-[250px] lg:max-w-[380px]">{msg.subject}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize font-normal text-[10px] px-1.5 py-0">{msg.folder}</Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">
                        {format(new Date(msg.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive hover:bg-destructive/10 transition-opacity">
                              <span className="sr-only">Delete</span>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete the message from the system. This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => handleDelete(msg.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No messages found.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="p-4 border-t text-sm text-muted-foreground text-right bg-card/50">
            Showing {data?.messages?.length || 0} of {data?.total || 0} messages
          </div>
        </CardContent>
      </Card>
    </div>
  );
}