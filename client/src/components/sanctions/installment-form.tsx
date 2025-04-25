import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sanction } from "@shared/schema";
import { Loader2 } from "lucide-react";

// Form schema
const installmentSchema = z.object({
  sanctionId: z.number().positive("Sanction ID is required"),
  installmentNumber: z.number().positive("Installment number must be greater than 0"),
  amount: z.number().positive("Amount must be greater than 0"),
});

type InstallmentFormValues = z.infer<typeof installmentSchema>;

interface InstallmentFormProps {
  isOpen: boolean;
  onClose: () => void;
  sanction: Sanction;
}

export function InstallmentForm({
  isOpen,
  onClose,
  sanction,
}: InstallmentFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch existing installments
  const { data: installments, isLoading } = useQuery({
    queryKey: [`/api/sanctions/${sanction.id}/installments`],
    queryFn: async () => {
      const res = await fetch(`/api/sanctions/${sanction.id}/installments`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch installments");
      return res.json();
    },
  });

  // Determine next installment number
  const nextInstallmentNumber = installments?.length ? Math.max(...installments.map((i: any) => i.installmentNumber)) + 1 : 1;

  // Setup form with default values
  const form = useForm<InstallmentFormValues>({
    resolver: zodResolver(installmentSchema),
    defaultValues: {
      sanctionId: sanction.id,
      installmentNumber: nextInstallmentNumber,
      amount: sanction.amount / 3, // Default to 1/3 of total sanction amount
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: InstallmentFormValues) => {
      const res = await apiRequest("POST", "/api/installments", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions/recent"] });
      queryClient.invalidateQueries({ queryKey: [`/api/sanctions/${sanction.id}/installments`] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      form.reset();
      onClose();
      toast({
        title: "Success",
        description: "Installment added successfully",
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

  const onSubmit = (data: InstallmentFormValues) => {
    setIsSubmitting(true);
    createMutation.mutate(data);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Installment</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 gap-4">
                <div className="bg-gray-50 p-4 rounded-md">
                  <h3 className="text-sm font-medium text-gray-900 mb-2">Sanction Details</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-500">Total Amount:</span> ₹{sanction.amount.toLocaleString()}
                    </div>
                    <div>
                      <span className="text-gray-500">Status:</span> {sanction.status}
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-500">Installments:</span> {nextInstallmentNumber - 1} of 3
                    </div>
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="installmentNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Installment Number</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          max="3"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value || "1"))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value || "0"))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <input type="hidden" {...form.register("sanctionId")} />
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
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Adding..." : "Add Installment"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
