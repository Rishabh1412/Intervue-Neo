import { Button } from "@/components/ui/button";
import Image from "next/image";
import React from "react";
import InterviewCard from "../../components/InterviewCard";
import { getCurrentUser } from "@/lib/actions/auth.action";
import { getInterviewsByUserId, getLatestInterviews } from "@/lib/actions/general.action";
import { redirect } from "next/navigation";
import Link from "next/link";

const page = async () => {
  const user = await getCurrentUser();
  if (!user || !user.id) redirect("/sign-in");

  const [userInterviews, latestInterviews] = await Promise.all([
    getInterviewsByUserId(user.id),
    getLatestInterviews({ userId: user.id }),
  ]);

  const hasPastInterviews = userInterviews.length > 0;
  const hasUpcomingInterviews = latestInterviews.length > 0;

  return (
    <>
      <section className="card-cta" style={{ animation: 'slideUp 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)' }}>
        <div className="flex flex-col gap-6 max-w-lg">
          <h2 style={{ background: 'linear-gradient(135deg, #FFFFFF 0%, rgba(255,255,255,0.65) 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', lineHeight: 1.2 }}>
            Get Interview-Ready with AI-Powered Practice
          </h2>
          <p className="text-lg" style={{ color: 'rgba(255,255,255,0.55)', lineHeight: 1.6 }}>
            Practice on real interview questions and get instant feedback.
          </p>
          <Button asChild className="btn-primary max-sm:w-full">
            <Link href="/interview">Start Interview</Link>
          </Button>
        </div>
        <Image src="/robot.png" alt="robo-dude" className="max-sm:hidden" width={400} height={400} priority
          style={{ filter: 'drop-shadow(0 0 40px rgba(10, 132, 255, 0.15))' }} />
      </section>

      <section className="flex flex-col mt-10 gap-6" style={{ animation: 'slideUp 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0.1s both' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 600, letterSpacing: '-0.01em' }}>Your Interviews</h2>
        <div className="interviews-section">
          {hasPastInterviews ? userInterviews?.map((interview) => (
            <InterviewCard {...interview} key={interview.id} />
          )) : (
            <div style={{ padding: '48px 24px', textAlign: 'center', borderRadius: '20px',
              background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', width: '100%' }}>
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '15px' }}>No past interviews yet. Start one now!</p>
            </div>
          )}
        </div>
      </section>

      <section className="flex flex-col mt-10 gap-6" style={{ animation: 'slideUp 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0.2s both' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 600, letterSpacing: '-0.01em' }}>Take an Interview</h2>
        <div className="interviews-section">
          {hasUpcomingInterviews ? latestInterviews?.map((interview) => (
            <InterviewCard {...interview} key={interview.id} />
          )) : (
            <div style={{ padding: '48px 24px', textAlign: 'center', borderRadius: '20px',
              background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', width: '100%' }}>
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '15px' }}>No interviews available at the moment.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default page;
