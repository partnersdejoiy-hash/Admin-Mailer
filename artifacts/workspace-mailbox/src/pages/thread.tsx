import React, { useEffect } from "react";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { 
  ArrowLeft, 
  Star, 
  Trash2, 
  Reply, 
  MoreVertical, 
  FolderInput,
  Paperclip,
  Download,
  Loader2,
  Send
} from "lucide-react";
import { 
  useGetMessage, 
  useReplyToMessage, 
  useDeleteMessage, 
  useStarMessage, 
  useUnstarMessage,
  useMarkMessageRead,
  useMoveMessage,
  getListMessagesQueryKey,
  getGetMailboxStatsQueryKey,
  getGetMessageQueryKey,
  useGetCurrentUser,
  useListFolders
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

interface ThreadPageProps {
  id: number;
}

export default function ThreadPage({ id }: ThreadPageProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [replyText, setReplyText] = React.useState("");
  const [isReplying, setIsReplying] = React.useState(false);
  const replyRef = React.useRef<HTMLDivElement>(null);

  const { data: user } = useGetCurrentUser();
  const { data: foldersData } = useListFolders();
  
  const { data: message, isLoading, error } = useGetMessage(id, { 
    query: { 
      enabled: !!id,
      queryKey: getGetMessageQueryKey(id)
    } 
  });

  const markReadMutation = useMarkMessageRead();
  const starMutation = useStarMessage();
  const unstarMutation = useUnstarMessage();
  const deleteMutation = useDeleteMessage();
  const moveMutation = useMoveMessage();
  const replyMutation = useReplyToMessage();

  // Mark as read when opened
  useEffect(() => {
    if (message && !message.isRead && !markReadMutation.isPending) {
      markReadMutation.mutate({ messageId: id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetMailboxStatsQueryKey() });
          queryClient.setQueryData(getGetMessageQueryKey(id), (old: any) => 
            old ? { ...old, isRead: true } : old
          );
        }
      });
    }
  }, [message?.id, message?.isRead]);

  const handleStar = () => {
    if (!message) return;
    const action = message.isStarred ? unstarMutation : starMutation;
    action.mutate({ messageId: id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMailboxStatsQueryKey() });
        queryClient.setQueryData(getGetMessageQueryKey(id), (old: any) => 
          old ? { ...old, isStarred: !message.isStarred } : old
        );
      }
    });
  };

  const handleDelete = () => {
    deleteMutation.mutate({ messageId: id }, {
      onSuccess: () => {
        toast({ title: "Message deleted" });
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMailboxStatsQueryKey() });
        setLocation("/");
      }
    });
  };

  const handleMove = (folder: any, folderId?: number) => {
    moveMutation.mutate({ 
      messageId: id, 
      data: { folder, folderId } 
    }, {
      onSuccess: () => {
        toast({ title: `Moved to ${folder || 'folder'}` });
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMailboxStatsQueryKey() });
        setLocation("/");
      }
    });
  };

  const handleReplySubmit = () => {
    if (!replyText.trim()) return;
    
    replyMutation.mutate({
      messageId: id,
      data: { body: replyText }
    }, {
      onSuccess: () => {
        toast({ title: "Reply sent" });
        setReplyText("");
        setIsReplying(false);
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMailboxStatsQueryKey() });
        setLocation("/sent");
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="h-14 border-b flex items-center px-4">
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
        <div className="p-6 max-w-4xl mx-auto w-full space-y-6">
          <Skeleton className="h-8 w-3/4" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
          <div className="space-y-4 pt-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/6" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !message) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
          <MoreVertical className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold mb-2">Message not found</h2>
        <p className="text-muted-foreground mb-6">The message you're looking for might have been deleted or doesn't exist.</p>
        <Button onClick={() => setLocation("/")}>Back to Inbox</Button>
      </div>
    );
  }

  const isSent = message.senderId === user?.id;
  const initial = message.senderName ? message.senderName.charAt(0).toUpperCase() : "?";
  const date = new Date(message.createdAt);

  return (
    <div className="flex flex-col h-full bg-background relative">
      <div className="border-b px-4 py-3 flex items-center justify-between bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50 sticky top-0 z-10 shrink-0">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="h-9 w-9 rounded-full">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="h-4 w-[1px] bg-border mx-1 hidden sm:block" />
          <div className="hidden sm:flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" onClick={handleDelete}>
              <Trash2 className="h-4 w-4 text-muted-foreground" />
            </Button>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" onClick={() => handleMove("trash")}>
              <FolderInput className="h-4 w-4 text-muted-foreground" />
            </Button>
            <Button variant="ghost" size="icon" className={`h-9 w-9 rounded-full ${message.isStarred ? 'text-yellow-500' : 'text-muted-foreground'}`} onClick={handleStar}>
              <Star className="h-4 w-4" fill={message.isStarred ? "currentColor" : "none"} />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground mr-2">{format(date, "MMM d, yyyy, h:mm a")}</span>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full">
                <MoreVertical className="h-4 w-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => { setIsReplying(true); setTimeout(() => replyRef.current?.scrollIntoView({ behavior: 'smooth' }), 100); }}>
                <Reply className="h-4 w-4 mr-2" /> Reply
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleStar}>
                <Star className="h-4 w-4 mr-2" fill={message.isStarred ? "currentColor" : "none"} /> 
                {message.isStarred ? "Unstar" : "Star"} message
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <FolderInput className="h-4 w-4 mr-2" /> Move to
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem onClick={() => handleMove("inbox")}>Inbox</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleMove("trash")}>Trash</DropdownMenuItem>
                  {foldersData?.folders?.length ? (
                    <>
                      <DropdownMenuSeparator />
                      {foldersData.folders.map(f => (
                        <DropdownMenuItem key={f.id} onClick={() => handleMove(undefined, f.id)}>
                          {f.name}
                        </DropdownMenuItem>
                      ))}
                    </>
                  ) : null}
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleDelete} className="text-destructive focus:text-destructive">
                <Trash2 className="h-4 w-4 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <ScrollArea className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-4xl mx-auto pb-24">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-semibold text-foreground tracking-tight leading-tight">
              {message.subject || "(No subject)"}
              {message.folder !== "inbox" && (
                <span className="ml-3 inline-flex items-center rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-border/50 uppercase tracking-wider align-middle">
                  {message.folder}
                </span>
              )}
            </h1>
          </div>

          <div className="bg-card rounded-xl border shadow-sm p-5 sm:p-6 mb-6">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-12 w-12 border shadow-sm">
                  <AvatarFallback className="bg-primary/10 text-primary text-lg">
                    {initial}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{message.senderName || message.senderEmail}</span>
                    <span className="text-sm text-muted-foreground hidden sm:inline-block">&lt;{message.senderEmail}&gt;</span>
                  </div>
                  <div className="text-sm text-muted-foreground mt-0.5">
                    To: {isSent ? (message.recipientName || message.recipientEmail) : "me"} 
                    {message.recipientEmail && isSent && <span className="hidden sm:inline-block opacity-70 ml-1">&lt;{message.recipientEmail}&gt;</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-muted-foreground hover:text-foreground hidden sm:flex"
                  onClick={() => { setIsReplying(true); setTimeout(() => replyRef.current?.scrollIntoView({ behavior: 'smooth' }), 100); }}
                >
                  <Reply className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="prose prose-sm sm:prose-base dark:prose-invert max-w-none text-foreground/90 whitespace-pre-wrap leading-relaxed">
              {message.body}
            </div>

            {message.attachments && message.attachments.length > 0 && (
              <div className="mt-8 pt-6 border-t border-border/50">
                <h4 className="text-sm font-medium flex items-center gap-2 mb-4 text-muted-foreground">
                  <Paperclip className="h-4 w-4" /> {message.attachments.length} Attachments
                </h4>
                <div className="flex flex-wrap gap-3">
                  {message.attachments.map((file, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30 w-full sm:w-auto sm:min-w-[200px] group hover:bg-muted/50 transition-colors cursor-pointer">
                      <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        <Paperclip className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{file.name}</div>
                        <div className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <Download className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div ref={replyRef}>
            {isReplying ? (
              <div className="bg-card rounded-xl border shadow-sm p-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="flex items-center gap-3 mb-4">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">
                      {user?.displayName?.charAt(0).toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium text-sm">Replying to {message.senderName || message.senderEmail}</span>
                </div>
                
                <Textarea 
                  placeholder="Write your reply..." 
                  className="min-h-[150px] resize-none mb-4 bg-muted/30 border-muted-foreground/20 focus-visible:ring-primary/30" 
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  autoFocus
                />
                
                <div className="flex items-center justify-between">
                  <Button type="button" variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" onClick={() => setIsReplying(false)}>Cancel</Button>
                    <Button onClick={handleReplySubmit} disabled={!replyText.trim() || replyMutation.isPending} className="gap-2">
                      {replyMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      Send Reply
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <Button 
                variant="outline" 
                className="w-full sm:w-auto gap-2 border-dashed border-2 py-6 text-muted-foreground hover:text-foreground hover:border-border hover:bg-muted/30"
                onClick={() => setIsReplying(true)}
              >
                <Reply className="h-4 w-4" /> Click here to reply
              </Button>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
