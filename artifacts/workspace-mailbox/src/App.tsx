import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { MailboxLayout } from "@/components/layout";
import MailboxPage from "@/pages/mailbox";
import ComposePage from "@/pages/compose";
import ThreadPage from "@/pages/thread";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <MailboxLayout>
      <Switch>
        <Route path="/" component={() => <MailboxPage folder="inbox" />} />
        <Route path="/sent" component={() => <MailboxPage folder="sent" />} />
        <Route path="/drafts" component={() => <MailboxPage folder="drafts" />} />
        <Route path="/starred" component={() => <MailboxPage folder="starred" />} />
        <Route path="/trash" component={() => <MailboxPage folder="trash" />} />
        <Route path="/archive" component={() => <MailboxPage folder="archive" />} />
        <Route path="/spam" component={() => <MailboxPage folder="spam" />} />
        <Route path="/label/:labelId" component={({ params }) => <MailboxPage labelId={parseInt(params.labelId)} />} />
        <Route path="/folders/:folderId" component={({ params }) => <MailboxPage folderId={parseInt(params.folderId)} />} />
        
        <Route path="/message/:id" component={({ params }) => <ThreadPage id={parseInt(params.id)} />} />
        <Route path="/compose" component={ComposePage} />
        
        <Route component={NotFound} />
      </Switch>
    </MailboxLayout>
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
