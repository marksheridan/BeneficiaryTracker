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
import { Sanction } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Eye, Pencil, Trash2, Loader2, BanknoteIcon } from "lucide-react";

interface SanctionsTableProps {
  onEdit: (sanction: Sanction) => void;
  onAddInstallment: (sanction: Sanction) => void;
}

export function SanctionsTable({ onEdit, onAddInstallment }: SanctionsTableProps) {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [sanctionToDelete, setSanctionToDelete] = useState<Sanction | null>(null);
  const [isAlertOpen, setIsAlertOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["/api/sanctions", page, status],
    queryFn: async () => {
      const statusParam = status !== "all" ? `&status=${status}` : "";
      const res = await fetch(`/api/sanctions?page=${page}&limit=10${statusParam}`, {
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
    const subComponent = subComponents?.find(s => s.id === id);
    return subComponent ? subComponent.name : "Unknown";
  };

  const getSanctionInstallments = (sanctionId: number) => {
    // This would ideally fetch from an API
    // For now, let's set a default of 0 installments
    return 0;
  };

  return (
    <div>
      <div className="p-4 border-b border-gray-200">
        <div className="flex justify-end">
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
                      <Badge variant={sanction.status === "completed" ? "success" : "outline"}>
                        {sanction.status === "completed" ? "Completed" : "Ongoing"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button variant="ghost" size="icon" title="View Details">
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
                          title="Add Installment"
                          onClick={() => onAddInstallment(sanction)}
                          disabled={sanction.status === "completed"}
                          className={sanction.status === "completed" ? "opacity-50 cursor-not-allowed" : ""}
                        >
                          <BanknoteIcon className="h-4 w-4 text-green-600" />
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
    </div>
  );
}
