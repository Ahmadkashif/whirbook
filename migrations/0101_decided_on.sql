-- The day of a decision, as the firm saw it. It is in reports, so a new time zone must not move it. Older rows keep the day that was shown.
alter table visit add column decided_on text;
update visit set decided_on = substr(decided_at, 1, 10) where decided_at is not null;
