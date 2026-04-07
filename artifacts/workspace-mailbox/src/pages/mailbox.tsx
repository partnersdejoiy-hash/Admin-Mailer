import React from "react";
import { 
  useListMessages, 
  useGetCurrentUser, 
  useStarMessage, 
  useUnstarMessage, 
  useDeleteMessage,
  getListMessagesQueryKey,
  getGetMailboxStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MailListItem } from "@/components/mail-list-item";
import { Skeleton } from "@/components/ui/skeleton";
import { Inbox } from "lucide-react";

interface MailboxPageProps {
  folder?: "inbox" | "sent" | "drafts" | "trash" | "starred" | "spam" | "archive";
  folderId?: number;
  labelId?: number;
}

export default function MailboxPage({ folder, folderId, labelId }: MailboxPageProps) {
  const queryClient = useQueryClient();
  const { data: user } = useGetCurrentUser();
  const { data, isLoading } = useListMessages({ 
    folder: folder as any,
    labelId,
    limit: 50 
  });

  const starMutation = useStarMessage();
  const unstarMutation = useUnstarMessage();
  const deleteMutation = useDeleteMessage();

  const handleStar = (id: number) => {
    starMutation.mutate({ messageId: id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMailboxStatsQueryKey() });
      }
    });
  };

  const handleUnstar = (id: number) => {
    unstarMutation.mutate({ messageId: id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMailboxStatsQueryKey() });
      }
    });
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ messageId: id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMailboxStatsQueryKey() });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <div className="border-b px-4 py-3 bg-muted/20">
          <Skeleton className="h-6 w-32" />
        </div>
        <div className="flex-1 p-4 space-y-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-8 w-8 rounded-full shrink-0" />
              <Skeleton className="h-4 w-48 shrink-0" />
              <Skeleton className="h-4 flex-1 hidden sm:block" />
              <Skeleton className="h-4 w-12 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const messages = data?.messages || [];
  const folderTitle = folder ? folder.charAt(0).toUpperCase() + folder.slice(1) : "Folder";

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="border-b px-6 py-3 flex items-center justify-between shrink-0 bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50 sticky top-0 z-10">
        <h2 className="text-lg font-semibold tracking-tight">{folderTitle}</h2>
        <span className="text-sm text-muted-foreground">{messages.length} messages</span>
      </div>

      <ScrollArea className="flex-1">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
            <div className="h-16 w-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
              <Inbox className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <h3 className="text-lg font-medium text-foreground">Nothing to see here</h3>
            <p className="text-sm text-muted-foreground max-w-[250px] mt-1">
              Your {folder || "folder"} is empty. New messages will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {messages.map((message) => (
              <MailListItem
                key={message.id}
                message={message as any}
                currentUserId={user?.id}
                onStar={handleStar}
                onUnstar={handleUnstar}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
