import React from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout";

import Overview from "@/pages/overview";
import Users from "@/pages/users";
import UserDetail from "@/pages/user-detail";
import Mailboxes from "@/pages/mailboxes";
import Domains from "@/pages/domains";
import Templates from "@/pages/templates";
import Analytics from "@/pages/analytics";
import Logs from "@/pages/logs";
import Security from "@/pages/security";
import Messages from "@/pages/messages";
import Activity from "@/pages/activity";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Overview} />
        <Route path="/users" component={Users} />
        <Route path="/users/:userId" component={UserDetail} />
        <Route path="/mailboxes" component={Mailboxes} />
        <Route path="/domains" component={Domains} />
        <Route path="/templates" component={Templates} />
        <Route path="/analytics" component={Analytics} />
        <Route path="/logs" component={Logs} />
        <Route path="/security" component={Security} />
        <Route path="/messages" component={Messages} />
        <Route path="/activity" component={Activity} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;