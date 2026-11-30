import { Plus, TriangleAlert, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Chip, InlineNotice } from '../components/Basics';
import { Button } from '../components/Button';
import { FieldError, TextField } from '../components/Field';
import { ConfirmDialog } from '../components/Overlays';
import { Screen, TopBar, useGoBack } from '../components/Screen';
import { addDaysISO, shortDate, WEEKDAY_LONG, WEEKDAYS, weekdayOf } from '../lib/dates';
import { FREQ_LABEL, buildOccurrence, firstOnOrAfter, scheduleChanged, turnsBetween } from '../lib/schedule';
import { affectedRequestCount, useApp, useMe } from '../store/app';
import { useUI } from '../store/ui';
import type { ActivityDraft, Frequency } from '../types';
import { MissingScreen } from './ActivityDetail';

type Dialog = null | 'add' | 'delete' | 'discard' | 'reschedule';
const FREQS: Frequency[] = ['daily', 'weekly', 'biweekly', 'monthly'];

export default function ActivityForm() {
  const { id } = useParams();
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const goBack = useGoBack('/activities');
  const toast = useUI((u) => u.toast);
  const existing = id ? s.activities.find((a) => a.id === id) : undefined;

  const initial = useMemo<ActivityDraft>(
    () =>
      existing
        ? { name: existing.name, steps: [...existing.steps], frequency: existing.frequency, weekday: existing.weekday, rotation: [...existing.rotation] }
        : {
            name: '',
            steps: [],
            frequency: 'weekly',
            weekday: weekdayOf(addDaysISO(s.today, 1)),
            rotation: [me.id, ...s.users.filter((u) => u.id !== me.id).map((u) => u.id)],
          },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );
  const [d, setD] = useState<ActivityDraft>(initial);
  const [submitted, setSubmitted] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);

  if (id && !existing) return <MissingScreen title="This activity was deleted" body="Someone in your household removed it." />;

  const set = <K extends keyof ActivityDraft>(k: K, v: ActivityDraft[K]) => setD((prev) => ({ ...prev, [k]: v }));
  const nameOf = (uid: string) => s.users.find((u) => u.id === uid)?.name ?? 'Someone';
  const name = d.name.trim();
  const duplicate = s.activities.some((a) => a.id !== id && a.name.trim().toLowerCase() === name.toLowerCase());
  const nameError = !name ? 'Give this activity a name.' : name.length > 40 ? 'Keep the name under 40 characters.' : duplicate ? `There's already an activity called “${name}”.` : null;
  const peopleError = d.rotation.length === 0 ? 'Pick at least one person.' : null;
  const dirty = JSON.stringify(d) !== JSON.stringify(initial);
  const changedSchedule = !!existing && scheduleChanged(existing, d);
  const affected = existing && changedSchedule ? affectedRequestCount(s, existing.id) : 0;

  // Preview: keep the real schedule (with swaps) if unchanged, otherwise restart turns from today.
  const keepExisting = existing && !changedSchedule;
  const sched = keepExisting ? existing : { frequency: d.frequency, weekday: d.weekday, anchor: firstOnOrAfter(d.frequency, d.weekday, s.today) };
  const preview = d.rotation.length
    ? turnsBetween(sched, s.today, addDaysISO(s.today, 400))
        .slice(0, 3)
        .map((t) => ({ date: t.date, who: keepExisting ? buildOccurrence(existing, t.date, t.turn, s.overrides).assignee : d.rotation[t.turn % d.rotation.length] }))
    : [];

  const togglePerson = (uid: string) =>
    set('rotation', d.rotation.includes(uid) ? d.rotation.filter((x) => x !== uid) : [...d.rotation, uid]);

  const back = () => (dirty ? setDialog('discard') : goBack());

  const save = () => {
    setSubmitted(true);
    if (nameError || peopleError) return;
    if (!existing) return setDialog('add');
    if (affected > 0) return setDialog('reschedule');
    commit();
  };

  const commit = () => {
    setDialog(null);
    if (existing) {
      s.updateActivity(existing.id, d);
      toast({ message: 'Changes saved' });
      goBack();
    } else {
      const a = s.addActivity(d);
      toast({ message: `${a.name} added` });
      navigate('/activities', { replace: true });
    }
  };

  return (
    <Screen
      top={<TopBar title={existing ? 'Edit activity' : 'New activity'} onBack={back} />}
      footer={
        <>
          <Button onClick={save} icon={existing ? undefined : <Plus size={20} strokeWidth={2.6} />}>
            {existing ? 'Save changes' : 'Save activity'}
          </Button>
          {existing && (
            <Button variant="danger-link" size="lg" onClick={() => setDialog('delete')}>
              Delete activity
            </Button>
          )}
        </>
      }
    >
      <TextField
        className="pt-1"
        placeholder="What needs doing?"
        aria-label="Activity name"
        value={d.name}
        maxLength={60}
        onChange={(e) => set('name', e.target.value)}
        error={submitted || duplicate ? nameError : null}
      />

      <h2 className="mt-6 mb-2 text-sm font-bold">How often?</h2>
      <div className="flex flex-wrap gap-2">
        {FREQS.map((f) => (
          <Chip key={f} selected={d.frequency === f} onClick={() => set('frequency', f)}>
            {FREQ_LABEL[f]}
          </Chip>
        ))}
      </div>

      {d.frequency !== 'daily' && (
        <>
          <h2 className="mt-6 mb-2 text-sm font-bold">{d.frequency === 'monthly' ? 'Which day? (the first one each month)' : 'Which day?'}</h2>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((w) => (
              <Chip key={w.value} selected={d.weekday === w.value} onClick={() => set('weekday', w.value)} title={WEEKDAY_LONG[w.value]}>
                {w.short}
              </Chip>
            ))}
          </div>
        </>
      )}

      <h2 className="mt-6 mb-2 text-sm font-bold">Who takes turns?</h2>
      <div className="flex flex-wrap gap-2">
        {s.users.map((u) => {
          const idx = d.rotation.indexOf(u.id);
          return (
            <Chip key={u.id} selected={idx >= 0} badge={idx >= 0 && d.rotation.length > 1 ? idx + 1 : undefined} onClick={() => togglePerson(u.id)}>
              {u.name}
            </Chip>
          );
        })}
      </div>
      {submitted && peopleError ? (
        <FieldError>{peopleError}</FieldError>
      ) : d.rotation.length === 1 ? (
        <p className="mt-2 flex items-center gap-1.5 text-[15px] font-semibold text-warn">
          <TriangleAlert size={16} /> Only {nameOf(d.rotation[0])} will do this. Add people to take turns.
        </p>
      ) : (
        <p className="mt-2 text-[15px] text-ink-2">Everyone selected takes turns, in the order you tap them.</p>
      )}
      {s.invites.length > 0 && (
        <p className="mt-1 text-sm text-ink-2">
          {s.invites.length} invited roommate{s.invites.length > 1 ? 's' : ''} can join turns once they accept.
        </p>
      )}

      <h2 className="mt-6 mb-1 text-sm font-bold">Steps (optional)</h2>
      <div className="space-y-2">
        {d.steps.map((step, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              value={step}
              aria-label={`Step ${i + 1}`}
              placeholder={`Step ${i + 1}`}
              onChange={(e) => set('steps', d.steps.map((x, j) => (j === i ? e.target.value : x)))}
              className="h-12 flex-1 rounded-xl border-2 border-line-strong px-3 text-[16px] focus:border-primary"
            />
            <button type="button" aria-label={`Remove step ${i + 1}`} onClick={() => set('steps', d.steps.filter((_, j) => j !== i))} className="grid size-10 place-items-center rounded-full text-ink-2 hover:bg-subtle">
              <X size={18} />
            </button>
          </div>
        ))}
        <Button variant="ghost" size="sm" icon={<Plus size={16} />} onClick={() => set('steps', [...d.steps, ''])} className="-ml-3">
          Add a step
        </Button>
      </div>

      <div className="mt-5 rounded-2xl border-2 border-ink/85 px-4 py-3">
        <p className="text-sm text-ink-2">Next 3 turns</p>
        {preview.length === 0 ? (
          <p className="py-2 text-[15px] text-ink-2">Pick at least one person to see the turns.</p>
        ) : (
          preview.map((p) => (
            <div key={p.date} className="flex justify-between py-1.5 text-[16px]">
              <span>{shortDate(p.date)}</span>
              <span className="font-extrabold">{p.who === me.id ? `${nameOf(p.who)} (you)` : nameOf(p.who)}</span>
            </div>
          ))
        )}
      </div>
      {changedSchedule && (
        <div className="mt-3">
          <InlineNotice tone="warn">Saving restarts the turns from {preview[0] ? shortDate(preview[0].date) : 'today'}. Swaps already made on future dates are cleared.</InlineNotice>
        </div>
      )}

      <ConfirmDialog
        open={dialog === 'add'}
        title={`Add “${name}”?`}
        body={
          preview[0] && (
            <>
              {FREQ_LABEL[d.frequency]}. {nameOf(preview[0].who)} goes first on {shortDate(preview[0].date)}.
              {d.rotation.length > 1 && ' Everyone selected will be notified.'}
            </>
          )
        }
        confirmLabel="Add activity"
        onConfirm={commit}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'reschedule'}
        tone="danger"
        icon={<TriangleAlert size={22} />}
        title="Change the schedule?"
        body={`This cancels ${affected} pending swap request${affected > 1 ? 's' : ''} for ${existing?.name}. The people involved will see it was cancelled.`}
        confirmLabel="Save anyway"
        cancelLabel="Go back"
        onConfirm={commit}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'delete'}
        tone="danger"
        title={`Delete “${existing?.name}”?`}
        body={`It's removed for all ${s.users.length} roommates, including past turns. This can't be undone.`}
        confirmLabel="Delete"
        onConfirm={() => {
          s.deleteActivity(existing!.id);
          toast({ message: `${existing!.name} deleted` });
          navigate('/activities', { replace: true });
        }}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'discard'}
        tone="danger"
        icon={<X size={22} />}
        title="Discard your changes?"
        body="You'll lose what you've entered on this screen."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setDialog(null);
          goBack();
        }}
        onCancel={() => setDialog(null)}
      />
    </Screen>
  );
}
