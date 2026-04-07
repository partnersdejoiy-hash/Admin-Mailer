import React from "react";
import { Shield, Key, Smartphone, MapPin, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

export default function Security() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Security Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Configure global security policies and access controls.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-primary" />
              Authentication Policies
            </CardTitle>
            <CardDescription>Manage how users authenticate to the system.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium text-sm">Enforce 2FA Organization-wide</div>
                <div className="text-xs text-muted-foreground">Require all users to set up two-factor authentication.</div>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium text-sm">Session Timeout</div>
                <div className="text-xs text-muted-foreground">Force re-authentication after inactivity.</div>
              </div>
              <div className="text-sm font-medium px-3 py-1 bg-secondary rounded-md">8 hours</div>
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium text-sm">Allow Personal Devices</div>
                <div className="text-xs text-muted-foreground">Permit login from unmanaged devices.</div>
              </div>
              <Switch defaultChecked={false} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5 text-primary" />
              Password Rules
            </CardTitle>
            <CardDescription>Requirements for user passwords.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-[1fr_80px] gap-4 items-center text-sm border-b pb-3">
              <span className="text-muted-foreground">Minimum Length</span>
              <span className="font-medium text-right">12 chars</span>
            </div>
            <div className="grid grid-cols-[1fr_80px] gap-4 items-center text-sm border-b pb-3">
              <span className="text-muted-foreground">Require Special Characters</span>
              <span className="font-medium text-right text-emerald-500">Yes</span>
            </div>
            <div className="grid grid-cols-[1fr_80px] gap-4 items-center text-sm border-b pb-3">
              <span className="text-muted-foreground">Password Expiration</span>
              <span className="font-medium text-right">90 days</span>
            </div>
            <div className="grid grid-cols-[1fr_80px] gap-4 items-center text-sm pb-1">
              <span className="text-muted-foreground">Prevent Reuse</span>
              <span className="font-medium text-right">Last 5</span>
            </div>
            <Button variant="outline" className="w-full mt-2">Edit Rules</Button>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Recent Security Events
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-3 rounded-lg border border-destructive/20 bg-destructive/5">
                <div className="w-8 h-8 rounded-full bg-destructive/20 text-destructive flex items-center justify-center shrink-0">
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Multiple failed logins from new IP</p>
                  <p className="text-xs text-muted-foreground mt-0.5">IP: 192.168.1.105 • Target: admin@dejoiy.com</p>
                </div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">2 hours ago</div>
              </div>
              <div className="flex items-center gap-4 p-3 rounded-lg border bg-card">
                <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
                  <Shield className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">New admin role granted</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Granted to sarah@dejoiy.com by superadmin</p>
                </div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">Yesterday</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}