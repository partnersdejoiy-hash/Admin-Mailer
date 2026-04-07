import React from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Send, X, Paperclip, Loader2 } from "lucide-react";
import { 
  useSendMessage, 
  useListUsers, 
  getListMessagesQueryKey,
  getGetMailboxStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const formSchema = z.object({
  recipientId: z.string().min(1, "Recipient is required"),
  subject: z.string().min(1, "Subject is required"),
  body: z.string().min(1, "Message body is required"),
});

export default function ComposePage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: usersData, isLoading: usersLoading } = useListUsers({ limit: 100 });
  const sendMessageMutation = useSendMessage();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      recipientId: "",
      subject: "",
      body: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    sendMessageMutation.mutate({
      data: {
        recipientId: parseInt(values.recipientId, 10),
        subject: values.subject,
        body: values.body,
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Message sent",
          description: "Your message has been sent successfully.",
        });
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMailboxStatsQueryKey() });
        setLocation("/sent");
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to send message. Please try again.",
          variant: "destructive",
        });
      }
    });
  };

  const users = usersData?.users || [];

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="border-b px-6 py-4 flex items-center justify-between bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50 sticky top-0 z-10 shrink-0">
        <h2 className="text-xl font-semibold tracking-tight">New Message</h2>
        <Button variant="ghost" size="icon" onClick={() => setLocation("/")} className="h-8 w-8 rounded-full hover:bg-muted">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-3xl mx-auto">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="bg-card rounded-xl border shadow-sm p-1">
                <div className="px-4 py-3 border-b border-border/50 flex items-center gap-4 group focus-within:bg-muted/10 transition-colors rounded-t-lg">
                  <span className="text-sm font-medium text-muted-foreground w-16">To:</span>
                  <div className="flex-1">
                    <FormField
                      control={form.control}
                      name="recipientId"
                      render={({ field }) => (
                        <FormItem className="w-full">
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="border-0 shadow-none focus:ring-0 p-0 h-auto bg-transparent text-base">
                                <SelectValue placeholder="Select a recipient..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="max-h-[300px]">
                              {usersLoading ? (
                                <div className="p-2 text-sm text-muted-foreground text-center">Loading users...</div>
                              ) : users.length === 0 ? (
                                <div className="p-2 text-sm text-muted-foreground text-center">No users found</div>
                              ) : (
                                users.map(user => (
                                  <SelectItem key={user.id} value={user.id.toString()} className="py-2 cursor-pointer">
                                    <div className="flex items-center gap-3">
                                      <Avatar className="h-6 w-6">
                                        <AvatarImage src={user.avatarUrl || ""} />
                                        <AvatarFallback className="text-xs bg-primary/10 text-primary">
                                          {user.displayName.charAt(0).toUpperCase()}
                                        </AvatarFallback>
                                      </Avatar>
                                      <div className="flex flex-col text-left">
                                        <span className="font-medium text-sm leading-none mb-1">{user.displayName}</span>
                                        <span className="text-xs text-muted-foreground leading-none">{user.email}</span>
                                      </div>
                                    </div>
                                  </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                          <FormMessage className="text-xs mt-1" />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className="px-4 py-3 border-b border-border/50 flex items-center gap-4 group focus-within:bg-muted/10 transition-colors">
                  <span className="text-sm font-medium text-muted-foreground w-16">Subject:</span>
                  <div className="flex-1">
                    <FormField
                      control={form.control}
                      name="subject"
                      render={({ field }) => (
                        <FormItem className="w-full">
                          <FormControl>
                            <Input 
                              placeholder="What is this about?" 
                              {...field} 
                              className="border-0 shadow-none focus-visible:ring-0 p-0 h-auto bg-transparent text-base font-medium placeholder:font-normal" 
                            />
                          </FormControl>
                          <FormMessage className="text-xs mt-1" />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className="p-4 group focus-within:bg-muted/5 transition-colors rounded-b-lg">
                  <FormField
                    control={form.control}
                    name="body"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Textarea 
                            placeholder="Write your message here..." 
                            className="min-h-[300px] border-0 shadow-none focus-visible:ring-0 p-0 resize-none bg-transparent text-base leading-relaxed" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage className="text-xs mt-1" />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button type="button" variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                  <Paperclip className="h-5 w-5" />
                </Button>
                
                <div className="flex items-center gap-3">
                  <Button type="button" variant="ghost" onClick={() => setLocation("/")}>
                    Discard
                  </Button>
                  <Button type="submit" disabled={sendMessageMutation.isPending} className="gap-2 px-6">
                    {sendMessageMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Send
                  </Button>
                </div>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
