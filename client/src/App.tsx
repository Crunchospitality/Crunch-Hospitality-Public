import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Accounts from "@/pages/Accounts";
import Upload from "@/pages/Upload";
import Summary from "@/pages/Summary";
import MeetingNotes from "@/pages/MeetingNotes";
import ActionReport from "@/pages/ActionReport";
import Documents from "@/pages/Documents";
import Brands from "@/pages/Brands";
import BrandLibrary from "@/pages/BrandLibrary";
import News from "@/pages/News";
import Login from "@/pages/Login";
import SetPassword from "@/pages/SetPassword";
import ForgotPassword from "@/pages/ForgotPassword";
import AdminTools from "@/pages/AdminTools";
import Profile from "@/pages/Profile";
import AccountDetail from "@/pages/AccountDetail";
import IncentiveDetails from "@/pages/IncentiveDetails";
import ReportDashboard from "@/pages/ReportDashboard";
import ReportView from "@/pages/ReportView";
import BottomNav from "@/components/BottomNav";

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }
  
  if (!user) {
    return <Redirect to="/login" />;
  }
  
  return <Component {...rest} />;
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  
  return (
    <div className="h-dvh flex flex-col overflow-hidden">
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
      {user && <BottomNav />}
    </div>
  );
}

function Router() {
  const { user } = useAuth();
  
  // Routes that don't need the bottom nav layout
  const isAuthRoute = typeof window !== 'undefined' && 
    (window.location.pathname === '/login' || 
     window.location.pathname === '/set-password' || 
     window.location.pathname === '/forgot-password');
  
  const routes = (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/set-password" component={SetPassword} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/">
        {() => <ProtectedRoute component={Home} />}
      </Route>
      <Route path="/accounts">
        {() => <ProtectedRoute component={Accounts} />}
      </Route>
      <Route path="/account/:id">
        {(params) => <ProtectedRoute component={AccountDetail} accountId={params.id} />}
      </Route>
      <Route path="/account/:id/report/:reportType">
        {(params) => <ProtectedRoute component={AccountDetail} accountId={params.id} />}
      </Route>
      <Route path="/upload">
        {() => <ProtectedRoute component={Upload} />}
      </Route>
      <Route path="/summary">
        {() => <ProtectedRoute component={Summary} />}
      </Route>
      <Route path="/visit/:id/reports">
        {(params) => <ProtectedRoute component={ReportDashboard} visitId={params.id} />}
      </Route>
      <Route path="/visit/:id/report/:reportType">
        {(params) => <ProtectedRoute component={ReportView} visitId={params.id} reportType={params.reportType} />}
      </Route>
      <Route path="/visit/:id/:tab">
        {(params) => <ProtectedRoute component={Summary} visitId={params.id} initialTab={params.tab} />}
      </Route>
      <Route path="/visit/:id">
        {(params) => <ProtectedRoute component={Summary} visitId={params.id} />}
      </Route>
      <Route path="/meeting/:id">
        {(params) => <ProtectedRoute component={MeetingNotes} visitId={params.id} />}
      </Route>
      <Route path="/action-report/:id">
        {(params) => <ProtectedRoute component={ActionReport} visitId={params.id} />}
      </Route>
      <Route path="/documents">
        {() => <ProtectedRoute component={Documents} />}
      </Route>
      <Route path="/brands">
        {() => <ProtectedRoute component={Brands} />}
      </Route>
      <Route path="/incentive/:id">
        {(params) => <ProtectedRoute component={IncentiveDetails} incentiveId={params.id} />}
      </Route>
      <Route path="/brand-library">
        {() => <ProtectedRoute component={BrandLibrary} />}
      </Route>
      <Route path="/news">
        {() => <ProtectedRoute component={News} />}
      </Route>
      <Route path="/admin">
        {() => <ProtectedRoute component={AdminTools} />}
      </Route>
      <Route path="/profile">
        {() => <ProtectedRoute component={Profile} />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
  
  // Auth routes don't need the app layout
  if (!user) {
    return routes;
  }
  
  return <AppLayout>{routes}</AppLayout>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Router />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
