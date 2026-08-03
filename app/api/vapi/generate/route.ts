import {generateText} from "ai";
import { google } from "@ai-sdk/google";
import {getRandomInterviewCover} from "@/utils";
import {db} from "@/firebase/admin";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const generateInterviewSchema = z.object({
    type: z.string().trim().min(1).max(100).optional().or(z.any()),
    role: z.string().trim().min(1).max(200).optional().or(z.any()),
    level: z.string().trim().min(1).max(100).optional().or(z.any()),
    techstack: z.any(),
    amount: z.coerce.number().int().min(1).max(20).optional().or(z.any()),
    userid: z.string().trim().min(1).max(128).optional().or(z.any()),
    userId: z.string().trim().min(1).max(128).optional().or(z.any()),
});

const questionsSchema = z.array(z.string().trim().min(1)).min(1).max(20);

const parseQuestions = (text: string) => {
    try {
        const match = text.match(/\[([\s\S]*?)\]/);
        if (match) {
            const json = match[0];
            return questionsSchema.parse(JSON.parse(json));
        }
        throw new Error("No JSON array found in response");
    } catch (e) {
        console.error("Failed to parse questions:", text);
        return [];
    }
};

export async function GET(){
    return Response.json({
        success: true,
        data: 'THANK YOU'
    },{
        status: 200
    });
}

export async function POST(req: Request){
    try{
        const body: any = await req.json();
        console.log("=== [STEP 1] VAPI WEBHOOK RECEIVED ===");
        console.log("[STEP 1] Full body keys:", Object.keys(body || {}));
        console.log("[STEP 1] message.type:", body?.message?.type);
        console.log("[STEP 1] Has message.artifact?", !!body?.message?.artifact);
        console.log("[STEP 1] Has message.artifact.structuredData?", !!body?.message?.artifact?.structuredData);
        console.log("[STEP 1] Has message.analysis?", !!body?.message?.analysis);
        console.log("[STEP 1] Has message.analysis.structuredData?", !!body?.message?.analysis?.structuredData);
        console.log("[STEP 1] Has message.call?", !!body?.message?.call);
        console.log("[STEP 1] message.call.variableValues:", body?.message?.call?.variableValues);
        console.log("[STEP 1] Full body:", JSON.stringify(body).slice(0, 2000));
        
        // VAPI sends multiple webhook events (status-update, hang, end-of-call-report, etc.)
        const messageType = body?.message?.type;
        
        // Ignore non-relevant VAPI webhook events
        if (messageType === "status-update" || messageType === "hang" || 
            messageType === "speech-update" || messageType === "conversation-update") {
            console.log(`[STEP 2] SKIPPED - Ignoring VAPI event type: ${messageType}`);
            return Response.json({ success: true }, { status: 200 });
        }
        console.log("[STEP 2] Event type accepted:", messageType || "no type (direct POST)");
        
        let args = body;
        let toolCallId = undefined;
        let extractionSource = "raw body (fallback)";
        
        // VAPI sends structured data at message.artifact.structuredData (end-of-call-report)
        if (body?.message?.artifact?.structuredData) {
            args = body.message.artifact.structuredData;
            extractionSource = "message.artifact.structuredData";
        } else if (body?.message?.analysis?.structuredData) {
            args = body.message.analysis.structuredData;
            extractionSource = "message.analysis.structuredData";
        } else if (messageType === "tool-calls" && body?.message?.toolWithToolCallList?.length > 0) {
            const toolCall = body.message.toolWithToolCallList[0].toolCall;
            args = toolCall.function.arguments;
            toolCallId = toolCall.id;
            extractionSource = "tool-calls";
        } else if (messageType === "function-call" && body?.message?.functionCall) {
            args = body.message.functionCall.parameters;
            extractionSource = "function-call";
        } else if (body?.message?.call) {
            args = body.message.call;
            extractionSource = "message.call (catch-all)";
        }

        console.log("[STEP 3] Extraction source:", extractionSource);
        console.log("[STEP 3] Extracted args:", JSON.stringify(args, null, 2));

        const parsed = generateInterviewSchema.parse(args || {});
        const type = parsed.type || "General";
        const role = parsed.role || "Software Engineer";
        const level = parsed.level || "Mid";
        const techstack = parsed.techstack || "React, Node.js";
        const amount = parsed.amount || 5;
        
        // Try to get userid from args, fallback to Vapi variableValues, then fallback to "unknown"
        const variableValues = body?.message?.call?.variableValues || {};
        const userid = parsed.userid || parsed.userId || variableValues.userid || variableValues.userId || "unknown";
        
        console.log("[STEP 4] Parsed values:", { type, role, level, techstack, amount, userid });

        console.log("[STEP 5] Calling Gemini (gemini-2.5-flash) to generate questions...");
        const { text: questions } = await generateText({
            model: google("gemini-2.5-flash"),
            prompt: `Prepare questions for a job interview.
        The job role is ${role}.
        The job experience level is ${level}.
        The tech stack used in the job is: ${techstack}.
        The focus between behavioural and technical questions should lean towards: ${type}.
        The amount of questions required is: ${amount}.
        Please return only the questions, without any additional text.
        The questions are going to be read by a voice assistant so do not use "/" or "*" or any other special characters which might break the voice assistant.
        Return the questions formatted like this:
        ["Question 1", "Question 2", "Question 3"]
        
        Thank you! <3
    `,
        });
        console.log("[STEP 5] Gemini raw response:", questions);
        
        const parsedQuestions = parseQuestions(questions);
        console.log("[STEP 6] Parsed questions count:", parsedQuestions.length);
        console.log("[STEP 6] Parsed questions:", parsedQuestions);
        if (parsedQuestions.length === 0) {
            console.error("[STEP 6] FAILED - No questions parsed from Gemini response");
            return Response.json({success: false, error: "Failed to generate interview questions. Please try again."}, {status: 500});
        }

        let techStackArray: string[] = [];
        if (Array.isArray(techstack)) {
            techStackArray = techstack.map((t: string) => (typeof t === 'string' ? t.trim() : t));
        } else if (typeof techstack === 'string') {
            techStackArray = techstack.split(",").map((t: string) => t.trim()).filter(Boolean);
        }

        const interview = {
            role,
            type,
            level,
            techstack: techStackArray,
            questions: parsedQuestions,
            userId: userid,
            finalized: true,
            coverImage: getRandomInterviewCover(),
            createdAt: new Date().toISOString(),
        };
        
        console.log("[STEP 7] Saving to Firebase...", JSON.stringify(interview, null, 2));
        const docRef = await db.collection('interviews').add(interview);
        console.log("[STEP 7] SUCCESS - Saved to Firebase with ID:", docRef.id);
        
        try { revalidatePath("/"); } catch (e) { /* revalidatePath may throw in Route Handlers */ }
        
        if (toolCallId) {
            console.log("[STEP 8] Returning tool-call response for toolCallId:", toolCallId);
            return Response.json({
                results: [{
                    toolCallId,
                    result: "Interview generated successfully."
                }]
            }, {status: 200});
        }
        
        console.log("[STEP 8] Returning success response");
        return Response.json({success: true, data: interview}, {status: 200});
    }catch(err: any){
        console.error("=== [ERROR] in /api/vapi/generate ===");
        console.error("[ERROR] Message:", err?.message);
        console.error("[ERROR] Stack:", err?.stack);
        return Response.json({success: false, error: err?.message || "Internal Server Error"},{status:400});
    }
}

