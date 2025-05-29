
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
// import { DatePickerWithRange } from "@/components/shared/DatePickerWithRange"; // Assuming a component like this exists or can be created
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { AlertTriangle, Loader2 } from 'lucide-react';
import type { DateRange } from 'react-day-picker';


// Placeholder for DatePickerWithRange component
const DatePickerWithRangePlaceholder = ({ date, onDateChange }: { date?: DateRange, onDateChange: (range?: DateRange) => void }) => {
  const [startDate, setStartDate] = React.useState<Date | undefined>(date?.from);
  const [endDate, setEndDate] = React.useState<Date | undefined>(date?.to);

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newStartDateString = e.target.value;
    const newStartDate = newStartDateString ? new Date(newStartDateString + "T00:00:00") : undefined; // Ensure local timezone for date part
    setStartDate(newStartDate);
    onDateChange({ from: newStartDate, to: endDate });
  };

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newEndDateString = e.target.value;
    const newEndDate = newEndDateString ? new Date(newEndDateString + "T00:00:00") : undefined; // Ensure local timezone
    setEndDate(newEndDate);
    onDateChange({ from: startDate, to: newEndDate });
  };
  
  return (
    <div className="flex flex-col sm:flex-row gap-2 items-center">
      <input 
        type="date" 
        value={startDate ? startDate.toISOString().split('T')[0] : ''}
        onChange={handleStartDateChange}
        className="border border-input rounded-md px-3 py-2 text-sm w-full bg-background text-foreground"
        aria-label="Start Date"
      />
      <span className="text-muted-foreground">to</span>
      <input 
        type="date"
        value={endDate ? endDate.toISOString().split('T')[0] : ''}
        onChange={handleEndDateChange}
        className="border border-input rounded-md px-3 py-2 text-sm w-full bg-background text-foreground"
        aria-label="End Date"
      />
    </div>
  );
};


export default function ExportPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [exportType, setExportType] = React.useState<'transactions' | 'summary'>('transactions');
  const [fileFormat, setFileFormat] = React.useState<'pdf' | 'png'>('pdf');
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(undefined);
  const [isGenerating, setIsGenerating] = React.useState(false);

  const handleGenerateReport = async () => {
    if (!user) {
      toast({ title: "Authentication Error", description: "Please log in to export data.", variant: "destructive" });
      return;
    }
    if (!dateRange || !dateRange.from || !dateRange.to) {
      toast({ title: "Validation Error", description: "Please select a date range.", variant: "destructive" });
      return;
    }
    if (dateRange.from > dateRange.to) {
      toast({ title: "Validation Error", description: "Start date cannot be after end date.", variant: "destructive" });
      return;
    }

    setIsGenerating(true);
    toast({ 
      title: "Generating Report...", 
      description: `Exporting ${exportType} as ${fileFormat.toUpperCase()} for the selected period. This may take a moment. (Feature under development)`,
    });

    console.log("Attempting to generate report with options:", {
      userId: user.uid,
      exportType,
      fileFormat,
      dateRange: {
        from: dateRange.from?.toISOString(),
        to: dateRange.to?.toISOString(),
      }
    });

    setTimeout(() => {
      setIsGenerating(false);
      toast({
        title: "Export Placeholder",
        description: `Actual ${fileFormat.toUpperCase()} generation is not yet implemented. Data for export would be from ${dateRange.from?.toLocaleDateString()} to ${dateRange.to?.toLocaleDateString()}`,
        variant: "default",
        duration: 5000,
      });
    }, 3000);
  };

  if (authLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center justify-center min-h-[calc(100vh-150px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading export page...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
        <PageHeader title="Export Data" description="Generate reports of your financial data." />
        <p className="text-muted-foreground">Please log in to export your data.</p>
        <Button asChild className="mt-4">
          <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <PageHeader title="Export Data" description="Generate reports of your financial data." />

      <Card className="shadow-lg max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Export Options</CardTitle>
          <CardDescription>Select your preferences for the data export.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Report Type</Label>
            <RadioGroup
              value={exportType}
              onValueChange={(value: 'transactions' | 'summary') => setExportType(value)}
              className="flex flex-col sm:flex-row gap-2 sm:gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="transactions" id="transactions" />
                <Label htmlFor="transactions" className="font-normal cursor-pointer">Detailed Transactions</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="summary" id="summary" />
                <Label htmlFor="summary" className="font-normal cursor-pointer">Income & Expense Summary</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="dateRange">Date Range</Label>
            <DatePickerWithRangePlaceholder date={dateRange} onDateChange={setDateRange} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="fileFormat">File Format</Label>
            <Select value={fileFormat} onValueChange={(value: 'pdf' | 'png') => setFileFormat(value)}>
              <SelectTrigger id="fileFormat" className="w-full sm:w-[180px]">
                <SelectValue placeholder="Select format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pdf">PDF</SelectItem>
                <SelectItem value="png">PNG</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="pt-4">
            <Button onClick={handleGenerateReport} className="w-full sm:w-auto" disabled={isGenerating}>
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                "Generate Report"
              )}
            </Button>
          </div>
          
          <div className="text-sm text-muted-foreground pt-2 flex items-start">
            <AlertTriangle className="inline h-4 w-4 mr-2 text-yellow-500 shrink-0 mt-0.5" />
            <span>
              Note: Actual PDF/PNG generation is a complex feature and is currently under development. 
              This page demonstrates the selection UI.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
