import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ClipboardList, Home, MapPin, Phone, UserCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Beneficiary } from "@shared/schema";

export default function BeneficiaryDetailsPage() {
  const [_, params] = useLocation();
  const [, setLocation] = useLocation();
  
  // Extract beneficiary ID from URL
  const id = params?.split("/").pop();
  
  // Fetch beneficiary details
  const { data: beneficiary, isLoading, error } = useQuery<Beneficiary>({
    queryKey: [`/api/beneficiaries/${id}`],
    enabled: !!id,
  });

  // Fetch sanctions for this beneficiary
  const { data: sanctions } = useQuery({
    queryKey: [`/api/sanctions/beneficiary/${id}`],
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="mb-6">
          <Skeleton className="h-10 w-40" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-7 w-40 mb-2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
          <Card className="md:col-span-2">
            <CardHeader>
              <Skeleton className="h-7 w-40 mb-2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !beneficiary) {
    return (
      <div className="container py-8">
        <div className="mb-6">
          <Button variant="outline" onClick={() => setLocation("/beneficiaries")}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Beneficiaries
          </Button>
        </div>
        <Card className="p-6 text-center">
          <CardTitle className="text-red-500 mb-2">Error Loading Beneficiary</CardTitle>
          <p className="mb-4">There was a problem loading the beneficiary details.</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <div className="flex justify-between items-center mb-6">
        <Button variant="outline" onClick={() => setLocation("/beneficiaries")}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Beneficiaries
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <ClipboardList className="mr-2 h-4 w-4" /> Print Report
        </Button>
      </div>

      <div className="print:mt-4 print:text-center">
        <h1 className="text-3xl font-bold mb-1">Beneficiary Report</h1>
        <p className="text-gray-500 print:mb-6">SPVS Scheme Management System</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <UserCircle className="mr-2 h-5 w-5" /> Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <h3 className="text-lg font-medium">
                  {beneficiary.firstName} {beneficiary.lastName}
                </h3>
                <p className="text-sm text-gray-500">House ID: {beneficiary.houseId}</p>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-2">
                <div className="text-sm">
                  <span className="font-medium">Bank Account:</span>
                  <div className="text-gray-600">{beneficiary.bankAccount}</div>
                </div>
                <div className="text-sm">
                  <span className="font-medium">Date of Birth:</span>
                  <div className="text-gray-600">{new Date(beneficiary.dob).toLocaleDateString()}</div>
                </div>
              </div>

              <div className="text-sm">
                <span className="font-medium flex items-center">
                  <MapPin className="h-3.5 w-3.5 mr-1" /> Address:
                </span>
                <div className="text-gray-600 mt-1 pl-5">
                  <div>{beneficiary.district}</div>
                  <div>PIN: {beneficiary.pincode}</div>
                </div>
              </div>

              <div className="text-sm">
                <span className="font-medium">Registered On:</span>
                <div className="text-gray-600">
                  {new Date(beneficiary.createdAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Home className="mr-2 h-5 w-5" /> Scheme Sanctions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sanctions && sanctions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="py-2 px-3 text-sm font-medium">Scheme</th>
                      <th className="py-2 px-3 text-sm font-medium">Amount</th>
                      <th className="py-2 px-3 text-sm font-medium">Status</th>
                      <th className="py-2 px-3 text-sm font-medium">Location</th>
                      <th className="py-2 px-3 text-sm font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sanctions.map((sanction: any) => (
                      <tr key={sanction.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-3 text-sm">
                          <div className="font-medium">{sanction.schemeSubComponent?.name}</div>
                          <div className="text-xs text-gray-500">{sanction.schemeSubComponent?.component?.name}</div>
                        </td>
                        <td className="py-3 px-3 text-sm">₹{sanction.amount?.toLocaleString()}</td>
                        <td className="py-3 px-3 text-sm">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            sanction.status === "completed" 
                              ? "bg-green-100 text-green-800" 
                              : "bg-yellow-100 text-yellow-800"
                          }`}>
                            {sanction.status === "completed" ? "Completed" : "Ongoing"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-sm">{sanction.location}</td>
                        <td className="py-3 px-3 text-sm">{new Date(sanction.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No sanctions found for this beneficiary
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 print:hidden">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <ClipboardList className="mr-2 h-5 w-5" /> Installment History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sanctions && sanctions.some((s: any) => s.installments?.length > 0) ? (
              <div className="space-y-6">
                {sanctions.map((sanction: any) => (
                  sanction.installments?.length > 0 && (
                    <div key={sanction.id} className="border rounded-lg p-4">
                      <h3 className="font-medium mb-3">{sanction.schemeSubComponent?.name} Installments</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                          <thead>
                            <tr className="border-b text-left">
                              <th className="py-2 px-3 text-sm font-medium">No.</th>
                              <th className="py-2 px-3 text-sm font-medium">Amount</th>
                              <th className="py-2 px-3 text-sm font-medium">Release Date</th>
                              <th className="py-2 px-3 text-sm font-medium">Released By</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sanction.installments.map((installment: any) => (
                              <tr key={installment.id} className="border-b hover:bg-gray-50">
                                <td className="py-3 px-3 text-sm">{installment.installmentNumber}</td>
                                <td className="py-3 px-3 text-sm">₹{installment.amount?.toLocaleString()}</td>
                                <td className="py-3 px-3 text-sm">{new Date(installment.releaseDate).toLocaleDateString()}</td>
                                <td className="py-3 px-3 text-sm">{installment.releasedBy?.fullName}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No installments found for this beneficiary
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="print:mt-8 print:pt-8 print:border-t print:text-center print:text-sm print:text-gray-500 print:block hidden">
        Report generated on {new Date().toLocaleString()} by SPVS Scheme Management System
      </div>
    </div>
  );
}