import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Installment } from "@shared/schema";
import { Loader2 } from "lucide-react";

// Form schema
const installmentStatusSchema = z.object({
  status: z.enum(["pending", "paid"], {
    required_error: "Status is required",
  }),
});

type InstallmentStatusFormValues = z.infer<typeof installmentStatusSchema>;

interface InstallmentStatusFormProps {
  isOpen: boolean;
  onClose: () => void;
  installment: Installment;
}

export function InstallmentStatusForm({
  isOpen,
  onClose,
  installment,
}: InstallmentStatusFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Setup form with default values
  const form = useForm<InstallmentStatusFormValues>({
    resolver: zodResolver(installmentStatusSchema),
    defaultValues: {
      status: installment.status as "pending" | "paid",
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: InstallmentStatusFormValues) => {
      const res = await apiRequest("PATCH", `/api/installments/${installment.id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions/recent"] });
      queryClient.invalidateQueries({ queryKey: [`/api/sanctions/${installment.sanctionId}/installments`] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      form.reset();
      onClose();
      toast({
        title: "Success",
        description: "Installment status updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsSubmitting(false);
    },
  });

  const onSubmit = (data: InstallmentStatusFormValues) => {
    setIsSubmitting(true);
    updateMutation.mutate(data);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Update Installment Status</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
              <div className="bg-gray-50 p-4 rounded-md">
                <h3 className="text-sm font-medium text-gray-900 mb-2">Installment Details</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-500">Number:</span> {installment.installmentNumber}
                  </div>
                  <div>
                    <span className="text-gray-500">Amount:</span> ₹{installment.amount.toLocaleString()}
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-500">Release Date:</span> {new Date(installment.releaseDate).toLocaleDateString()}
                  </div>
                  <div className="col-span-2 mt-2">
                    <span className="text-gray-500">Current Status:</span> 
                    <span className={`ml-2 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      installment.status === "paid" 
                        ? "bg-green-100 text-green-800" 
                        : "bg-yellow-100 text-yellow-800"
                    }`}>
                      {installment.status === "paid" ? "Paid" : "Pending"}
                    </span>
                    {installment.status === "paid" && (
                      <div className="mt-2 text-xs text-gray-500 italic">
                        This installment has already been marked as paid and cannot be modified.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={isSubmitting || installment.status === "paid"}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting || installment.status === "paid"}
                title={installment.status === "paid" ? "This installment is already marked as paid" : ""}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Status"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}