"use client"
import { SignedIn, SignInButton, SignOutButton } from '@clerk/nextjs';
import React from 'react'

const HomePage = () => {
  return (
    <div>
      Home Page
      <SignOutButton>
        <SignInButton/>
      </SignOutButton>
      <SignedIn>
        <SignOutButton/>
      </SignedIn>
    </div>
  )
}

export default HomePage;
