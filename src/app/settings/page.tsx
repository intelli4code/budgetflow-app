
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { UserCircle, Palette, Bell, Lock, ListPlus, CreditCard, Save, ShieldCheck } from "lucide-react";
import Link from "next/link"; // Import Link for navigation
import { useToast } from "@/hooks/use-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface NavLinkProps {
  href: string;
  icon: React.ElementType;
  label: string;
}

const SettingsNavLink: React.FC<NavLinkProps> = ({ href, icon: Icon, label }) => (
  <Button variant="ghost" className="w-full justify-start" asChild>
    <Link href={href}>
      <Icon className="mr-2 h-4 w-4" /> {label}
    </Link>
  </Button>
);

export default function SettingsPage() {
  const { toast } = useToast();

  const handleSaveProfile = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // In a real app, you'd save to Firestore here
    toast({ title: "Profile Saved", description: "Your profile information has been updated." });
  };

  const handleSaveNotificationPreferences = () => {
    // In a real app, you'd save to Firestore here
    toast({ title: "Preferences Saved", description: "Notification preferences have been updated." });
  };

  const handleSaveAppearance = () => {
    // In a real app, you'd save theme preference to localStorage/context/Firestore
    toast({ title: "Appearance Saved", description: "Theme settings have been updated." });
  };
  
  const handleComingSoon = (featureName: string) => {
    toast({ title: "Feature Coming Soon", description: `${featureName} management will be available in a future update.`, variant: "default" });
  };

  return (
    <div className="container mx-auto space-y-8">
      <PageHeader title="Settings" description="Manage your account, preferences, and application settings." />

      <div className="grid gap-8 md:grid-cols-3">
        <div className="md:col-span-1">
          <h2 className="text-xl font-semibold mb-2">Navigation</h2>
          <nav className="space-y-1 sticky top-20"> {/* Added sticky for better UX on scroll */}
            <SettingsNavLink href="#profile" icon={UserCircle} label="Profile" />
            <SettingsNavLink href="#notifications" icon={Bell} label="Notifications" />
            <SettingsNavLink href="#appearance" icon={Palette} label="Appearance" />
            <SettingsNavLink href="#categories" icon={ListPlus} label="Categories" />
            <SettingsNavLink href="#accounts" icon={CreditCard} label="Accounts" />
            <SettingsNavLink href="#security" icon={Lock} label="Security" />
          </nav>
        </div>

        <div className="md:col-span-2 space-y-8">
          <Card id="profile" className="shadow-lg scroll-mt-20"> {/* Added scroll-mt for sticky header offset */}
            <CardHeader>
              <CardTitle className="flex items-center"><UserCircle className="mr-2 h-5 w-5 text-primary" />Profile Settings</CardTitle>
              <CardDescription>Update your personal information.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="space-y-1">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" defaultValue="Demo User" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" defaultValue="demo@budgetflow.app" disabled /> {/* Email usually not editable directly */}
                </div>
                <Button type="submit"><Save className="mr-2 h-4 w-4" />Save Profile</Button>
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
                <Switch id="budgetAlerts" defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="billReminders" className="flex flex-col space-y-1">
                  <span>Bill Reminders</span>
                  <span className="font-normal leading-snug text-muted-foreground">
                    Get reminders for upcoming bill payments.
                  </span>
                </Label>
                <Switch id="billReminders" />
              </div>
               <div className="flex items-center justify-between">
                <Label htmlFor="dailySummary" className="flex flex-col space-y-1">
                  <span>Daily Spending Summary</span>
                  <span className="font-normal leading-snug text-muted-foreground">
                    Get a summary of your spending at the end of each day.
                  </span>
                </Label>
                <Switch id="dailySummary" defaultChecked />
              </div>
              <Button type="button" onClick={handleSaveNotificationPreferences}><Save className="mr-2 h-4 w-4" />Save Preferences</Button>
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
                <RadioGroup defaultValue="system" className="grid grid-cols-3 gap-4">
                  <div>
                    <RadioGroupItem value="light" id="light" className="peer sr-only" />
                    <Label htmlFor="light" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                      Light
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="dark" id="dark" className="peer sr-only" />
                    <Label htmlFor="dark" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                      Dark
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="system" id="system" className="peer sr-only" />
                    <Label htmlFor="system" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                      System
                    </Label>
                  </div>
                </RadioGroup>
                 <p className="text-sm text-muted-foreground mt-2">Actual theme switching logic is not yet implemented.</p>
              </div>
              <Button type="button" onClick={handleSaveAppearance}><Save className="mr-2 h-4 w-4" />Save Appearance</Button>
            </CardContent>
          </Card>
          
          <Card id="categories" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><ListPlus className="mr-2 h-5 w-5 text-primary" />Manage Categories</CardTitle>
              <CardDescription>Customize your transaction categories for income and expenses.</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground mb-4">View, add, edit, or delete your spending and income categories. This helps in accurate tracking and analysis.</p>
                <Button onClick={() => handleComingSoon('Category')}><ListPlus className="mr-2 h-4 w-4"/>Manage Categories</Button>
            </CardContent>
          </Card>

          <Card id="accounts" className="shadow-lg scroll-mt-20">
            <CardHeader>
              <CardTitle className="flex items-center"><CreditCard className="mr-2 h-5 w-5 text-primary" />Manage Accounts</CardTitle>
              <CardDescription>Link and manage your financial accounts (e.g., bank, credit cards).</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground mb-4">Securely connect your financial accounts to automatically import transactions or manage manual accounts.</p>
                <Button onClick={() => handleComingSoon('Account')}><CreditCard className="mr-2 h-4 w-4"/>Manage Accounts</Button>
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
                    <Button variant="outline" onClick={() => handleComingSoon('Two-Factor Authentication')} disabled>Enable 2FA</Button>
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

