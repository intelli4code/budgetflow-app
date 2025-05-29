
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { AlertTriangle, Loader2, FileText, Image as ImageIcon } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import type { Transaction } from '@/types';
import { getTransactions } from '@/lib/firebase/firestore';
import { useQuery } from '@tanstack/react-query';
import ReportPreviewCard from '@/components/export/ReportPreviewCard';
import DetailedTransactionsReport from '@/components/export/DetailedTransactionsReport'; // New import
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { format, parseISO } from 'date-fns';


// Placeholder for DatePickerWithRange component
const DatePickerWithRangePlaceholder = ({ date, onDateChange }: { date?: DateRange, onDateChange: (range?: DateRange) => void }) => {
  const [startDate, setStartDate] = React.useState<Date | undefined>(date?.from);
  const [endDate, setEndDate] = React.useState<Date | undefined>(date?.to);

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newStartDateString = e.target.value;
    const newStartDate = newStartDateString ? new Date(newStartDateString + "T00:00:00") : undefined;
    setStartDate(newStartDate);
    onDateChange({ from: newStartDate, to: endDate });
  };

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newEndDateString = e.target.value;
    const newEndDate = newEndDateString ? new Date(newEndDateString + "T00:00:00") : undefined;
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
  const { user, loading: authLoading, currency } = useAuth();
  const { toast } = useToast();
  const [exportType, setExportType] = React.useState<'transactions' | 'summary'>('summary');
  const [fileFormat, setFileFormat] = React.useState<'pdf' | 'png'>('pdf');
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(undefined);
  const [isGenerating, setIsGenerating] = React.useState(false);

  const summaryReportRef = React.useRef<HTMLDivElement>(null);
  const detailedReportRef = React.useRef<HTMLDivElement>(null); // Ref for detailed report

  const { data: transactionsData, isLoading: transactionsLoading, error: transactionsError } = useQuery<Transaction[], Error>({
    queryKey: ['transactions', user?.uid, 'allForExport'],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getTransactions(user.uid);
    },
    enabled: !!user && !authLoading,
  });

  const filteredTransactions = React.useMemo(() => {
    if (!transactionsData || !dateRange || !dateRange.from || !dateRange.to) {
      return transactionsData || []; 
    }
    return transactionsData.filter(t => {
      const transactionDate = parseISO(t.date);
      return transactionDate >= dateRange.from! && transactionDate <= dateRange.to!;
    });
  }, [transactionsData, dateRange]);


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
    const reportTypeName = exportType === 'summary' ? 'Summary Report' : 'Detailed Transactions Report';
    toast({
      title: `Generating ${reportTypeName}...`,
      description: `Exporting as ${fileFormat.toUpperCase()} for the selected period.`,
    });

    const safeDate = format(new Date(), 'yyyy-MM-dd');
    const fileNameBase = `BudgetFlow_${exportType === 'summary' ? 'Summary' : 'Transactions'}_${safeDate}`;
    
    let captureRef: React.RefObject<HTMLDivElement> | null = null;
    if (exportType === 'summary') {
      captureRef = summaryReportRef;
    } else if (exportType === 'transactions') {
      captureRef = detailedReportRef;
    }

    if (!captureRef || !captureRef.current || !transactionsData) {
        toast({ title: "Error", description: "Could not prepare report for capture or transaction data missing.", variant: "destructive" });
        setIsGenerating(false);
        return;
    }
    
    // Ensure content is rendered before capture for detailed report
    if (exportType === 'transactions') {
        await new Promise(resolve => setTimeout(resolve, 100)); // Small delay to help with rendering
    }

    try {
        const canvas = await html2canvas(captureRef.current, {
            scale: exportType === 'summary' ? 2 : 1.5, // Use higher scale for summary, slightly less for potentially long tables
            useCORS: true,
            backgroundColor: '#ffffff', 
            windowWidth: exportType === 'transactions' ? 1200 : undefined, // Wider viewport for tables
            width: exportType === 'transactions' ? captureRef.current.scrollWidth : undefined,
            height: exportType === 'transactions' ? captureRef.current.scrollHeight : undefined,
        });
        const imgData = canvas.toDataURL('image/png');

        if (fileFormat === 'png') {
            const link = document.createElement('a');
            link.download = `${fileNameBase}.png`;
            link.href = imgData;
            link.click();
            toast({ title: "Report Generated", description: `${reportTypeName} (PNG) downloaded.`, variant: "default" });
        } else if (fileFormat === 'pdf') {
            const pdf = new jsPDF({
                orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
                unit: 'px',
                format: [canvas.width, canvas.height]
            });
            pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
            pdf.save(`${fileNameBase}.pdf`);
            toast({ title: "Report Generated", description: `${reportTypeName} (PDF) downloaded.`, variant: "default" });
        }
    } catch (err) {
        console.error("Error generating report:", err);
        toast({ title: "Export Error", description: `Failed to generate ${reportTypeName}. Check console for details.`, variant: "destructive" });
    } finally {
        setIsGenerating(false);
    }
  };


  if (authLoading || (transactionsLoading && user)) {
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

  if (transactionsError) {
     return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
        <PageHeader title="Export Data" description="Generate reports of your financial data." />
        <AlertTriangle className="mx-auto h-12 w-12 text-destructive mb-4" />
        <p className="text-destructive">Could not load transaction data for export: {transactionsError.message}</p>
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
                <Label htmlFor="transactions" className="font-normal cursor-pointer flex items-center">
                  <FileText className="h-4 w-4 mr-2 text-muted-foreground" />
                  Detailed Transactions
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="summary" id="summary" />
                <Label htmlFor="summary" className="font-normal cursor-pointer flex items-center">
                  <ImageIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                  Income & Expense Summary
                </Label>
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
            <Button onClick={handleGenerateReport} className="w-full sm:w-auto" disabled={isGenerating || transactionsLoading}>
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

          {/* Hidden div for capturing summary report */}
          <div className="absolute -left-[9999px] -top-[9999px]" aria-hidden="true">
            <div ref={summaryReportRef}>
              {exportType === 'summary' && transactionsData && (
                <ReportPreviewCard transactions={filteredTransactions} dateRange={dateRange} currency={currency} />
              )}
            </div>
             <div ref={detailedReportRef}>
              {exportType === 'transactions' && transactionsData && (
                 <DetailedTransactionsReport transactions={filteredTransactions} currency={currency} dateRange={dateRange} />
              )}
            </div>
          </div>
          
          {/* Visible Preview for Summary Report Only */}
          {exportType === 'summary' && transactionsData && (
            <div className="mt-6 border-t pt-6">
                <h3 className="text-lg font-semibold mb-2 text-muted-foreground">Report Preview:</h3>
                <div id="report-preview-content" className="bg-card p-0 rounded-lg ">
                    <ReportPreviewCard transactions={filteredTransactions} dateRange={dateRange} currency={currency} />
                </div>
            </div>
           )}


          <div className="text-sm text-muted-foreground pt-2 flex items-start">
            <AlertTriangle className="inline h-4 w-4 mr-2 text-yellow-500 shrink-0 mt-0.5" />
            <span>
              Note: Export quality may vary by browser. For very long detailed reports, PDF format is recommended.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
