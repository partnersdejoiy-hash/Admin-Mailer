import React, { useState } from "react";
import { format } from "date-fns";
import { Activity, ShieldAlert, Monitor, Terminal } from "lucide-react";
import { useListLoginLogs, useListEmailLogs } from "@workspace/api-client-react";

import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function Logs() {
  const { data: loginData, isLoading: loginLoading } = useListLoginLogs({ limit: 50 });
  const { data: emailData, isLoading: emailLoading } = useListEmailLogs({ limit: 50 });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">System Logs</h1>
          <p className="text-sm text-muted-foreground mt-1">Audit trails for access and mail delivery.</p>
        </div>
      </div>

      <Tabs defaultValue="login" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
          <TabsTrigger value="login">Access Logs</TabsTrigger>
          <TabsTrigger value="email">Delivery Logs</TabsTrigger>
        </TabsList>
        
        <TabsContent value="login" className="mt-6">
          <Card>
            <CardContent className="p-0">
              <div className="relative w-full overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Timestamp</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>IP Address</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Client</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loginLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">Loading logs...</TableCell>
                      </TableRow>
                    ) : loginData?.logs && loginData.logs.length > 0 ? (
                      loginData.logs.map((log) => (
                        <TableRow key={log.id} className="font-mono text-xs">
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {format(new Date(log.createdAt), "yyyy-MM-dd HH:mm:ss")}
                          </TableCell>
                          <TableCell>
                            <span className="font-sans font-medium">{log.userEmail}</span>
                          </TableCell>
                          <TableCell>{log.ipAddress}</TableCell>
                          <TableCell>
                            <Badge variant={log.success ? "outline" : "destructive"} className={log.success ? "text-emerald-500 border-emerald-500/30 bg-emerald-500/10 font-sans text-[10px]" : "font-sans text-[10px]"}>
                              {log.success ? "SUCCESS" : "FAILED"}
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-muted-foreground" title={log.userAgent}>
                            {log.userAgent}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No login logs found.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="email" className="mt-6">
          <Card>
            <CardContent className="p-0">
              <div className="relative w-full overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Sender</TableHead>
                      <TableHead>Recipient</TableHead>
                      <TableHead>Subject</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {emailLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">Loading logs...</TableCell>
                      </TableRow>
                    ) : emailData?.logs && emailData.logs.length > 0 ? (
                      emailData.logs.map((log) => {
                        let statusColor = "bg-slate-500/10 text-slate-500 border-slate-500/20";
                        if (log.status === "delivered") statusColor = "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
                        if (log.status === "bounced") statusColor = "bg-destructive/10 text-destructive border-destructive/20";
                        if (log.status === "spam") statusColor = "bg-amber-500/10 text-amber-500 border-amber-500/20";
                        
                        return (
                          <TableRow key={log.id} className="font-mono text-xs">
                            <TableCell className="whitespace-nowrap text-muted-foreground">
                              {format(new Date(log.createdAt), "yyyy-MM-dd HH:mm:ss")}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={`font-sans text-[10px] uppercase ${statusColor}`}>
                                {log.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="truncate max-w-[150px]">{log.senderEmail}</TableCell>
                            <TableCell className="truncate max-w-[150px]">{log.recipientEmail}</TableCell>
                            <TableCell className="truncate max-w-[200px] text-muted-foreground font-sans text-sm">
                              {log.subject}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No email logs found.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}