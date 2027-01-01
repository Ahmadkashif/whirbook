-- A vibration sensor as the firm uses it. "factor" is mV per g for volts, or the g at full scale for a WAV file.
create table sensor (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('g', 'ms2', 'volts', 'wav')),
  factor real not null default 1,
  mount text not null default '',
  axis text not null default '',
  retired integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create unique index sensor_one on sensor (workspace_id, name);

-- A spindle model with the sizes of its front and rear bearings, as JSON: [{place, name, rollers, rollerMm, pitchMm, angleDeg}].
create table spindle (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  maker text not null,
  model text not null,
  max_rpm integer,
  bearings text not null default '[]',
  source text not null default '',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create unique index spindle_one on spindle (workspace_id, maker, model);

-- The same steps every time. A routine can't be changed once it has been used, only retired.
create table routine (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  steps text not null,
  retired integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create unique index routine_one on routine (workspace_id, name);

create table machine (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  customer text not null,
  name text not null,
  make text not null default '',
  serial text not null default '',
  spindle_id text not null references spindle(id),
  routine_id text not null references routine(id),
  every integer not null default 90,
  note text not null default '',
  retired integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index machine_spindle on machine (workspace_id, spindle_id);

-- One spindle's time in the machine. Its past is never compared with the time before.
create table life (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  machine_id text not null references machine(id) on delete cascade,
  spindle_id text not null references spindle(id),
  started text not null,
  reason text not null check (reason in ('running', 'new', 'rebuilt', 'opened')),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index life_machine on life (workspace_id, machine_id, started);

-- One day at one machine. "sent" is what the program found, kept as it was when a person decided. "good" names it as part of the past.
create table visit (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  machine_id text not null references machine(id) on delete cascade,
  life_id text not null references life(id) on delete cascade,
  sensor_id text not null references sensor(id),
  day text not null,
  by_name text not null,
  note text not null default '',
  sent text,
  grade text check (grade in ('fine', 'watch', 'look')),
  reason text not null default '',
  decided_by text,
  decided_at text,
  good integer not null default 0,
  answer text check (answer in ('seen', 'call')),
  answered_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index visit_machine on visit (workspace_id, machine_id, day);

-- One recording, how it was made, and what was measured from it.
create table recording (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  visit_id text not null references visit(id) on delete cascade,
  step integer not null,
  setup text not null,
  file_id text,
  file_name text not null,
  sha256 text not null,
  rate real not null,
  seconds real not null,
  measures text not null,
  chart text not null,
  engine integer not null,
  sized text not null default 'null',
  warnings text not null default '[]',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index recording_visit on recording (workspace_id, visit_id);
create index recording_file on recording (workspace_id, sha256);

-- What was found when the spindle was opened, beside the last decided call before it.
create table opening (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  machine_id text not null references machine(id) on delete cascade,
  life_id text not null references life(id) on delete cascade,
  visit_id text references visit(id) on delete set null,
  day text not null,
  finding text not null check (finding in ('bearing', 'other', 'nothing', 'unknown')),
  part text not null default '',
  after text not null check (after in ('new', 'rebuilt', 'opened')),
  note text not null default '',
  photo_id text,
  by_name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index opening_machine on opening (workspace_id, machine_id);
