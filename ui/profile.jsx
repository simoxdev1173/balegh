import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Dialog, Tabs } from 'radix-ui';
import { Award, Star, MapPin, ThumbsUp, Check, Pencil, Medal, ShieldCheck, LockKeyhole } from 'lucide-react';
import { ScrollArea, Progress, Avatar, DialogContent } from './components';

const scrollRoots = [];
function wrapScrollArea(id) {
  const content = document.getElementById(id);
  const wrapper = document.createElement('div');
  wrapper.className = id + '-container';
  content.replaceWith(wrapper);
  const root = createRoot(wrapper);
  scrollRoots.push(root);
  flushSync(() => root.render(<ScrollArea type="auto" />));
  const viewport = wrapper.querySelector('[data-slot="scroll-area-viewport"]');
  viewport.firstElementChild.appendChild(content);
  return viewport;
}
const reportViewport = wrapScrollArea('report-list');
wrapScrollArea('entry-form');
wrapScrollArea('detail-content');
const profileRoot = createRoot(document.getElementById('profile'));
document.getElementById('stars').hidden = true;
document.body.classList.add('enhanced');

function EditProfile({ profile, onSave, cancel, t }) {
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    if (await onSave({ name: name.trim(), avatar })) cancel();
    setBusy(false);
  }
  return (
    <form className="edit-profile" onSubmit={submit}>
      <label>
        {t('name')}
        <input autoFocus maxLength={32} value={name} required onChange={(e) => setName(e.target.value)} />
      </label>
      <small>{t('publicName')}</small>
      <div className="choices">
        {['fox', 'stork', 'monkey', 'cat'].map((key, i) => (
          <button
            key={key}
            type="button"
            aria-label={t(key)}
            aria-pressed={avatar === i}
            onClick={() => setAvatar(i)}
          >
            <Avatar index={i} />
          </button>
        ))}
      </div>
      <div className="row">
        <button type="button" onClick={cancel}>
          {t('cancel')}
        </button>
        <button className="primary" disabled={busy || !name.trim()}>
          <Check />
          {t('save')}
        </button>
      </div>
    </form>
  );
}

function Profile({ profile, reports, score, t, onSave, openReport, direction }) {
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const mine = reports.filter((item) => item.mine);
  const votes = reports.filter((item) => item.confirmed);
  const verified = mine.filter((item) => item.count >= 2);
  const levels = [
    ['rookie', 0],
    ['helper', 5],
    ['guardian', 10],
    ['hero', 20],
    ['ambassador', 50],
  ];
  const level = levels.findLastIndex(([, threshold]) => score >= threshold);
  const [rank, start] = levels[level];
  const next = levels[level + 1];
  const percent = next ? (100 * (score - start)) / (next[1] - start) : 100;
  const badges = [
    [MapPin, 'first', mine.length, 1],
    [ThumbsUp, 'supporter', votes.length, 3],
    [ShieldCheck, 'trusted', verified.length, 1],
    [Medal, 'champ', score, 20],
  ];
  const activity = [...mine, ...votes];
  const name = profile.name || t('resident');
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setEditing(false);
      }}
    >
      <Dialog.Trigger
        className="profile-trigger"
        aria-label={t('profile') + ' · ' + score + ' ' + t('stars')}
      >
        <span className="points" key={score}>
          <Star />
          {score}
        </span>
        <Avatar index={profile.avatar} />
      </Dialog.Trigger>
      <DialogContent title={editing ? t('edit') : t('profile')} close={t('close')}>
        {editing ? (
          <EditProfile {...{ profile, onSave, t }} cancel={() => setEditing(false)} />
        ) : (
          <ScrollArea dir={direction} type="auto" className="profile-scroll">
            <div className="profile-body">
              <div className="identity">
                <Avatar index={profile.avatar} />
                <div>
                  <h2>{name}</h2>
                  <strong>
                    {t('level')} {level + 1} · {t(rank)}
                  </strong>
                </div>
                <button onClick={() => setEditing(true)} aria-label={t('edit')}>
                  <Pencil />
                </button>
              </div>
              <div className="level-card">
                <div className="row">
                  <span className="points">
                    <Star />
                    {score}
                  </span>
                  <b>{next ? next[1] - score + ' ' + t('to') + ' ' + t(next[0]) : t('max')}</b>
                </div>
                <Progress aria-label={t('level')} value={percent} />
                <div className="stats">
                  {[
                    [mine.length, 'reports'],
                    [votes.length, 'votes'],
                    [verified.length, 'verified'],
                  ].map(([n, key]) => (
                    <div key={key}>
                      <strong>{n}</strong>
                      {t(key)}
                    </div>
                  ))}
                </div>
              </div>
              <Tabs.Root dir={direction} defaultValue="badges">
                <Tabs.List>
                  {['badges', 'activity'].map((key) => (
                    <Tabs.Trigger key={key} value={key}>
                      {t(key)}
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>
                <Tabs.Content value="badges">
                  {badges.map(([Icon, key, n, total]) => (
                    <div className="quest" key={key}>
                      <span className={'emblem ' + key}>
                        <Icon />
                      </span>
                      <div>
                        <b>{t(key)}</b>
                        <Progress aria-label={t(key)} value={Math.min(100, (n * 100) / total)} />
                      </div>
                      <small>
                        {Math.min(n, total)}/{total} {n >= total ? <Award /> : <LockKeyhole />}
                      </small>
                    </div>
                  ))}
                </Tabs.Content>
                <Tabs.Content value="activity">
                  {!activity.length && <p>{t('empty')}</p>}
                  {activity.map((item) => (
                    <button
                      className="history"
                      key={item.id}
                      onClick={() => {
                        setOpen(false);
                        requestAnimationFrame(() => openReport(item.id));
                      }}
                    >
                      {item.mine ? <MapPin /> : <ThumbsUp />}
                      <span>
                        {item.title}
                        <small>
                          {t(item.mine ? (item.count >= 2 ? 'approved' : 'pending') : 'confirmed')}
                        </small>
                      </span>
                      <span className="points">
                        +{item.mine ? (item.count >= 2 ? 5 : 0) : 1}
                        <Star />
                      </span>
                    </button>
                  ))}
                </Tabs.Content>
              </Tabs.Root>
              <p className="rules">{t('rewards')}</p>
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog.Root>
  );
}

window.baleghUI = {
  reportViewport,
  update(props) {
    const direction = document.documentElement.dir;
    for (const root of scrollRoots) root.render(<ScrollArea type="auto" dir={direction} />);
    profileRoot.render(<Profile {...props} direction={direction} />);
  },
};
