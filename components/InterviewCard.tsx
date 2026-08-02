import React from "react";
import dayjs from "dayjs";
import Image from "next/image";
import Link from "next/link";
import DisplayTextIcons from "./DisplayTextIcons";
import { getFeedbackInterviewId } from "@/lib/actions/general.action";

interface InterviewCardProps {
  id: string;
  userId: string;
  role: string;
  type: string;
  techstack?: string[];
  createdAt?: string | Date;
  coverImage?: string;
}

const InterviewCard = async ({
  id,
  userId,
  role,
  type,
  techstack,
  createdAt,
  coverImage,
}: InterviewCardProps) => {
  const feedback =
    userId && id
      ? await getFeedbackInterviewId({ interviewId: id, userId })
      : null;
  const normalizedType = /mix/gi.test(type) ? "Mixed" : type;
  const date = feedback?.createdAt || createdAt;
  const formattedDate = date ? dayjs(date).format("MMM D, YYYY") : "Date unavailable";

  return (
    <div style={{
      width: '360px',
      borderRadius: '20px',
      border: '1px solid rgba(255,255,255,0.08)',
      overflow: 'hidden',
      transition: 'all 0.35s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
      background: 'rgba(28, 28, 30, 0.6)',
      backdropFilter: 'blur(40px)',
      WebkitBackdropFilter: 'blur(40px)',
    }} className="max-sm:!w-full hover:!border-[rgba(255,255,255,0.15)] hover:!shadow-[0_8px_40px_rgba(0,0,0,0.3)] hover:!translate-y-[-2px]">
      <div className="card-interview relative p-6">
        <div style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          padding: '4px 12px',
          borderRadius: '100px',
          background: 'rgba(255,255,255,0.08)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.06)',
        }}>
          <p className="badge-text" style={{ color: 'rgba(255,255,255,0.7)', fontSize: '11px', letterSpacing: '0.02em' }}>{normalizedType}</p>
        </div>

        <Image
          src={coverImage || "/covers/adobe.png"}
          alt="cover image"
          width={90}
          height={90}
          className="rounded-full object-fit size-[90px]"
          priority
          style={{ border: '2px solid rgba(255,255,255,0.08)' }}
        />

        <h3 className="mt-5 capitalize" style={{ fontSize: '20px', fontWeight: 600 }}>{role} Interview</h3>

        <div className="flex flex-wrap gap-5 mt-3">
          <div className="flex flex-row gap-2 items-center">
            <Image src="/calendar.svg" alt="calendar" width={18} height={18} priority style={{ opacity: 0.5 }} />
            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)' }}>{formattedDate}</p>
          </div>
          <div className="flex flex-row gap-2 items-center">
            <Image src="/star.svg" alt="star" width={18} height={18} priority style={{ opacity: 0.5 }} />
            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)' }}>{feedback?.totalScore || "---"}/100</p>
          </div>
        </div>

        <p className="line-clamp-2 mt-5" style={{ fontSize: '14px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.6 }}>
          {feedback?.finalAssessment || "Feedback will be available after you complete the interview."}
        </p>
        <div className="flex flex-row items-center justify-between mt-2">
          <DisplayTextIcons techstack={techstack || []} />
          <Link
            href={feedback ? `/interview/${id}/feedback` : `/interview/${id}`}
            className="btn-primary flex items-center"
            style={{ fontSize: '13px', padding: '8px 18px', minHeight: 'auto' }}
          >
            {feedback ? "Check Feedback" : "View Interview"}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default InterviewCard;
