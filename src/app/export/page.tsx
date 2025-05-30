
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
import { AlertTriangle, Loader2, FileText, BarChart2, FileSpreadsheet, Info, ScrollText } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import type { Transaction } from '@/types';
import { getTransactions } from '@/lib/firebase/firestore';
import { useQuery } from '@tanstack/react-query';
import DetailedTransactionsReport, { type ExportStyleTemplate } from '@/components/export/DetailedTransactionsReport';
import ReportPreviewCard from '@/components/export/ReportPreviewCard';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { format, parseISO, isValid, startOfMonth, endOfMonth } from 'date-fns'; // Added startOfMonth, endOfMonth
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';


const DatePickerWithRangePlaceholder = ({ date, onDateChange }: { date?: DateRange, onDateChange: (range?: DateRange) => void }) => {
  const [startDate, setStartDate] = React.useState<Date | undefined>(date?.from);
  const [endDate, setEndDate] = React.useState<Date | undefined>(date?.to);

  React.useEffect(() => {
    setStartDate(date?.from);
    setEndDate(date?.to);
  }, [date]);

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newStartDateString = e.target.value;
    const newStartDate = newStartDateString ? new Date(newStartDateString + "T00:00:00") : undefined; // Ensure time is start of day
    setStartDate(newStartDate);
    onDateChange({ from: newStartDate, to: endDate });
  };

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newEndDateString = e.target.value;
    const newEndDate = newEndDateString ? new Date(newEndDateString + "T00:00:00") : undefined; // Ensure time is start of day
    setEndDate(newEndDate);
    onDateChange({ from: startDate, to: newEndDate });
  };

  return (
    <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
      <input
        type="date"
        value={startDate && isValid(startDate) ? format(startDate, 'yyyy-MM-dd') : ''}
        onChange={handleStartDateChange}
        className="border border-input rounded-md px-3 py-2 text-sm w-full bg-background text-foreground"
        aria-label="Start Date"
      />
      <span className="text-muted-foreground self-center lg:self-auto">to</span>
      <input
        type="date"
        value={endDate && isValid(endDate) ? format(endDate, 'yyyy-MM-dd') : ''}
        onChange={handleEndDateChange}
        className="border border-input rounded-md px-3 py-2 text-sm w-full bg-background text-foreground"
        aria-label="End Date"
      />
    </div>
  );
};

type ExportReportType = 'transactions' | 'summary';
type TransactionFilterType = 'all' | 'income' | 'expense';


