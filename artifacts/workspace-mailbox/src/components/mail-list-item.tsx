import React from "react";
import { Link } from "wouter";
import { Star, MoreVertical, Trash2, FolderInput } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { Message } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface MailListItemProps {
  message: Message;
  currentUserId?: number;
  onStar: (id: number) => void;
  onUnstar: (id: number) => void;
  onDelete: (id: number) => void;
}

export function MailListItem({ message, currentUserId, onStar, onUnstar, onDelete }: MailListItemProps) {
  const isSent = message.senderId === currentUserId;
  const displayUser = isSent 
    ? { name: message.recipientName || message.recipientEmail, email: message.recipientEmail }
    : { name: message.senderName || message.senderEmail, email: message.senderEmail };
  
  const initial = displayUser.name ? displayUser.name.charAt(0).toUpperCase() : "?";
  
  const date = new Date(message.createdAt);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const timeString = isToday ? format(date, "h:mm a") : format(date, "MMM d");

  return (
    <div 
      className={`
        group flex items-center gap-4 py-3 px-4 border-b hover:bg-muted/50 transition-colors cursor-pointer relative
        ${!message.isRead ? 'bg-muted/20 font-medium' : 'text-muted-foreground'}
      `}
    >
      <div className="flex items-center gap-2 shrink-0">
        <button 
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            message.isStarred ? onUnstar(message.id) : onStar(message.id);
          }}
          className={`hover:bg-background rounded p-1 transition-colors ${message.isStarred ? 'text-yellow-400' : 'text-muted-foreground hover:text-foreground'}`}
        >
          <Star className="h-4 w-4" fill={message.isStarred ? "currentColor" : "none"} />
        </button>
        <Avatar className="h-8 w-8 ml-1">
          <AvatarFallback className={!message.isRead ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}>
            {initial}
          </AvatarFallback>
        </Avatar>
      </div>

      <Link href={`/message/${message.id}`} className="flex-1 flex items-center min-w-0 gap-4 overflow-hidden absolute inset-0 pl-24 pr-24">
        <div className="w-48 shrink-0 truncate">
          <span className={!message.isRead ? "text-foreground font-semibold" : "text-foreground"}>
            {isSent && <span className="text-muted-foreground mr-1">To:</span>}
            {displayUser.name || displayUser.email}
          </span>
        </div>
        
        <div className="flex-1 truncate hidden sm:block">
          <span className={!message.isRead ? "text-foreground font-medium" : "text-foreground"}>{message.subject || "(No subject)"}</span>
          <span className="mx-2 text-muted-foreground/50">-</span>
          <span className="text-muted-foreground">{message.body.substring(0, 100).replace(/<[^>]*>?/gm, '')}</span>
        </div>
      </Link>

      <div className="ml-auto flex items-center gap-2 shrink-0 z-10">
        <span className={`text-xs whitespace-nowrap ${!message.isRead ? "text-primary font-medium" : "text-muted-foreground"}`}>
          {timeString}
        </span>
        
        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDelete(message.id); }} className="text-destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
