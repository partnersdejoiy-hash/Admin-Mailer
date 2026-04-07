import React, { useRef } from "react";
import { useLocation } from "wouter";
import { Sun, Moon, Check, ArrowLeft, Save } from "lucide-react";
import { useTheme, ACCENT_COLORS } from "@/hooks/use-theme";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";

export default function SettingsPage() {
  const [, setLocation] = useLocation();
  const { prefs, setPrefs } = useTheme();
  const { data: user } = useGetCurrentUser();
  const { toast } = useToast();
  const sigRef = useRef<HTMLDivElement>(null);

  const handleSaveSignature = () => {
    const html = sigRef.current?.innerHTML || "";
    setPrefs({ signature: html });
    toast({ title: "Signature saved", description: "Your email signature has been updated." });
  };

  return (
    <div className="flex flex-col h-full bg-background overflow-auto">
      {/* Header */}
      <div className="border-b px-4 sm:px-6 py-4 flex items-center gap-3 sticky top-0 bg-background/95 backdrop-blur z-10">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/")} className="h-8 w-8 shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-lg font-semibold">Settings</h1>
          <p className="text-xs text-muted-foreground hidden sm:block">Manage your preferences and account</p>
        </div>
      </div>

      <div className="flex-1 p-4 sm:p-6 max-w-2xl mx-auto w-full space-y-8">

        {/* Profile */}
        <section>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Profile</h2>
          <div className="bg-card rounded-xl border p-4 sm:p-5 flex items-center gap-4">
            <Avatar className="h-14 w-14 shrink-0">
              <AvatarImage src={user?.avatarUrl || ""} />
              <AvatarFallback className="bg-primary/10 text-primary text-lg">
                {user?.displayName?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-foreground">{user?.displayName || "Loading..."}</p>
              <p className="text-sm text-muted-foreground">{user?.email || ""}</p>
              <p className="text-xs text-primary mt-0.5 capitalize">{user?.role || ""}</p>
            </div>
          </div>
        </section>

        <Separator />

        {/* Appearance */}
        <section>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Appearance</h2>
          
          {/* Theme mode */}
          <div className="bg-card rounded-xl border p-4 sm:p-5 mb-4">
            <p className="text-sm font-medium mb-3">Color Mode</p>
            <div className="grid grid-cols-2 gap-3">
              {(["dark", "light"] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => setPrefs({ mode })}
                  className={`
                    relative flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left
                    ${prefs.mode === mode 
                      ? "border-primary bg-primary/10" 
                      : "border-border hover:border-border/80 hover:bg-muted/30"}
                  `}
                >
                  {mode === "dark" ? (
                    <Moon className="h-5 w-5 text-foreground/70" />
                  ) : (
                    <Sun className="h-5 w-5 text-foreground/70" />
                  )}
                  <div>
                    <p className="text-sm font-medium capitalize">{mode}</p>
                    <p className="text-xs text-muted-foreground">{mode === "dark" ? "Easy on the eyes" : "Classic & bright"}</p>
                  </div>
                  {prefs.mode === mode && (
                    <div className="absolute top-2.5 right-2.5 h-4 w-4 rounded-full bg-primary flex items-center justify-center">
                      <Check className="h-2.5 w-2.5 text-primary-foreground" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Accent color */}
          <div className="bg-card rounded-xl border p-4 sm:p-5">
            <p className="text-sm font-medium mb-3">Accent Color</p>
            <div className="flex flex-wrap gap-3">
              {ACCENT_COLORS.map(color => (
                <button
                  key={color.id}
                  onClick={() => setPrefs({ accent: color.id })}
                  title={color.label}
                  className={`
                    relative h-9 w-9 rounded-full transition-all hover:scale-110
                    ${prefs.accent === color.id ? "ring-2 ring-offset-2 ring-offset-card scale-110" : ""}
                  `}
                  style={{ 
                    backgroundColor: color.hex,
                    ringColor: color.hex
                  }}
                >
                  {prefs.accent === color.id && (
                    <Check className="h-4 w-4 text-white absolute inset-0 m-auto" />
                  )}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Selected: <span className="text-foreground font-medium capitalize">{prefs.accent}</span>
            </p>
          </div>
        </section>

        <Separator />

        {/* Email Signature */}
        <section>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Email Signature</h2>
          <div className="bg-card rounded-xl border p-4 sm:p-5">
            <p className="text-sm font-medium mb-1">Your signature</p>
            <p className="text-xs text-muted-foreground mb-3">
              Automatically appended to every email you compose. Supports rich text.
            </p>

            {/* Signature toolbar */}
            <div className="flex gap-1 mb-2 pb-2 border-b border-border/40 flex-wrap">
              {[
                { label: "B", cmd: "bold", title: "Bold" },
                { label: "I", cmd: "italic", title: "Italic" },
                { label: "U", cmd: "underline", title: "Underline" },
              ].map(({ label, cmd, title }) => (
                <button
                  key={cmd}
                  type="button"
                  title={title}
                  onMouseDown={e => { e.preventDefault(); document.execCommand(cmd, false); sigRef.current?.focus(); }}
                  className="px-2.5 py-1 text-sm font-medium rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                >
                  <span className={cmd === "bold" ? "font-bold" : cmd === "italic" ? "italic" : "underline"}>
                    {label}
                  </span>
                </button>
              ))}
              <button
                type="button"
                title="Insert Link"
                onMouseDown={e => {
                  e.preventDefault();
                  const url = prompt("Enter URL:");
                  if (url) { document.execCommand("createLink", false, url); sigRef.current?.focus(); }
                }}
                className="px-2.5 py-1 text-sm rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                Link
              </button>
            </div>

            <div
              ref={sigRef}
              contentEditable
              suppressContentEditableWarning
              dangerouslySetInnerHTML={{ __html: prefs.signature || "" }}
              className="min-h-[120px] text-sm outline-none leading-relaxed [&_a]:text-primary [&_a]:underline empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground/40"
              data-placeholder="e.g. Best regards,
Alice Johnson
Senior Engineer · Dejoiy Inc"
            />

            <div className="mt-4 flex justify-end">
              <Button size="sm" onClick={handleSaveSignature} className="gap-2">
                <Save className="h-3.5 w-3.5" />
                Save signature
              </Button>
            </div>
          </div>
        </section>

        <Separator />

        {/* About */}
        <section>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">About</h2>
          <div className="bg-card rounded-xl border p-4 sm:p-5 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Version</span>
              <span className="font-medium">1.0.0</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Platform</span>
              <span className="font-medium">Dejoiy Workspace</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Support</span>
              <a href="https://workplace.dejoiy.com/support" target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
                Get help
              </a>
            </div>
          </div>
        </section>

        <div className="pb-8" />
      </div>
    </div>
  );
}
