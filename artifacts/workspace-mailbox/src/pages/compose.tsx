import React, { useRef, useState, KeyboardEvent } from "react";
import { useLocation } from "wouter";
import { 
  Send, X, Paperclip, Loader2, Bold, Italic, Underline, 
  Link2, Image, FileText, AlignLeft, List, Smile, Strikethrough, Quote
} from "lucide-react";
import { 
  useSendMessage, 
  useListUsers, 
  getListMessagesQueryKey,
  getGetMailboxStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type EmailTag = { label: string; email: string };

type User = { id: number; displayName: string; email: string; avatarUrl?: string | null };

function EmailTagInput({ 
  fieldLabel, 
  tags, 
  onTagsChange, 
  suggestions,
  rightSlot
}: { 
  fieldLabel: string; 
  tags: EmailTag[]; 
  onTagsChange: (tags: EmailTag[]) => void;
  suggestions: User[];
  rightSlot?: React.ReactNode;
}) {
  const [inputValue, setInputValue] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredSuggestions = inputValue.length > 0
    ? suggestions.filter(s =>
        (s.displayName.toLowerCase().includes(inputValue.toLowerCase()) ||
         s.email.toLowerCase().includes(inputValue.toLowerCase())) &&
        !tags.find(t => t.email === s.email)
      ).slice(0, 5)
    : [];

  const addTag = (email: string, name?: string) => {
    const trimmed = email.trim();
    if (!trimmed) return;
    if (tags.find(t => t.email === trimmed)) return;
    onTagsChange([...tags, { email: trimmed, label: name || trimmed }]);
    setInputValue("");
    setShowSuggestions(false);
  };

  const removeTag = (email: string) => {
    onTagsChange(tags.filter(t => t.email !== email));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === "Enter" || e.key === ",") && inputValue.trim()) {
      e.preventDefault();
      addTag(inputValue.replace(/,$/, "").trim());
    } else if (e.key === "Backspace" && !inputValue && tags.length > 0) {
      removeTag(tags[tags.length - 1].email);
    }
  };

  return (
    <div className="px-4 py-2.5 border-b border-border/40 flex items-start gap-2 relative focus-within:bg-muted/5 transition-colors">
      <span className="text-sm font-medium text-muted-foreground w-10 pt-1.5 shrink-0">{fieldLabel}:</span>
      <div 
        className="flex-1 flex flex-wrap gap-1.5 items-center min-h-[28px] cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        {tags.map(tag => (
          <Badge 
            key={tag.email} 
            variant="secondary" 
            className="gap-1 pr-1 text-xs font-normal h-6 max-w-[220px]"
          >
            <span className="truncate">
              {tag.label !== tag.email ? `${tag.label} <${tag.email}>` : tag.email}
            </span>
            <button 
              type="button" 
              onClick={(e) => { e.stopPropagation(); removeTag(tag.email); }}
              className="ml-0.5 rounded-full hover:bg-muted-foreground/20 p-0.5 shrink-0"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </Badge>
        ))}
        <input
          ref={inputRef}
          type="email"
          value={inputValue}
          onChange={e => { setInputValue(e.target.value); setShowSuggestions(true); }}
          onKeyDown={handleKeyDown}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          placeholder={tags.length === 0 ? "Type an email or name..." : ""}
          className="flex-1 min-w-[160px] bg-transparent text-sm outline-none placeholder:text-muted-foreground/40 py-0.5"
        />
      </div>
      {rightSlot && <div className="shrink-0 flex items-center gap-1 mt-0.5">{rightSlot}</div>}

      {showSuggestions && filteredSuggestions.length > 0 && (
        <div className="absolute top-full left-14 right-0 mt-1 bg-popover border border-border rounded-lg shadow-xl z-50 overflow-hidden">
          {filteredSuggestions.map(s => (
            <button
              key={s.email}
              type="button"
              className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/60 transition-colors"
              onMouseDown={() => addTag(s.email, s.displayName)}
            >
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarImage src={s.avatarUrl || ""} />
                <AvatarFallback className="text-xs bg-primary/10 text-primary">
                  {s.displayName.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="text-sm font-medium">{s.displayName}</div>
                <div className="text-xs text-muted-foreground">{s.email}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ToolbarBtn({ icon: Icon, label, onClick }: { icon: React.ElementType; label: string; onClick?: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          className="p-1.5 rounded hover:bg-muted/70 text-muted-foreground hover:text-foreground transition-colors"
        >
          <Icon className="h-4 w-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top"><p className="text-xs">{label}</p></TooltipContent>
    </Tooltip>
  );
}

export default function ComposePage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: usersData } = useListUsers({ limit: 100 });
  const sendMessageMutation = useSendMessage();
  
  const [toTags, setToTags] = useState<EmailTag[]>([]);
  const [ccTags, setCcTags] = useState<EmailTag[]>([]);
  const [bccTags, setBccTags] = useState<EmailTag[]>([]);
  const [subject, setSubject] = useState("");
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const users = usersData?.users || [];

  const execFormat = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    bodyRef.current?.focus();
  };

  const insertLink = () => {
    const url = prompt("Enter URL:");
    if (url) execFormat("createLink", url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const handleSubmit = () => {
    if (toTags.length === 0) {
      toast({ title: "Recipient required", description: "Please add at least one recipient.", variant: "destructive" });
      return;
    }
    if (!subject.trim()) {
      toast({ title: "Subject required", description: "Please enter a subject.", variant: "destructive" });
      return;
    }
    const bodyText = bodyRef.current?.innerText || "";
    if (!bodyText.trim()) {
      toast({ title: "Message required", description: "Please write a message.", variant: "destructive" });
      return;
    }

    const firstEmail = toTags[0].email;
    const matchedUser = users.find(u => u.email.toLowerCase() === firstEmail.toLowerCase());
    
    if (!matchedUser) {
      toast({ title: "User not found", description: `No internal user with email: ${firstEmail}`, variant: "destructive" });
      return;
    }

    sendMessageMutation.mutate({
      data: { recipientId: matchedUser.id, subject, body: bodyText }
    }, {
      onSuccess: () => {
        toast({ title: "Message sent", description: "Your message has been sent." });
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMailboxStatsQueryKey() });
        setLocation("/sent");
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to send. Please try again.", variant: "destructive" });
      }
    });
  };

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex flex-col h-full bg-background">
        {/* Header */}
        <div className="border-b px-6 py-3.5 flex items-center justify-between bg-card/50 sticky top-0 z-10 shrink-0">
          <h2 className="text-lg font-semibold tracking-tight">New Message</h2>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setLocation("/")} className="text-muted-foreground text-sm h-8">
              Discard
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setLocation("/")} className="h-8 w-8 rounded-full">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-3xl mx-auto">
            <div className="bg-card rounded-xl border shadow-sm overflow-visible">

              {/* To */}
              <EmailTagInput
                fieldLabel="To"
                tags={toTags}
                onTagsChange={setToTags}
                suggestions={users}
                rightSlot={
                  <>
                    {!showCc && (
                      <button type="button" onClick={() => setShowCc(true)} className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded hover:bg-muted transition-colors">
                        Cc
                      </button>
                    )}
                    {!showBcc && (
                      <button type="button" onClick={() => setShowBcc(true)} className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded hover:bg-muted transition-colors">
                        Bcc
                      </button>
                    )}
                  </>
                }
              />

              {/* Cc */}
              {showCc && (
                <EmailTagInput
                  fieldLabel="Cc"
                  tags={ccTags}
                  onTagsChange={setCcTags}
                  suggestions={users}
                  rightSlot={
                    <button type="button" onClick={() => { setShowCc(false); setCcTags([]); }} className="text-muted-foreground hover:text-foreground">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  }
                />
              )}

              {/* Bcc */}
              {showBcc && (
                <EmailTagInput
                  fieldLabel="Bcc"
                  tags={bccTags}
                  onTagsChange={setBccTags}
                  suggestions={users}
                  rightSlot={
                    <button type="button" onClick={() => { setShowBcc(false); setBccTags([]); }} className="text-muted-foreground hover:text-foreground">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  }
                />
              )}

              {/* Subject */}
              <div className="px-4 py-2.5 border-b border-border/40 flex items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground w-10 shrink-0">Sub:</span>
                <input
                  type="text"
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="Subject"
                  className="flex-1 bg-transparent text-sm font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground/40"
                />
              </div>

              {/* Rich text body */}
              <div className="px-5 py-4 min-h-[280px]">
                <div
                  ref={bodyRef}
                  contentEditable
                  suppressContentEditableWarning
                  className="min-h-[260px] text-sm leading-relaxed outline-none text-foreground [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-muted [&_blockquote]:pl-3 [&_blockquote]:italic empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground/40 empty:before:pointer-events-none"
                  data-placeholder="Write your message here..."
                />
              </div>

              {/* Attachments preview */}
              {attachments.length > 0 && (
                <div className="px-4 pb-3 flex flex-wrap gap-2 border-t border-border/30 pt-3">
                  {attachments.map((file, i) => (
                    <div key={i} className="flex items-center gap-1.5 bg-muted rounded-lg px-3 py-1.5 text-xs group">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="truncate max-w-[160px]">{file.name}</span>
                      <button 
                        type="button"
                        onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}
                        className="text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Formatting Toolbar + Send */}
              <div className="border-t border-border/40 px-3 py-2 flex items-center gap-0.5 flex-wrap bg-muted/20 rounded-b-xl">
                <ToolbarBtn icon={Bold} label="Bold (Ctrl+B)" onClick={() => execFormat("bold")} />
                <ToolbarBtn icon={Italic} label="Italic (Ctrl+I)" onClick={() => execFormat("italic")} />
                <ToolbarBtn icon={Underline} label="Underline (Ctrl+U)" onClick={() => execFormat("underline")} />
                <ToolbarBtn icon={Strikethrough} label="Strikethrough" onClick={() => execFormat("strikeThrough")} />
                <Separator orientation="vertical" className="h-4 mx-1 bg-border" />
                <ToolbarBtn icon={AlignLeft} label="Align Left" onClick={() => execFormat("justifyLeft")} />
                <ToolbarBtn icon={List} label="Bullet List" onClick={() => execFormat("insertUnorderedList")} />
                <ToolbarBtn icon={Quote} label="Quote" onClick={() => execFormat("formatBlock", "blockquote")} />
                <Separator orientation="vertical" className="h-4 mx-1 bg-border" />
                <ToolbarBtn icon={Link2} label="Insert Link" onClick={insertLink} />
                <ToolbarBtn icon={Image} label="Share Image / Doc" onClick={() => fileInputRef.current?.click()} />
                <ToolbarBtn icon={Paperclip} label="Attach File" onClick={() => fileInputRef.current?.click()} />
                <ToolbarBtn icon={Smile} label="Insert Emoji" />
                
                <div className="flex-1" />

                <Button 
                  type="button"
                  onClick={handleSubmit}
                  disabled={sendMessageMutation.isPending}
                  size="sm"
                  className="gap-2 px-5"
                >
                  {sendMessageMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Send
                </Button>
              </div>
            </div>

            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileChange} />
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
