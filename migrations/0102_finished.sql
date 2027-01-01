-- When a visit was first decided, and which recordings it had while it was. Both stay after the decision is taken back,
-- so only an owner can delete the proof behind a call.
alter table visit add column finished_at text;
alter table recording add column proof_at text;

update visit set finished_at = decided_at where decided_at is not null;
-- Taken back earlier: only the history knows, by the machine, customer and day. When two visits look the same there, both are marked.
update visit set finished_at = (
  select max(a.at) from audit a join machine m on m.id = visit.machine_id
  where a.workspace_id = visit.workspace_id and a.action = 'visit.decided' and a.subject = m.name || ', ' || m.customer || ', ' || visit.day and a.at >= visit.created_at
) where decided_at is null;
update recording set proof_at = (select v.finished_at from visit v where v.id = recording.visit_id and (v.decided_at is not null or recording.created_at <= v.finished_at));

-- The database sets the marks, so no way of deciding can forget them.
create trigger visit_finished after update of decided_at on visit when new.decided_at is not null
begin
  update visit set finished_at = new.decided_at where id = new.id and finished_at is null;
  update recording set proof_at = new.decided_at where visit_id = new.id and proof_at is null;
end;
create trigger visit_added_finished after insert on visit when new.decided_at is not null and new.finished_at is null
begin
  update visit set finished_at = new.decided_at where id = new.id;
end;
create trigger recording_of_finished after insert on recording when new.proof_at is null and exists (select 1 from visit v where v.id = new.visit_id and v.decided_at is not null)
begin
  update recording set proof_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id;
end;
