
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { UserCircle, Palette, Bell, Lock, ListPlus, CreditCard, Save, ShieldCheck, Loader2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/use-theme';
import type { NotificationSettings } from '@/types';
import { getUserSettings, updateUserNotificationSettings } from '@/lib/firebase/firestore';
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
  
  // State for notification preferences
  const [budgetAlerts, setBudgetAlerts] = React.useState(true);
  const [billReminders, setBillReminders] = React.useState(false);
  const [dailySummary, setDailySummary] = React.useState(true);

  React.useEffect(() => {
    if (user?.displayName) {
      setProfileName(user.displayName);
    }
  }, [user?.displayName]);

  // Fetch existing settings
  const { data: userSettings, isLoading: settingsLoading, error: settingsError } = useQuery<UserSettings | null, Error>({
    queryKey: ['userSettings', user?.uid],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve(null);
      return getUserSettings(user.uid);
    },
    enabled: !!user && !authLoading,
    onSuccess: (data) => {
      if (data?.notifications) {
        setBudgetAlerts(data.notifications.budgetAlerts);
        setBillReminders(data.notifications.billReminders);
        setDailySummary(data.notifications.dailySummary);
      }
      // Theme is handled by useTheme hook for immediate effect from localStorage
    }
  });

  const profileMutation = useMutation({
    mutationFn: async (newName: string) => {
      await updateUserProfileName(newName);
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


  const handleSaveProfile = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
    // Toast for theme is optional as it applies immediately
    toast({ title: "Appearance Updated", description: `Theme set to ${value}.`});
  };

  const handleComingSoon = (featureName: string) => {
    toast({ title: "Feature Coming Soon", description: `${featureName} management will be available in a future update.`, variant: "default" });
  };
  
  if (authLoading || (settingsLoading && user)) {
    return (
      <div className="container mx-auto space-y-8 flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading settings...</p>
      </div>
    );
  }

  if (settingsError) {
     return (
      <div className="container mx-auto space-y-8">
        <PageHeader title="Settings" description="Manage your account, preferences, and application settings." />
        <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error loading settings</AlertTitle>
            <AlertDescription>{settingsError.message}</AlertDescription>
        </Alert>
      </div>
    );
  }


  return (
    <div className="container mx-auto space-y-8">
      <PageHeader title="Settings" description="Manage your account, preferences, and application settings." />

      <div className="grid gap-8 md:grid-cols-3">
        <div className="md:col-span-1">
          <h2 className="text-xl font-semibold mb-2">Navigation</h2>
          <nav className="space-y-1 sticky top-20">
            <SettingsNavLink href="#profile" icon={UserCircle} label="Profile" />
            <SettingsNavLink href="#notifications" icon={Bell} label="Notifications" />
            <SettingsNavLink href="#appearance" icon={Palette} label="Appearance" />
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
                <Button type="submit" disabled={profileMutation.isPending}>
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
                <Label htmlFor="budgetAlerts" className="flex flex-col space-y-1">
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
                <Label htmlFor="billReminders" className="flex flex-col space-y-1">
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
                <Label htmlFor="dailySummary" className="flex flex-col space-y-1">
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
              <Button type="button" onClick={handleSaveNotificationPreferences} disabled={notificationMutation.isPending}>
                {notificationMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Preferences
              </Button>
            </CardContent>
          </Card>

          <Card id="appearance" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><Palette className="mr-2 h-5 w-5 text-primary" />Appearance</CardTitle>
              <CardDescription>Customize the look and feel of the application.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="mb-2 block">Theme</Label>
                <RadioGroup value={theme} onValueChange={handleThemeChange} className="grid grid-cols-3 gap-4">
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
              {/* "Save Appearance" button is mostly for show as theme changes immediately via localStorage */}
              {/* <Button type="button" onClick={() => toast({ title: "Appearance Updated", description: "Theme preferences applied."})}>
                <Save className="mr-2 h-4 w-4" />Save Appearance (Theme applies instantly)
              </Button> */}
            </CardContent>
          </Card>
          
          <Card id="categories" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><ListPlus className="mr-2 h-5 w-5 text-primary" />Manage Categories</CardTitle>
              <CardDescription>Customize your transaction categories for income and expenses.</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground mb-4">View, add, edit, or delete your spending and income categories. This helps in accurate tracking and analysis.</p>
                <Button onClick={() => handleComingSoon('Category Management')}><ListPlus className="mr-2 h-4 w-4"/>Manage Categories</Button>
            </CardContent>
          </Card>

          <Card id="accounts" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><CreditCard className="mr-2 h-5 w-5 text-primary" />Manage Accounts</CardTitle>
              <CardDescription>Link and manage your financial accounts (e.g., bank, credit cards).</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground mb-4">Securely connect your financial accounts to automatically import transactions or manage manual accounts.</p>
                <Button onClick={() => handleComingSoon('Account Management')}><CreditCard className="mr-2 h-4 w-4"/>Manage Accounts</Button>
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
                <div className="flex items-center justify-between p-3 border rounded-md">
                    <div className="flex items-center">
                        <ShieldCheck className="mr-2 h-5 w-5 text-green-500"/> 
                        <span>2FA Status: Not Configured</span>
                    </div>
                    <Button variant="outline" onClick={() => handleComingSoon('Two-Factor Authentication')}>Enable 2FA</Button>
                </div>
              </div>
               <p className="text-sm text-muted-foreground">More security options will be available soon.</p>
            </CardContent>
             <CardFooter>
                <Button onClick={() => handleComingSoon('Security Settings Save')} disabled><Save className="mr-2 h-4 w-4" />Save Security Settings</Button>
             </CardFooter>
          </Card>

        </div>
      </div>
    </div>
  );
}
