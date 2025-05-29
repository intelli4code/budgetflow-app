md
# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Firebase Setup

This project is configured to use Firebase for authentication and database services.

1.  **Create a Firebase Project**: If you haven't already, create a project at [https://console.firebase.google.com/](https://console.firebase.google.com/).
2.  **Add a Web App**: In your Firebase project settings, add a new Web App.
3.  **Get Config**: Firebase will provide you with a configuration object. Copy these values.
4.  **Set Environment Variables**:
    *   Create a file named `.env.local` in the root of your project (if it doesn't exist already).
    *   Add the Firebase configuration values to `.env.local` like this, replacing `YOUR_..._VALUE` with your actual credentials:

        ```env
        NEXT_PUBLIC_FIREBASE_API_KEY=YOUR_API_KEY_VALUE
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_AUTH_DOMAIN_VALUE
        NEXT_PUBLIC_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID_VALUE
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_STORAGE_BUCKET_VALUE
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_MESSAGING_SENDER_ID_VALUE
        NEXT_PUBLIC_FIREBASE_APP_ID=YOUR_APP_ID_VALUE
        NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=YOUR_MEASUREMENT_ID_VALUE
        ```
5.  **Enable Authentication Methods**: In the Firebase console, go to "Authentication" -> "Sign-in method" and enable "Email/Password" and "Google" (or any other providers you wish to use).
6.  **Set up Firestore**: In the Firebase console, go to "Firestore Database" and create a database. Start in **test mode** for easier development initially, but remember to secure your rules before production.
    *   Default security rules for development (allows reads/writes if user is authenticated):
        ```
        rules_version = '2';
        service cloud.firestore {
          match /databases/{database}/documents {
            match /{document=**} {
              allow read, write: if request.auth != null;
            }
          }
        }
        ```

After setting these up, the application should be able to connect to your Firebase project.
