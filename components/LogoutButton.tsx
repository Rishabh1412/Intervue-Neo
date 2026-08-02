"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { logout } from '@/lib/actions/auth.action';
import { auth } from '@/firebase/client';
import { signOut } from 'firebase/auth';
import { toast } from 'sonner';

const LogoutButton = () => {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      // Client-side Firebase sign out
      await signOut(auth);
      // Server-side session clear
      await logout();
      
      toast.success('Logged out successfully');
      router.push('/sign-in');
      router.refresh();
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
      setIsLoggingOut(false);
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={isLoggingOut}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 16px',
        borderRadius: '100px',
        background: 'rgba(255, 69, 58, 0.1)',
        border: '1px solid rgba(255, 69, 58, 0.2)',
        color: '#FF453A',
        fontSize: '14px',
        fontWeight: 600,
        cursor: isLoggingOut ? 'not-allowed' : 'pointer',
        transition: 'all 0.2s ease',
        opacity: isLoggingOut ? 0.7 : 1,
      }}
      onMouseOver={(e) => {
        if (!isLoggingOut) {
          e.currentTarget.style.background = 'rgba(255, 69, 58, 0.15)';
          e.currentTarget.style.transform = 'translateY(-1px)';
        }
      }}
      onMouseOut={(e) => {
        if (!isLoggingOut) {
          e.currentTarget.style.background = 'rgba(255, 69, 58, 0.1)';
          e.currentTarget.style.transform = 'translateY(0)';
        }
      }}
    >
      {isLoggingOut ? 'Logging out...' : 'Log Out'}
    </button>
  );
};

export default LogoutButton;
