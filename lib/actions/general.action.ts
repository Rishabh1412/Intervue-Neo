"use server";

import { feedbackSchema } from "@/constants";
import { db } from "@/firebase/admin";
import { google } from "@ai-sdk/google";
import { generateObject } from "ai";

const sortNewestFirst = (interviews: Interview[]) =>
  interviews.sort(
    (first, second) =>
      new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()
  );

export async function getInterviewsByUserId(
  userId: string
): Promise<Interview[]> {
  const interviews = await db
    .collection("interviews")
    .where("userId", "==", userId)
    .get();

  return sortNewestFirst(
    interviews.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Interview)
  );
}

export async function getLatestInterviews(
  params: GetLatestInterviewsParams
): Promise<Interview[]> {
  const { userId, limit = 20 } = params;

  // Use only Firestore's automatic single-field index. Sorting after retrieval
  // avoids a deployment-blocking composite index requirement.
  const interviews = await db
    .collection("interviews")
    .where("finalized", "==", true)
    .get();

  return sortNewestFirst(
    interviews.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }) as Interview)
      .filter((interview) => interview.userId !== userId)
  ).slice(0, limit);
}

export async function getInterviewsById(
  id: string,
  userId?: string
): Promise<Interview | null> {
  const interview = await db.collection("interviews").doc(id).get();

  if (!interview.exists) return null;

  const data = interview.data() as Omit<Interview, "id">;
  if (userId && data.userId !== userId) return null;

  return { id: interview.id, ...data };
}

export async function getInterviewForTaking(
  id: string
): Promise<Interview | null> {
  const interview = await db.collection("interviews").doc(id).get();

  if (!interview.exists) return null;

  return { id: interview.id, ...interview.data() } as Interview;
}

export async function createFeedback(params: CreateFeedbackParams) {
  const { interviewId, userId, transcript } = params;

  try {
    if (transcript.length === 0) {
      return { success: false, message: "No interview transcript was recorded." };
    }

    const existingFeedback = await getFeedbackInterviewId({ interviewId, userId });
    if (existingFeedback) {
      return { success: true, feedbackId: existingFeedback.id };
    }

    const formattedTranscript = transcript
      .map(
        (sentence: { role: string; content: string }) =>
          `- ${sentence.role}: ${sentence.content}\n`
      )
      .join("");
    const {
      object: {
        totalScore,
        categoryScores,
        strengths,
        areasForImprovement,
        finalAssessment,
      },
    } = await generateObject({
      model: google("gemini-2.0-flash-001"),
      schema: feedbackSchema,
      prompt: `
        You are an AI interviewer analyzing a mock interview. Your task is to evaluate the candidate based on structured categories. Be thorough and detailed in your analysis. Don't be lenient with the candidate. If there are mistakes or areas for improvement, point them out.
        Transcript:
        ${formattedTranscript}

        Please score the candidate from 0 to 100 in the following areas. Do not add categories other than the ones provided:
        - **Communication Skills**: Clarity, articulation, structured responses.
        - **Technical Knowledge**: Understanding of key concepts for the role.
        - **Problem-Solving**: Ability to analyze problems and propose solutions.
        - **Cultural & Role Fit**: Alignment with company values and job role.
        - **Confidence & Clarity**: Confidence in responses, engagement, and clarity.
        `,
      system:
        "You are a professional interviewer analyzing a mock interview. Your task is to evaluate the candidate based on structured categories",
    });
    
    const feedback = await db.collection("feedback").add({
      interviewId,
      userId,
      totalScore,
      categoryScores,
      strengths,
      areasForImprovement,
      finalAssessment,
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      feedbackId: feedback.id,
    };
  } catch (err: any) {
    console.error("Error creating feedback:", err);
    return {
      success: false,
      message: err?.message || "Could not create feedback. Please try again later.",
    };
  }
}

export async function getFeedbackInterviewId(
  params: GetFeedbackByInterviewIdParams
): Promise<Feedback | null> {
  const { interviewId, userId } = params;

  const feedback = await db
    .collection("feedback")
    .where("interviewId", "==", interviewId)
    .where("userId", "==", userId)
    .limit(1)
    .get();

    if (feedback.empty) return null;

    const feedbackDoc = feedback.docs[0];

    return {
        id: feedbackDoc.id, ...feedbackDoc.data()
    } as Feedback

}
