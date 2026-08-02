import React from 'react'
import {getInterviewForTaking} from "@/lib/actions/general.action";
import {redirect} from "next/navigation";
import Image from "next/image";
import DisplayTextIcons from "@/components/DisplayTextIcons";
import Agent from "@/components/Agent";
import {getCurrentUser} from "@/lib/actions/auth.action";
import {getFeedbackInterviewId} from "@/lib/actions/general.action";

const page = async ({params}:RouteParams) => {
  const {id} = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const username = user.name || "User";
  const interview = await getInterviewForTaking(id);

  if(!interview) redirect('/');

  // Check if user already has feedback for this interview
  const existingFeedback = await getFeedbackInterviewId({
    interviewId: id,
    userId: user.id,
  });

  return (
    <>
      <div className={"flex flex-row gap-4 justify-between"}>
        <div className={"flex flex-row gap-4 items-center max-sm:flex-col"}>
          <div className={"flex flex-row gap-4 items-center"}>
            <Image src={interview.coverImage || "/covers/adobe.png"} alt={"cover-image"} height={40} width={40} priority className={"rounded-full object-cover size-[40px]"}/>
            <h3 className={"capitalize"}>{interview.role}</h3>
          </div>
          <DisplayTextIcons techstack={interview.techstack}/>
        </div>
        <p className={"bg-dark-200 px-4 py-2 rounded-lg h-fit capitalize"}>{interview.type}</p>
      </div>
      <Agent
        userName={username}
        userId={user.id}
        interviewId={id}
        feedbackId={existingFeedback?.id}
        type={"interview"}
        questions={interview.questions}
      />
    </>
  )
}

export default page
