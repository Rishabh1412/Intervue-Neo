import dayjs from "dayjs";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getFeedbackInterviewId, getInterviewForTaking } from "@/lib/actions/general.action";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/actions/auth.action";

const Feedback = async ({ params }: RouteParams) => {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const interview = await getInterviewForTaking(id);
  if (!interview) redirect("/");
  const feedback = await getFeedbackInterviewId({ interviewId: id, userId: user.id });
  if (!feedback) redirect(`/interview/${id}`);

  return (
    <section className="section-feedback" style={{ animation: 'slideUp 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)' }}>
      <div className="flex flex-row justify-center">
        <h1 style={{ fontSize: '32px', fontWeight: 700, textAlign: 'center', letterSpacing: '-0.02em',
          background: 'linear-gradient(135deg, #FFFFFF 0%, rgba(255,255,255,0.7) 100%)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
          Feedback — <span className="capitalize">{interview.role}</span> Interview
        </h1>
      </div>

      <div className="flex flex-row justify-center">
        <div className="flex flex-row gap-6" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          <div className="flex flex-row gap-2 items-center" style={{ padding: '8px 16px', borderRadius: '100px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Image src="/star.svg" width={18} height={18} alt="star" style={{ opacity: 0.6 }} />
            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.7)' }}>Score: <span style={{ color: '#0A84FF', fontWeight: 700 }}>{feedback?.totalScore}</span>/100</p>
          </div>
          <div className="flex flex-row gap-2 items-center" style={{ padding: '8px 16px', borderRadius: '100px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Image src="/calendar.svg" width={18} height={18} alt="calendar" style={{ opacity: 0.6 }} />
            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)' }}>{feedback?.createdAt ? dayjs(feedback.createdAt).format("MMM D, YYYY h:mm A") : "N/A"}</p>
          </div>
        </div>
      </div>

      <div style={{ padding: '24px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <p style={{ lineHeight: 1.7, color: 'rgba(255,255,255,0.75)' }}>{feedback?.finalAssessment}</p>
      </div>

      <div className="flex flex-col gap-5">
        <h2 style={{ fontSize: '20px', fontWeight: 600 }}>Category Breakdown</h2>
        {feedback?.categoryScores?.map((category, index) => (
          <div key={index} style={{ padding: '20px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex justify-between items-center mb-3">
              <p style={{ fontWeight: 600, color: '#F5F5F7', fontSize: '15px' }}>{category.name}</p>
              <span style={{ color: '#0A84FF', fontWeight: 700, fontSize: '15px' }}>{category.score}/100</span>
            </div>
            <div style={{ width: '100%', height: '4px', borderRadius: '100px', background: 'rgba(255,255,255,0.06)', marginBottom: '12px', overflow: 'hidden' }}>
              <div style={{ width: `${category.score}%`, height: '100%', borderRadius: '100px', background: 'linear-gradient(90deg, #0A84FF, #5E5CE6)', transition: 'width 1s cubic-bezier(0.25, 0.46, 0.45, 0.94)' }} />
            </div>
            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.55)', lineHeight: 1.6 }}>{category.comment}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3" style={{ padding: '20px', borderRadius: '16px', background: 'rgba(48, 209, 88, 0.06)', border: '1px solid rgba(48, 209, 88, 0.15)' }}>
        <h3 style={{ fontSize: '18px', color: '#30D158' }}>Strengths</h3>
        <ul>{feedback?.strengths?.map((s, i) => <li key={i} style={{ color: 'rgba(255,255,255,0.75)', paddingLeft: '4px', marginBottom: '4px' }}>{s}</li>)}</ul>
      </div>

      <div className="flex flex-col gap-3" style={{ padding: '20px', borderRadius: '16px', background: 'rgba(255, 159, 10, 0.06)', border: '1px solid rgba(255, 159, 10, 0.15)' }}>
        <h3 style={{ fontSize: '18px', color: '#FF9F0A' }}>Areas for Improvement</h3>
        <ul>{feedback?.areasForImprovement?.map((a, i) => <li key={i} style={{ color: 'rgba(255,255,255,0.75)', paddingLeft: '4px', marginBottom: '4px' }}>{a}</li>)}</ul>
      </div>

      <div className="buttons">
        <Button className="btn-secondary flex-1">
          <Link href="/" className="flex w-full justify-center">
            <p className="text-sm font-semibold text-center" style={{ color: '#0A84FF' }}>Back to Dashboard</p>
          </Link>
        </Button>
        <Button className="btn-primary flex-1">
          <Link href={`/interview/${id}`} className="flex w-full justify-center">
            <p className="text-sm font-semibold text-center" style={{ color: '#FFFFFF' }}>Retake Interview</p>
          </Link>
        </Button>
      </div>
    </section>
  );
};

export default Feedback;
