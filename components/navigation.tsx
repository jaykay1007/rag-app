import {
  SignInButton,
  SignOutButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from '@clerk/nextjs'
import { Button } from './ui/button'

export const Navigation = ()=>{
return (
    <nav className='border-b border-[var(--foreground)]/10'>
        <div className='container flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8 mx-auto'>
            <h2 className='text-xl font-semibold'>
           RAG Chat Bot      
            </h2>
            <div className='flex items-center gap-2'>
                <SignedOut>
                <SignInButton mode='modal'>
                <Button variant='ghost'>Sign In</Button>
                </SignInButton>
                <SignUpButton mode='modal'>
                <Button variant='ghost'>Sign Up</Button>
                </SignUpButton>
                <UserButton/>
                </SignedOut>

                <SignedIn>
                    <SignOutButton>
                        <Button variant='ghost'>Sign Out</Button>
                    </SignOutButton>
                </SignedIn>
            </div>
        </div>
    </nav>
)
}