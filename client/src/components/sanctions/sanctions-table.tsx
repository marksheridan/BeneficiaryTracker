import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Sanction, Installment } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Eye, Pencil, Trash2, Loader2, BanknoteIcon, Calendar, MapPin, User, Download, FileText, CreditCard } from "lucide-react";
import { usePDF } from "react-to-pdf";
import { InstallmentStatusForm } from "./installment-status-form";
import { InstallmentsTable } from "./installments-table";


interface SanctionsTableProps {
  onEdit: (sanction: Sanction) => void;
}

export function SanctionsTable({ onEdit }: SanctionsTableProps) {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [sanctionToDelete, setSanctionToDelete] = useState<Sanction | null>(null);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedSanction, setSelectedSanction] = useState<Sanction | null>(null);
  const [selectedInstallment, setSelectedInstallment] = useState<Installment | null>(null);
  const [isInstallmentStatusFormOpen, setIsInstallmentStatusFormOpen] = useState(false);

  const [installmentsInfo, setInstallmentsInfo] = useState({ count: 0, totalAmount: 0 });
  const pdfRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["/api/sanctions", page, status, searchTerm],
    queryFn: async () => {
      const statusParam = status !== "all" ? `&status=${status}` : "";
      const searchParam = searchTerm ? `&search=${encodeURIComponent(searchTerm)}` : "";
      const res = await fetch(`/api/sanctions?page=${page}&limit=10${statusParam}${searchParam}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch sanctions");
      return res.json();
    },
  });

  const { data: beneficiariesData } = useQuery<{data: any[]}>({
    queryKey: ["/api/beneficiaries", 1, "", 1000],
    queryFn: async () => {
      const res = await fetch(`/api/beneficiaries?page=1&limit=1000`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch beneficiaries");
      return res.json();
    },
  });

  const { data: subComponents } = useQuery({
    queryKey: ["/api/scheme-sub-components"],
  });

  const { data: installmentsData } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/sanctions/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Sanction deleted",
        description: "The sanction has been deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions/recent"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDelete = (sanction: Sanction) => {
    setSanctionToDelete(sanction);
    setIsAlertOpen(true);
  };

  const confirmDelete = () => {
    if (sanctionToDelete) {
      deleteMutation.mutate(sanctionToDelete.id);
    }
    setIsAlertOpen(false);
  };

  const handleStatusChange = (value: string) => {
    setStatus(value);
    setPage(1); // Reset to first page on new filter
  };

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && (!data || newPage <= Math.ceil(data.total / 10))) {
      setPage(newPage);
    }
  };

  const getBeneficiaryName = (id: number) => {
    const beneficiary = beneficiariesData?.data?.find(b => b.id === id);
    return beneficiary ? `${beneficiary.firstName} ${beneficiary.lastName}` : "Unknown";
  };

  const getBeneficiaryHouseId = (id: number) => {
    const beneficiary = beneficiariesData?.data?.find(b => b.id === id);
    return beneficiary ? beneficiary.houseId : "";
  };

  const getSchemeSubComponentName = (id: number) => {
    if (!subComponents || !Array.isArray(subComponents)) return "Unknown";
    const subComponent = subComponents.find(s => s.id === id);
    return subComponent ? subComponent.name : "Unknown";
  };

  const getSanctionInstallments = (sanctionId: number) => {
    // This would ideally fetch from an API
    // For now, let's set a default of 0 installments
    return 0;
  };
  
  const fetchInstallmentsForSanction = async (sanctionId: number) => {
    try {
      const res = await fetch(`/api/sanctions/${sanctionId}/installments`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch installments");
      const data = await res.json();
      
      // Calculate some stats about the installments
      const count = data.length || 0;
      const totalAmount = data.reduce((sum: number, installment: Installment) => 
        sum + installment.amount, 0);
        
      setInstallmentsInfo({ 
        count, 
        totalAmount 
      });
      
      return data;
    } catch (error) {
      console.error("Error fetching installments:", error);
      return [];
    }
  };

  const handleViewDetails = (sanction: Sanction) => {
    setSelectedSanction(sanction);
    setIsDetailsOpen(true);
    
    // Fetch installments for this sanction
    queryClient.prefetchQuery({
      queryKey: [`/api/sanctions/${sanction.id}/installments`],
      queryFn: async () => fetchInstallmentsForSanction(sanction.id)
    });
  };
  

  
  const handleUpdateInstallment = (installment: Installment) => {
    setSelectedInstallment(installment);
    setIsInstallmentStatusFormOpen(true);
  };
  
  const closeInstallmentStatusForm = () => {
    setSelectedInstallment(null);
    setIsInstallmentStatusFormOpen(false);
  };
  
  // For PDF generation
  const { toPDF, targetRef } = usePDF({
    filename: 'sanction-report.pdf',
  });
  
  // Effect to refresh the installments data when the details dialog is open
  // This ensures that when the dialog is opened after editing a sanction,
  // the latest data is displayed
  useEffect(() => {
    if (isDetailsOpen && selectedSanction) {
      // Refetch the sanction details directly from the API to get the latest data
      fetchInstallmentsForSanction(selectedSanction.id);
      
      // Also get the updated sanction data
      const fetchSanctionData = async () => {
        try {
          const res = await fetch(`/api/sanctions/${selectedSanction.id}`, {
            credentials: "include",
            // Add cache-busting headers
            headers: {
              'Cache-Control': 'no-cache',
              'Pragma': 'no-cache'
            }
          });
          if (res.ok) {
            const sanctionData = await res.json();
            // Update the selected sanction state with fresh data
            setSelectedSanction(sanctionData);
            
            // Also invalidate the related queries to ensure consistent data
            queryClient.invalidateQueries({ queryKey: [`/api/sanctions/${selectedSanction.id}/installments`] });
          }
        } catch (error) {
          console.error("Error fetching updated sanction data:", error);
        }
      };
      
      // Execute the fetch
      fetchSanctionData();
      
      // Set up an interval to refresh data while the dialog is open
      const intervalId = setInterval(() => {
        fetchSanctionData();
        fetchInstallmentsForSanction(selectedSanction.id);
      }, 1000); // Refresh every second while dialog is open
      
      // Clean up interval when dialog closes or component unmounts
      return () => clearInterval(intervalId);
    }
  }, [isDetailsOpen, selectedSanction?.id]);

  return (
    <div>
      <div className="p-4 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search beneficiary name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && setPage(1)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <div className="absolute left-3 top-2.5 text-gray-400">
              <Search className="h-4 w-4" />
            </div>
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          
          <Select defaultValue={status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="ongoing">Ongoing</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Beneficiary</TableHead>
                  <TableHead>Scheme</TableHead>
                  <TableHead>Units</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Installments</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.data.map((sanction: Sanction) => (
                  <TableRow key={sanction.id} className="hover:bg-gray-50">
                    <TableCell>
                      <div className="text-sm font-medium text-gray-900">
                        {getBeneficiaryName(sanction.beneficiaryId)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {getBeneficiaryHouseId(sanction.beneficiaryId)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-gray-900">
                        {getSchemeSubComponentName(sanction.schemeSubComponentId)}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">{sanction.units}</TableCell>
                    <TableCell className="text-sm font-medium text-gray-900">
                      ₹{sanction.amount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1">
                        {/* This would be dynamically calculated based on actual installments */}
                        <span className="inline-flex items-center justify-center w-6 h-6 bg-green-100 text-green-800 text-xs rounded-full">1</span>
                        <span className={`inline-flex items-center justify-center w-6 h-6 text-xs rounded-full ${
                          sanction.status === "completed" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"
                        }`}>2</span>
                        <span className={`inline-flex items-center justify-center w-6 h-6 text-xs rounded-full ${
                          sanction.status === "completed" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                        }`}>3</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={sanction.status === "completed" ? "secondary" : "outline"} className={sanction.status === "completed" ? "bg-green-100 text-green-800 hover:bg-green-200" : ""}>
                        {sanction.status === "completed" ? "Completed" : "Ongoing"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          title="View Details" 
                          onClick={() => handleViewDetails(sanction)}
                        >
                          <Eye className="h-4 w-4 text-primary" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit"
                          onClick={() => onEdit(sanction)}
                        >
                          <Pencil className="h-4 w-4 text-gray-600" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete"
                          onClick={() => handleDelete(sanction)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {data?.data.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      No sanctions found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {data && data.total > 0 && (
            <div className="py-4 border-t border-gray-200">
              <div className="flex items-center justify-between px-4">
                <div className="text-sm text-gray-700">
                  Showing{" "}
                  <span className="font-medium">
                    {(page - 1) * 10 + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium">
                    {Math.min(page * 10, data.total)}
                  </span>{" "}
                  of <span className="font-medium">{data.total}</span> results
                </div>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious 
                        onClick={() => handlePageChange(page - 1)}
                        className={page === 1 ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                    {page > 2 && (
                      <PaginationItem>
                        <PaginationLink onClick={() => handlePageChange(1)}>
                          1
                        </PaginationLink>
                      </PaginationItem>
                    )}
                    {page > 3 && (
                      <PaginationItem>
                        <PaginationLink className="cursor-default">...</PaginationLink>
                      </PaginationItem>
                    )}
                    {page > 1 && (
                      <PaginationItem>
                        <PaginationLink onClick={() => handlePageChange(page - 1)}>
                          {page - 1}
                        </PaginationLink>
                      </PaginationItem>
                    )}
                    <PaginationItem>
                      <PaginationLink isActive>{page}</PaginationLink>
                    </PaginationItem>
                    {page < Math.ceil(data.total / 10) && (
                      <PaginationItem>
                        <PaginationLink onClick={() => handlePageChange(page + 1)}>
                          {page + 1}
                        </PaginationLink>
                      </PaginationItem>
                    )}
                    {page < Math.ceil(data.total / 10) - 2 && (
                      <PaginationItem>
                        <PaginationLink className="cursor-default">...</PaginationLink>
                      </PaginationItem>
                    )}
                    {page < Math.ceil(data.total / 10) - 1 && (
                      <PaginationItem>
                        <PaginationLink onClick={() => handlePageChange(Math.ceil(data.total / 10))}>
                          {Math.ceil(data.total / 10)}
                        </PaginationLink>
                      </PaginationItem>
                    )}
                    <PaginationItem>
                      <PaginationNext 
                        onClick={() => handlePageChange(page + 1)} 
                        className={page >= Math.ceil(data.total / 10) ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            </div>
          )}
        </>
      )}

      <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this sanction and all its installments.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-500 hover:bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Sanction Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center">
              <FileText className="mr-2 h-5 w-5" /> 
              Sanction Report
            </DialogTitle>
            <DialogDescription>
              Detailed information about this sanction and its installments
            </DialogDescription>
          </DialogHeader>
          
          {selectedSanction && (
            <div ref={targetRef}>
              <div className="space-y-6 p-4 bg-white">
                <div className="border-b pb-4">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">SPVS Scheme Management System</h2>
                  <p className="text-gray-500">Sanction Report | Generated on {new Date().toLocaleDateString()}</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardContent className="pt-6">
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <User className="mr-2 h-4 w-4" /> Beneficiary Information
                      </h3>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-medium text-gray-500">Name</p>
                          <p className="text-base">{getBeneficiaryName(selectedSanction.beneficiaryId)}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">House ID</p>
                          <p className="text-base">{getBeneficiaryHouseId(selectedSanction.beneficiaryId)}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Bank Account</p>
                          <p className="text-base">{
                            beneficiariesData?.data?.find(b => b.id === selectedSanction.beneficiaryId)?.bankAccount || "N/A"
                          }</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="pt-6">
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <MapPin className="mr-2 h-4 w-4" /> Scheme Details
                      </h3>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-medium text-gray-500">Scheme Component</p>
                          <p className="text-base">{getSchemeSubComponentName(selectedSanction.schemeSubComponentId)}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Units</p>
                          <p className="text-base">{selectedSanction.units}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Total Amount</p>
                          <p className="text-base font-semibold">₹{selectedSanction.amount.toLocaleString()}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                
                <Card>
                  <CardContent className="pt-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                      <CreditCard className="mr-2 h-4 w-4" /> Installment Details
                    </h3>
                    
                    <div className="overflow-x-auto">
                      <InstallmentsTable 
                        sanctionId={selectedSanction.id} 
                        onUpdateInstallment={handleUpdateInstallment}
                        sanctionStatus={selectedSanction.status}
                      />
                    </div>
                  </CardContent>
                </Card>
                
                <div className="flex justify-between items-center border-t pt-4">
                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <Badge variant={selectedSanction.status === "completed" ? "secondary" : "outline"} 
                           className={selectedSanction.status === "completed" ? "bg-green-100 text-green-800" : ""}>
                      {selectedSanction.status === "completed" ? "Completed" : "Ongoing"}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Sanction ID</p>
                    <p className="text-base font-mono">{selectedSanction.id}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter className="flex justify-end items-center">
            <Button
              onClick={() => toPDF()}
              className="bg-primary text-white flex items-center"
            >
              <Download className="mr-2 h-4 w-4" /> Download as PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Installment Status Form */}
      {selectedInstallment && (
        <InstallmentStatusForm
          isOpen={isInstallmentStatusFormOpen}
          onClose={closeInstallmentStatusForm}
          installment={selectedInstallment}
        />
      )}
      

    </div>
  );
}
