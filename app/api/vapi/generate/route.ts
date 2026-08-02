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
        console.log("=== VAPI WEBHOOK BODY ===");
        console.dir(body, { depth: null });
        
        let args = body;
        let toolCallId = undefined;
        
        if (body?.message?.analysis?.structuredData) {
            args = body.message.analysis.structuredData;
        } else if (body?.message?.type === "tool-calls" && body?.message?.toolWithToolCallList?.length > 0) {
            const toolCall = body.message.toolWithToolCallList[0].toolCall;
            args = toolCall.function.arguments;
            toolCallId = toolCall.id;
        } else if (body?.message?.call) {
            args = body.message.call;
        }

        console.log("Extracted args:", args);

        const parsed = generateInterviewSchema.parse(args || {});
        const type = parsed.type || "General";
        const role = parsed.role || "Software Engineer";
        const level = parsed.level || "Mid";
        const techstack = parsed.techstack || "React, Node.js";
        const amount = parsed.amount || 5;
        
        // Try to get userid from args, fallback to Vapi variableValues, then fallback to "unknown"
        const variableValues = body?.message?.call?.variableValues || {};
        const userid = parsed.userid || parsed.userId || variableValues.userid || variableValues.userId || "unknown";
        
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
        
        let techStackArray = [];
        if (Array.isArray(techstack)) {
            techStackArray = techstack;
        } else if (typeof techstack === 'string') {
            techStackArray = techstack.split(",");
        }

        const interview = {
            role,
            type,
            level,
            techstack: techStackArray,
            questions: parseQuestions(questions),
            userId: userid,
            finalized: true,
            coverImage: getRandomInterviewCover(),
            createdAt: new Date().toISOString(),
        };
        await db.collection('interviews').add(interview);
        
        revalidatePath("/");
        
        if (toolCallId) {
            return Response.json({
                results: [{
                    toolCallId,
                    result: "Interview generated successfully."
                }]
            }, {status: 200});
        }
        
        return Response.json({success: true,data:interview}, {status :200});
    }catch(err){
        console.error("Error in /api/vapi/generate:", err);
        return Response.json({success: false, error: "Internal Server Error"},{status:400});
    }
}
