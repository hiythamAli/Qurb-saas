# Qurb welcome emails
Templates: merchant-welcome (new store signup), customer-welcome (loyalty join).
Each has .html (email-safe table layout, inline CSS, RTL Arabic) + .txt fallback.
Variables: {{name}} {{store}} {{reward}} {{goal}} {{remaining}} {{action_url}}.
IMPORTANT: escape user-supplied values (name/store/reward) as HTML before substitution,
and only allow https action_url on our own domain.
Sending is NOT wired yet: connect Resend (or Supabase Auth SMTP) and trigger
merchant-welcome after create_merchant, customer-welcome after enroll.
For Supabase Auth confirmation email, paste merchant-welcome design into
Authentication > Email Templates and use {{ .ConfirmationURL }} as action_url.
