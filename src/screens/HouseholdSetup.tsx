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

export default function HouseholdSetup() {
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
