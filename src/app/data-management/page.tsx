
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { AlertTriangle, Loader2, Download, Upload, Info } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getAllUserDataForExport, importAllUserData } from '@/lib/firebase/firestore';
import type { UserExportData } from '@/types';
import { APP_NAME, APP_VERSION } from '@/lib/constants';
import { useQueryClient } from '@tanstack/react-query';


export default function DataManagementPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isExporting, setIsExporting] = React.useState(false);
  const [isImporting, setIsImporting] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [parsedData, setParsedData] = React.useState<UserExportData | null>(null);

  const handleExportData = async () => {
    if (!user) {
      toast({ title: "Authentication Error", description: "Please log in to export data.", variant: "destructive" });
      return;
    }
    setIsExporting(true);
    toast({ title: "Exporting Data...", description: "Preparing your data for download. This may take a moment." });
    try {
      const data = await getAllUserDataForExport(user.uid);
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data, null, 2))}`;
      const link = document.createElement("a");
      link.href = jsonString;
      const dateStr = new Date().toISOString().split('T')[0];
      link.download = `${APP_NAME.toLowerCase().replace(/\s+/g, '-')}-export-${dateStr}.json`;
      link.click();
      toast({ title: "Export Successful", description: "Your data has been downloaded." });
    } catch (error: any) {
      console.error("Export error:", error);
      toast({ title: "Export Failed", description: error.message || "Could not export data.", variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const jsonData = JSON.parse(content) as UserExportData;
          // Basic validation
          if (jsonData && jsonData.transactions !== undefined && jsonData.budgets !== undefined && jsonData.settings !== undefined) {
            setParsedData(jsonData);
            toast({ title: "File Ready", description: `File "${file.name}" loaded. Review details before importing.`});
          } else {
            throw new Error("Invalid export file structure.");
          }
        } catch (err: any) {
          toast({ title: "Invalid File", description: `Error parsing file: ${err.message}`, variant: "destructive" });
          setSelectedFile(null);
          setParsedData(null);
          event.target.value = ''; // Reset file input
        }
      };
      reader.readAsText(file);
    } else {
        setSelectedFile(null);
        setParsedData(null);
    }
  };

  const handleImportData = async () => {
    if (!user) {
      toast({ title: "Authentication Error", description: "Please log in to import data.", variant: "destructive" });
      return;
    }
    if (!parsedData) {
      toast({ title: "No Data", description: "Please select a valid export file to import.", variant: "destructive" });
      return;
    }

    setIsImporting(true);
    toast({ title: "Importing Data...", description: "This may take a moment. Do not close this page." });

    try {
      await importAllUserData(user.uid, parsedData);
      // Invalidate all relevant queries to force a re-fetch of data across the app
      await queryClient.invalidateQueries(); // Invalidate all queries
      toast({ title: "Import Successful", description: "Your data has been imported. The app will refresh its data." });
      // Optionally, could trigger a hard reload or navigate to dashboard
      // router.push('/'); // Or window.location.reload();
    } catch (error: any) {
      console.error("Import error:", error);
      toast({ title: "Import Failed", description: error.message || "Could not import data.", variant: "destructive" });
    } finally {
      setIsImporting(false);
      setSelectedFile(null);
      setParsedData(null);
      // Reset file input visually by key or by clearing value if input ref is available
      const fileInput = document.getElementById('importFile') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    }
  };


  if (authLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center justify-center min-h-[calc(100vh-150px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading data management...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
        <PageHeader title="Data Management" description="Export or import your application data." />
        <p className="text-muted-foreground">Please log in to manage your data.</p>
        <Button asChild className="mt-4">
          <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <PageHeader title="Data Management" description="Export or import all your application data." />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center"><Download className="mr-2 h-5 w-5 text-primary" />Export All Data</CardTitle>
            <CardDescription>Download all your transactions, budgets, goals, categories, and settings as a single JSON file. Keep this file safe as a backup.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              This will generate a JSON file containing all your personal data stored in {APP_NAME}.
            </p>
          </CardContent>
          <CardFooter>
            <Button onClick={handleExportData} className="w-full sm:w-auto" disabled={isExporting}>
              {isExporting ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Exporting...</>
              ) : (
                "Export My Data"
              )}
            </Button>
          </CardFooter>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center"><Upload className="mr-2 h-5 w-5 text-primary" />Import Data</CardTitle>
            <CardDescription>Import data from a previously exported JSON file. This will replace your current data.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Warning: Data Replacement</AlertTitle>
              <AlertDescription>
                Importing data will **delete all your current transactions, budgets, goals, and categories** before adding the data from the file. Your application settings will also be overwritten. This action cannot be undone. It is strongly recommended to export your current data first if you wish to preserve it.
              </AlertDescription>
            </Alert>
            <div>
              <Label htmlFor="importFile" className="mb-1 block">Select JSON Export File</Label>
              <Input
                id="importFile"
                type="file"
                accept=".json"
                onChange={handleFileChange}
                disabled={isImporting}
                className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
              />
            </div>
            {selectedFile && parsedData && (
              <Alert variant="default">
                <Info className="h-4 w-4" />
                <AlertTitle>File Ready for Import</AlertTitle>
                <AlertDescription>
                  <p>File: <strong>{selectedFile.name}</strong></p>
                  <p>Exported on: {parsedData.exportDate ? new Date(parsedData.exportDate).toLocaleString() : 'N/A'}</p>
                  <p>App Version: {parsedData.appVersion || 'N/A'}</p>
                  <p>Contains: {parsedData.transactions?.length || 0} transactions, {parsedData.budgets?.length || 0} budgets, {parsedData.goals?.length || 0} goals, {parsedData.categories?.length || 0} categories.</p>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button className="w-full sm:w-auto" disabled={isImporting || !parsedData}>
                  {isImporting ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Importing...</>
                  ) : (
                    "Import Data"
                  )}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Confirm Data Import</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you absolutely sure you want to import data from "{selectedFile?.name || 'the selected file'}"?
                    <br /> <strong className="text-destructive">ALL YOUR CURRENT DATA (transactions, budgets, goals, categories) WILL BE DELETED AND REPLACED.</strong> This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isImporting}>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleImportData} disabled={isImporting} className="bg-destructive hover:bg-destructive/90">
                    Yes, Delete and Import
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
