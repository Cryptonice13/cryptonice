import { Link } from "react-router-dom";
import { Mail, MessageSquareOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { loginPath } from "@/lib/redirect";

// Set a real sales address here to enable the prefilled email action.
const SALES_EMAIL: string | null = null;

const mailto = SALES_EMAIL
  ? `mailto:${SALES_EMAIL}?subject=${encodeURIComponent("CryptoNice Enterprise inquiry")}&body=${encodeURIComponent("Hi CryptoNice team,\n\nI'd like to learn more about Enterprise credit options.\n\nTeam size:\nExpected monthly usage:\n")}`
  : null;

export default function ContactSalesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] rounded-lg sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Contact Sales</DialogTitle>
          <DialogDescription>Questions about higher-volume CryptoNice usage.</DialogDescription>
        </DialogHeader>
        {mailto ? (
          <p className="text-sm text-muted-foreground">
            Email us at <span className="text-foreground">{SALES_EMAIL}</span> and include your team size and expected usage.
          </p>
        ) : (
          <div className="flex gap-3 rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            <MessageSquareOff className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              A sales contact channel is not available yet. You can start with a free account and add the Enterprise credit pack from the Credits page once you are signed in.
            </p>
          </div>
        )}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          {mailto ? (
            <Button asChild className="button-gradient">
              <a href={mailto}><Mail className="mr-2 h-4 w-4" />Email sales</a>
            </Button>
          ) : (
            <Button asChild className="button-gradient">
              <Link to={loginPath("/credits")}>Go to Credits</Link>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
