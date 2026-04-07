import React from "react";
import { Users, Mail, Activity as ActivityIcon, ArrowUpRight, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useGetAdminStats, useGetRecentActivity } from "@workspace/api-client-react";
import { format } from "date-fns";

export default function Overview() {
  const { data: stats, isLoading: statsLoading } = useGetAdminStats();
  const { data: activityData, isLoading: activityLoading } = useGetRecentActivity({ limit: 5 });

  if (statsLoading) {
    return <div className="p-8 text-center text-slate-500">Loading overview...</div>;
  }

  if (!stats) return null;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">System Overview</h1>
          <p className="text-slate-500 mt-1">Real-time metrics for the workspace mailbox platform.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="bg-white">Export Report</Button>
          <Button>System Config</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Users" 
          value={stats.totalUsers.toLocaleString()} 
          icon={Users} 
          trend={`${stats.activeUsers} active`} 
        />
        <StatCard 
          title="Suspended Users" 
          value={stats.suspendedUsers.toLocaleString()} 
          icon={ActivityIcon} 
          trend="Action required" 
        />
        <StatCard 
          title="Messages Sent" 
          value={stats.totalMessages.toLocaleString()} 
          icon={Mail} 
          trend={`${stats.messagesToday} today`} 
        />
        <StatCard 
          title="Avg Msgs/User" 
          value={stats.avgMessagesPerUser.toFixed(1)} 
          icon={TrendingUp} 
          trend="Steady" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest system events</CardDescription>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="p-4 text-center text-sm text-slate-500">Loading activity...</div>
            ) : activityData?.events && activityData.events.length > 0 ? (
              <div className="space-y-4">
                {activityData.events.map((event) => (
                  <div key={event.id} className="flex items-start gap-4 pb-4 border-b border-slate-100 dark:border-slate-800 last:border-0">
                    <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 shrink-0">
                      <ActivityIcon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{event.description}</p>
                      <p className="text-xs text-slate-500 mt-1 flex gap-2">
                        <span>{format(new Date(event.createdAt), "MMM d, h:mm a")}</span>
                        <span>•</span>
                        <span>{event.userDisplayName}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center text-sm text-slate-500">No recent activity</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Senders</CardTitle>
            <CardDescription>Users with highest message volume</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {stats.topSenders?.map((sender) => (
                <div key={sender.userId} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                      {sender.displayName.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{sender.displayName}</p>
                      <p className="text-xs text-slate-500">ID: {sender.userId}</p>
                    </div>
                  </div>
                  <div className="text-sm font-semibold">{sender.count.toLocaleString()} msgs</div>
                </div>
              ))}
              {(!stats.topSenders || stats.topSenders.length === 0) && (
                <div className="text-center text-sm text-slate-500 py-4">No data available</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, trend }: { title: string, value: string | number, icon: any, trend: string }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <Icon className="h-4 w-4 text-slate-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <h2 className="text-3xl font-bold tracking-tight">{value}</h2>
        </div>
        <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
          <ArrowUpRight className="h-3 w-3 text-emerald-500" />
          {trend}
        </p>
      </CardContent>
    </Card>
  );
}