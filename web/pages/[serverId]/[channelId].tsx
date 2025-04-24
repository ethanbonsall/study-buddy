/**
 * This page is the main chat page for a specific channel within a server. It displays
 * all messages in the channel and allows the user to send messages, reactions, and
 * attachments, as well as see these update in real time.
 *
 * The page contains the server channel sidebar and the server user sidebar.
 *
 * The page is loaded with two query parameters: `serverId` and `channelId`, which correspond
 * to the server and channel that the user is currently viewing.
 *
 * @author Ajay Gandecha <ajay@cs.unc.edu>
 * @author Jade Keegan <jade@cs.unc.edu>
 */
// Vercel
import MessageView from "@/components/server/message-view";
import { ServerChannelSidebar } from "@/components/server/server-channel-sidebar";
import ServerHeader from "@/components/server/server-header";
import { ServerUserSidebar } from "@/components/server/server-user-sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server-props";
import {
  DraftMessage,
  MessageReaction,
  Reaction,
} from "@/utils/supabase/models/message";
import { getChannels } from "@/utils/supabase/queries/channel";
import {
  addReactionToMessage,
  getPaginatedMessages,
  removeReactionFromMessage,
  sendMessage,
} from "@/utils/supabase/queries/message";
import { getServer, getServerMembers } from "@/utils/supabase/queries/server";
import { RealtimeChannel, User } from "@supabase/supabase-js";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ImageIcon, SmilePlus, Upload, X } from "lucide-react";
import { GetServerSidePropsContext } from "next";
import { useRouter } from "next/router";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import { useDebounce } from "use-debounce";
import { InView } from "react-intersection-observer";
import { toast } from "sonner";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import EmojiPopoverContent from "@/components/server/emoji-popover-content";
import { cn } from "@/lib/utils";
import {
  addMessageToCacheFn,
  deleteMessageFromCacheFn,
  updateMessageInCacheFn,
} from "@/utils/supabase/cache/message-cache";
import {
  addReactionToCacheFn,
  removeReactionFromCacheFn,
} from "@/utils/supabase/cache/reaction-cache";
import { getNotes } from "@/utils/supabase/queries/note";

