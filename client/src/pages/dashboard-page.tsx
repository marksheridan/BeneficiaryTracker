import { AppLayout } from "@/components/layout/app-layout";
import { DashboardStats } from "@/components/dashboard/dashboard-stats";
import { RecentSanctions } from "@/components/dashboard/recent-sanctions";
import { SchemeDistribution } from "@/components/dashboard/scheme-distribution";

export default function DashboardPage() {
  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Dashboard Stats */}
        <DashboardStats />

        {/* Recent Activity & Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <RecentSanctions />
          </div>
          <div>
            <SchemeDistribution />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
