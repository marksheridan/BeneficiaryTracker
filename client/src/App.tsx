import { Switch, Route } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import DashboardPage from "@/pages/dashboard-page";
import AuthPage from "@/pages/auth-page";
import BeneficiariesPage from "@/pages/beneficiaries-page";
import SchemesPage from "@/pages/schemes-page";
import SanctionsPage from "@/pages/sanctions-page";
import ReportsPage from "@/pages/reports-page";
import UsersPage from "@/pages/users-page";
import { ProtectedRoute } from "@/lib/protected-route";

function Router() {
  return (
    <Switch>
      <ProtectedRoute path="/" component={DashboardPage} />
      <ProtectedRoute path="/beneficiaries" component={BeneficiariesPage} />
      <ProtectedRoute path="/schemes" component={SchemesPage} />
      <ProtectedRoute path="/sanctions" component={SanctionsPage} />
      <ProtectedRoute path="/reports" component={ReportsPage} />
      <ProtectedRoute path="/users" component={UsersPage} />
      <Route path="/auth" component={AuthPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <>
      <Router />
      <Toaster />
    </>
  );
}

export default App;