export type ChannelPageProps = { user: User };
export default function ChannelPage({ user }: ChannelPageProps) {
  // Hook into utilities
  const queryUtils = useQueryClient();
  const router = useRouter();
  const supabase = createSupabaseComponentClient();

  // Extract the server and channel IDs from the query parameters.
  const { serverId, channelId } = router.query;

  // Fetch the currently selected server
  const { data: server } = useQuery({
    queryKey: ["server", serverId],
    queryFn: async () => {
      return await getServer(supabase, serverId as string);
    },
    enabled: !!serverId,
  });

  // Fetch the channels for the currently selected server
  const { data: channels } = useQuery({
    queryKey: ["channels", serverId],
    queryFn: async () => {
      return await getChannels(supabase, serverId as string);
    },
    enabled: !!serverId,
  });

  // Fetch the messages for the currently selected channel
  // This query is paginated using infinite scrolling
  const { data: messages, fetchNextPage: fetchNext } = useInfiniteQuery({
    queryKey: ["messages", channelId],
    queryFn: async ({ pageParam = 0 }) => {
      return await getPaginatedMessages(
        supabase,
        channelId as string,
        pageParam
      );
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => pages.length * lastPage.length,
    enabled: !!channelId,
  });

  // Handle the filter query for messages
  // The `filterQuery` is used to store the text that the user has entered into the
  // message filter input. The `debouncedFilterQuery` is used to store the debounced
  // version of the `filterQuery`. This debounced query only changes at most once
  // every 500ms, and this is used to throttle the filter requests made to the
  // filter message query. So, even if 5 characters were typed in 500ms, only one
  // request would be made to the server rather than 5 for every character.
  const [filterQuery, setFilterQuery] = useState<string>("");
  const [debouncedFilterQuery] = useDebounce(filterQuery, 500);

  // Determine if any message filter is active
  const isFilterActive = debouncedFilterQuery.length > 0;

  // Fetch the filtered messages for the currently selected channel
  const { data: filteredMessages, fetchNextPage: filteredFetchNext } =
    useInfiniteQuery({
      queryKey: ["filteredMessages", channelId],
      queryFn: async ({ pageParam = 0 }) => {
        return await getPaginatedMessages(
          supabase,
          channelId as string,
          pageParam,
          debouncedFilterQuery
        );
      },
      initialPageParam: 0,
      getNextPageParam: (lastPage, pages) => pages.length * lastPage.length,
      enabled: !!channelId && isFilterActive,
    });

  // Fetch the members for the currently selected server
  const { data: members } = useQuery({
    queryKey: ["members", serverId],
    queryFn: async () => {
      return await getServerMembers(supabase, serverId as string);
    },
    enabled: !!serverId,
  });

  // The following methods are used for the optimistic updates of messages
  // and reactions by performing operations on the React Query cache that
  // stores loaded data. This ensures that the UX for sending / deleting
  // messages and reactions is immediate and the user is not waiting for
  // the network request to succeed before seeing the effect on the UI. Then,
  // if the network request succeeds, the client and server state are in sync
  // and no further fetches have to occur. If the network request fails, then
  // the optimistic update is rolled back and the cache is changed to its
  // previous state so that the state of the client and server data remain synced.
  //
  // Optimistic updating is a common pattern used in large scale applications and
  // makes apps feel significantly more responsive.
  //
  // These functions are memoized using `useCallback`, ensuring that they do not
  // get redefined every re-render unless an item it depends on (via the
  // dependency array) changes. This is important for performance reasons as
  // these functions are passed as dependencies to the `useEffect` hook and
  // we do not want the `useEffect` hook to re-run every time the component
  // re-renders.
  //
  // The specific implementation here makes use of higher order functions to
  // generate the functions that are used for optimistic updates using parameters
  // that are loaded in by the component.

  // This function is used for optimistically adding a new message when the
  // user posts a message.
  const addMessageToCache = useCallback(
    (newMessage: z.infer<typeof DraftMessage>) =>
      addMessageToCacheFn(queryUtils, channelId, members)(newMessage),
    [channelId, members, queryUtils]
  );

  // This function is used for optimistically updating a message when an
  // existing message is edited in some way (used for image uploads)
  const updateMessageInCache = useCallback(
    (updatedMessage: z.infer<typeof DraftMessage>) =>
      updateMessageInCacheFn(queryUtils, channelId, members)(updatedMessage),
    [channelId, members, queryUtils]
  );

  // This function is used for optimistically deleting a message when a message
  // is deleted (or for rolling back an optimistic insert that failed).
  const deleteMessageFromCache = useCallback(
    (messageId: string) =>
      deleteMessageFromCacheFn(queryUtils, channelId)(messageId),
    [channelId, queryUtils]
  );

  // This function is used for optimistically adding a reaction to a message
  // when a user adds a reaction to a message.
  const addReactionToCache = useCallback(
    (messageId: string, reaction: z.infer<typeof MessageReaction>) =>
      addReactionToCacheFn(queryUtils, channelId)(messageId, reaction),
    [channelId, queryUtils]
  );

  // This function is used for optimistically removing a reaction from a message
  // when a user removes a reaction from a message.
  const removeReactionFromCache = useCallback(
    (reactionId: string) =>
      removeReactionFromCacheFn(queryUtils, channelId)(reactionId),
    [channelId, queryUtils]
  );

  useEffect(() => {
    if (!channelId) return;

    const setupSubscription = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const userId = user?.id;

      const messageSubscription = supabase
        .channel(`messages:${channelId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "message" },
          (payload) => {
            const newMessage = payload.new as z.infer<typeof DraftMessage>;

            if (newMessage.author_id !== userId) {
              addMessageToCache(newMessage);
            }
          }
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "message" },
          (payload) => {
            const updatedMessage = payload.new as z.infer<typeof DraftMessage>;
            updateMessageInCache(updatedMessage);
          }
        )
        .on(
          "postgres_changes",
          { event: "DELETE", schema: "public", table: "message" },
          (payload) => {
            const deletedMessageId = payload.old.id as string;
            deleteMessageFromCache(deletedMessageId);
          }
        )
        .subscribe();

      const reactionSubscription = supabase
        .channel(`reactions:${channelId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "reaction" },
          (payload) => {
            const newReaction = payload.new as z.infer<typeof Reaction>;
            if (newReaction.profile_id !== userId) {
              addReactionToCache(newReaction.message_id, newReaction);
            }
          }
        )
        .on(
          "postgres_changes",
          { event: "DELETE", schema: "public", table: "reaction" },
          (payload) => {
            const deletedReactionId = payload.old.id as string;
            removeReactionFromCache(deletedReactionId);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(messageSubscription);
        supabase.removeChannel(reactionSubscription);
      };
    };

    const subscriptionCleanup = setupSubscription();

    return () => {
      subscriptionCleanup.then((cleanup) => cleanup());
    };
  }, [
    channelId,
    addReactionToCache,
    removeReactionFromCache,
    updateMessageInCache,
    addMessageToCache,
    deleteMessageFromCache,
    supabase,
  ]);

  // Store all of the users who are currently "online" (using the app). Here, we just
  // store user IDs.
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  // Define functions to handle how the online users state is muated when users join
  // and leave the app.
  const onUserJoin = (joiningUserIds: string[]) => {
    setOnlineUsers((prevUsers) => [...prevUsers, ...joiningUserIds]);
  };
  const onUserLeave = (leavingUserIds: string[]) => {
    setOnlineUsers((prevUsers) =>
      prevUsers.filter((user) => !leavingUserIds.includes(user))
    );
  };

  const alreadySubscribed = useRef(false);
  const presenceSubscriptionRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!supabase || !user?.id || !serverId) return;
    if (alreadySubscribed.current) return;

    alreadySubscribed.current = true;

    console.log("Setting up presence subscription with user ID:", user.id);
    const channelName = `presence-${serverId}`;

    const presenceSubscription = supabase.channel(channelName, {
      config: { presence: { key: user.id } },
    });

    presenceSubscription
      .on("presence", { event: "sync" }, () => {
        const state = presenceSubscription!.presenceState();
        console.log("Sync presence state:", state);
        setOnlineUsers(Object.keys(state));
      })
      .on("presence", { event: "join" }, ({ key }) => {
        console.log("User joined:", key);
        onUserJoin([key]);
      })
      .on("presence", { event: "leave" }, ({ key }) => {
        console.log("User left:", key);
        onUserLeave([key]);
      });

    presenceSubscription.subscribe((status) => {
      console.log("Subscription status:", status);

      if (status === "SUBSCRIBED") {
        console.log("Presence subscription successful.");
        presenceSubscription!.track({
          user_id: user.id,
          online_at: new Date().toISOString(),
        });
      }

      if (status === "CLOSED") {
        console.warn("Presence subscription closed.");
      }

      if (status === "TIMED_OUT") {
        console.warn("Presence subscription timed out.");
      }
    });

    presenceSubscriptionRef.current = presenceSubscription;

    return () => {
      console.log("Unsubscribing from presence channel.");
      alreadySubscribed.current = false;

      if (presenceSubscriptionRef.current) {
        supabase.removeChannel(presenceSubscriptionRef.current);
        presenceSubscriptionRef.current = null;
      }
    };
  }, [supabase, user?.id, serverId]);

  // Store all of the users who are currently "typing" in the channel. Here, we just
  // store user IDs. This is used to display a message to the user that someone is typing.
  const [typingUsers, setTypingUsers] = useState<string[]>([]);

  // Memoizing bc this might be computationally expensive over rerenders
  // Stores the text that should show up for the user when someone is typing based on the
  // number of users who are currently typing. Since this operation may be expensive (looking
  // up user data), it is memoized to prevent it from being recalculated on every render and
  // instead only recalculated when the variables it depends on change.
  const typingText = useMemo(() => {
    if (typingUsers.length === 0) {
      return "";
    }
    if (typingUsers.length === 1) {
      const typingUser = members?.find(
        (member) => member.id === typingUsers[0]
      );
      return `${typingUser?.display_name} is typing...`;
    }
    if (typingUsers.length > 3) {
      return `Several users are typing...`;
    }

    const typingUserNames = typingUsers.map((userId) => {
      const typingUser = members?.find((member) => member.id === userId);
      return typingUser?.display_name;
    });

    return `${typingUserNames.join(", ")} are typing...`;
  }, [typingUsers, members]);

  // Store whether the current user is typing. This is used to determine whether to send a message
  // to the correct Realtime channel that the user is typing.
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (!channelId || !user.id) return;

    let typingSubscription: RealtimeChannel | null = null;

    const setupSubscription = async () => {
      typingSubscription = supabase.channel(`channel-${channelId}`);

      typingSubscription
        .on("broadcast", { event: "typingStart" }, ({ payload }) => {
          const userId = payload.user_id;
          console.log("User started typing:", userId);
          if (userId === user.id) return;
          setTypingUsers((prevUsers) =>
            prevUsers.includes(userId) ? prevUsers : [...prevUsers, userId]
          );
        })
        .on("broadcast", { event: "typingEnd" }, ({ payload }) => {
          const userId = payload.user_id;
          console.log("User stopped typing:", userId);
          setTypingUsers((prevUsers) =>
            prevUsers.filter((id) => id !== userId)
          );
        });

      await typingSubscription.subscribe();
    };

    setupSubscription();

    return () => {
      if (typingSubscription) {
        supabase.removeChannel(typingSubscription);
        console.log("Unsubscribed from typing channel.");
      }
    };
  }, [channelId, supabase, user.id]);

  useEffect(() => {
    if (!channelId || !user.id) return;

    const sendTypingEvent = async () => {
      const eventType = isTyping ? "typingStart" : "typingEnd";
      await supabase.channel(`channel-${channelId}`).send({
        type: "broadcast",
        event: eventType,
        payload: { user_id: user.id },
      });
    };

    sendTypingEvent();
  }, [isTyping, channelId, user.id, supabase]);

  useEffect(() => {
    if (!serverId || !channelId) return;

    const setupUserChangeSubscription = async () => {
      const userChangeChannel = supabase.channel(`user-change`);

      userChangeChannel.on("broadcast", { event: "userStatusChange" }, () => {
        // Refetch members and messages to update online statuses and display names.
        queryUtils.refetchQueries({ queryKey: ["members", serverId] });
        queryUtils.refetchQueries({ queryKey: ["messages", channelId] });
      });

      await userChangeChannel.subscribe();

      return () => {
        supabase.removeChannel(userChangeChannel);
      };
    };

    const cleanupPromise = setupUserChangeSubscription();
    return () => {
      cleanupPromise.then((cleanup) => cleanup && cleanup());
    };
  }, [serverId, channelId, supabase, queryUtils]);

  // Create states to handle the user's draft message text.
  const [draftMessageText, setDraftMessageText] = useState<string>("");

  // Create states to handle selecting and uploading files.
  // The input ref points to the hidden HTML file input element that
  // can be "clicked" to open the file picker.
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // The selected file is the file that the user has selected to upload.
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // References to the message text area and the end of the message view so that
  // these elements can be referenced directly.
  const messageTextAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const messageEndRef = useRef<HTMLDivElement | null>(null);

  // This effect ensures that the message view scrolls to the bottom only when the first page loads.
  // This is necessary since our message view starts at the bottom, then scrolls upward!
  useEffect(() => {
    // Ensures that the message view scrolls to the bottom only when the first page loads.
    if (messages?.pages.length === 1 || filteredMessages?.pages.length === 1) {
      messageEndRef.current?.scrollIntoView();
    }
  }, [messageEndRef, messages, filteredMessages]);

  // This function handles what should happen whenever a key is pressed down in the message text area.
  // This function is used to handle the enter key press to send messages. Pressing enter when the text
  // area is focused should send the message. Pressing enter with shift should create a new line.
  //
  // Since this function is computationally expensive, it is memoized using `useCallback` to prevent
  // it from being recalculated on every render and instead only recalculated when the variables it
  // depends on change and it is passed as a dependency to the `useEffect` hook.
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Set the typing status of the user to true.
      setIsTyping(true);

      // If the user is typing and the message text area is focused and the enter key is pressed
      if (
        document.activeElement === messageTextAreaRef.current &&
        e.key === "Enter" &&
        !e.shiftKey
      ) {
        // Disables the default behavior of the enter key on the text area, preventing
        // the cursor from moving to the new line when sending a message.
        e.preventDefault();
        // Send a message if only it is not blank.
        if (draftMessageText.trim() !== "" || !!selectedFile) {
          // Create a draft message object with the current user's ID and the message text.
          const draftMessage = {
            id: uuidv4(),
            content: draftMessageText,
            author_id: user.id,
            channel_id: channelId as string,
            attachment_url: null,
            created_at: new Date(),
          };
          // Optimistically add the message to the cache so that the user can see that the message
          // appears immediately on the screen. If the message fails to send, this will be reverted.
          addMessageToCache(draftMessage);
          // Store the current message text and file in case the message fails to send.
          const pendingMessage = draftMessageText;
          const pendingFile = selectedFile;
          // Clear the message text and selected file, and set the user to not typing.
          setDraftMessageText("");
          setSelectedFile(null);
          setIsTyping(false);

          // Attempt to send the message to the server.
          sendMessage(supabase, draftMessage, selectedFile)
            // If it succeeds, update the message in the cache and scroll to the end of the message view.
            .then((postedMessage) => {
              updateMessageInCache(postedMessage);
              messageEndRef.current?.scrollIntoView();
            })
            // If it fails, alert the user and revert the message to the previous state.
            .catch(() => {
              toast("Message failed to send. Please try again.");
              deleteMessageFromCache(draftMessage.id);
              setDraftMessageText(pendingMessage);
              setSelectedFile(pendingFile);
              setIsTyping(true);
            });
        }
      }
    },
    [
      addMessageToCache,
      channelId,
      deleteMessageFromCache,
      draftMessageText,
      selectedFile,
      supabase,
      updateMessageInCache,
      user.id,
    ]
  );

  // This effect listens for key down events on the window and calls the `handleKeyDown` function.
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);

    // Cleanup function
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);

  // This function handles what should happen whenever the user adds a reaction to a message.
  const onReactionAddForMessage = (messageId: string) => (emoji: string) => {
    const id = uuidv4();
    // Add the reaction to the cache optimistically so that the user can see the reaction immediately.
    // If the reaction fails to send, this will be reverted.
    addReactionToCache(messageId, {
      id: id,
      reaction: emoji,
      profile_id: user.id,
    });
    // Attempt to add the reaction to the message on the server.
    addReactionToMessage(supabase, channelId as string, messageId, emoji).catch(
      () => {
        // If it fails, alert the user and revert the reaction to the previous state.
        removeReactionFromCache(id);
        toast("Failed to add reaction. Please try again.");
      }
    );
  };

  // This function handles what should happen whenever the user removes a reaction from a message.
  const onReactionRemoveForMessage = (messageId: string) => (emoji: string) => {
    // Find the reaction ID of the user's reaction to the message. This is required, unfortunately,
    // because Supabase Realtime DELETE events only send back the message ID and not the entire
    // item that was deleted.
    const idsToRemove = messages?.pages.flatMap((page) =>
      page.flatMap((message) =>
        message.id === messageId
          ? message.reactions
              .filter(
                (reaction) =>
                  reaction.reaction === emoji && reaction.profile_id === user.id
              )
              .map((reaction) => reaction.id)
          : []
      )
    );
    // Only delete a reaction if it has been found.
    if (idsToRemove && idsToRemove.length > 0) {
      // Optimistically remove the reaction from the cache so that the user can see the reaction
      // disappear immediately. If the reaction fails to delete, this will be reverted.
      const id = idsToRemove[0];
      removeReactionFromCache(id);
      // Attempt to remove the reaction from the message on the server.
      removeReactionFromMessage(supabase, messageId, emoji).catch(() => {
        // If it fails, alert the user and revert the reaction to the previous state.
        addReactionToCache(messageId, {
          id: id,
          reaction: emoji,
          profile_id: user.id,
        });
        toast("Failed to remove reaction. Please try again.");
      });
    }
  };
  const { data: notes } = useQuery({
    queryKey: ["note", serverId],
    queryFn: () => getNotes(supabase, serverId as string),
    enabled: !!serverId,
  });

  return (
    <div className="flex flex-col w-full h-screen max-h-screen overflow-hidden">
      <ServerHeader
        user={user}
        filterQuery={filterQuery}
        setFilterQuery={setFilterQuery}
        selectedServer={server ?? undefined}
        selectedChannel={channels?.find((c) => c.id === (channelId as string))}
      />
      <div className="flex flex-row grow">
        {/* Channel sidebar */}
        <ServerChannelSidebar
          user={user}
          channels={channels}
          notes={notes}
          selectedChannelId={!!channelId ? (channelId as string) : undefined}
        />
        <div className="flex flex-col grow max-h-[calc(100vh-56px)]">
          <ScrollArea
            className={cn(
              "flex flex-col grow",
              !!selectedFile ? "h-[calc(100vh-286px)]" : "h-[calc(100vh-238px)]"
            )}
          >
            {/* Note: The messages appear bottom-to-top because of `flex-col-reverse`.  */}
            <div className="flex flex-col-reverse grow p-3">
              <div ref={messageEndRef}></div>
              {/* If the filter is active, show the filter results. */}
              {isFilterActive &&
                filteredMessages?.pages.map((page) => {
                  return page.map((message, messageIndex) => {
                    return (
                      <Fragment key={message.id}>
                        {messageIndex === 45 && (
                          <InView
                            onChange={(inView, entry) => {
                              if (inView && entry.intersectionRatio > 0) {
                                filteredFetchNext();
                                entry.target.remove();
                              }
                            }}
                          ></InView>
                        )}
                        <MessageView
                          user={user}
                          channelMembers={members ?? []}
                          message={message}
                          onReactionAdd={onReactionAddForMessage(message.id)}
                          onReactionRemove={onReactionRemoveForMessage(
                            message.id
                          )}
                        />
                      </Fragment>
                    );
                  });
                })}
              {/* If no filter is active, show the regular results. */}
              {!isFilterActive &&
                messages?.pages.map((page) => {
                  return page.map((message, messageIndex) => {
                    return (
                      <Fragment key={message.id}>
                        {messageIndex === 45 && (
                          <InView
                            onChange={(inView, entry) => {
                              if (inView && entry.intersectionRatio > 0) {
                                fetchNext();
                                entry.target.remove();
                              }
                            }}
                          ></InView>
                        )}
                        <MessageView
                          user={user}
                          channelMembers={members ?? []}
                          message={message}
                          onReactionAdd={onReactionAddForMessage(message.id)}
                          onReactionRemove={onReactionRemoveForMessage(
                            message.id
                          )}
                        />
                      </Fragment>
                    );
                  });
                })}
            </div>
          </ScrollArea>
          {/* Message send area */}
          <div className="flex flex-col w-full px-6 pb-6 pt-3 border-t">
            {selectedFile && (
              <div className="flex flex-row w-full gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setSelectedFile(null)}
                >
                  <ImageIcon />
                  {selectedFile.name}
                  <X />
                </Button>
              </div>
            )}
            <div className="flex flex-row w-full pt-3">
              <Textarea
                ref={messageTextAreaRef}
                value={draftMessageText}
                onChange={(e) => {
                  setDraftMessageText(e.target.value);
                }}
                onBlur={() => setIsTyping(false)}
                className="grow mr-3 bg-sidebar resize-none"
                placeholder="Type your message here."
              />
              <div className="flex flex-col gap-2">
                {/* 
                  This hidden input provides us the functionality to handle selecting
                  new  pages. This input only accepts images, and when a file is selected,
                  the file is stored in the `selectedFile` state.
                  */}
                <Input
                  className="hidden"
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={(e) => {
                    setSelectedFile(
                      (e.target.files ?? []).length > 0
                        ? e.target.files![0]
                        : null
                    );
                    messageTextAreaRef.current?.focus();
                  }}
                />

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="secondary" size="icon">
                      <SmilePlus />
                    </Button>
                  </PopoverTrigger>
                  <EmojiPopoverContent
                    onSelect={(emoji) => {
                      setDraftMessageText((old) => old + emoji);
                      messageTextAreaRef.current?.focus();
                    }}
                  />
                </Popover>

                <Button
                  variant="secondary"
                  size="icon"
                  disabled={!!selectedFile}
                  onClick={() => {
                    if (fileInputRef && fileInputRef.current)
                      fileInputRef.current.click();
                  }}
                >
                  <Upload />
                </Button>
              </div>
            </div>
            <p className="text-sm italic py-2 h-3">{typingText}</p>
          </div>
        </div>
        {/* User sidebar */}
        <ServerUserSidebar
          server={server ?? undefined}
          serverMembers={members ?? []}
          onlineUserIds={onlineUsers}
          userId={user.id}
          className="overflow-visible"
        />
      </div>
    </div>
  );
}

// The `getServerSideProps` function is used to fetch the user data and on
// the server side before rendering the page to both pre-load the Supabase
// user and profile data. If the user is not logged in, we can catch this
// here and redirect the user to the login page.
export async function getServerSideProps(context: GetServerSidePropsContext) {
  // Create the supabase context that works specifically on the server and
  // pass in the context.
  const supabase = createSupabaseServerClient(context);

  // Attempt to load the user data
  const { data: userData, error: userError } = await supabase.auth.getUser();

  // If the user is not logged in, redirect them to the login page.
  if (userError || !userData) {
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }

  // Return the user and profile as props.
  return {
    props: {
      user: userData.user,
    },
  };
}
