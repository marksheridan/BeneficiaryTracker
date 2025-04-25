import { useState, useEffect } from "react";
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
import { AlertTriangle, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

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
  const [beneficiariesWithOngoingSanctions, setBeneficiariesWithOngoingSanctions] = useState<number[]>([]);
  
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
  
  // Check beneficiaries for ongoing sanctions
  useEffect(() => {
    const checkBeneficiaries = async () => {
      if (beneficiaries?.data && !sanctionToEdit) {
        const ongoingSanctionIds: number[] = [];
        
        // For each beneficiary, check if they have ongoing sanctions
        for (const beneficiary of beneficiaries.data) {
          try {
            const res = await fetch(`/api/beneficiaries/${beneficiary.id}/has-ongoing-sanctions`, {
              credentials: "include",
            });
            
            if (res.ok) {
              const data = await res.json();
              if (data.hasOngoingSanctions) {
                ongoingSanctionIds.push(beneficiary.id);
              }
            }
          } catch (error) {
            console.error(`Error checking sanctions for beneficiary ${beneficiary.id}:`, error);
          }
        }
        
        setBeneficiariesWithOngoingSanctions(ongoingSanctionIds);
      }
    };
    
    checkBeneficiaries();
  }, [beneficiaries?.data, sanctionToEdit]);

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
    onError: (error: any) => {
      // Check if the error contains a response property with the actual error message
      let errorMessage = "Failed to create sanction";
      
      if (error.cause?.message) {
        // Handle network error message
        errorMessage = error.cause.message;
      } else if (error.message) {
        try {
          // Try to parse the error message if it's JSON
          const parsedError = JSON.parse(error.message);
          if (parsedError.message) {
            errorMessage = parsedError.message;
          }
        } catch (e) {
          // If not JSON, use the raw message
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Error",
        description: errorMessage,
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
    onError: (error: any) => {
      // Check if the error contains a response property with the actual error message
      let errorMessage = "Failed to update sanction";
      
      if (error.cause?.message) {
        // Handle network error message
        errorMessage = error.cause.message;
      } else if (error.message) {
        try {
          // Try to parse the error message if it's JSON
          const parsedError = JSON.parse(error.message);
          if (parsedError.message) {
            errorMessage = parsedError.message;
          }
        } catch (e) {
          // If not JSON, use the raw message
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Error",
        description: errorMessage,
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
                        {!sanctionToEdit && beneficiariesWithOngoingSanctions.length > 0 && (
                          <div className="px-2 py-2 text-xs text-amber-600 flex items-center">
                            <AlertTriangle className="h-4 w-4 mr-1" />
                            Beneficiaries with ongoing schemes cannot be selected
                          </div>
                        )}
                        {beneficiaries?.data?.map((beneficiary) => {
                          const hasOngoingSanction = beneficiariesWithOngoingSanctions.includes(beneficiary.id);
                          const isDisabled = !sanctionToEdit && hasOngoingSanction;
                          
                          return (
                            <SelectItem 
                              key={beneficiary.id} 
                              value={beneficiary.id.toString()}
                              disabled={isDisabled}
                              className={isDisabled ? "opacity-50 cursor-not-allowed" : ""}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span>
                                  {beneficiary.firstName} {beneficiary.lastName} ({beneficiary.houseId})
                                </span>
                                {isDisabled && (
                                  <Badge variant="outline" className="ml-2 bg-amber-50 text-amber-600 border-amber-200">
                                    Ongoing
                                  </Badge>
                                )}
                              </div>
                            </SelectItem>
                          );
                        })}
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
