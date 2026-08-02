"use client";

import Image from "next/image";
import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { vapi } from "@/lib/vapi.sdk";
import { interviewer } from "@/constants";
import { createFeedback } from "@/lib/actions/general.action";

enum CallStatus {
  INACTIVE = "INACTIVE",
  CONNECTING = "CONNECTING",
  ACTIVE = "ACTIVE",
  FINISHED = "FINISHED",
}

interface SavedMessage {
  role: "user" | "system" | "assistant";
  content: string;
}

const Agent = ({ userName, userId, interviewId, feedbackId, type, questions }: AgentProps) => {
  const router = useRouter();
  const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.INACTIVE);
  const [messages, setMessages] = useState<SavedMessage[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastestMessage, setLastestMessage] = useState<string>("");
  const feedbackGenerationStarted = useRef(false);

  useEffect(() => {
    const onCallStart = () => setCallStatus(CallStatus.ACTIVE);
    const onCallEnd = () => setCallStatus(CallStatus.FINISHED);
    const onMessage = (message: Message) => {
      if (message.type === "transcript" && message.transcriptType === "final") {
        const newMessage = { role: message.role, content: message.transcript };
        setMessages((prev) => [...prev, newMessage]);
      }
    };
    const onSpeechStart = () => { console.log("speech start"); setIsSpeaking(true); };
    const onSpeechEnd = () => { console.log("speech end"); setIsSpeaking(false); };
    const onError = (error: Error) => console.log("Error:", error);

    vapi.on("call-start", onCallStart);
    vapi.on("call-end", onCallEnd);
    vapi.on("message", onMessage);
    vapi.on("speech-start", onSpeechStart);
    vapi.on("speech-end", onSpeechEnd);
    vapi.on("error", onError);
    return () => {
      vapi.off("call-start", onCallStart);
      vapi.off("call-end", onCallEnd);
      vapi.off("message", onMessage);
      vapi.off("speech-start", onSpeechStart);
      vapi.off("speech-end", onSpeechEnd);
      vapi.off("error", onError);
    };
  }, []);


  
  useEffect(() => {
    if (messages.length > 0) setLastestMessage(messages[messages.length - 1].content);
    const handleGenerateFeedback = async () => {
      if (!interviewId || !userId || feedbackGenerationStarted.current) return;
      feedbackGenerationStarted.current = true;
      toast.info("Generating feedback, this may take a moment...", { duration: 10000 });
      try {
        const { success, feedbackId: id, message } = await createFeedback({ interviewId, userId, transcript: messages, feedbackId });
        if (success && id) {
            toast.success("Feedback saved successfully!");
            router.push(`/interview/${interviewId}/feedback`);
        } else {
            toast.error(message || "Failed to save feedback.");
            router.push("/");
        }
      } catch (error: any) { 
          console.error("Error saving feedback:", error); 
          toast.error("An error occurred while saving feedback.");
          router.push("/"); 
      }
    };
    if (callStatus === CallStatus.FINISHED) {
      if (type === "generate") {
        router.refresh();
        router.push("/");
      }
      else if (messages.length > 0) void handleGenerateFeedback();
      else {
        router.push("/");
      }
    }
  }, [messages, callStatus, feedbackId, interviewId, router, type, userId]);

  const handleCall = async () => {
    try {
      setCallStatus(CallStatus.CONNECTING);
      if (type === "generate") {
        if (!process.env.NEXT_PUBLIC_VAPI_WORKFLOW_ID) throw new Error("Missing workflow ID");
        if (!userName || !userId) throw new Error("Missing user information");
        await vapi.start(undefined, undefined, undefined, process.env.NEXT_PUBLIC_VAPI_WORKFLOW_ID!, { variableValues: { username: userName, userid: userId } });
      } else {
        let formattedQuestions = "";
        if (questions) formattedQuestions = questions.map((q) => `- ${q}`).join("\n");
        await vapi.start(interviewer, { variableValues: { questions: formattedQuestions } });
      }
    } catch (error) { console.error("Call initialization failed:", error); setCallStatus(CallStatus.INACTIVE); }
  };

  const handleDisconnect = async () => { setCallStatus(CallStatus.FINISHED); await vapi.stop(); };

  return (
    <>
      <div className="call-view">
        <div className="card-interviewer">
          <div className="avatar" style={{ animation: isSpeaking ? 'pulse-glow 2s ease-in-out infinite' : 'none' }}>
            <Image src="/ai-avatar.png" alt="profile-image" width={65} height={54} className="object-cover" priority />
            {isSpeaking && <span className="animate-speak" />}
          </div>
          <h3>AI Interviewer</h3>
        </div>
        <div className="card-border">
          <div className="card-content">
            <Image src="/user-avatar.png" alt="profile-image" width={539} height={539}
              className="rounded-full object-cover size-[120px]" priority
              style={{ border: '3px solid rgba(255,255,255,0.1)' }} />
            <h3>{userName}</h3>
          </div>
        </div>
      </div>
      {messages.length > 0 && (
        <div className="transcript-border">
          <div className="transcript">
            <p key={lastestMessage} className={cn("transition-opacity duration-500 opacity-0", "animate-fadeIn opacity-100")}>
              {lastestMessage}
            </p>
          </div>
        </div>
      )}
      <div className="w-full flex justify-center" style={{ marginTop: '8px' }}>
        {callStatus !== "ACTIVE" ? (
          <button className="relative btn-call" onClick={() => handleCall()}
            style={{ animation: callStatus === "CONNECTING" ? 'pulse-glow 1.5s ease-in-out infinite' : 'none' }}>
            <span className={cn("absolute animate-ping rounded-full opacity-75", callStatus !== "CONNECTING" && "hidden")}
              style={{ background: '#30D158', inset: 0 }} />
            <span className="relative">
              {callStatus === "INACTIVE" || callStatus === "FINISHED" ? "Call" : "Connecting..."}
            </span>
          </button>
        ) : (
          <button className="btn-disconnect" onClick={() => handleDisconnect()}>End Interview</button>
        )}
      </div>
    </>
  );
};

export default Agent;
