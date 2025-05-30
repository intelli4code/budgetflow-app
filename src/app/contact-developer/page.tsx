
'use client';

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Instagram, Mail, MessageCircle, Github, Linkedin } from "lucide-react"; // Added more icons
import Link from "next/link";

// Define a type for social links for better organization
interface SocialLink {
  name: string;
  href: string;
  icon: React.ElementType;
  userHandle?: string;
  ariaLabel: string;
}

// Developer's social accounts - you can expand this list
const socialLinks: SocialLink[] = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/i_am_hamza_3/",
    icon: Instagram,
    userHandle: "@i_am_hamza_3",
    ariaLabel: "Follow Hamza Munir on Instagram",
  },
  // Add more social links here if needed, e.g.:
  // { name: "LinkedIn", href: "YOUR_LINKEDIN_URL", icon: Linkedin, userHandle: "Your LinkedIn", ariaLabel: "Connect with Hamza Munir on LinkedIn" },
  // { name: "GitHub", href: "YOUR_GITHUB_URL", icon: Github, userHandle: "Your GitHub", ariaLabel: "View Hamza Munir's projects on GitHub" },
];

const WHATSAPP_NUMBER = "+923057468644";
const WHATSAPP_MESSAGE = "Hello Hamza, I'd like to connect regarding the BudgetFlow app.";
const DEVELOPER_EMAIL = "infoatahamza@gmail.com";

export default function ContactDeveloperPage() {
  const whatsappLink = `https://wa.me/${WHATSAPP_NUMBER.replace(/\+/g, '')}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <PageHeader 
        title="Contact the Developer" 
        description="Get in touch with Hamza Munir, the creator of BudgetFlow." 
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center">
              <MessageCircle className="mr-3 h-6 w-6 text-primary" />
              Direct Contact
            </CardTitle>
            <CardDescription>Reach out directly for support or queries.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-2">WhatsApp</h3>
              <p className="text-muted-foreground mb-3">
                For quick questions or direct support, feel free to message on WhatsApp.
              </p>
              <Button asChild className="w-full sm:w-auto bg-green-500 hover:bg-green-600 text-white">
                <a href={whatsappLink} target="_blank" rel="noopener noreferrer">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="mr-2"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.149-.174.198-.298.297-.497.099-.198.05-.372-.025-.521-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.47.074-.742.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.206 5.077 4.487 2.981 1.281 3.555.976 4.204.918.649-.058 2.031-.825 2.325-1.641.294-.816.294-1.506.205-1.64Z"/></svg>
                  Chat on WhatsApp
                </a>
              </Button>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2">Email</h3>
              <p className="text-muted-foreground mb-3">
                For formal inquiries or if you prefer email:
              </p>
              <Button asChild variant="outline" className="w-full sm:w-auto">
                <a href={`mailto:${DEVELOPER_EMAIL}`}>
                  <Mail className="mr-2 h-4 w-4" /> {DEVELOPER_EMAIL}
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-3 h-6 w-6 text-primary"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
              Social Profiles
            </CardTitle>
            <CardDescription>Connect on social media.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {socialLinks.map((link) => (
              <a 
                key={link.name}
                href={link.href} 
                target="_blank" 
                rel="noopener noreferrer"
                aria-label={link.ariaLabel}
                className="flex items-center p-3 -m-3 space-x-3 rounded-lg hover:bg-muted transition-all duration-150 ease-in-out group"
              >
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <link.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{link.name}</p>
                  {link.userHandle && <p className="text-xs text-muted-foreground">{link.userHandle}</p>}
                </div>
              </a>
            ))}
             {socialLinks.length === 0 && (
                <p className="text-muted-foreground">No social profiles linked yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-lg mt-8">
        <CardHeader>
            <CardTitle>Feedback & Suggestions</CardTitle>
            <CardDescription>Your feedback helps improve BudgetFlow. If you have ideas or suggestions, please share!</CardDescription>
        </CardHeader>
        <CardContent>
            <p className="text-muted-foreground">You can use any of the contact methods above to provide feedback.</p>
        </CardContent>
      </Card>
    </div>
  );
}
