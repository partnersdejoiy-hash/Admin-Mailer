import { Switch, Route, Router as WouterRouter, Redirect, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/context/auth-context";
import { useTheme } from "@/hooks/use-theme";
import { useEffect } from "react";
import NotFound from "@/pages/not-found";
import { MailboxLayout } from "@/components/layout";
import MailboxPage from "@/pages/mailbox";
import ComposePage from "@/pages/compose";
import ThreadPage from "@/pages/thread";
import LoginPage from "@/pages/login";
import SettingsPage from "@/pages/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false },
  },
});

function ThemeInit({ children }: { children: React.ReactNode }) {
  const { prefs } = useTheme();
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.mode === "light") {
      root.classList.add("light");
      root.classList.remove("dark");
    } else {
      root.classList.remove("light");
      root.classList.add("dark");
    }
  }, [prefs.mode]);
  return <>{children}</>;
}

function ProtectedRouter() {
  const { isLoggedIn } = useAuth();
  const [location] = useLocation();

  if (!isLoggedIn && location !== "/login") {
    return <Redirect to="/login" />;
  }

  if (isLoggedIn && location === "/login") {
    return <Redirect to="/" />;
  }

  if (!isLoggedIn) {
    return (
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route component={() => <Redirect to="/login" />} />
      </Switch>
    );
  }

  return (
    <Switch>
      <Route path="/login" component={() => <Redirect to="/" />} />
      <Route path="/settings" component={() => (
        <MailboxLayout>
          <SettingsPage />
        </MailboxLayout>
      )} />
      <Route component={() => (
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
      )} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <ThemeInit>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <ProtectedRouter />
            </WouterRouter>
            <Toaster />
          </ThemeInit>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
