'use client';

import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { UserCircle, Palette, Bell, Lock, ListPlus, CreditCard } from "lucide-react";

export default function SettingsPage() {
  // Mock form submit handler
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    alert("Settings saved (mock behavior)!");
  };

  return (
    <div className="container mx-auto space-y-8">
      <PageHeader title="Settings" description="Manage your account, preferences, and application settings." />

      <div className="grid gap-8 md:grid-cols-3">
        <div className="md:col-span-1">
          <h2 className="text-xl font-semibold">Navigation</h2>
          <nav className="mt-2 space-y-1">
            {/* In a real app, these would be links to sections or separate pages */}
            <Button variant="ghost" className="w-full justify-start"><UserCircle className="mr-2 h-4 w-4" /> Profile</Button>
            <Button variant="ghost" className="w-full justify-start"><Bell className="mr-2 h-4 w-4" /> Notifications</Button>
            <Button variant="ghost" className="w-full justify-start"><Palette className="mr-2 h-4 w-4" /> Appearance</Button>
            <Button variant="ghost" className="w-full justify-start"><ListPlus className="mr-2 h-4 w-4" /> Categories</Button>
            <Button variant="ghost" className="w-full justify-start"><CreditCard className="mr-2 h-4 w-4" /> Accounts</Button>
            <Button variant="ghost" className="w-full justify-start"><Lock className="mr-2 h-4 w-4" /> Security</Button>
          </nav>
        </div>

        <div className="md:col-span-2 space-y-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Profile Settings</CardTitle>
              <CardDescription>Update your personal information.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" defaultValue="Demo User" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" defaultValue="demo@budgetflow.app" />
                </div>
                <Button type="submit">Save Profile</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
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
              <Button type="button">Save Preferences</Button>
            </CardContent>
          </Card>
          
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Manage Categories</CardTitle>
              <CardDescription>Add, edit, or delete your spending categories. (Feature coming soon)</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">This section will allow you to customize your transaction categories.</p>
                <Button className="mt-4" disabled>Manage Categories</Button>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Manage Accounts</CardTitle>
              <CardDescription>Link and manage your financial accounts. (Feature coming soon)</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">Connect bank accounts, credit cards, and other financial sources.</p>
                <Button className="mt-4" disabled>Manage Accounts</Button>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
