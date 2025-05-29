
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { UserCircle, Palette, Bell, Lock, ListPlus, CreditCard, Save, ShieldCheck, Loader2, AlertTriangle, Trash2, DollarSign } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/use-theme';
import type { UserSettings, NotificationSettings, Category, NewCategoryData, TransactionType } from '@/types';
import { SUPPORTED_CURRENCIES } from '@/lib/constants'; // Import SUPPORTED_CURRENCIES
import { getUserSettings, updateUserNotificationSettings, getUserCategories, addCategory, deleteCategory, updateUserCurrencySetting } from '@/lib/firebase/firestore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface NavLinkProps {
  href: string;
  icon: React.ElementType;
  label: string;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement, MouseEvent>) => void;
}

const SettingsNavLink: React.FC<NavLinkProps> = ({ href, icon: Icon, label, onClick }) => {
  const handleClick = (event: React.MouseEvent<HTMLAnchorElement, MouseEvent>) => {
    if (onClick) {
      onClick(event);
    } else if (href.startsWith("#")) {
      event.preventDefault();
      const targetId = href.substring(1);
      const targetElement = document.getElementById(targetId);
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };
  return (
    <Button variant="ghost" className="w-full justify-start" asChild={!href.startsWith("#")}>
      {href.startsWith("#") ? (
        <a href={href} onClick={handleClick} className="flex items-center w-full h-full px-4 py-2">
            <Icon className="mr-2 h-4 w-4" /> {label}
        </a>
      ) : (
        <Link href={href}>
          <Icon className="mr-2 h-4 w-4" /> {label}
        </Link>
      )}
    </Button>
  );
};


export default function SettingsPage() {
  const { toast } = useToast();
  const { user, updateUserProfileName, loading: authLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();

  const [profileName, setProfileName] = React.useState(user?.displayName || '');
  const [newCategoryName, setNewCategoryName] = React.useState('');
  const [newCategoryType, setNewCategoryType] = React.useState<TransactionType>('expense');
  
  const [budgetAlerts, setBudgetAlerts] = React.useState(true);
  const [billReminders, setBillReminders] = React.useState(false);
  const [dailySummary, setDailySummary] = React.useState(true);
  const [selectedCurrency, setSelectedCurrency] = React.useState('USD');


  React.useEffect(() => {
    if (user?.displayName) {
      setProfileName(user.displayName);
    }
  }, [user?.displayName]);

  const { data: userSettings, isLoading: settingsLoading, error: settingsErrorRaw } = useQuery<UserSettings | null, Error & { code?: string }>({
    queryKey: ['userSettings', user?.uid],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve(null);
      console.log('[SettingsPage] Fetching user settings for user:', user.uid);
      return getUserSettings(user.uid);
    },
    enabled: !!user && !authLoading,
    onSuccess: (data) => {
      console.log('[SettingsPage] User settings fetched:', data);
      if (data) {
        if (data.notifications) {
            setBudgetAlerts(data.notifications.budgetAlerts);
            setBillReminders(data.notifications.billReminders);
            setDailySummary(data.notifications.dailySummary);
        }
        if (data.currency) {
            setSelectedCurrency(data.currency);
        }
        if (data.appearance?.theme) {
            // Theme is handled by useTheme hook, but we could sync from DB if needed
        }
      }
    },
    onError: (err) => {
        console.error('[SettingsPage] Error fetching user settings:', JSON.stringify(err, Object.getOwnPropertyNames(err)));
    }
  });
  const settingsError = settingsErrorRaw as Error & { code?: string; message?: string; } | null;

  React.useEffect(() => {
    if (userSettings?.currency) {
      setSelectedCurrency(userSettings.currency);
    }
  }, [userSettings?.currency]);


  const { data: categories, isLoading: categoriesLoading, error: categoriesErrorRaw } = useQuery<Category[], Error & { code?: string }>({
    queryKey: ['userCategories', user?.uid],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      console.log('[SettingsPage] Fetching categories for user:', user.uid);
      return getUserCategories(user.uid);
    },
    enabled: !!user && !authLoading,
    onSuccess: (data) => {
        console.log('[SettingsPage] Categories fetched:', data);
    },
    onError: (err) => {
        console.error('[SettingsPage] Error fetching categories:', JSON.stringify(err, Object.getOwnPropertyNames(err)));
    }
  });
  const categoriesError = categoriesErrorRaw as Error & { code?: string; message?: string; } | null;


  const profileMutation = useMutation({
    mutationFn: async (newName: string) => {
      if (!user) throw new Error("User not authenticated.");
      await updateUserProfileName(newName);
    },
    onSuccess: () => {
        toast({ title: "Profile Saved", description: "Your display name has been updated." });
    },
    onError: (error: Error) => {
      toast({ title: "Error Saving Profile", description: error.message || "Could not update profile.", variant: "destructive" });
    },
  });

  const notificationMutation = useMutation({
    mutationFn: async (newSettings: NotificationSettings) => {
      if (!user?.uid) throw new Error("User not authenticated");
      await updateUserNotificationSettings(user.uid, newSettings);
    },
    onSuccess: () => {
      toast({ title: "Preferences Saved", description: "Notification preferences have been updated." });
      queryClient.invalidateQueries({ queryKey: ['userSettings', user?.uid] });
    },
    onError: (error: Error) => {
      toast({ title: "Error Saving Preferences", description: error.message || "Could not save notification preferences.", variant: "destructive" });
    },
  });
  
  const currencyMutation = useMutation({
    mutationFn: async (newCurrency: string) => {
      if (!user?.uid) throw new Error("User not authenticated");
      await updateUserCurrencySetting(user.uid, newCurrency);
    },
    onSuccess: (_, newCurrency) => {
      toast({ title: "Currency Saved", description: `Currency preference updated to ${newCurrency}.` });
      queryClient.invalidateQueries({ queryKey: ['userSettings', user?.uid] });
    },
    onError: (error: Error) => {
      toast({ title: "Error Saving Currency", description: error.message || "Could not save currency preference.", variant: "destructive" });
    },
  });

  const addCategoryMutation = useMutation({
    mutationFn: (categoryData: NewCategoryData) => {
      if (!user?.uid) throw new Error("User not authenticated");
      return addCategory(user.uid, categoryData);
    },
    onSuccess: () => {
      toast({ title: "Category Added", description: "New category successfully created." });
      queryClient.invalidateQueries({ queryKey: ['userCategories', user?.uid] });
      setNewCategoryName('');
    },
    onError: (error: Error) => {
      toast({ title: "Error Adding Category", description: error.message || "Could not add category.", variant: "destructive" });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (categoryId: string) => {
      if (!user?.uid) throw new Error("User not authenticated");
      return deleteCategory(user.uid, categoryId);
    },
    onSuccess: () => {
      toast({ title: "Category Deleted", description: "Category successfully removed." });
      queryClient.invalidateQueries({ queryKey: ['userCategories', user?.uid] });
    },
    onError: (error: Error) => {
      toast({ title: "Error Deleting Category", description: error.message || "Could not delete category.", variant: "destructive" });
    },
  });

  const handleSaveProfile = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (profileName.trim() === '') {
      toast({ title: "Profile Error", description: "Name cannot be empty.", variant: "destructive"});
      return;
    }
    if (profileName !== user?.displayName) {
      profileMutation.mutate(profileName);
    } else {
      toast({ title: "Profile Unchanged", description: "No changes to save.", variant: "default" });
    }
  };

  const handleSaveNotificationPreferences = () => {
    const newSettings: NotificationSettings = { budgetAlerts, billReminders, dailySummary };
    notificationMutation.mutate(newSettings);
  };
  
  const handleThemeChange = (value: string) => {
    setTheme(value as 'light' | 'dark' | 'system');
  };
  
  const handleSaveAppearance = () => {
     toast({ title: "Appearance Updated", description: `Theme preference saved (${theme}).` });
     // Future: Could save theme to userSettings in Firestore here if cross-device sync is desired
  };

  const handleSaveCurrency = () => {
    if (selectedCurrency !== (userSettings?.currency || 'USD')) {
      currencyMutation.mutate(selectedCurrency);
    } else {
      toast({ title: "Currency Unchanged", description: "No changes to save.", variant: "default" });
    }
  };

  const handleAddCategory = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newCategoryName.trim()) {
      toast({ title: "Category Error", description: "Category name cannot be empty.", variant: "destructive" });
      return;
    }
    addCategoryMutation.mutate({ name: newCategoryName.trim(), type: newCategoryType });
  };

  const handleComingSoon = (featureName: string) => {
    toast({ title: "Feature Coming Soon", description: `${featureName} management will be available in a future update.`, variant: "default" });
  };
  
  console.log('[SettingsPage] Component Render Cycle State:');
  console.log('  Auth Loading:', authLoading);
  console.log('  User Exists:', !!user);
  console.log('  User Settings Loading:', settingsLoading);
  console.log('  User Settings Error:', settingsError?.message || 'null');
  console.log('  Categories Loading:', categoriesLoading);
  console.log('  Categories Error:', categoriesError?.message || 'null');


  if (authLoading) {
    return (
      <div className="container mx-auto flex flex-col items-center justify-center min-h-[calc(100vh-200px)] px-4 py-6 sm:px-6 lg:px-8">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading user information...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-10 text-center sm:px-6 lg:px-8">
        <PageHeader title="Settings" description="Manage your account, preferences, and application settings." />
        <p className="text-muted-foreground mt-6">Please log in to access settings.</p>
        <Button asChild className="mt-4">
          <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }

  if (settingsLoading || categoriesLoading) {
    return (
      <div className="container mx-auto flex flex-col items-center justify-center min-h-[calc(100vh-200px)] px-4 py-6 sm:px-6 lg:px-8">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading settings data...</p>
        {settingsLoading && <p className="text-sm text-muted-foreground">Fetching user preferences...</p>}
        {categoriesLoading && <p className="text-sm text-muted-foreground">Fetching categories...</p>}
      </div>
    );
  }

  if (settingsError) {
    return (
      <div className="container mx-auto space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        <PageHeader title="Settings" description="Manage your account, preferences, and application settings." />
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error loading user settings</AlertTitle>
          <AlertDescription>
            {settingsError.message || 'An unknown error occurred.'}
            {settingsError.code && ` (Code: ${settingsError.code})`}
            {settingsError.message?.includes('permissions') && " Please check Firestore security rules."}
            {settingsError.message?.includes('500') && " A server error occurred. Please check Firebase status or your Firestore data for inconsistencies."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (categoriesError) {
    return (
      <div className="container mx-auto space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        <PageHeader title="Settings" description="Manage your account, preferences, and application settings." />
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error loading categories</AlertTitle>
          <AlertDescription>
            {categoriesError.message || 'An unknown error occurred.'}
            {categoriesError.code && ` (Code: ${categoriesError.code})`}
            {categoriesError.message?.includes('permissions') && " Please check Firestore security rules."}
            {categoriesError.message?.includes('500') && " A server error occurred. Please check Firebase status or your Firestore data for inconsistencies."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const expenseCategories = categories?.filter(c => c.type === 'expense') || [];
  const incomeCategories = categories?.filter(c => c.type === 'income') || [];

  return (
    <div className="container mx-auto space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader title="Settings" description="Manage your account, preferences, and application settings." />

      <div className="grid gap-8 md:grid-cols-3">
        <div className="md:col-span-1">
          <h2 className="text-xl font-semibold mb-2">Navigation</h2>
          <nav className="space-y-1 sticky top-20">
            <SettingsNavLink href="#profile" icon={UserCircle} label="Profile" />
            <SettingsNavLink href="#notifications" icon={Bell} label="Notifications" />
            <SettingsNavLink href="#appearance" icon={Palette} label="Appearance" />
            <SettingsNavLink href="#currency" icon={DollarSign} label="Currency" />
            <SettingsNavLink href="#categories" icon={ListPlus} label="Categories" />
            <SettingsNavLink href="#accounts" icon={CreditCard} label="Accounts" />
            <SettingsNavLink href="#security" icon={Lock} label="Security" />
          </nav>
        </div>

        <div className="md:col-span-2 space-y-8">
          <Card id="profile" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><UserCircle className="mr-2 h-5 w-5 text-primary" />Profile Settings</CardTitle>
              <CardDescription>Update your personal information.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="space-y-1">
                  <Label htmlFor="name">Name</Label>
                  <Input 
                    id="name" 
                    value={profileName} 
                    onChange={(e) => setProfileName(e.target.value)} 
                    disabled={profileMutation.isPending}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={user?.email || ''} disabled />
                </div>
                <Button type="submit" disabled={profileMutation.isPending} className="w-full sm:w-auto">
                  {profileMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card id="notifications" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><Bell className="mr-2 h-5 w-5 text-primary" />Notification Preferences</CardTitle>
              <CardDescription>Manage how you receive alerts.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="budgetAlerts" className="flex flex-col space-y-1 flex-grow mr-4">
                  <span>Budget Alerts</span>
                  <span className="font-normal leading-snug text-muted-foreground">
                    Receive notifications when approaching or exceeding budget limits.
                  </span>
                </Label>
                <Switch 
                  id="budgetAlerts" 
                  checked={budgetAlerts} 
                  onCheckedChange={setBudgetAlerts}
                  disabled={notificationMutation.isPending}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="billReminders" className="flex flex-col space-y-1 flex-grow mr-4">
                  <span>Bill Reminders</span>
                  <span className="font-normal leading-snug text-muted-foreground">
                    Get reminders for upcoming bill payments.
                  </span>
                </Label>
                <Switch 
                  id="billReminders" 
                  checked={billReminders}
                  onCheckedChange={setBillReminders}
                  disabled={notificationMutation.isPending}
                />
              </div>
               <div className="flex items-center justify-between">
                <Label htmlFor="dailySummary" className="flex flex-col space-y-1 flex-grow mr-4">
                  <span>Daily Spending Summary</span>
                  <span className="font-normal leading-snug text-muted-foreground">
                    Get a summary of your spending at the end of each day.
                  </span>
                </Label>
                <Switch 
                  id="dailySummary" 
                  checked={dailySummary}
                  onCheckedChange={setDailySummary}
                  disabled={notificationMutation.isPending}
                />
              </div>
            </CardContent>
             <CardFooter>
                <Button type="button" onClick={handleSaveNotificationPreferences} disabled={notificationMutation.isPending} className="w-full sm:w-auto">
                    {notificationMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Save Preferences
                </Button>
            </CardFooter>
          </Card>

          <Card id="appearance" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><Palette className="mr-2 h-5 w-5 text-primary" />Appearance</CardTitle>
              <CardDescription>Customize the look and feel of the application.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="mb-2 block">Theme</Label>
                <RadioGroup value={theme} onValueChange={handleThemeChange} className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-4">
                  <div>
                    <RadioGroupItem value="light" id="light" className="peer sr-only" />
                    <Label htmlFor="light" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer">
                      Light
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="dark" id="dark" className="peer sr-only" />
                    <Label htmlFor="dark" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer">
                      Dark
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="system" id="system" className="peer sr-only" />
                    <Label htmlFor="system" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer">
                      System
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            </CardContent>
            <CardFooter>
                <Button onClick={handleSaveAppearance} className="w-full sm:w-auto"><Save className="mr-2 h-4 w-4" />Save Appearance</Button>
            </CardFooter>
          </Card>

          <Card id="currency" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><DollarSign className="mr-2 h-5 w-5 text-primary" />Currency Settings</CardTitle>
              <CardDescription>Set your preferred currency for the application display.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="currencySelect">Select Currency</Label>
                <Select
                  value={selectedCurrency}
                  onValueChange={setSelectedCurrency}
                  disabled={currencyMutation.isPending || settingsLoading}
                >
                  <SelectTrigger id="currencySelect" className="w-full sm:w-1/2">
                    <SelectValue placeholder="Select your currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPORTED_CURRENCIES.map((curr) => (
                      <SelectItem key={curr.code} value={curr.code}>
                        {curr.name} ({curr.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                 {userSettings?.currency !== selectedCurrency && <p className="text-xs text-muted-foreground">Current setting: {userSettings?.currency || 'USD'}</p>}
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={handleSaveCurrency} disabled={currencyMutation.isPending || settingsLoading} className="w-full sm:w-auto">
                {currencyMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Currency
              </Button>
            </CardFooter>
          </Card>
          
          <Card id="categories" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><ListPlus className="mr-2 h-5 w-5 text-primary" />Manage Categories</CardTitle>
              <CardDescription>Add, view, or delete your income and expense categories.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddCategory} className="flex flex-col gap-2 mb-6 sm:flex-row sm:items-end">
                <div className="flex-grow">
                  <Label htmlFor="newCategoryName">New Category Name</Label>
                  <Input 
                    id="newCategoryName" 
                    value={newCategoryName} 
                    onChange={(e) => setNewCategoryName(e.target.value)} 
                    placeholder="e.g., Groceries, Salary"
                    disabled={addCategoryMutation.isPending}
                  />
                </div>
                <div className="w-full sm:w-auto">
                  <Label htmlFor="newCategoryType">Type</Label>
                  <Select 
                    value={newCategoryType} 
                    onValueChange={(value) => setNewCategoryType(value as TransactionType)}
                    disabled={addCategoryMutation.isPending}
                  >
                    <SelectTrigger id="newCategoryType" className="w-full sm:w-[120px]">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="income">Income</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={addCategoryMutation.isPending} className="w-full sm:w-auto">
                  {addCategoryMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Add"}
                </Button>
              </form>
              
              <>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">Expense Categories</h4>
                    {expenseCategories.length > 0 ? (
                      <ul className="space-y-2">
                        {expenseCategories.map(cat => (
                          <li key={cat.id} className="flex justify-between items-center p-2 border rounded-md">
                            <span>{cat.name}</span>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" disabled={deleteCategoryMutation.isPending && deleteCategoryMutation.variables === cat.id}>
                                  {deleteCategoryMutation.isPending && deleteCategoryMutation.variables === cat.id ? <Loader2 className="h-4 w-4 animate-spin"/> : <Trash2 className="h-4 w-4"/>}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Category "{cat.name}"?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This action cannot be undone. Transactions using this category will not be automatically reassigned.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteCategoryMutation.mutate(cat.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="text-muted-foreground">No expense categories yet.</p>}
                  </div>
                  <Separator />
                  <div>
                    <h4 className="font-semibold mb-2 text-lg">Income Categories</h4>
                    {incomeCategories.length > 0 ? (
                      <ul className="space-y-2">
                        {incomeCategories.map(cat => (
                          <li key={cat.id} className="flex justify-between items-center p-2 border rounded-md">
                            <span>{cat.name}</span>
                              <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" disabled={deleteCategoryMutation.isPending && deleteCategoryMutation.variables === cat.id}>
                                  {deleteCategoryMutation.isPending && deleteCategoryMutation.variables === cat.id ? <Loader2 className="h-4 w-4 animate-spin"/> : <Trash2 className="h-4 w-4"/>}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Category "{cat.name}"?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This action cannot be undone. Transactions using this category will not be automatically reassigned.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteCategoryMutation.mutate(cat.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="text-muted-foreground">No income categories yet.</p>}
                  </div>
                </div>
                {(!expenseCategories.length && !incomeCategories.length && !categoriesLoading) && (
                    <p className="text-muted-foreground text-center mt-4">You haven't added any categories. Add some to get started!</p>
                )}
              </>
            </CardContent>
          </Card>

          <Card id="accounts" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><CreditCard className="mr-2 h-5 w-5 text-primary" />Manage Accounts</CardTitle>
              <CardDescription>Link and manage your financial accounts (e.g., bank, credit cards).</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground mb-4">Securely connect your financial accounts to automatically import transactions or manage manual accounts.</p>
                <Button onClick={() => handleComingSoon('Account Management')} className="w-full sm:w-auto"><CreditCard className="mr-2 h-4 w-4"/>Manage Accounts</Button>
            </CardContent>
          </Card>

          <Card id="security" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><Lock className="mr-2 h-5 w-5 text-primary" />Security Settings</CardTitle>
              <CardDescription>Manage your account security options.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="changePassword">Change Password</Label>
                <Button id="changePassword" variant="outline" className="mt-1 w-full sm:w-auto" onClick={() => handleComingSoon('Change Password')}>Change Your Password</Button>
              </div>
              <Separator />
              <div>
                 <Label htmlFor="twoFactor" className="flex flex-col space-y-1 mb-2">
                  <span>Two-Factor Authentication (2FA)</span>
                  <span className="font-normal leading-snug text-muted-foreground">
                    Add an extra layer of security to your account.
                  </span>
                </Label>
                <div className="flex flex-col items-start gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center">
                        <ShieldCheck className="mr-2 h-5 w-5 text-green-500"/> 
                        <span>2FA Status: Not Configured</span>
                    </div>
                    <Button variant="outline" onClick={() => handleComingSoon('Two-Factor Authentication')} className="w-full sm:w-auto">Enable 2FA</Button>
                </div>
              </div>
               <p className="text-sm text-muted-foreground">More security options will be available soon.</p>
            </CardContent>
             <CardFooter>
                <Button onClick={() => handleComingSoon('Security Settings Save')} disabled className="w-full sm:w-auto"><Save className="mr-2 h-4 w-4" />Save Security Settings</Button>
             </CardFooter>
          </Card>

        </div>
      </div>
    </div>
  );
}
