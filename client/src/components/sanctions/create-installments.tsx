import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Sanction } from "@shared/schema";

interface CreateInstallmentsProps {
  sanction: Sanction;
  existingInstallments: number;
  installedAmount: number;
  onClose: () => void;
}

export function CreateInstallments({ 
  sanction, 
  existingInstallments, 
  installedAmount,
  onClose 
}: CreateInstallmentsProps) {
  const { toast } = useToast();
  const remainingInstallments = 3 - existingInstallments;
  const remainingAmount = sanction.amount - installedAmount;
  
  // Calculate default amounts for each installment (divide equally)
  const defaultAmountPerInstallment = Math.floor(remainingAmount / remainingInstallments);
  
  // Initialize amount state with default values
  const [amounts, setAmounts] = useState<number[]>(
    Array(remainingInstallments).fill(defaultAmountPerInstallment)
  );
  
  // For the last installment, add any remainder due to rounding
  if (remainingInstallments > 0) {
    amounts[remainingInstallments - 1] = 
      remainingAmount - defaultAmountPerInstallment * (remainingInstallments - 1);
  }
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const createInstallmentMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/installments", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/sanctions/${sanction.id}/installments`] });
      queryClient.invalidateQueries({ queryKey: ["/api/sanctions"] });
      toast({
        title: "Installments created",
        description: "The installments have been created successfully",
      });
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const handleAmountChange = (index: number, value: string) => {
    const newAmounts = [...amounts];
    newAmounts[index] = parseFloat(value) || 0;
    setAmounts(newAmounts);
  };
  
  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    // Check if the total equals the remaining amount
    const totalAmount = amounts.reduce((sum, amount) => sum + amount, 0);
    if (Math.abs(totalAmount - remainingAmount) > 0.01) {
      toast({
        title: "Amount mismatch",
        description: `The total of all installments (₹${totalAmount.toLocaleString()}) must equal the remaining amount (₹${remainingAmount.toLocaleString()})`,
        variant: "destructive",
      });
      setIsSubmitting(false);
      return;
    }
    
    // Create installments one by one
    try {
      for (let i = 0; i < remainingInstallments; i++) {
        const installmentData = {
          sanctionId: sanction.id,
          installmentNumber: existingInstallments + i + 1,
          amount: amounts[i],
          releaseDate: new Date().toISOString(),
          releasedById: 1, // Default to admin
          status: "pending"
        };
        
        await createInstallmentMutation.mutateAsync(installmentData);
      }
    } catch (error) {
      console.error("Error creating installments:", error);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Missing Installments</DialogTitle>
          <DialogDescription>
            Create the remaining {remainingInstallments} installments for this sanction.
            Total remaining amount: ₹{remainingAmount.toLocaleString()}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-2">
          {Array(remainingInstallments).fill(0).map((_, index) => (
            <div key={index} className="grid grid-cols-3 items-center gap-4">
              <Label htmlFor={`amount-${index}`} className="col-span-1">
                Installment {existingInstallments + index + 1}
              </Label>
              <div className="col-span-2 relative">
                <span className="absolute left-3 top-2.5">₹</span>
                <Input
                  id={`amount-${index}`}
                  type="number"
                  className="pl-7"
                  placeholder="Amount"
                  value={amounts[index]}
                  onChange={(e) => handleAmountChange(index, e.target.value)}
                />
              </div>
            </div>
          ))}
          
          <Card className="mt-4">
            <CardHeader className="py-2">
              <CardTitle className="text-sm">Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span>Total Sanction Amount:</span>
                  <span>₹{sanction.amount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Already Installed:</span>
                  <span>₹{installedAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Remaining Amount:</span>
                  <span>₹{remainingAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-medium pt-2 border-t mt-2">
                  <span>New Installments Total:</span>
                  <span>₹{amounts.reduce((sum, amount) => sum + amount, 0).toLocaleString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={isSubmitting || amounts.some(amount => amount <= 0)}
          >
            {isSubmitting ? "Creating..." : "Create Installments"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}