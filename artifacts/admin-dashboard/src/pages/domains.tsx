import React, { useState } from "react";
import { format } from "date-fns";
import { Globe, Plus, ShieldCheck, ShieldAlert, CheckCircle2, MoreHorizontal, Trash2, RefreshCw } from "lucide-react";
import { useListDomains, useCreateDomain, useVerifyDomain, useDeleteDomain, getListDomainsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function Domains() {
  const [newDomain, setNewDomain] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListDomains();
  const createDomain = useCreateDomain();
  const verifyDomain = useVerifyDomain();
  const deleteDomain = useDeleteDomain();

  const handleAddDomain = () => {
    if (!newDomain) return;
    createDomain.mutate({ data: { domainName: newDomain } }, {
      onSuccess: () => {
        toast({ title: "Domain added successfully" });
        setIsAddOpen(false);
        setNewDomain("");
        queryClient.invalidateQueries({ queryKey: getListDomainsQueryKey() });
      }
    });
  };

  const handleVerify = (domainId: number) => {
    verifyDomain.mutate({ domainId }, {
      onSuccess: () => {
        toast({ title: "Verification check initiated" });
        queryClient.invalidateQueries({ queryKey: getListDomainsQueryKey() });
      }
    });
  };

  const handleDelete = (domainId: number) => {
    deleteDomain.mutate({ domainId }, {
      onSuccess: () => {
        toast({ title: "Domain removed" });
        queryClient.invalidateQueries({ queryKey: getListDomainsQueryKey() });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Domains</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage verified sender domains and DNS records.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Add Domain
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Domain</DialogTitle>
              <DialogDescription>
                Add a domain to send emails from. You will need to verify ownership via DNS.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="domain">Domain Name</Label>
                <Input 
                  id="domain" 
                  placeholder="example.com" 
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
              <Button onClick={handleAddDomain} disabled={!newDomain || createDomain.isPending}>
                Add Domain
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6">
        {isLoading ? (
          <div className="py-12 text-center text-muted-foreground border rounded-lg bg-card">Loading domains...</div>
        ) : data?.domains && data.domains.length > 0 ? (
          data.domains.map((domain) => (
            <Card key={domain.id} className="overflow-hidden">
              <div className="flex flex-col md:flex-row md:items-center justify-between p-6 bg-card border-b">
                <div className="flex items-center gap-4 mb-4 md:mb-0">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${domain.verified ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'}`}>
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      {domain.domainName}
                      {domain.verified ? (
                        <Badge variant="outline" className="text-emerald-500 border-emerald-500/30 bg-emerald-500/10 font-normal">Verified</Badge>
                      ) : (
                        <Badge variant="outline" className="text-amber-500 border-amber-500/30 bg-amber-500/10 font-normal">Pending Verification</Badge>
                      )}
                    </h3>
                    <div className="text-sm text-muted-foreground flex gap-4 mt-1">
                      <span>Added {format(new Date(domain.createdAt), "MMM d, yyyy")}</span>
                      <span>•</span>
                      <span>{domain.userCount} Mailboxes</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {!domain.verified && (
                    <Button variant="secondary" size="sm" onClick={() => handleVerify(domain.id)} disabled={verifyDomain.isPending}>
                      <RefreshCw className={`mr-2 h-4 w-4 ${verifyDomain.isPending ? 'animate-spin' : ''}`} /> Verify Now
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Domain Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => handleVerify(domain.id)}>
                        <RefreshCw className="mr-2 h-4 w-4" /> Check Verification
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDelete(domain.id)}>
                        <Trash2 className="mr-2 h-4 w-4" /> Remove Domain
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {!domain.verified && (
                <div className="p-6 bg-secondary/30">
                  <h4 className="text-sm font-semibold mb-4 flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-amber-500" />
                    Required DNS Records
                  </h4>
                  <div className="space-y-3">
                    {domain.mxRecord && (
                      <div className="grid grid-cols-[100px_1fr] items-center gap-4 text-sm bg-background p-3 rounded border font-mono">
                        <span className="text-muted-foreground font-semibold">MX</span>
                        <span className="truncate">{domain.mxRecord}</span>
                      </div>
                    )}
                    {domain.spfRecord && (
                      <div className="grid grid-cols-[100px_1fr] items-center gap-4 text-sm bg-background p-3 rounded border font-mono">
                        <span className="text-muted-foreground font-semibold">TXT (SPF)</span>
                        <span className="truncate">{domain.spfRecord}</span>
                      </div>
                    )}
                    {domain.dkimRecord && (
                      <div className="grid grid-cols-[100px_1fr] items-center gap-4 text-sm bg-background p-3 rounded border font-mono">
                        <span className="text-muted-foreground font-semibold">TXT (DKIM)</span>
                        <span className="truncate">{domain.dkimRecord}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Card>
          ))
        ) : (
          <div className="py-12 text-center text-muted-foreground border rounded-lg bg-card">No domains added yet.</div>
        )}
      </div>
    </div>
  );
}