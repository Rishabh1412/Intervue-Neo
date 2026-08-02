import { isAuthenticated } from '@/lib/actions/auth.action'
import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import React, { ReactNode } from 'react'
import LogoutButton from '@/components/LogoutButton'

const layout = async ({children}:{children:ReactNode}) => {
  const isUserAuthenticated = await isAuthenticated();
  if(!isUserAuthenticated) redirect('/sign-in');
  
  return (
    <div className='root-layout'>
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0' }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <Image src={"/logo.svg"} alt='Logo' width={30} height={32}/>
          <h2 style={{ fontSize: '22px', fontWeight: 700, letterSpacing: '-0.02em',
            background: 'linear-gradient(135deg, #FFFFFF 0%, rgba(255,255,255,0.7) 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            Intervue Neo
          </h2>
        </Link>
        <LogoutButton />
      </nav>
      {children}
    </div>
  )
}

export default layout