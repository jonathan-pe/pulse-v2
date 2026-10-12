# Accounts

## Why do we need this?
Anyone can browse games and try out picks without an account, but a pick only counts once it's tied to a person, so their record, points, and streak follow them across visits and devices.

## Requirements

- Visitor can create an account with name, email, and password, verified by an emailed code.
- Visitor can sign in with email and password.
- Visitor can sign in or sign up with Google.
- Returning visitor sees Google One Tap and can sign in with one click.
- User can reset a forgotten password by email.
- User can sign out.
- User sees who they're signed in as

## Design

### Visitor can create an account with name, email, and password, verified by an emailed code.

- The sign-up page asks for name, email, and password
  - All three are required
  - password must be at least 8 characters.
- Submitting sends a 6-digit code to the email address and switches the card to "Verify your email", which shows the address the code went to.
- The code expires 5 minutes after it's sent.
- "Resend code" sends a new code and makes any earlier code stop working
- A wrong or expired code shows an error under the field. The user stays on the verify step and can try again.
- A correct code verifies the email, signs the user in, and takes them to the home page.
- No account can be used until its email is verified. There is no signed-in state before verification.
- Signing up with an email that already has an account shows an error on the form. No code is sent.
- The code email comes from `auth@playpulse.co` with the subject "Verify your Pulse email".

### Visitor can sign in with email and password.

- The sign-in page asks for email and password.
- Correct credentials on a verified account sign the user in and take them to the home page.
- Wrong credentials show an error on the form.
- Correct credentials on an account whose email was never verified send a fresh code and switch to the same "Verify your email" step used by sign-up. A correct code signs the user in and takes them to the home page.
- Signed-out visitors who open My Picks are sent to the sign-in page.

### Visitor can sign in or sign up with Google.

- "Continue with Google" appears on both the sign-in and sign-up pages. After the click, it reads "Redirecting…" and sends the visitor to Google.
- On return, the visitor is signed in and lands on the home page.
- A first-time Google sign-in creates an account using the Google name and email. No emailed code is needed, because Google already verified the email.
- If an email/password account already exists with the same email, Google sign-in joins that account instead of creating a second one. Both sign-in methods then reach the same record.

### Returning visitor sees Google One Tap and can sign in with one click.

- Signed-out visitors who are logged into Google in their browser see Google's One Tap prompt.
- Choosing their Google account in the prompt signs them in without leaving the page, and the page updates to its signed-in state.
- Dismissing the prompt leaves the visitor signed out. The prompt follows Google's own cooldown rules for how soon it reappears.
- Signed-in users never see the prompt.

### User can reset a forgotten password by email.

- The sign-in form has a "Forgot password?" link.
- The user enters their email and receives a 6-digit code (subject "Reset your Pulse password"). The code expires after 5 minutes and can be resent, the same way as the verification code.
- After a correct code, the user sets a new password (at least 8 characters). They are then signed in and taken to the home page.
- The old password stops working immediately. All other signed-in sessions for that account are signed out.
- Entering an email with no account looks the same to the visitor as a real one, so the form can't be used to find out who has an account.
- Accounts created only through Google can use this flow to add a password.

### User can sign out.

- The avatar menu in the header has "Sign out". Choosing it signs the user out, and the page immediately shows its signed-out state.

### User sees who they're signed in as and can reach My Picks from the header.

- Signed in, the header's right side shows a round avatar with the user's initials: the first letter of the first and last words of their name, or one letter for a one-word name.
- Clicking the avatar opens a menu showing their name and email, a "My Picks" link, and "Sign out".
- Signed out, the header shows "Sign in" and "Sign up" buttons instead.
- The header shows neither state while it's still checking whether the visitor is signed in, so it never flashes the wrong one.
