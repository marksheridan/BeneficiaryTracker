import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Beneficiary } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Eye, Pencil, Trash2, Loader2, Search, User, MapPin, Calendar, CreditCard, ClipboardList } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface BeneficiariesTableProps {
  onEdit: (beneficiary: Beneficiary) => void;
}

export function BeneficiariesTable({ onEdit }: BeneficiariesTableProps) {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [beneficiaryToDelete, setBeneficiaryToDelete] = useState<Beneficiary | null>(null);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState<Beneficiary | null>(null);
  
  // Fetch sanctions for the selected beneficiary when details dialog is open
  const { data: sanctions } = useQuery({
    queryKey: ["/api/sanctions/beneficiary", selectedBeneficiary?.id],
    queryFn: async () => {
      if (!selectedBeneficiary?.id) return [];
      const res = await fetch(`/api/sanctions/beneficiary/${selectedBeneficiary.id}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch sanctions");
      return res.json();
    },
    enabled: !!selectedBeneficiary && isDetailsOpen,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["/api/beneficiaries", page, searchTerm],
    queryFn: async () => {
      const searchParam = searchTerm ? `&search=${encodeURIComponent(searchTerm)}` : "";
      const res = await fetch(`/api/beneficiaries?page=${page}&limit=10${searchParam}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch beneficiaries");
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/beneficiaries/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Beneficiary deleted",
        description: "The beneficiary has been deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/beneficiaries"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDelete = (beneficiary: Beneficiary) => {
    setBeneficiaryToDelete(beneficiary);
    setIsAlertOpen(true);
  };

  const confirmDelete = () => {
    if (beneficiaryToDelete) {
      deleteMutation.mutate(beneficiaryToDelete.id);
    }
    setIsAlertOpen(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1); // Reset to first page on new search
  };

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && (!data || newPage <= Math.ceil(data.total / 10))) {
      setPage(newPage);
    }
  };
  
  const handleViewDetails = (beneficiary: Beneficiary) => {
    setSelectedBeneficiary(beneficiary);
    setIsDetailsOpen(true);
  };

  return (
    <div>
      <div className="p-4 border-b border-gray-200">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search beneficiaries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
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
                  <TableHead>Name</TableHead>
                  <TableHead>House ID</TableHead>
                  <TableHead>Bank Account</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.data.map((beneficiary: Beneficiary) => (
                  <TableRow key={beneficiary.id} className="hover:bg-gray-50">
                    <TableCell>
                      <div className="flex items-center">
                        <div className="h-10 w-10 flex-shrink-0">
                          <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center text-primary font-semibold">
                            {beneficiary.firstName[0].toUpperCase()}
                            {beneficiary.lastName[0].toUpperCase()}
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {beneficiary.firstName} {beneficiary.lastName}
                          </div>
                          <div className="text-sm text-gray-500">
                            {beneficiary.dob
                              ? `${Math.floor(
                                  (new Date().getTime() -
                                    new Date(beneficiary.dob).getTime()) /
                                    (365.25 * 24 * 60 * 60 * 1000)
                                )} years`
                              : ""}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">{beneficiary.houseId}</TableCell>
                    <TableCell className="text-sm text-gray-500">{beneficiary.bankAccount}</TableCell>
                    <TableCell>
                      {beneficiary.district && (
                        <div className="text-sm text-gray-900">{beneficiary.district}</div>
                      )}
                      {beneficiary.pincode && (
                        <div className="text-sm text-gray-500">{beneficiary.pincode}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {new Date(beneficiary.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          title="View Details" 
                          onClick={() => handleViewDetails(beneficiary)}
                        >
                          <Eye className="h-4 w-4 text-primary" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit"
                          onClick={() => onEdit(beneficiary)}
                        >
                          <Pencil className="h-4 w-4 text-gray-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete"
                          onClick={() => handleDelete(beneficiary)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {data?.data.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      No beneficiaries found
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
              This will permanently delete the beneficiary{" "}
              <span className="font-semibold">
                {beneficiaryToDelete
                  ? `${beneficiaryToDelete.firstName} ${beneficiaryToDelete.lastName}`
                  : ""}
              </span>
              . This action cannot be undone.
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

      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center">
              <User className="mr-2 h-5 w-5" /> 
              Beneficiary Details
            </DialogTitle>
          </DialogHeader>
          
          {selectedBeneficiary && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="flex items-center mb-4">
                    <div className="h-14 w-14 rounded-full bg-primary-100 flex items-center justify-center text-primary font-semibold text-lg">
                      {selectedBeneficiary.firstName[0].toUpperCase()}
                      {selectedBeneficiary.lastName[0].toUpperCase()}
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-medium">
                        {selectedBeneficiary.firstName} {selectedBeneficiary.lastName}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {selectedBeneficiary.dob
                          ? `${Math.floor(
                              (new Date().getTime() -
                                new Date(selectedBeneficiary.dob).getTime()) /
                                (365.25 * 24 * 60 * 60 * 1000)
                            )} years old`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-start">
                      <CreditCard className="h-4 w-4 mt-1 mr-2 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium">House ID</p>
                        <p className="text-sm text-gray-600">{selectedBeneficiary.houseId}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start">
                      <CreditCard className="h-4 w-4 mt-1 mr-2 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium">Bank Account</p>
                        <p className="text-sm text-gray-600">{selectedBeneficiary.bankAccount}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start">
                      <Calendar className="h-4 w-4 mt-1 mr-2 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium">Date of Birth</p>
                        <p className="text-sm text-gray-600">
                          {selectedBeneficiary.dob ? new Date(selectedBeneficiary.dob).toLocaleDateString() : '-'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start">
                      <MapPin className="h-4 w-4 mt-1 mr-2 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium">Location</p>
                        <p className="text-sm text-gray-600">
                          {selectedBeneficiary.district}
                          {selectedBeneficiary.pincode && `, PIN: ${selectedBeneficiary.pincode}`}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start">
                      <Calendar className="h-4 w-4 mt-1 mr-2 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium">Registered On</p>
                        <p className="text-sm text-gray-600">
                          {new Date(selectedBeneficiary.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-md font-medium mb-3 flex items-center">
                    <ClipboardList className="mr-2 h-4 w-4" /> Scheme Sanctions
                  </h3>
                  
                  {sanctions && sanctions.length > 0 ? (
                    <div className="space-y-3">
                      {sanctions.map((sanction: any) => (
                        <div key={sanction.id} className="border rounded-md p-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium text-sm">{sanction.schemeSubComponent?.name}</p>
                              <p className="text-xs text-gray-500">{sanction.schemeSubComponent?.component?.name}</p>
                            </div>
                            <div>
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                sanction.status === "completed" 
                                  ? "bg-green-100 text-green-800" 
                                  : "bg-yellow-100 text-yellow-800"
                              }`}>
                                {sanction.status === "completed" ? "Completed" : "Ongoing"}
                              </span>
                            </div>
                          </div>
                          
                          <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <p className="text-gray-500">Amount</p>
                              <p className="font-medium">₹{sanction.amount?.toLocaleString()}</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Location</p>
                              <p className="font-medium truncate">{sanction.location}</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Date</p>
                              <p className="font-medium">{new Date(sanction.createdAt).toLocaleDateString()}</p>
                            </div>
                          </div>
                          
                          {sanction.installments && sanction.installments.length > 0 && (
                            <div className="mt-3">
                              <p className="text-xs font-medium mb-1">Installments</p>
                              <div className="space-y-1">
                                {sanction.installments.map((installment: any) => (
                                  <div key={installment.id} className="flex justify-between text-xs p-1 bg-gray-50 rounded">
                                    <span>#{installment.installmentNumber}</span>
                                    <span className="font-medium">₹{installment.amount?.toLocaleString()}</span>
                                    <span>{new Date(installment.releaseDate).toLocaleDateString()}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-gray-500 border rounded-md">
                      No sanctions found for this beneficiary
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button 
              variant="outline"
              onClick={() => {
                setIsDetailsOpen(false);
              }}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
