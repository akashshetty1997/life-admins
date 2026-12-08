import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { PersonRow } from '../components/Activity';
import { Avatar, Tag } from '../components/Basics';
import { Button } from '../components/Button';
import { TextField } from '../components/Field';
import { Screen, TopBar } from '../components/Screen';
import { useApp, useMe } from '../store/app';
import { useUI } from '../store/ui';

/** New account with no household yet: start a new one, or join roommates with their code. */
function StartHousehold() {
  const s = useApp();
  const navigate = useNavigate();
  const toast = useUI((u) => u.toast);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);

  const create = (e: FormEvent) => {
    e.preventDefault();
    const err = s.createHousehold(name);
    if (err) return setNameError(err);
    toast({ message: `${name.trim()} created` });
  };

  const join = (e: FormEvent) => {
    e.preventDefault();
    const err = s.joinHousehold(code);
    if (err) return setCodeError(err);
    toast({ message: `You joined ${useApp.getState().householdName}` });
    navigate('/', { replace: true });
  };

  return (
    <Screen top={<TopBar title="Your household" onBack={() => { s.logout(); navigate('/login', { replace: true }); }} />}>
      <h2 className="text-lg font-extrabold">Start a new household</h2>
      <p className="mt-1 text-[16px] text-ink-2">You'll get a code to share with your roommates.</p>
      <form onSubmit={create} noValidate className="mt-3 space-y-3">
        <TextField
          label="Household name"
          value={name}
          onChange={(e) => { setName(e.target.value); setNameError(null); }}
          error={nameError}
          placeholder="e.g. Apt 3B"
        />
        <Button type="submit" className="w-full">Create household</Button>
      </form>

      <div className="my-7 flex items-center gap-3 text-sm font-bold text-ink-2" aria-hidden>
        <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
      </div>

      <h2 className="text-lg font-extrabold">Join your roommates</h2>
      <p className="mt-1 text-[16px] text-ink-2">Ask a roommate for the code on their Household page.</p>
      <form onSubmit={join} noValidate className="mt-3 space-y-3">
        <TextField
          label="Household code"
          value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setCodeError(null); }}
          error={codeError}
          placeholder="e.g. APT3B8"
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={8}
        />
        <Button type="submit" variant="secondary" className="w-full">Join household</Button>
      </form>
    </Screen>
  );
}

export default function HouseholdSetup() {
  const me = useMe()!;
  return me.householdId ? <Setup /> : <StartHousehold />;
}

function Setup() {
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const toast = useUI((u) => u.toast);
  const firstTime = !s.onboarded[me.id];
  const [name, setName] = useState(s.householdName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [contact, setContact] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);

  const add = (e: FormEvent) => {
    e.preventDefault();
    const err = s.addInvite(contact);
    if (err) return setInviteError(err);
    toast({ message: `Invite sent to ${contact.trim()}` });
    setContact('');
    setInviteError(null);
  };

  const finish = () => {
    if (!name.trim()) return setNameError('Give your household a name, like “Apt 3B”.');
    s.setHouseholdName(name);
    s.finishOnboarding();
    toast({ message: firstTime ? `Welcome to ${name.trim()}!` : 'Household saved' });
    navigate('/', { replace: true });
  };

  return (
    <Screen
      top={<TopBar title="Set up your household" backTo={firstTime ? undefined : '/'} onBack={firstTime ? () => { s.logout(); navigate('/login', { replace: true }); } : undefined} />}
      footer={<Button onClick={finish}>{firstTime ? 'Continue' : 'Save'}</Button>}
    >
      <p className="text-[16px] text-ink-2">Add the people you live with. Everyone shares chores and bills here.</p>
      <TextField
        className="mt-5"
        label="Household name"
        value={name}
        onChange={(e) => { setName(e.target.value); setNameError(null); }}
        error={nameError}
        placeholder="e.g. Apt 3B"
      />

      <div className="mt-5 rounded-2xl border border-line p-4">
        <p className="text-sm font-bold">Household code</p>
        <p className="mt-1 font-mono text-2xl font-extrabold tracking-[0.2em]" aria-label={`Household code ${s.householdCode.split('').join(' ')}`}>{s.householdCode}</p>
        <p className="mt-1 text-sm text-ink-2">Roommates enter this after they sign up to join {s.householdName || 'your household'}.</p>
      </div>

      <h2 className="mt-7 mb-1 text-lg font-extrabold">Who lives here?</h2>
      {s.users.map((u) => (
        <PersonRow key={u.id} user={u} title={u.name} right={u.id === me.id ? <Tag>You</Tag> : <Tag tone="primary">Joined</Tag>} />
      ))}
      {s.invites.map((i) => (
        <PersonRow
          key={i.id}
          avatar={<Avatar>{i.contact.charAt(0).toUpperCase()}</Avatar>}
          title={i.contact}
          subtitle="Can join turns once they accept"
          right={
            <span className="flex items-center gap-1">
              <Tag tone="warn">Invite sent</Tag>
              <button type="button" aria-label={`Remove invite for ${i.contact}`} onClick={() => s.removeInvite(i.id)} className="grid size-8 place-items-center rounded-full hover:bg-subtle">
                <X size={16} />
              </button>
            </span>
          }
        />
      ))}

      <form onSubmit={add} noValidate className="mt-4 flex items-start gap-2">
        <TextField
          className="flex-1"
          placeholder="Roommate's email or phone"
          aria-label="Roommate's email or phone"
          value={contact}
          onChange={(e) => { setContact(e.target.value); setInviteError(null); }}
          error={inviteError}
        />
        <Button type="submit" variant="secondary" size="md" className="!h-14 !rounded-2xl">Add</Button>
      </form>
    </Screen>
  );
}
