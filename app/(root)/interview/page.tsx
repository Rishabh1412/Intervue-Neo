import Agent from '@/components/Agent'
import { getCurrentUser } from '@/lib/actions/auth.action'
import { redirect } from 'next/navigation'
import React from 'react'

const page = async () => {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const username = user.name || "User";
  return (
    <>
        <h3>Interview Generation</h3>
        <Agent userName={username} userId={user.id} type="generate" />
    </>
  )
}

export default page
