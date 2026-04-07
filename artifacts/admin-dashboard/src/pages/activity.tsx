import React from "react";
import { Activity as ActivityIcon, Mail, UserPlus, UserX, UserCheck, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { useGetRecentActivity } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const getEventIcon = (type: string) => {
  switch (type) {
    case "message_sent": return <Mail className="h-4 w-4" />;
    case "user_registered": return <UserPlus className="h-4 w-4" />;
    case "user_suspended": return <UserX className="h-4 w-4" />;
    case "user_activated": return <UserCheck className="h-4 w-4" />;
    case "message_deleted": return <Trash2 className="h-4 w-4" />;
    default: return <ActivityIcon className="h-4 w-4" />;
  }
};

const getEventColor = (type: string) => {
  switch (type) {
    case "message_sent": return "bg-blue-100 text-blue-600 border-blue-200";
    case "user_registered": return "bg-emerald-100 text-emerald-600 border-emerald-200";
    case "user_suspended": return "bg-destructive/10 text-destructive border-destructive/20";
    case "user_activated": return "bg-emerald-100 text-emerald-600 border-emerald-200";
    case "message_deleted": return "bg-orange-100 text-orange-600 border-orange-200";
    default: return "bg-slate-100 text-slate-600 border-slate-200";
  }
};

export default function Activity() {
  const { data, isLoading } = useGetRecentActivity({ limit: 100 });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Activity Log</h1>
          <p className="text-slate-500 mt-1">Comprehensive chronological timeline of system events.</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-slate-500">Loading activity timeline...</div>
          ) : data?.events && data.events.length > 0 ? (
            <div className="relative pl-8 pr-4 py-8">
              {/* Vertical line */}
              <div className="absolute left-[39px] top-8 bottom-8 w-px bg-slate-200 dark:bg-slate-800" />
              
              <div className="space-y-8 relative">
                {data.events.map((event) => (
                  <div key={event.id} className="flex gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border ${getEventColor(event.type)} relative z-10 bg-white dark:bg-slate-950`}>
                      {getEventIcon(event.type)}
                    </div>
                    <div className="flex-1 pt-2">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {event.description}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="text-[10px] font-medium uppercase tracking-wider px-1.5 py-0">
                              {event.type.replace("_", " ")}
                            </Badge>
                            <span className="text-xs text-slate-500 font-medium">User: {event.userDisplayName} (ID: {event.userId})</span>
                          </div>
                        </div>
                        <div className="text-xs text-slate-500 whitespace-nowrap pt-1">
                          {format(new Date(event.createdAt), "MMM d, yyyy h:mm a")}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500">No activity events found.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}