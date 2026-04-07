import React from "react";
import { Users, Mail, ShieldAlert, Database, ArrowUpRight, ArrowDownRight, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useGetAdminStats, useGetRecentActivity, useGetAnalytics } from "@workspace/api-client-react";
import { format } from "date-fns";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function Overview() {
  const { data: stats, isLoading: statsLoading } = useGetAdminStats();
  const { data: activityData, isLoading: activityLoading } = useGetRecentActivity({ limit: 8 });
  const { data: analyticsData, isLoading: analyticsLoading } = useGetAnalytics({ period: "7d" });

  if (statsLoading || analyticsLoading) {
    return <div className="flex h-full items-center justify-center text-muted-foreground">Loading overview...</div>;
  }

  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">System overview and real-time metrics.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard 
          title="Total Users" 
          value={stats.totalUsers.toLocaleString()} 
          icon={Users} 
          subtext={`${stats.activeUsers} active`} 
        />
        <StatCard 
          title="Messages Today" 
          value={stats.messagesToday.toLocaleString()} 
          icon={Mail} 
          subtext="Sent & received" 
        />
        <StatCard 
          title="Spam Blocked" 
          value={stats.spamBlocked.toLocaleString()} 
          icon={ShieldAlert} 
          subtext="Last 24 hours" 
          trend="up"
        />
        <StatCard 
          title="Storage Used" 
          value={`${stats.storageUsedGb.toFixed(1)} GB`} 
          icon={Database} 
          subtext="Total across all mailboxes" 
        />
        <StatCard 
          title="Domains" 
          value={stats.totalDomains.toString()} 
          icon={Activity} 
          subtext={`${stats.verifiedDomains} verified`} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>Email Volume (7 Days)</CardTitle>
            <CardDescription>Messages sent vs received across the organization</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {analyticsData && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analyticsData.dailyStats} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(val) => format(new Date(val), "MMM d")}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      dy={10}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => val >= 1000 ? `${(val/1000).toFixed(1)}k` : val}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }}
                      labelFormatter={(val) => format(new Date(val), "MMM d, yyyy")}
                    />
                    <Line type="monotone" dataKey="sent" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} activeDot={{ r: 6 }} name="Sent" />
                    <Line type="monotone" dataKey="received" stroke="hsl(var(--chart-3))" strokeWidth={2} dot={false} activeDot={{ r: 6 }} name="Received" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Activity Feed */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest system events</CardDescription>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="py-8 text-center text-sm text-muted-foreground">Loading activity...</div>
            ) : activityData?.events?.length ? (
              <div className="space-y-4">
                {activityData.events.map((event) => (
                  <div key={event.id} className="flex gap-3 pb-3 border-b border-border/50 last:border-0 last:pb-0">
                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium leading-none mb-1">{event.description}</p>
                      <div className="flex items-center text-xs text-muted-foreground gap-2">
                        <span>{format(new Date(event.createdAt), "MMM d, h:mm a")}</span>
                        <span>•</span>
                        <span>{event.userDisplayName}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">No recent activity</div>
            )}
          </CardContent>
        </Card>

        {/* Top Senders */}
        <Card className="col-span-full">
          <CardHeader>
            <CardTitle>Top Senders</CardTitle>
            <CardDescription>Users with the highest message volume</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.topSenders?.map((sender, i) => (
                <div key={sender.userId} className="flex items-center justify-between p-3 rounded-lg border bg-card/50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center font-semibold text-xs text-secondary-foreground border">
                      {i + 1}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium truncate">{sender.displayName}</span>
                      <span className="text-xs text-muted-foreground">ID: {sender.userId}</span>
                    </div>
                  </div>
                  <div className="text-sm font-semibold">{sender.count.toLocaleString()}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, subtext, trend }: { title: string, value: string | number, icon: any, subtext?: string, trend?: "up" | "down" }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <h2 className="text-3xl font-bold tracking-tight">{value}</h2>
        </div>
        {subtext && (
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
            {trend === "up" && <ArrowUpRight className="h-3 w-3 text-primary" />}
            {trend === "down" && <ArrowDownRight className="h-3 w-3 text-destructive" />}
            {subtext}
          </p>
        )}
      </CardContent>
    </Card>
  );
}