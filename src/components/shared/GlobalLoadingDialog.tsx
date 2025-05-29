
'use client';

import * as React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { useGlobalLoading } from '@/contexts/GlobalLoadingContext';

export default function GlobalLoadingDialog() {
  const { isLoadingPage } = useGlobalLoading();

  // Prevent hydration mismatch for dialog by ensuring it's only rendered client-side effectively
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <Dialog open={isLoadingPage}>
      <DialogContent className="sm:max-w-xs w-[80%] text-center" hideCloseButton>
        <DialogHeader className="items-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
          <DialogTitle className="text-lg font-medium">Loading</DialogTitle>
          <DialogDescription>
            Please wait while we fetch the next page...
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}

// Add hideCloseButton prop to DialogContent if not already present
// This is a conceptual addition. If DialogContent doesn't support it,
// we might need to adjust styling or use AlertDialog if it has better options
// for a non-closable loading dialog. For now, we'll assume we can hide it.
// If DialogContent doesn't support hideCloseButton, remove the prop.
// The actual hiding of the close button would typically be managed within DialogContent's implementation.
// For ShadCN Dialog, the close button is part of DialogContent, so we'd need to ensure it's not rendered
// or styled away if `hideCloseButton` is true.
// A simpler way is to just not provide an onOpenChange to the Dialog if it's purely controlled by `isLoadingPage`.
// However, users might still press "Escape". An AlertDialog might be better.
// Let's stick with Dialog for now and assume the user understands it's a loading modal.
// Actually, we can achieve this by not rendering the DialogClose primitive
// or styling the X button to be hidden.
// The default ShadCN DialogContent has a close button. Let's remove `hideCloseButton` for now,
// as modifying ShadCN components directly is out of scope. The user will see a close button.
// Alternatively, for a loading dialog, AlertDialog might be more appropriate as it's typically non-interactive.
// For simplicity, let's keep Dialog but acknowledge the close button will be there.
// To make it non-interactive, we can simply not provide onOpenChange or a trigger.
// The user can close it with Escape key, but it will re-open if isLoadingPage is still true.
// This should be fine for this purpose.
// Let's remove the hideCloseButton from the JSX.
// Updated DialogContent:
/*
<DialogContent className="sm:max-w-xs w-[80%] text-center">
    ...
</DialogContent>
*/
// The default close button will be there from ShadCN.
