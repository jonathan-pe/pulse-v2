# Accounts

Anyone can browse and stage picks, but a pick only counts once it's tied to a person, so their record follows them across visits and devices.

## Visitor can sign up with name, email, and password

- All three are required. The password needs at least 8 characters.
- Submitting emails a 6-digit code (from `auth@playpulse.co`, subject "Verify your Pulse email") and switches to "Verify your email", which shows the address.
- The code lasts 5 minutes. "Resend code" sends a new one and cancels earlier ones.
- A wrong or expired code shows an error and can be retried.
- A correct code signs the user in on the home page. Until then there is no signed-in state.
- An email that already has an account shows an error. No code is sent.

## Visitor can sign in with email and password

- Success goes to the home page. Wrong credentials show an error.
- If the email was never verified, a fresh code is sent and the same verify step appears.
- Opening My Picks signed out goes to the sign-in page.

## Visitor can sign in or up with Google

- "Continue with Google" is on both pages and lands on the home page.
- A first-time sign-in creates the account from the Google name and email, with no code.
- If a verified email/password account has the same email, Google joins it. Both methods then reach the same record.

## Returning visitor can use Google One Tap

_Not built yet._

- Signed-out visitors logged into Google see the prompt. Accepting signs them in without leaving the page.
- Signed-in users never see it.

## User can reset a forgotten password

_Not built yet._

- "Forgot password?" on the sign-in form emails a 6-digit code (subject "Reset your Pulse password") that works like the verification code.
- After a correct code, the user sets a new password and is signed in on the home page.
- The old password and every other session stop working immediately.
- An email with no account looks the same as a real one.
- Google-only accounts can use this to add a password.

## User sees who they're signed in as, and can sign out

- Signed in, the header shows an avatar with the user's initials. Its menu has their name, email, "My Picks", and "Sign out".
- Signing out shows the signed-out state immediately and clears everything personal from the page.
- Signed out, the header shows "Sign in" and "Sign up". While the session is loading, it shows neither.
