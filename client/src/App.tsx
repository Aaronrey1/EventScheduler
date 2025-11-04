import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import BookingPage from "@/pages/BookingPage";
import TrainerDashboard from "@/pages/TrainerDashboard";
import TrainersPage from "@/pages/TrainersPage";
import TrainerLogin from "@/pages/TrainerLogin";
import SettingsPage from "@/pages/SettingsPage";

function Router() {
  return (
    <Switch>
      <Route path="/" component={BookingPage} />
      <Route path="/book" component={BookingPage} />
      <Route path="/login" component={TrainerLogin} />
      <Route path="/dashboard" component={TrainerDashboard} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/trainers" component={TrainersPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
