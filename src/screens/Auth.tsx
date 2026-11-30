import { ChevronLeft, Eye, EyeOff, Mail } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { Avatar, Logo, StatusHero } from '../components/Basics';
import { Button } from '../components/Button';
import { FieldError, TextField } from '../components/Field';
import { DEMO_PASSWORD } from '../data/seed';
import { EMAIL_RE, useApp } from '../store/app';

function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} aria-label={shown ? 'Hide password' : 'Show password'} className="grid size-10 place-items-center rounded-full text-ink-2 hover:bg-subtle">
      {shown ? <EyeOff size={20} /> : <Eye size={20} />}
    </button>
  );
}

/** Full screen on phones, a centred card on larger screens. */
function AuthShell({ children, footer, back }: { children: ReactNode; footer?: ReactNode; back?: string }) {
  const navigate = useNavigate();
  return (
    <div className="min-h-dvh bg-surface md:grid md:place-items-center md:bg-canvas md:p-8">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:min-h-0 md:rounded-[32px] md:bg-surface md:p-10 md:shadow-xl">
        {back && (
          <button type="button" aria-label="Back" onClick={() => navigate(back)} className="-ml-2 mb-2 grid size-11 place-items-center rounded-full hover:bg-subtle">
            <ChevronLeft size={28} strokeWidth={2.4} />
          </button>
        )}
        <div className="flex-1">{children}</div>
        {footer && <div className="mt-8">{footer}</div>}
      </div>
    </div>
  );
}

export function Login() {
  const [alreadyIn] = useState(() => !!useApp.getState().currentUserId);
  const login = useApp((s) => s.login);
  const users = useApp((s) => s.users).slice(0, 3);
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState(false);

  if (alreadyIn) return <Navigate to="/" replace />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const err = login(email, password);
    if (err) return setError(err);
    const s = useApp.getState();
    navigate(s.onboarded[s.currentUserId!] ? '/' : '/setup', { replace: true });
  };

  return (
    <AuthShell
      footer={
        <p className="py-2 text-center text-[16px]">
          New here?{' '}
          <Link to="/signup" className="font-extrabold underline decoration-2 underline-offset-4 hover:text-primary">
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-col pt-8 md:pt-0">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <h1 className="mt-5 text-[34px] font-extrabold leading-tight">Life Admins</h1>
          <p className="mt-1 text-[17px] text-ink-2">Chores and bills, shared fairly.</p>
        </div>
        <div className="mt-9 space-y-3">
          <TextField
            type="email"
            autoComplete="email"
            placeholder="Email"
            aria-label="Email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setError(null); }}
            invalid={!!error && /email/i.test(error)}
          />
          <TextField
            type={shown ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Password"
            aria-label="Password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(null); }}
            invalid={!!error && /password/i.test(error)}
            right={<PasswordToggle shown={shown} onToggle={() => setShown(!shown)} />}
          />
          {error && <FieldError>{error}</FieldError>}
          <Button type="submit" className="!mt-4">Log in</Button>
          <div className="text-center">
            <Link to="/forgot" className="inline-block py-2 font-semibold underline decoration-2 underline-offset-4 hover:text-primary">
              Forgot password?
            </Link>
          </div>
        </div>

        <div className="mt-6 rounded-2xl bg-subtle p-4">
          <p className="text-sm font-extrabold">Prototype accounts</p>
          <p className="text-sm text-ink-2">Tap one to fill it in. Password: {DEMO_PASSWORD}</p>
          <div className="mt-3 flex gap-2">
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => { setEmail(u.email); setPassword(DEMO_PASSWORD); setError(null); }}
                className="flex flex-1 flex-col items-center gap-1 rounded-xl bg-surface py-2 text-sm font-bold hover:ring-2 hover:ring-ink"
              >
                <Avatar user={u} size="sm" />
                {u.name}
              </button>
            ))}
          </div>
        </div>
      </form>
    </AuthShell>
  );
}

export function SignUp() {
  const signUp = useApp((s) => s.signUp);
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const errors = {
    name: !name.trim() ? 'Enter your name.' : null,
    email: !email.trim() ? 'Enter your email.' : !EMAIL_RE.test(email.trim()) ? 'Enter a valid email, like name@example.com.' : null,
    password: password.length < 8 ? 'Use at least 8 characters.' : null,
  };
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (errors.name || errors.email || errors.password) return;
    const err = signUp(name, email, password);
    if (err) return setServerError(err);
    navigate('/setup', { replace: true });
  };

  return (
    <AuthShell back="/login">
      <h1 className="text-[28px] font-extrabold">Create an account</h1>
      <form onSubmit={submit} noValidate className="mt-2 space-y-4">
        <p className="text-[16px] text-ink-2">You'll set up your household and invite roommates next.</p>
        <TextField label="Your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={show('name')} />
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setServerError(null); }} error={show('email') ?? serverError} />
        <TextField
          label="Password"
          type={shown ? 'text' : 'password'}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={show('password')}
          hint="At least 8 characters."
          right={<PasswordToggle shown={shown} onToggle={() => setShown(!shown)} />}
        />
        <Button type="submit" className="!mt-6">Create account</Button>
        <p className="text-center text-[15px]">
          Already have one?{' '}
          <Link to="/login" className="font-bold underline decoration-2 underline-offset-4">Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  if (sent) {
    return (
      <AuthShell back="/login" footer={<Button onClick={() => navigate('/login', { replace: true })}>Back to log in</Button>}>
        <StatusHero icon={<Mail size={40} />} tone="primary" title="Check your email" subtitle={<>If an account exists for <b className="text-ink">{email.trim()}</b>, we sent a link to reset your password.</>} />
      </AuthShell>
    );
  }

  return (
    <AuthShell back="/login">
      <h1 className="text-[28px] font-extrabold">Reset password</h1>
      <form
        noValidate
        className="mt-2 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!EMAIL_RE.test(email.trim())) return setError('Enter the email you signed up with.');
          setSent(true);
        }}
      >
        <p className="text-[16px] text-ink-2">Enter your email and we'll send you a reset link.</p>
        <TextField label="Email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} error={error} />
        <Button type="submit">Send reset link</Button>
      </form>
    </AuthShell>
  );
}
