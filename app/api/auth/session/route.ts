import { auth, db } from "@/firebase/admin";
import { NextResponse } from "next/server";
import { z } from "zod";

const ONE_WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;
const ONE_WEEK_IN_SECONDS = ONE_WEEK_IN_MS / 1000;

const sessionRequestSchema = z.object({
  idToken: z.string().min(1),
  name: z.string().trim().min(1).max(100).optional(),
});

const errorMessage = (error: unknown) => {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : undefined;

  if (code === "auth/id-token-expired" || code === "auth/argument-error") {
    return "Your sign-in session expired. Please try again.";
  }

  return "Could not complete authentication. Please try again.";
};

export async function POST(request: Request) {
  try {
    const { idToken, name } = sessionRequestSchema.parse(await request.json());
    const decodedToken = await auth.verifyIdToken(idToken);
    const userReference = db.collection("users").doc(decodedToken.uid);
    const user = await userReference.get();

    if (!user.exists) {
      const fallbackName = decodedToken.name || decodedToken.email?.split("@")[0] || "User";
      await userReference.set({
        name: name || fallbackName,
        email: decodedToken.email || "",
      });
    }

    const sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn: ONE_WEEK_IN_MS,
    });
    const response = NextResponse.json({ success: true });

    response.cookies.set("session", sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ONE_WEEK_IN_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("Failed to establish session:", error);
    const status = error instanceof z.ZodError ? 400 : 401;

    return NextResponse.json(
      { success: false, message: errorMessage(error) },
      { status }
    );
  }
}
