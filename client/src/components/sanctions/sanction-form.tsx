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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sanction, Beneficiary, SchemeSubComponent } from "@shared/schema";
import { Loader2 } from "lucide-react";

// Form schema
const sanctionSchema = z.object({
  beneficiaryId: z.number().positive("Beneficiary is required"),
  schemeSubComponentId: z.number().positive("Scheme sub-component is required"),
  units: z.number().positive("Units must be greater than 0"),
  amount: z.number().positive("Amount must be greater than 0"),
  location: z.string().optional(),
});

type SanctionFormValues = z.infer<typeof sanctionSchema>;

interface SanctionFormProps {
  isOpen: boolean;
  onClose: () => void;
  sanctionToEdit?: Sanction;
}

export function SanctionForm({
  isOpen,
  onClose,
  sanctionToEdit,
}: SanctionFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch all beneficiaries
  const { data: beneficiaries, isLoading: isBeneficiariesLoading } = useQuery<{data: Beneficiary[]}>({
    queryKey: ["/api/beneficiaries", 1, "", 1000],
    queryFn: async () => {
      const res = await fetch(`/api/beneficiaries?page=1&limit=1000`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch beneficiaries");
      return res.json();
    },
  });

  // Fetch all scheme sub-components
  const { data: subComponents, isLoading: isSubComponentsLoading } = useQuery<SchemeSubComponent[]>({
    queryKey: ["/api/scheme-sub-components"],
  });

  // Setup form with default values
  const form = useForm<SanctionFormValues>({
    resolver: zodResolver(sanctionSchema),
    defaultValues: {
      beneficiaryId: sanctionToEdit?.beneficiaryId || 0,
      schemeSubComponentId: sanctionToEdit?.schemeSubComponentId || 0,
      units: sanctionToEdit?.units || 1,
      amount: sanctionToEdit?.amount || 0,
      location: sanctionToEdit?.location || "",
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: SanctionFormValues) => {
      const res = await apiRequest("POST", "/api/sanctions", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions/recent"] });
      form.reset();
      onClose();
      toast({
        title: "Success",
        description: "Sanction created successfully",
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

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: SanctionFormValues) => {
      const res = await apiRequest(
        "PUT",
        `/api/sanctions/${sanctionToEdit?.id}`,
        data
      );
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions/recent"] });
      form.reset();
      onClose();
      toast({
        title: "Success",
        description: "Sanction updated successfully",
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

  const onSubmit = (data: SanctionFormValues) => {
    setIsSubmitting(true);
    if (sanctionToEdit) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const isLoading = isBeneficiariesLoading || isSubComponentsLoading;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {sanctionToEdit ? "Edit Sanction" : "Create New Sanction"}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="beneficiaryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Beneficiary</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      defaultValue={field.value ? field.value.toString() : undefined}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a beneficiary" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {beneficiaries?.data?.map((beneficiary) => (
                          <SelectItem key={beneficiary.id} value={beneficiary.id.toString()}>
                            {beneficiary.firstName} {beneficiary.lastName} ({beneficiary.houseId})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="schemeSubComponentId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Scheme</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      defaultValue={field.value ? field.value.toString() : undefined}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a scheme" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {subComponents?.map((subComponent) => (
                          <SelectItem key={subComponent.id} value={subComponent.id.toString()}>
                            {subComponent.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="units"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Units</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value || "0"))}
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
              </div>

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter location (optional)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
                  {isSubmitting
                    ? "Saving..."
                    : sanctionToEdit
                    ? "Update Sanction"
                    : "Create Sanction"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
