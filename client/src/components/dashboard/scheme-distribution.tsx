import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface SchemeDistributionProps {}

export function SchemeDistribution({}: SchemeDistributionProps) {
  const { data: distribution, isLoading } = useQuery({
    queryKey: ["/api/dashboard/scheme-distribution"],
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="border-b border-gray-200">
          <CardTitle>Scheme Distribution</CardTitle>
          <CardDescription>Allocation by component category.</CardDescription>
        </CardHeader>
        <CardContent className="p-4">
          <div className="space-y-4">
            {[...Array(4)].map((_, index) => (
              <div key={index}>
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-12" />
                </div>
                <Skeleton className="h-2.5 w-full mt-2" />
              </div>
            ))}
          </div>
          
          <div className="mt-6 pt-4 border-t border-gray-200">
            <Skeleton className="h-5 w-32 mb-3" />
            <div className="mt-3 relative">
              <div className="flex items-center justify-between">
                <div>
                  <Skeleton className="h-8 w-16 inline-block" />
                  <Skeleton className="h-5 w-36 ml-2 inline-block" />
                </div>
                <Skeleton className="h-12 w-12 rounded-full" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const colors = [
    "bg-primary",
    "bg-secondary",
    "bg-accent",
    "bg-yellow-500",
  ];

  const completionRate = 68; // This could be calculated from the API or hardcoded for now

  return (
    <Card>
      <CardHeader className="border-b border-gray-200">
        <CardTitle>Scheme Distribution</CardTitle>
        <CardDescription>Allocation by component category.</CardDescription>
      </CardHeader>
      <CardContent className="p-4">
        <div className="space-y-4">
          {distribution?.map((item, index) => (
            <div key={item.id}>
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-gray-900">{item.name}</div>
                <div className="text-sm font-medium text-gray-500">{item.percentage}%</div>
              </div>
              <div className="mt-2 w-full bg-gray-200 rounded-full h-2.5">
                <div 
                  className={`${colors[index % colors.length]} h-2.5 rounded-full`} 
                  style={{ width: `${item.percentage}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 pt-4 border-t border-gray-200">
          <h4 className="text-sm font-medium text-gray-900">Completion Rate</h4>
          <div className="mt-3 relative">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-3xl font-semibold text-gray-900">{completionRate}%</span>
                <span className="text-sm font-medium text-gray-500 ml-2">Schemes completed</span>
              </div>
              <div className="w-12 h-12 flex items-center justify-center rounded-full bg-green-100 text-green-800">
                <CheckCircle className="h-6 w-6" />
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
