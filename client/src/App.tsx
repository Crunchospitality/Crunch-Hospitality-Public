import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LocationProvider, useLocation } from "@/lib/locationContext";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Upload from "@/pages/Upload";
import Summary from "@/pages/Summary";
import Documents from "@/pages/Documents";
import LocationSelection from "@/pages/LocationSelection";
import BottomNav from "@/components/BottomNav";

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { location } = useLocation();
  
  if (!location) {
    return <Redirect to="/select-location" />;
  }
  
  return <Component {...rest} />;
}

function Router() {
  const { location } = useLocation();
  
  return (
    <>
      <Switch>
        <Route path="/select-location" component={LocationSelection} />
        <Route path="/">
          {() => <ProtectedRoute component={Home} />}
        </Route>
        <Route path="/upload">
          {() => <ProtectedRoute component={Upload} />}
        </Route>
        <Route path="/summary">
          {() => <ProtectedRoute component={Summary} />}
        </Route>
        <Route path="/documents">
          {() => <ProtectedRoute component={Documents} />}
        </Route>
        <Route component={NotFound} />
      </Switch>
      {location && <BottomNav />}
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LocationProvider>
          <Toaster />
          <Router />
        </LocationProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
