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
import { Loader2 } from "lucide-react";

// Form schema
const sanctionSchema = z.object({
  beneficiaryId: z.number().positive("Beneficiary is required"),
  schemeSubComponentId: z.number().positive("Scheme sub-component is required"),
  units: z.number().positive("Units must be greater than 0"),
  amount: z.number().positive("Amount must be greater than 0"),
  location: z.string().optional(),
  
  // Installment details
  installmentCount: z.number().min(1, "At least one installment is required").max(3, "Maximum 3 installments allowed").default(3),
  installmentDistribution: z.enum(["equal", "custom"]).default("equal"),
  
  // Custom installment amounts (optional, used only when installmentDistribution is "custom")
  installment1Amount: z.number().optional(),
  installment2Amount: z.number().optional(),
  installment3Amount: z.number().optional(),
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
  const [distributionType, setDistributionType] = useState<"equal" | "custom">("equal");
  const [installmentCount, setInstallmentCount] = useState(3);
  const [existingInstallments, setExistingInstallments] = useState<any[]>([]);
  
  // Setup form with default values
  const form = useForm<SanctionFormValues>({
    resolver: zodResolver(sanctionSchema),
    defaultValues: {
      beneficiaryId: sanctionToEdit?.beneficiaryId || 0,
      schemeSubComponentId: sanctionToEdit?.schemeSubComponentId || 0,
      units: sanctionToEdit?.units || 1,
      amount: sanctionToEdit?.amount || 0,
      location: sanctionToEdit?.location || "",
      
      // Installment defaults
      installmentCount: 3,
      installmentDistribution: "equal",
      installment1Amount: 0,
      installment2Amount: 0,
      installment3Amount: 0,
    },
  });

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
  
  // Fetch existing installments if editing a sanction
  const { data: sanctionInstallments, isLoading: isInstallmentsLoading } = useQuery({
    queryKey: ["/api/sanctions", sanctionToEdit?.id, "installments"],
    queryFn: async () => {
      if (!sanctionToEdit?.id) return [];
      const res = await fetch(`/api/sanctions/${sanctionToEdit.id}/installments`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch installments");
      return res.json();
    },
    enabled: !!sanctionToEdit?.id,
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
  
  // Set up installment data when editing
  useEffect(() => {
    if (sanctionToEdit && sanctionInstallments?.length > 0) {
      // Store installments for reference
      setExistingInstallments(sanctionInstallments);
      
      // Count the installments and update the form
      const count = sanctionInstallments.length;
      setInstallmentCount(count);
      
      // Set the custom amounts for existing installments
      if (count >= 1) {
        form.setValue("installment1Amount", sanctionInstallments[0].amount);
      }
      if (count >= 2) {
        form.setValue("installment2Amount", sanctionInstallments[1].amount);
      }
      if (count >= 3) {
        form.setValue("installment3Amount", sanctionInstallments[2].amount);
      }
    }
  }, [sanctionToEdit, sanctionInstallments, form]);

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
      // Debug the data being sent
      console.log("Update Sanction Data:", JSON.stringify(data, null, 2));
      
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
      queryClient.invalidateQueries({ queryKey: [`/api/sanctions/${sanctionToEdit?.id}/installments`] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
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
    
    // Validate installment amounts for both create and edit
    const totalAmount = data.amount;
    let installmentSum = 0;
    
    // For new sanctions with custom distribution or for editing existing sanctions
    if ((!sanctionToEdit && data.installmentDistribution === "custom") || sanctionToEdit) {
      // For new sanctions, check based on selected installment count
      // For editing, check all existing installments
      const count = sanctionToEdit ? existingInstallments.length : data.installmentCount;
      
      if (count >= 1) {
        // Skip validation for paid installments when editing
        if (sanctionToEdit && isInstallmentPaid(0)) {
          installmentSum += existingInstallments[0].amount || 0;
        } else {
          installmentSum += data.installment1Amount || 0;
        }
      }
      
      if (count >= 2) {
        // Skip validation for paid installments when editing
        if (sanctionToEdit && isInstallmentPaid(1)) {
          installmentSum += existingInstallments[1].amount || 0;
        } else {
          installmentSum += data.installment2Amount || 0;
        }
      }
      
      if (count >= 3) {
        // Skip validation for paid installments when editing
        if (sanctionToEdit && isInstallmentPaid(2)) {
          installmentSum += existingInstallments[2].amount || 0;
        } else {
          installmentSum += data.installment3Amount || 0;
        }
      }
      
      // Check if installment amounts sum up correctly
      if (Math.abs(totalAmount - installmentSum) > 0.01) {
        toast({
          title: "Validation Error",
          description: `The sum of installment amounts (${installmentSum.toFixed(2)}) must equal the total sanction amount (${totalAmount.toFixed(2)})`,
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }
    }
    
    if (sanctionToEdit) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const isLoading = isBeneficiariesLoading || isSubComponentsLoading || isInstallmentsLoading;

  // Helper function to check if an installment is paid
  const isInstallmentPaid = (index: number) => {
    if (!existingInstallments || existingInstallments.length <= index) return false;
    return existingInstallments[index].status === "paid";
  };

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
                        {beneficiaries?.data?.map((beneficiary) => {
                          const hasOngoingSanction = beneficiariesWithOngoingSanctions.includes(beneficiary.id);
                          const isDisabled = !sanctionToEdit && hasOngoingSanction;
                          
                          return (
                            <SelectItem 
                              key={beneficiary.id} 
                              value={beneficiary.id.toString()}
                              disabled={isDisabled}
                            >
                              {beneficiary.firstName} {beneficiary.lastName} ({beneficiary.houseId})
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
                          onChange={(e) => {
                            const newAmount = parseFloat(e.target.value || "0");
                            field.onChange(newAmount);
                            
                            // If equal distribution is selected, update the installment amounts
                            if (distributionType === "equal" && !sanctionToEdit && newAmount > 0) {
                              const count = form.getValues("installmentCount");
                              const baseAmount = Math.floor(newAmount / count);
                              const remainder = newAmount - (baseAmount * count);
                              
                              if (count >= 1) {
                                form.setValue("installment1Amount", baseAmount + (count === 1 ? remainder : 0));
                              }
                              if (count >= 2) {
                                form.setValue("installment2Amount", baseAmount + (count === 2 ? remainder : 0));
                              }
                              if (count >= 3) {
                                form.setValue("installment3Amount", baseAmount + (count === 3 ? remainder : 0));
                              }
                            }
                          }}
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
              
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium mb-4">Installment Details</h3>
                
                {!sanctionToEdit ? (
                  <>
                    <FormField
                      control={form.control}
                      name="installmentCount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Number of Installments</FormLabel>
                          <Select
                            onValueChange={(value) => {
                              const count = parseInt(value);
                              field.onChange(count);
                              setInstallmentCount(count);
                              
                              // Recalculate installment amounts when count changes
                              const distribution = form.getValues("installmentDistribution");
                              if (distribution === "equal") {
                                const totalAmount = form.getValues("amount");
                                const baseAmount = Math.floor(totalAmount / count);
                                const remainder = totalAmount - (baseAmount * count);
                                
                                if (count >= 1) {
                                  form.setValue("installment1Amount", baseAmount + (count === 1 ? remainder : 0));
                                }
                                if (count >= 2) {
                                  form.setValue("installment2Amount", baseAmount + (count === 2 ? remainder : 0));
                                }
                                if (count >= 3) {
                                  form.setValue("installment3Amount", baseAmount + (count === 3 ? remainder : 0));
                                }
                              }
                            }}
                            defaultValue={field.value.toString()}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select number of installments" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="1">1 Installment</SelectItem>
                              <SelectItem value="2">2 Installments</SelectItem>
                              <SelectItem value="3">3 Installments</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="installmentDistribution"
                      render={({ field }) => (
                        <FormItem className="mt-4">
                          <FormLabel>Distribution Type</FormLabel>
                          <Select
                            onValueChange={(value) => {
                              field.onChange(value);
                              setDistributionType(value as "equal" | "custom");
                              
                              // If switching to equal distribution, calculate equal installment amounts
                              if (value === "equal") {
                                const totalAmount = form.getValues("amount");
                                const count = form.getValues("installmentCount");
                                const baseAmount = Math.floor(totalAmount / count);
                                const remainder = totalAmount - (baseAmount * count);
                                
                                if (count >= 1) {
                                  form.setValue("installment1Amount", baseAmount + (count === 1 ? remainder : 0));
                                }
                                if (count >= 2) {
                                  form.setValue("installment2Amount", baseAmount + (count === 2 ? remainder : 0));
                                }
                                if (count >= 3) {
                                  form.setValue("installment3Amount", baseAmount + (count === 3 ? remainder : 0));
                                }
                              }
                            }}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select distribution type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="equal">Equal Distribution</SelectItem>
                              <SelectItem value="custom">Custom Distribution</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {distributionType === "custom" && (
                      <div className="space-y-4 mt-4">
                        <div className="text-sm text-muted-foreground mb-2">
                          Enter custom amounts for each installment
                        </div>
                        
                        <div className={`grid ${installmentCount === 1 ? 'grid-cols-1' : 'grid-cols-2'} gap-4`}>
                          <FormField
                            control={form.control}
                            name="installment1Amount"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Installment 1 Amount</FormLabel>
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
                          
                          {installmentCount >= 2 && (
                            <FormField
                              control={form.control}
                              name="installment2Amount"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Installment 2 Amount</FormLabel>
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
                          )}
                          
                          {installmentCount >= 3 && (
                            <FormField
                              control={form.control}
                              name="installment3Amount"
                              render={({ field }) => (
                                <FormItem className={installmentCount === 3 ? "col-span-2" : ""}>
                                  <FormLabel>Installment 3 Amount</FormLabel>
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
                          )}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {existingInstallments?.length > 0 ? (
                      <div className="space-y-4">
                        <div className="text-sm text-muted-foreground mb-4">
                          Edit installment amounts below. Note that paid installments cannot be edited.
                        </div>
                        
                        <div className="grid grid-cols-1 gap-4">
                          {existingInstallments.length >= 1 && (
                            <FormField
                              control={form.control}
                              name="installment1Amount"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Installment 1 Amount</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      {...field}
                                      onChange={(e) => field.onChange(parseFloat(e.target.value || "0"))}
                                      disabled={isInstallmentPaid(0)}
                                    />
                                  </FormControl>
                                  {isInstallmentPaid(0) && (
                                    <p className="text-xs text-muted-foreground mt-1">
                                      This installment has been paid and cannot be edited.
                                    </p>
                                  )}
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}
                          
                          {existingInstallments.length >= 2 && (
                            <FormField
                              control={form.control}
                              name="installment2Amount"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Installment 2 Amount</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      {...field}
                                      onChange={(e) => field.onChange(parseFloat(e.target.value || "0"))}
                                      disabled={isInstallmentPaid(1)}
                                    />
                                  </FormControl>
                                  {isInstallmentPaid(1) && (
                                    <p className="text-xs text-muted-foreground mt-1">
                                      This installment has been paid and cannot be edited.
                                    </p>
                                  )}
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}
                          
                          {existingInstallments.length >= 3 && (
                            <FormField
                              control={form.control}
                              name="installment3Amount"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Installment 3 Amount</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      {...field}
                                      onChange={(e) => field.onChange(parseFloat(e.target.value || "0"))}
                                      disabled={isInstallmentPaid(2)}
                                    />
                                  </FormControl>
                                  {isInstallmentPaid(2) && (
                                    <p className="text-xs text-muted-foreground mt-1">
                                      This installment has been paid and cannot be edited.
                                    </p>
                                  )}
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-gray-50 rounded-md">
                        <p className="text-sm text-muted-foreground">
                          No installments found. You can create installments after saving this sanction.
                        </p>
                      </div>
                    )}
                  </>
                )}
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