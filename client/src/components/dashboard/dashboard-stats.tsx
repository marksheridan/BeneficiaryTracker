import { Card } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowUp } from "lucide-react";
import { Users, GitBranch, File, CheckCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface DashboardStatsProps {}

export function DashboardStats({}: DashboardStatsProps) {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="w-full">
            <div className="px-4 py-5 sm:p-6">
              <Skeleton className="h-10 w-10 rounded-md mb-4" />
              <Skeleton className="h-6 w-24 mb-2" />
              <Skeleton className="h-8 w-16" />
            </div>
            <div className="bg-gray-50 px-4 py-2 sm:px-6">
              <Skeleton className="h-5 w-20" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  const items = [
    {
      title: "Total Beneficiaries",
      value: stats?.totalBeneficiaries || 0,
      change: "+12%",
      icon: <Users className="text-white" />,
      link: "/beneficiaries",
      color: "bg-primary",
    },
    {
      title: "Active Schemes",
      value: stats?.activeSchemes || 0,
      change: "+3%",
      icon: <GitBranch className="text-white" />,
      link: "/schemes",
      color: "bg-secondary",
    },
    {
      title: "Pending Sanctions",
      value: stats?.pendingSanctions || 0,
      change: "+5%",
      icon: <File className="text-white" />,
      link: "/sanctions",
      color: "bg-accent",
    },
    {
      title: "Completed Schemes",
      value: stats?.completedSchemes || 0,
      change: "+8%",
      icon: <CheckCircle className="text-white" />,
      link: "/reports",
      color: "bg-green-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item, index) => (
        <Card key={index} className="overflow-hidden">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex items-center">
              <div className={`flex-shrink-0 ${item.color} rounded-md p-3`}>
                {item.icon}
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    {item.title}
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      {item.value.toLocaleString()}
                    </div>
                    <div className="ml-2 flex items-baseline text-sm font-semibold text-green-600">
                      <ArrowUp className="h-3 w-3" />
                      <span className="sr-only">Increased by</span>
                      {item.change}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
          <div className="bg-gray-50 px-4 py-2 sm:px-6">
            <div className="text-sm">
              <Link
                href={item.link}
                className="font-medium text-primary hover:text-primary-600"
              >
                View all
              </Link>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
