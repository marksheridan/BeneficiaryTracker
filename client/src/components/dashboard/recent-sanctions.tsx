import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

interface RecentSanctionsProps {}

export function RecentSanctions({}: RecentSanctionsProps) {
  const { data: sanctions, isLoading } = useQuery({
    queryKey: ["/api/sanctions/recent"],
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="border-b border-gray-200">
          <CardTitle>Recent Sanctions</CardTitle>
          <CardDescription>Latest schemes sanctioned to beneficiaries.</CardDescription>
        </CardHeader>
        <CardContent className="p-2 sm:p-4 overflow-x-auto">
          <div className="min-w-full">
            <div className="bg-gray-50 py-3">
              <div className="grid grid-cols-5 gap-3 px-3">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
            <div className="divide-y divide-gray-200">
              {[...Array(5)].map((_, index) => (
                <div key={index} className="py-4 px-3">
                  <div className="grid grid-cols-5 gap-3">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
        <CardFooter className="bg-gray-50 px-4 py-2 border-t border-gray-200">
          <Skeleton className="h-5 w-32" />
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="border-b border-gray-200">
        <CardTitle>Recent Sanctions</CardTitle>
        <CardDescription>Latest schemes sanctioned to beneficiaries.</CardDescription>
      </CardHeader>
      <CardContent className="p-2 sm:p-4 overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Beneficiary</th>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Scheme</th>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sanctions?.map((sanction) => (
              <tr key={sanction.id} className="hover:bg-gray-50">
                <td className="px-3 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {sanction.beneficiary.firstName} {sanction.beneficiary.lastName}
                </td>
                <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-500">
                  {sanction.schemeSubComponent.name}
                </td>
                <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-500">
                  ₹{sanction.amount.toLocaleString()}
                </td>
                <td className="px-3 py-4 whitespace-nowrap">
                  <Badge variant={sanction.status === "completed" ? "success" : "outline"}>
                    {sanction.status === "completed" ? "Completed" : "Ongoing"}
                  </Badge>
                </td>
                <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-500">
                  {format(new Date(sanction.createdAt), 'dd MMM yyyy')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
      <CardFooter className="bg-gray-50 px-4 py-2 border-t border-gray-200">
        <div className="text-sm">
          <Link href="/sanctions" className="font-medium text-primary hover:text-primary-600">
            View all sanctions
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}