export default function ExportPage() {
  const { user, loading: authLoading, currency } = useAuth();
  const { toast } = useToast();
  const [reportType, setReportType] = React.useState<ExportReportType>('summary');
  const [fileFormat, setFileFormat] = React.useState<'pdf' | 'png'>('pdf');
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(() => {
    const now = new Date();
    return {
      from: startOfMonth(now),
      to: endOfMonth(now),
    };
  });
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [transactionFilter, setTransactionFilter] = React.useState<TransactionFilterType>('all');
  const [exportStyle, setExportStyle] = React.useState<ExportStyleTemplate>('modern');

  const reportCaptureRef = React.useRef<HTMLDivElement>(null);

  const { data: transactionsData, isLoading: transactionsLoading, error: transactionsError } = useQuery<Transaction[], Error>({
    queryKey: ['transactions', user?.uid, 'allForExport'],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getTransactions(user.uid);
    },
    enabled: !!user && !authLoading,
  });

  const transactionsForReport = React.useMemo(() => {
    if (!transactionsData) return [];
    let filtered = [...transactionsData];

    if (dateRange && dateRange.from && dateRange.to) {
      const fromDate = new Date(dateRange.from);
      fromDate.setHours(0, 0, 0, 0); // Start of the day
      const toDate = new Date(dateRange.to);
      toDate.setHours(23, 59, 59, 999); // End of the day

      filtered = filtered.filter(t => {
        const transactionDate = parseISO(t.date);
        return transactionDate >= fromDate && transactionDate <= toDate;
      });
    }

    if (reportType === 'transactions') {
      if (transactionFilter === 'income') {
        filtered = filtered.filter(t => t.type === 'income');
      } else if (transactionFilter === 'expense') {
        filtered = filtered.filter(t => t.type === 'expense');
      }
    }
    // Sort by date ascending for reports
    return filtered.sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());
  }, [transactionsData, dateRange, reportType, transactionFilter]);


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
     if (transactionsForReport.length === 0 && reportType !== 'summary') { // Allow summary for zero transactions
      toast({ title: "No Data", description: "No transactions match your criteria for the selected period.", variant: "default" });
      return;
    }

    setIsGenerating(true);
    const reportTypeName = reportType === 'summary' ? 'Financial Summary' : 'Detailed Transactions';
    const styleName = exportStyle === 'modern' ? 'Default Modern (Card Style)' : 'Simple Light';
    const filterName = reportType === 'transactions' ? ` (${transactionFilter.charAt(0).toUpperCase() + transactionFilter.slice(1)})` : '';

    toast({
      title: `Generating ${reportTypeName}${filterName}...`,
      description: `Exporting as ${fileFormat.toUpperCase()}. Style: ${styleName}. This may take a moment.`,
    });

    const safeDate = format(new Date(), 'yyyy-MM-dd');
    let fileNameBase = `BudgetFlow_${reportType === 'summary' ? 'Summary' : 'Transactions'}`;
    if (reportType === 'transactions') {
      fileNameBase += `_${transactionFilter.charAt(0).toUpperCase() + transactionFilter.slice(1)}`;
    }
    fileNameBase += `_${styleName.replace(/[\s()]/g, '_')}_${safeDate}`;


    if (!reportCaptureRef || !reportCaptureRef.current) {
        toast({ title: "Error", description: "Could not prepare report for capture.", variant: "destructive" });
        setIsGenerating(false);
        return;
    }

    // Ensure content is rendered for capture, wait for styles to apply
    await new Promise(resolve => setTimeout(resolve, 500));

    let canvasBackgroundColor = '#ffffff';
    if (exportStyle === 'modern' && reportType === 'transactions') {
      canvasBackgroundColor = '#ffffff'; // modern detailed is white background
    } else if (exportStyle === 'modern' && reportType === 'summary') {
      canvasBackgroundColor = 'hsl(var(--card))'; // modern summary is card background
    }


    try {
        const canvas = await html2canvas(reportCaptureRef.current, {
            scale: 2,
            useCORS: true,
            backgroundColor: canvasBackgroundColor,
            windowWidth: reportCaptureRef.current.scrollWidth,
            width: reportCaptureRef.current.scrollWidth,
            height: reportCaptureRef.current.scrollHeight,
            scrollY: -window.scrollY,
            scrollX: 0,
            allowTaint: true,
        });
        const imgData = canvas.toDataURL('image/png', 0.95);

        if (fileFormat === 'png') {
            const link = document.createElement('a');
            link.download = `${fileNameBase}.png`;
            link.href = imgData;
            link.click();
            toast({ title: "Report Generated", description: `${reportTypeName}${filterName} (PNG) downloaded. Style: ${styleName}.`, variant: "default" });
        } else if (fileFormat === 'pdf') {
            const pdf = new jsPDF({
                orientation: canvas.width > canvas.height ? 'l' : 'p',
                unit: 'px',
                format: [canvas.width, canvas.height],
                compress: true,
            });
            pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height, undefined, 'FAST');
            pdf.save(`${fileNameBase}.pdf`);
            toast({ title: "Report Generated", description: `${reportTypeName}${filterName} (PDF) downloaded. Style: ${styleName}.`, variant: "default" });
        }
    } catch (err) {
        console.error("Error generating report:", err);
        toast({ title: "Export Error", description: `Failed to generate ${reportTypeName}. ${(err as Error).message || 'Check console for details.'}`, variant: "destructive" });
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

      {/* Hidden div for capturing report content */}
      <div ref={reportCaptureRef} className="absolute -left-[9999px] top-auto w-auto h-auto" aria-hidden="true">
        {reportType === 'summary' ? (
            <ReportPreviewCard transactions={transactionsForReport} dateRange={dateRange} currency={currency} />
        ) : (
            <DetailedTransactionsReport transactions={transactionsForReport} currency={currency} dateRange={dateRange} styleTemplate={exportStyle} />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-1 gap-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Export Options</CardTitle>
            <CardDescription>Select your preferences for the data export.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Report Type</Label>
              <RadioGroup
                value={reportType}
                onValueChange={(value) => setReportType(value as ExportReportType)}
                className="flex flex-col gap-2"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="summary" id="summary" />
                  <Label htmlFor="summary" className="font-normal cursor-pointer flex items-center">
                    <BarChart2 className="h-4 w-4 mr-2 text-muted-foreground" />
                    Financial Summary
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="transactions" id="transactions" />
                  <Label htmlFor="transactions" className="font-normal cursor-pointer flex items-center">
                    <FileSpreadsheet className="h-4 w-4 mr-2 text-muted-foreground" />
                    Detailed Transactions
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {reportType === 'transactions' && (
              <div className="space-y-2 pl-4 border-l-2 ml-2">
                <Label>Filter Transactions</Label>
                <RadioGroup
                  value={transactionFilter}
                  onValueChange={(value) => setTransactionFilter(value as TransactionFilterType)}
                  className="flex flex-col gap-2"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="all" id="filterAll" />
                    <Label htmlFor="filterAll" className="font-normal cursor-pointer">All Transactions</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="income" id="filterIncome" />
                    <Label htmlFor="filterIncome" className="font-normal cursor-pointer">Income Only</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="expense" id="filterExpense" />
                    <Label htmlFor="filterExpense" className="font-normal cursor-pointer">Expenses Only</Label>
                  </div>
                </RadioGroup>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="dateRange">Date Range</Label>
              <DatePickerWithRangePlaceholder date={dateRange} onDateChange={setDateRange} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="exportStyle">Export Style</Label>
              <Select value={exportStyle} onValueChange={(value) => setExportStyle(value as ExportStyleTemplate)}>
                <SelectTrigger id="exportStyle" className="w-full">
                  <SelectValue placeholder="Select style" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="modern">Default Modern (Card Style)</SelectItem>
                  <SelectItem value="simpleLight">Simple Light</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fileFormat">File Format</Label>
              <Select value={fileFormat} onValueChange={(value) => setFileFormat(value as 'pdf' | 'png')}>
                <SelectTrigger id="fileFormat" className="w-full">
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="png">PNG</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="pt-4">
              <Button onClick={handleGenerateReport} className="w-full" disabled={isGenerating || transactionsLoading}>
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
             <Alert variant="default" className="mt-4">
              <Info className="h-4 w-4" />
              <AlertTitle>Note on Report Generation</AlertTitle>
              <AlertDescription>
                Reports are generated directly for download. For long detailed reports, PDF format is recommended. Browser performance may vary with very long reports.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
